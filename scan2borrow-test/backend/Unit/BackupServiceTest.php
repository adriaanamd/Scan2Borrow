<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Modules\Backup\Application\Services\BackupService;
use App\Modules\Backup\Domain\BackupManifest;
use App\Modules\Backup\Infrastructure\Persistence\PdoDatabaseBackupAdapter;
use InvalidArgumentException;
use PDO;
use PHPUnit\Framework\TestCase;

final class BackupServiceTest extends TestCase
{
    private string $tempDir;

    private PDO $pdo;

    protected function setUp(): void
    {
        parent::setUp();

        $this->tempDir = sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'scan2borrow-backup-test-' . bin2hex(random_bytes(4));
        mkdir($this->tempDir, 0775, true);

        $this->pdo = new PDO('sqlite::memory:');
        $this->pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
        $this->pdo->exec('CREATE TABLE courses (id INTEGER PRIMARY KEY, name TEXT NOT NULL)');
        $this->pdo->exec('CREATE TABLE users (id INTEGER PRIMARY KEY, barcode TEXT NOT NULL, role TEXT NOT NULL)');
        $this->pdo->exec("INSERT INTO courses (id, name) VALUES (1, 'BSIT'), (2, 'BSED')");
        $this->pdo->exec("INSERT INTO users (id, barcode, role) VALUES (1, 'ADMIN001', 'admin'), (2, '2024001', 'student')");
    }

    protected function tearDown(): void
    {
        $files = glob($this->tempDir . DIRECTORY_SEPARATOR . '*');
        if (is_array($files)) {
            foreach ($files as $file) {
                if (is_file($file)) {
                    unlink($file);
                }
            }
        }
        if (is_dir($this->tempDir)) {
            rmdir($this->tempDir);
        }

        parent::tearDown();
    }

    public function testCreateDownloadModifyRestoreAndVerifyRoundTrip(): void
    {
        $service = new BackupService(new PdoDatabaseBackupAdapter($this->pdo, $this->tempDir));

        $record = $service->create(1);
        self::assertSame(2, $record->rowCounts['courses']);
        self::assertSame(2, $record->rowCounts['users']);
        self::assertMatchesRegularExpression('/\A[a-f0-9]{64}\z/', $record->checksum);

        $listed = $service->list();
        self::assertCount(1, $listed);
        self::assertSame($record->id, $listed[0]->id);

        $download = $service->download($record->id);
        self::assertSame($record->checksum, $download['checksum']);
        self::assertStringContainsString('scan2borrow-backup', $download['content']);

        // Mutate database after snapshot.
        $this->pdo->exec("DELETE FROM courses WHERE id = 2");
        $this->pdo->exec("INSERT INTO users (id, barcode, role) VALUES (3, 'TEMP999', 'student')");

        $result = $service->restoreById($record->id);
        self::assertTrue($result['verified']);
        self::assertSame(2, $result['restored_tables']);
        self::assertSame(4, $result['restored_rows']);
        self::assertSame($record->checksum, $result['checksum']);

        $coursesQuery = $this->pdo->query('SELECT COUNT(*) FROM courses');
        self::assertNotFalse($coursesQuery);
        $usersQuery = $this->pdo->query('SELECT COUNT(*) FROM users');
        self::assertNotFalse($usersQuery);
        self::assertSame(2, (int) $coursesQuery->fetchColumn());
        self::assertSame(2, (int) $usersQuery->fetchColumn());
    }

    public function testRejectsTamperedChecksumWithoutMutatingDatabase(): void
    {
        $service = new BackupService(new PdoDatabaseBackupAdapter($this->pdo, $this->tempDir));
        $record = $service->create(1);
        $raw = $service->download($record->id)['content'];
        /** @var array<string, mixed> $decoded */
        $decoded = json_decode($raw, true, 512, JSON_THROW_ON_ERROR);
        $decoded['tables'] = ['courses' => [['id' => 99, 'name' => 'TAMPERED']]];
        $tampered = json_encode($decoded, JSON_THROW_ON_ERROR);

        $this->expectException(InvalidArgumentException::class);
        $this->expectExceptionMessage('checksum mismatch');
        $service->restoreFromJson($tampered);
    }

    public function testRejectsDisallowedTableNames(): void
    {
        $tables = ['evil_table' => [['id' => 1]]];
        $payload = json_encode([
            'format' => BackupManifest::FORMAT,
            'version' => BackupManifest::VERSION,
            'checksum' => BackupManifest::checksum($tables),
            'tables' => $tables,
        ], JSON_THROW_ON_ERROR);

        $service = new BackupService(new PdoDatabaseBackupAdapter($this->pdo, $this->tempDir));
        $this->expectException(InvalidArgumentException::class);
        $this->expectExceptionMessage('disallowed table');
        $service->restoreFromJson($payload);
    }

    public function testRejectsInvalidBackupIdentifier(): void
    {
        $service = new BackupService(new PdoDatabaseBackupAdapter($this->pdo, $this->tempDir));
        $this->expectException(InvalidArgumentException::class);
        $service->download('../secret');
    }
}
