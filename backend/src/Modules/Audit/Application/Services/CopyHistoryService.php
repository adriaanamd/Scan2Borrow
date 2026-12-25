<?php

declare(strict_types=1);

namespace App\Modules\Audit\Application\Services;

use App\Modules\Audit\Application\DTO\CopyHistoryResult;
use App\Modules\Audit\Domain\Ports\AuditEventRepositoryInterface;
use InvalidArgumentException;


final readonly class CopyHistoryService
{
    public function __construct(private AuditEventRepositoryInterface $repository)
    {
    }

    public function findByBarcode(string $barcode): ?CopyHistoryResult
    {
        $barcode = trim($barcode);
        if ($barcode === '' || mb_strlen($barcode) > 50) {
            throw new InvalidArgumentException('A valid copy barcode is required.');
        }

        return $this->repository->findCopyHistory($barcode);
    }
}
