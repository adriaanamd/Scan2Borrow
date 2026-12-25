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
use App\Modules\Notifications\Application\Ports\BorrowerContactNotificationInterface;



final class GuestBorrowingService
{
    public function __construct(
        private readonly GuestBorrowingRepositoryInterface $borrowings,
        private readonly VisitorNotificationRepositoryInterface $notifications,
        private readonly int $maximumActiveLoans,
        private readonly ?BorrowerContactNotificationInterface $contactNotifications = null,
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

        if (!$this->borrowings->isBookAvailable($request->bookId())) {
            return GuestBorrowingResult::failure('This book is no longer available.');
        }

        if ($this->borrowings->activeCount($visitor->id()) >= $this->maximumActiveLoans) {
            return GuestBorrowingResult::failure('You have reached the borrowing limit.');
        }

        $created = $this->borrowings->createPending($request, $visitor->id());
        $borrowingId = $created['id'];
        $this->notifications->notifyVisitor($visitor->id(), 'Borrow request submitted', 'Your request is now pending staff approval.');
        $this->notifications->notifyStaff($borrowingId, 'Guest requested to borrow a book.');
        $this->contactNotifications?->dispatch(new BorrowerContactNotification(
            'visitor',
            $visitor->id(),
            'borrow_requested',
            (string) $borrowingId,
            [['title' => $created['title'], 'quantity' => 1]],
            $created['due_date'],
        ));

        return GuestBorrowingResult::success($borrowingId, GuestBorrowingStatus::PENDING);
    }

    public function submitReturnVerification(VisitorAccount $visitor, GuestReturnVerificationRequest $request): GuestBorrowingResult
    {
        if ($request->returnPhoto() === '') {
            return GuestBorrowingResult::failure('Capture a live photo while holding the returned book.');
        }

        $borrowingId = $this->borrowings->findReleasedByBarcode($visitor->id(), $request->bookBarcode());
        if ($borrowingId === null) {
            return GuestBorrowingResult::failure('No active guest loan was found for that barcode.');
        }

        $this->borrowings->markReturnVerification($borrowingId, $request->returnPhoto());

        return GuestBorrowingResult::success(
            $borrowingId,
            GuestBorrowingStatus::RETURN_VERIFICATION_PENDING,
            'Return verification submitted. Please hand the book to the librarian; staff must verify and approve it before it is marked returned.',
        );
    }
}
