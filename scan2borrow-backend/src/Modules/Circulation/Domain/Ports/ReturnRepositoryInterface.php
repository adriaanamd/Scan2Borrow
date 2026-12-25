<?php

declare(strict_types=1);

namespace App\Modules\Circulation\Domain\Ports;

use App\Modules\Circulation\Domain\LoanRecord;


interface ReturnRepositoryInterface
{
    /**
     * @return list<LoanRecord>
     */
    public function activeByTransaction(int $userId, string $transactionCode): array;

    /**
     * @return array<string, mixed>|null
     */
    public function findBookByBarcode(string $barcode): ?array;

    public function activeByBook(int $userId, int $bookId): ?LoanRecord;

    public function titleIdForBook(int $bookId): ?int;

    public function requestReturn(int $loanId): bool;
}
