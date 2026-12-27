<?php

declare(strict_types=1);

namespace App\Modules\Backup\Infrastructure\Persistence;

use App\Modules\Backup\Domain\BackupManifest;
use App\Modules\Backup\Domain\BackupRecord;
use App\Modules\Backup\Domain\Ports\BackupRepositoryInterface;
use InvalidArgumentException;
use JsonException;
use PDO;
use RuntimeException;

final class PdoDatabaseBackupAdapter implements BackupRepositoryInterface
{
    private const MAX_BACKUP_BYTES = 50_000_000;

    public function __construct(
        private readonly PDO $pdo,
        private readonly string $storageDirectory,
    ) {
    }

    public function createBackup(int $actorId): BackupRecord
    {
        $this->ensureStorageDirectory();

        $tables = [];
        $rowCounts = [];
        foreach ($this->existingAllowedTables() as $table) {
            $rows = $this->fetchTableRows($table);
            $tables[$table] = $rows;
            $rowCounts[$table] = count($rows);
        }

        $checksum = BackupManifest::checksum($tables);
        $createdAt = gmdate('Y-m-d\TH:i:s\Z');
        $id = 'backup-' . gmdate('Ymd-His') . '-' . bin2hex(random_bytes(4));
        $filename = $id . '.json';

        $payload = [
            'format' => BackupManifest::FORMAT,
            'version' => BackupManifest::VERSION,
            'id' => $id,
            'created_at' => $createdAt,
            'created_by' => $actorId,
            'checksum' => $checksum,
            'row_counts' => $rowCounts,
            'tables' => $tables,
        ];

        $json = json_encode($payload, JSON_THROW_ON_ERROR | JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
        $path = $this->pathFor($id);
        $bytes = file_put_contents($path, $json, LOCK_EX);
        if ($bytes === false) {
            throw new RuntimeException('Unable to write backup file to storage.');
        }

        return new BackupRecord(
            id: $id,
            filename: $filename,
            createdAt: $createdAt,
            createdBy: $actorId,
            sizeBytes: $bytes,
            checksum: $checksum,
            rowCounts: $rowCounts,
        );
    }

    /** @return list<BackupRecord> */
    public function listBackups(): array
    {
        if (!is_dir($this->storageDirectory)) {
            return [];
        }

        $files = glob($this->storageDirectory . DIRECTORY_SEPARATOR . '*.json');
        if (!is_array($files)) {
            return [];
        }

        $records = [];
        foreach ($files as $file) {
            if (!is_file($file)) {
                continue;
            }
            $id = basename($file, '.json');
            if (!BackupManifest::isValidBackupId($id)) {
                continue;
            }
            $raw = file_get_contents($file);
            if (!is_string($raw) || $raw === '') {
                continue;
            }
            $decoded = json_decode($raw, true);
            if (!is_array($decoded) || ($decoded['format'] ?? null) !== BackupManifest::FORMAT) {
                continue;
            }

            $rowCounts = [];
            $rawCounts = $decoded['row_counts'] ?? null;
            if (is_array($rawCounts)) {
                foreach ($rawCounts as $table => $count) {
                    if (is_string($table) && is_int($count)) {
                        $rowCounts[$table] = $count;
                    }
                }
            }

            $records[] = new BackupRecord(
                id: is_string($decoded['id'] ?? null) ? $decoded['id'] : $id,
                filename: $id . '.json',
                createdAt: is_string($decoded['created_at'] ?? null) ? $decoded['created_at'] : gmdate('Y-m-d\TH:i:s\Z', (int) filemtime($file)),
                createdBy: is_int($decoded['created_by'] ?? null) ? $decoded['created_by'] : 0,
                sizeBytes: strlen($raw),
                checksum: is_string($decoded['checksum'] ?? null) ? $decoded['checksum'] : '',
                rowCounts: $rowCounts,
            );
        }

        usort($records, static fn (BackupRecord $a, BackupRecord $b): int => strcmp($b->createdAt, $a->createdAt));

        return $records;
    }

    public function readBackupJson(string $id): ?string
    {
        if (!BackupManifest::isValidBackupId($id)) {
            return null;
        }
        $path = $this->pathFor($id);
        if (!is_file($path)) {
            return null;
        }
        $raw = file_get_contents($path);

        return is_string($raw) ? $raw : null;
    }

    /**
     * @return array{
     *     restored_tables: int,
     *     restored_rows: int,
     *     row_counts: array<string, int>,
     *     checksum: string,
     *     verified: bool
     * }
     */
    public function restoreFromJson(string $rawJson): array
    {
        if (strlen($rawJson) > self::MAX_BACKUP_BYTES) {
            throw new InvalidArgumentException('Backup file exceeds the 50 MB limit.');
        }

        $payload = $this->validateAndDecodePayload($rawJson);
        $tables = $payload['tables'];
        $expectedChecksum = $payload['checksum'];
        $existingTables = array_flip($this->existingAllowedTables());

        $driver = $this->pdo->getAttribute(PDO::ATTR_DRIVER_NAME);
        $isMysql = $driver === 'mysql';
        $isSqlite = $driver === 'sqlite';

        $this->setForeignKeysEnabled(false, $isMysql, $isSqlite);
        $startedTransaction = false;
        try {
            if (!$this->pdo->inTransaction()) {
                $this->pdo->beginTransaction();
                $startedTransaction = true;
            }

            // Clear tables in reverse order before re-inserting in dependency order.
            $targetTables = array_values(array_filter(
                BackupManifest::ALLOWED_TABLES,
                static fn (string $table): bool => array_key_exists($table, $tables) && array_key_exists($table, $existingTables),
            ));

            foreach (array_reverse($targetTables) as $table) {
                $this->pdo->exec('DELETE FROM ' . $this->quoteIdentifier($table, $isMysql));
            }

            $restoredCounts = [];
            foreach ($targetTables as $table) {
                $rows = $tables[$table];
                $this->insertRows($table, $rows, $isMysql);
                $restoredCounts[$table] = count($rows);
            }

            if ($startedTransaction && $this->pdo->inTransaction()) {
                $this->pdo->commit();
            }

            // Post-restore verification: confirm row counts match the snapshot.
            $verified = true;
            foreach ($restoredCounts as $table => $expectedCount) {
                $statement = $this->pdo->query('SELECT COUNT(*) FROM ' . $this->quoteIdentifier($table, $isMysql));
                $actualCount = $statement === false ? -1 : (int) $statement->fetchColumn();
                if ($actualCount !== $expectedCount) {
                    $verified = false;
                    break;
                }
            }

            return [
                'restored_tables' => count($restoredCounts),
                'restored_rows' => array_sum($restoredCounts),
                'row_counts' => $restoredCounts,
                'checksum' => $expectedChecksum,
                'verified' => $verified,
            ];
        } catch (\Throwable $exception) {
            if ($startedTransaction && $this->pdo->inTransaction()) {
                $this->pdo->rollBack();
            }
            throw $exception;
        } finally {
            $this->setForeignKeysEnabled(true, $isMysql, $isSqlite);
        }
    }

    /**
     * @return array{checksum: string, tables: array<string, list<array<string, scalar|null>>>}
     */
    private function validateAndDecodePayload(string $rawJson): array
    {
        try {
            $decoded = json_decode($rawJson, true, 512, JSON_THROW_ON_ERROR);
        } catch (JsonException) {
            throw new InvalidArgumentException('Backup file is not valid JSON.');
        }

        if (!is_array($decoded)) {
            throw new InvalidArgumentException('Backup file must contain a JSON object.');
        }

        if (($decoded['format'] ?? null) !== BackupManifest::FORMAT) {
            throw new InvalidArgumentException('Unrecognized backup format.');
        }

        if (($decoded['version'] ?? null) !== BackupManifest::VERSION) {
            throw new InvalidArgumentException('Unsupported backup version.');
        }

        $checksum = $decoded['checksum'] ?? null;
        if (!is_string($checksum) || preg_match('/\A[a-f0-9]{64}\z/', $checksum) !== 1) {
            throw new InvalidArgumentException('Backup checksum is missing or invalid.');
        }

        $rawTables = $decoded['tables'] ?? null;
        if (!is_array($rawTables) || $rawTables === []) {
            throw new InvalidArgumentException('Backup contains no table data.');
        }

        /** @var array<string, list<array<string, scalar|null>>> $tables */
        $tables = [];
        foreach ($rawTables as $table => $rows) {
            if (!is_string($table) || !BackupManifest::isAllowedTable($table)) {
                throw new InvalidArgumentException(sprintf('Backup contains disallowed table: %s', is_string($table) ? $table : 'invalid'));
            }
            if (!is_array($rows)) {
                throw new InvalidArgumentException(sprintf('Invalid row list for table: %s', $table));
            }
            $normalizedRows = [];
            foreach ($rows as $row) {
                if (!is_array($row)) {
                    throw new InvalidArgumentException(sprintf('Invalid row entry for table: %s', $table));
                }
                /** @var array<string, scalar|null> $cleanRow */
                $cleanRow = [];
                foreach ($row as $column => $value) {
                    if (!is_string($column) || preg_match('/\A[a-zA-Z_][a-zA-Z0-9_]*\z/', $column) !== 1) {
                        throw new InvalidArgumentException(sprintf('Invalid column name in table: %s', $table));
                    }
                    if ($value !== null && !is_scalar($value)) {
                        throw new InvalidArgumentException(sprintf('Invalid column value in table %s.%s', $table, $column));
                    }
                    $cleanRow[$column] = $value;
                }
                $normalizedRows[] = $cleanRow;
            }
            $tables[$table] = $normalizedRows;
        }

        $actualChecksum = BackupManifest::checksum($tables);
        if (!hash_equals($checksum, $actualChecksum)) {
            throw new InvalidArgumentException('Backup integrity check failed (checksum mismatch).');
        }

        return [
            'checksum' => $checksum,
            'tables' => $tables,
        ];
    }

    /** @return list<string> */
    private function existingAllowedTables(): array
    {
        $driver = $this->pdo->getAttribute(PDO::ATTR_DRIVER_NAME);
        if ($driver === 'sqlite') {
            $statement = $this->pdo->query("SELECT name FROM sqlite_master WHERE type = 'table'");
        } else {
            $statement = $this->pdo->query('SHOW TABLES');
        }

        if ($statement === false) {
            return [];
        }

        $present = [];
        while (($row = $statement->fetch(PDO::FETCH_NUM)) !== false) {
            if (is_array($row) && is_string($row[0] ?? null)) {
                $present[$row[0]] = true;
            }
        }

        $ordered = [];
        foreach (BackupManifest::ALLOWED_TABLES as $table) {
            if (isset($present[$table])) {
                $ordered[] = $table;
            }
        }

        return $ordered;
    }

    /** @return list<array<string, scalar|null>> */
    private function fetchTableRows(string $table): array
    {
        $isMysql = $this->pdo->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql';
        $statement = $this->pdo->query('SELECT * FROM ' . $this->quoteIdentifier($table, $isMysql));
        if ($statement === false) {
            return [];
        }

        /** @var list<array<string, scalar|null>> $rows */
        $rows = [];
        while (($row = $statement->fetch(PDO::FETCH_ASSOC)) !== false) {
            if (!is_array($row)) {
                continue;
            }
            /** @var array<string, scalar|null> $clean */
            $clean = [];
            foreach ($row as $key => $value) {
                if (is_string($key) && ($value === null || is_scalar($value))) {
                    $clean[$key] = $value;
                }
            }
            $rows[] = $clean;
        }

        return $rows;
    }

    /**
     * @param list<array<string, scalar|null>> $rows
     */
    private function insertRows(string $table, array $rows, bool $isMysql): void
    {
        if ($rows === []) {
            return;
        }

        $columns = array_keys($rows[0]);
        $quotedColumns = array_map(
            fn (string $col): string => $this->quoteIdentifier($col, $isMysql),
            $columns,
        );
        $placeholders = array_fill(0, count($columns), '?');
        $sql = sprintf(
            'INSERT INTO %s (%s) VALUES (%s)',
            $this->quoteIdentifier($table, $isMysql),
            implode(', ', $quotedColumns),
            implode(', ', $placeholders),
        );
        $statement = $this->pdo->prepare($sql);

        foreach ($rows as $row) {
            $values = [];
            foreach ($columns as $column) {
                $values[] = $row[$column] ?? null;
            }
            $statement->execute($values);
        }
    }

    private function setForeignKeysEnabled(bool $enabled, bool $isMysql, bool $isSqlite): void
    {
        if ($isMysql) {
            $this->pdo->exec('SET FOREIGN_KEY_CHECKS = ' . ($enabled ? '1' : '0'));
        } elseif ($isSqlite) {
            $this->pdo->exec('PRAGMA foreign_keys = ' . ($enabled ? 'ON' : 'OFF'));
        }
    }

    private function quoteIdentifier(string $identifier, bool $isMysql): string
    {
        $quote = $isMysql ? '`' : '"';

        return $quote . str_replace($quote, $quote . $quote, $identifier) . $quote;
    }

    private function pathFor(string $id): string
    {
        return $this->storageDirectory . DIRECTORY_SEPARATOR . $id . '.json';
    }

    private function ensureStorageDirectory(): void
    {
        if (!is_dir($this->storageDirectory) && !mkdir($this->storageDirectory, 0775, true) && !is_dir($this->storageDirectory)) {
            throw new RuntimeException('Unable to create backup storage directory.');
        }
    }
}
