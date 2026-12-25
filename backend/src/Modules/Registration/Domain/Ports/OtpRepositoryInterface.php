<?php

declare(strict_types=1);

namespace App\Modules\Registration\Domain\Ports;

use App\Modules\Registration\Domain\OtpRecord;
use DateTimeImmutable;


interface OtpRepositoryInterface
{
    public function deleteExpired(DateTimeImmutable $now, string $barcode): void;

    public function create(OtpRecord $record): void;

    public function latestUnused(string $barcode): ?OtpRecord;

    public function markUsed(int $id, DateTimeImmutable $now): bool;

    public function updateCode(int $id, string $code, DateTimeImmutable $expiresAt): void;
}
