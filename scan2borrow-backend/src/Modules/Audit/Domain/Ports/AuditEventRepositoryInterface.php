<?php

declare(strict_types=1);

namespace App\Modules\Audit\Domain\Ports;

use App\Modules\Audit\Application\DTO\CopyHistoryResult;
use App\Modules\Audit\Domain\AuditEvent;


interface AuditEventRepositoryInterface
{
    public function record(AuditEvent $event): void;

    public function findCopyHistory(string $barcode): ?CopyHistoryResult;
}
