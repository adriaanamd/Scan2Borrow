<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Modules\Backup\Application\Services\BackupService;
use App\Modules\Backup\Domain\BackupRecord;
use App\Modules\Backup\Domain\Ports\BackupRepositoryInterface;
use App\Modules\Backup\Presentation\Controllers\BackupController;
use App\Modules\Identity\Application\Services\CsrfService;
use App\Modules\Identity\Application\Services\SessionService;
use App\Modules\Identity\Domain\Ports\SessionStoreInterface;
use App\Modules\Identity\Domain\Principal;
use App\Modules\Identity\Domain\Role;
use App\Modules\Identity\Domain\StaffAccessPolicy;
use App\Modules\Identity\Domain\StaffAccessProfile;
use App\Shared\Presentation\Requests\ServerRequest;
use PHPUnit\Framework\TestCase;

final class BackupControllerTest extends TestCase
{
    private BackupControllerSessionStore $store;

    private SessionService $sessions;

    private CsrfService $csrf;

    private BackupController $controller;

    protected function setUp(): void
    {
        parent::setUp();

        $this->store = new BackupControllerSessionStore();
        $this->sessions = new SessionService($this->store);
        $this->csrf = new CsrfService($this->store);
        $repository = new InMemoryBackupRepository();
        $this->controller = new BackupController(
            $this->sessions,
            $this->csrf,
            new BackupService($repository),
            new StaffAccessPolicy(),
        );
    }

    protected function tearDown(): void
    {
        unset($_SERVER['REQUEST_METHOD'], $_SERVER['REQUEST_URI'], $_POST);
        parent::tearDown();
    }

    public function testLibraryAideAndStudentCannotAccessBackupEndpoints(): void
    {
        foreach ([
            new Principal(10, Role::STUDENT),
            new Principal(11, Role::ADMIN, StaffAccessProfile::LIBRARY_AIDE),
        ] as $principal) {
            $this->sessions->login($principal);

            self::assertSame(401, $this->controller->index($this->request('GET', '/api/admin/backups'))->statusCode());
            self::assertSame(401, $this->controller->store($this->request('POST', '/api/admin/backups'))->statusCode());
            self::assertSame(401, $this->controller->download($this->request('GET', '/api/admin/backups/download?id=backup-20261227-000000-abcd1234'))->statusCode());
            self::assertSame(401, $this->controller->restore($this->request('POST', '/api/admin/backups/restore'))->statusCode());
        }
    }

    public function testSystemAdminCanCreateListDownloadAndRestoreBackupWithCsrf(): void
    {
        $this->sessions->login(new Principal(1, Role::ADMIN, StaffAccessProfile::SYSTEM_ADMIN));
        $token = $this->csrf->token();

        // Missing CSRF is rejected.
        self::assertSame(419, $this->controller->store($this->request('POST', '/api/admin/backups'))->statusCode());

        $createResponse = $this->controller->store($this->request('POST', '/api/admin/backups', ['csrf' => $token]));
        self::assertSame(201, $createResponse->statusCode());
        /** @var array{data: array{backup: array{id: string}}} $created */
        $created = json_decode($createResponse->toString(), true, 512, JSON_THROW_ON_ERROR);
        $backupId = $created['data']['backup']['id'];

        $listResponse = $this->controller->index($this->request('GET', '/api/admin/backups'));
        self::assertSame(200, $listResponse->statusCode());
        self::assertStringContainsString($backupId, $listResponse->toString());

        $downloadResponse = $this->controller->download($this->request('GET', '/api/admin/backups/download?id=' . $backupId));
        self::assertSame(200, $downloadResponse->statusCode());
        self::assertStringContainsString('attachment;', $downloadResponse->headers()['Content-Disposition']);

        $restoreResponse = $this->controller->restore($this->request('POST', '/api/admin/backups/restore', [
            'csrf' => $token,
            'id' => $backupId,
        ]));
        self::assertSame(200, $restoreResponse->statusCode());
        /** @var array{data: array{verified: bool}} $restored */
        $restored = json_decode($restoreResponse->toString(), true, 512, JSON_THROW_ON_ERROR);
        self::assertTrue($restored['data']['verified']);
    }

    /** @param array<string, mixed> $post */
    private function request(string $method, string $uri, array $post = []): ServerRequest
    {
        $_SERVER['REQUEST_METHOD'] = $method;
        $_SERVER['REQUEST_URI'] = $uri;
        $_POST = $post;

        return ServerRequest::fromGlobals();
    }
}

final class BackupControllerSessionStore implements SessionStoreInterface
{
    /** @var array<string, mixed> */
    private array $data = [];

    public function start(): void {}

    public function id(): string
    {
        return 'backup-test-session';
    }

    public function get(string $key): mixed
    {
        return $this->data[$key] ?? null;
    }

    public function set(string $key, mixed $value): void
    {
        $this->data[$key] = $value;
    }

    public function remove(string $key): void
    {
        unset($this->data[$key]);
    }

    public function regenerate(): void {}
}

final class InMemoryBackupRepository implements BackupRepositoryInterface
{
    /** @var array<string, BackupRecord> */
    private array $records = [];

    public function createBackup(int $actorId): BackupRecord
    {
        $checksum = str_repeat('a', 64);
        $record = new BackupRecord(
            id: 'backup-20261227-120000-abcd1234',
            filename: 'backup-20261227-120000-abcd1234.json',
            createdAt: '2026-12-27T12:00:00Z',
            createdBy: $actorId,
            sizeBytes: 256,
            checksum: $checksum,
            rowCounts: ['users' => 2, 'courses' => 2],
        );
        $this->records[$record->id] = $record;

        return $record;
    }

    public function listBackups(): array
    {
        return array_values($this->records);
    }

    public function readBackupJson(string $id): ?string
    {
        if (!isset($this->records[$id])) {
            return null;
        }

        return json_encode([
            'format' => 'scan2borrow-backup',
            'version' => 1,
            'checksum' => $this->records[$id]->checksum,
            'tables' => ['users' => [], 'courses' => []],
        ], JSON_THROW_ON_ERROR);
    }

    public function restoreFromJson(string $rawJson): array
    {
        return [
            'restored_tables' => 2,
            'restored_rows' => 4,
            'row_counts' => ['users' => 2, 'courses' => 2],
            'checksum' => str_repeat('a', 64),
            'verified' => true,
        ];
    }
}
