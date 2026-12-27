<?php

declare(strict_types=1);

namespace App\Modules\Backup\Presentation\Controllers;

use App\Modules\Backup\Application\Services\BackupService;
use App\Modules\Backup\Domain\BackupRecord;
use App\Modules\Identity\Application\Services\CsrfService;
use App\Modules\Identity\Application\Services\SessionService;
use App\Modules\Identity\Domain\StaffAccessPolicy;
use App\Shared\Presentation\Requests\ServerRequest;
use App\Shared\Presentation\Responses\JsonResponse;
use App\Shared\Presentation\Responses\ResponseInterface;
use App\Modules\Backup\Presentation\Responses\FileDownloadResponse;
use InvalidArgumentException;
use RuntimeException;

final readonly class BackupController
{
    public function __construct(
        private SessionService $sessions,
        private CsrfService $csrf,
        private BackupService $backups,
        private ?StaffAccessPolicy $access = null,
    ) {
    }

    public function index(ServerRequest $request): JsonResponse
    {
        if (!$this->isSystemAdmin()) {
            return $this->unauthorized();
        }

        $rows = array_map(
            static fn (BackupRecord $record): array => $record->toArray(),
            $this->backups->list(),
        );

        return new JsonResponse(200, ['ok' => true, 'data' => ['backups' => $rows]]);
    }

    public function store(ServerRequest $request): JsonResponse
    {
        if (!$this->isSystemAdmin()) {
            return $this->unauthorized();
        }

        $csrfError = $this->validateCsrf($request);
        if ($csrfError !== null) {
            return $csrfError;
        }

        $identity = $this->sessions->current();
        $actorId = $identity !== null ? $identity->userId() : 0;

        try {
            $record = $this->backups->create($actorId);
        } catch (RuntimeException $exception) {
            return new JsonResponse(500, ['ok' => false, 'errors' => [$exception->getMessage()]]);
        }

        return new JsonResponse(201, [
            'ok' => true,
            'message' => 'Backup created successfully.',
            'data' => ['backup' => $record->toArray()],
        ]);
    }

    public function download(ServerRequest $request): ResponseInterface
    {
        if (!$this->isSystemAdmin()) {
            return $this->unauthorized();
        }

        $id = $this->queryString($request, 'id');
        try {
            $file = $this->backups->download($id);
        } catch (InvalidArgumentException $exception) {
            return new JsonResponse(422, ['ok' => false, 'errors' => [$exception->getMessage()]]);
        } catch (RuntimeException $exception) {
            return new JsonResponse(404, ['ok' => false, 'errors' => [$exception->getMessage()]]);
        }

        return new FileDownloadResponse(
            filename: $file['filename'],
            content: $file['content'],
            checksum: $file['checksum'],
        );
    }

    public function restore(ServerRequest $request): JsonResponse
    {
        if (!$this->isSystemAdmin()) {
            return $this->unauthorized();
        }

        $csrfError = $this->validateCsrf($request);
        if ($csrfError !== null) {
            return $csrfError;
        }

        $id = $this->bodyString($request, 'id');
        $rawJson = $this->bodyString($request, 'backup_json');

        try {
            $result = $id !== ''
                ? $this->backups->restoreById($id)
                : $this->backups->restoreFromJson($rawJson);
        } catch (InvalidArgumentException $exception) {
            return new JsonResponse(422, ['ok' => false, 'errors' => [$exception->getMessage()]]);
        } catch (RuntimeException $exception) {
            return new JsonResponse(404, ['ok' => false, 'errors' => [$exception->getMessage()]]);
        }

        return new JsonResponse(200, [
            'ok' => true,
            'message' => $result['verified']
                ? 'Backup restored and verified successfully.'
                : 'Backup restored, but verification detected a row-count mismatch.',
            'data' => $result,
        ]);
    }

    private function validateCsrf(ServerRequest $request): ?JsonResponse
    {
        try {
            $this->csrf->assertValid($this->bodyString($request, 'csrf'));
        } catch (InvalidArgumentException $exception) {
            return new JsonResponse(419, ['ok' => false, 'errors' => [$exception->getMessage()]]);
        }

        return null;
    }

    private function isSystemAdmin(): bool
    {
        return ($this->access ?? new StaffAccessPolicy())->isSystemAdmin($this->sessions->current());
    }

    private function unauthorized(): JsonResponse
    {
        return new JsonResponse(401, ['ok' => false, 'errors' => ['System administrator authentication required.']]);
    }

    private function queryString(ServerRequest $request, string $key): string
    {
        $value = $request->query()[$key] ?? '';

        return is_string($value) ? trim($value) : '';
    }

    private function bodyString(ServerRequest $request, string $key): string
    {
        $value = $request->body()[$key] ?? '';

        return is_string($value) ? trim($value) : '';
    }
}
