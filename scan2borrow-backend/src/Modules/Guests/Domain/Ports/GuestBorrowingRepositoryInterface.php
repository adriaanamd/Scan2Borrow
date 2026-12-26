<?php

declare(strict_types=1);

namespace App\Modules\Guests\Domain\Ports;

use App\Modules\Guests\Application\DTO\GuestBorrowRequest;


interface GuestBorrowingRepositoryInterface
{
    public function lockForBorrowing(int $visitorId, int $bookId): void;

    public function isBookAvailable(int $bookId): bool;

    public function activeCount(int $visitorId): int;

    /** @return array{id: int, title: string, due_date: string} */
    public function createPending(GuestBorrowRequest $request, int $visitorId): array;

    public function findReleasedByBarcode(int $visitorId, string $bookBarcode): ?int;

    public function markReturnVerification(int $borrowingId, string $photo): bool;
}
