<?php

declare(strict_types=1);

namespace App\Modules\Guests\Application\Services;

use App\Modules\Circulation\Application\DTO\GuestReturnVerificationRequest;
use App\Modules\Guests\Application\DTO\GuestBorrowRequest;
use App\Modules\Guests\Application\DTO\GuestBorrowingResult;
use App\Modules\Guests\Domain\GuestBorrowingStatus;
use App\Modules\Guests\Domain\Ports\GuestBorrowingRepositoryInterface;
use App\Modules\Guests\Domain\Ports\VisitorNotificationRepositoryInterface;
use App\Modules\Guests\Domain\VisitorAccount;
use App\Modules\Notifications\Application\DTO\BorrowerContactNotification;
use App\Modules\Notifications\Application\Ports\ContactNotificationOutboxInterface;
use App\Shared\Application\Ports\TransactionManagerInterface;



final class GuestBorrowingService
{
    public function __construct(
        private readonly GuestBorrowingRepositoryInterface $borrowings,
        private readonly VisitorNotificationRepositoryInterface $notifications,
        private readonly int $maximumActiveLoans,
        private readonly TransactionManagerInterface $transactions,
        private readonly ?ContactNotificationOutboxInterface $contactNotifications = null,
    ) {
    }

    public function submitRequest(VisitorAccount $visitor, GuestBorrowRequest $request): GuestBorrowingResult
    {
        if ($request->governmentIdBarcode() === '' || !hash_equals($visitor->governmentIdBarcode(), $request->governmentIdBarcode())) {
            return GuestBorrowingResult::failure('Scan the same government-issued ID barcode used during registration.');
        }

        if ($request->verificationPhoto() === '') {
            return GuestBorrowingResult::failure('Capture a clear live verification photo before submitting.');
        }

        if (!$visitor->isEligibleForBorrowing()) {
            return GuestBorrowingResult::failure('Your registration is not eligible for borrowing.');
        }

        /** @var array{result: GuestBorrowingResult, queued_delivery_ids: list<int>} $outcome */
        $outcome = $this->transactions->transactional(function () use ($visitor, $request): array {
            $this->borrowings->lockForBorrowing($visitor->id(), $request->bookId());

            if (!$this->borrowings->isBookAvailable($request->bookId())) {
                return [
                    'result' => GuestBorrowingResult::failure('This book is no longer available.'),
                    'queued_delivery_ids' => [],
                ];
            }

            if ($this->borrowings->activeCount($visitor->id()) >= $this->maximumActiveLoans) {
                return [
                    'result' => GuestBorrowingResult::failure('You have reached the borrowing limit.'),
                    'queued_delivery_ids' => [],
                ];
            }

            $created = $this->borrowings->createPending($request, $visitor->id());
            $borrowingId = $created['id'];
            $this->notifications->notifyVisitor($visitor->id(), 'Borrow request submitted', 'Your request is now pending staff approval.');
            $this->notifications->notifyStaff($borrowingId, 'Guest requested to borrow a book.');
            $queuedDeliveryIds = $this->contactNotifications?->enqueue(new BorrowerContactNotification(
                'visitor',
                $visitor->id(),
                'borrow_requested',
                (string) $borrowingId,
                [['title' => $created['title'], 'quantity' => 1]],
                $created['due_date'],
            )) ?? [];

            return [
                'result' => GuestBorrowingResult::success($borrowingId, GuestBorrowingStatus::PENDING),
                'queued_delivery_ids' => $queuedDeliveryIds,
            ];
        });

        if ($outcome['queued_delivery_ids'] !== []) {
            try {
                $this->contactNotifications?->deliverQueued($outcome['queued_delivery_ids']);
            } catch (\Throwable) {
                // Outbox rows are durably committed and will be retried by the recovery worker.
            }
        }

        return $outcome['result'];
    }

    public function submitReturnVerification(VisitorAccount $visitor, GuestReturnVerificationRequest $request): GuestBorrowingResult
    {
        if ($request->returnPhoto() === '') {
            return GuestBorrowingResult::failure('Capture a live photo while holding the returned book.');
        }

        return $this->transactions->transactional(function () use ($visitor, $request): GuestBorrowingResult {
            $borrowingId = $this->borrowings->findReleasedByBarcode($visitor->id(), $request->bookBarcode());
            if ($borrowingId === null) {
                return GuestBorrowingResult::failure('No active guest loan was found for that barcode.');
            }

            if (!$this->borrowings->markReturnVerification($borrowingId, $request->returnPhoto())) {
                return GuestBorrowingResult::failure('No active guest loan was found for that barcode.');
            }

            return GuestBorrowingResult::success(
                $borrowingId,
                GuestBorrowingStatus::RETURN_VERIFICATION_PENDING,
                'Return verification submitted. Please hand the book to the librarian; staff must verify and approve it before it is marked returned.',
            );
        });
    }
}
