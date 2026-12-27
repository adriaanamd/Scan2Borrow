<?php

declare(strict_types=1);

namespace App\Modules\Backup\Application\Services;

use App\Modules\Backup\Domain\BackupManifest;
use App\Modules\Backup\Domain\BackupRecord;
use App\Modules\Backup\Domain\Ports\BackupRepositoryInterface;
use InvalidArgumentException;
use RuntimeException;

final readonly class BackupService
{
    public function __construct(
        private BackupRepositoryInterface $backups,
    ) {
    }

    public function create(int $actorId): BackupRecord
    {
        return $this->backups->createBackup($actorId);
    }

    /** @return list<BackupRecord> */
    public function list(): array
    {
        return $this->backups->listBackups();
    }

    /**
     * @return array{filename: string, content: string, checksum: string}
     */
    public function download(string $id): array
    {
        $trimmed = trim($id);
        if (!BackupManifest::isValidBackupId($trimmed)) {
            throw new InvalidArgumentException('Invalid backup identifier.');
        }

        $content = $this->backups->readBackupJson($trimmed);
        if ($content === null) {
            throw new RuntimeException('Backup file not found.');
        }

        $decoded = json_decode($content, true);
        $checksum = is_array($decoded) && is_string($decoded['checksum'] ?? null)
            ? $decoded['checksum']
            : hash('sha256', $content);

        return [
            'filename' => $trimmed . '.json',
            'content' => $content,
            'checksum' => $checksum,
        ];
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
    public function restoreById(string $id): array
    {
        $trimmed = trim($id);
        if (!BackupManifest::isValidBackupId($trimmed)) {
            throw new InvalidArgumentException('Invalid backup identifier.');
        }

        $content = $this->backups->readBackupJson($trimmed);
        if ($content === null) {
            throw new RuntimeException('Backup file not found.');
        }

        return $this->backups->restoreFromJson($content);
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
        $trimmed = trim($rawJson);
        if ($trimmed === '') {
            throw new InvalidArgumentException('Backup payload is required.');
        }

        return $this->backups->restoreFromJson($trimmed);
    }
}
