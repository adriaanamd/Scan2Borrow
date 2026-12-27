<?php

declare(strict_types=1);

namespace App\Modules\Backup\Presentation\Responses;

use App\Shared\Presentation\Responses\ResponseInterface;

final readonly class FileDownloadResponse implements ResponseInterface
{
    public function __construct(
        private string $filename,
        private string $content,
        private string $contentType = 'application/json; charset=utf-8',
        private string $checksum = '',
    ) {
    }

    public function statusCode(): int
    {
        return 200;
    }

    /** @return array<string, string> */
    public function headers(): array
    {
        $safeFilename = preg_replace('/[^a-zA-Z0-9._-]/', '_', $this->filename) ?? 'backup.json';
        $headers = [
            'Content-Type' => $this->contentType,
            'Content-Disposition' => 'attachment; filename="' . $safeFilename . '"',
            'X-Content-Type-Options' => 'nosniff',
        ];
        if ($this->checksum !== '') {
            $headers['X-Backup-Checksum'] = $this->checksum;
        }

        return $headers;
    }

    public function toString(): string
    {
        return $this->content;
    }
}
