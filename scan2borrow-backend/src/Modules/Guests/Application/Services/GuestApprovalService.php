<?php

declare(strict_types=1);

namespace App\Modules\Guests\Application\Services;

use App\Modules\Guests\Application\DTO\GuestReviewResult;
use App\Modules\Guests\Domain\Ports\GuestApprovalRepositoryInterface;
use App\Modules\Guests\Domain\Ports\VisitorNotificationRepositoryInterface;
use App\Modules\Notifications\Application\DTO\BorrowerContactNotification;
use App\Modules\Notifications\Application\Ports\BorrowerContactNotificationInterface;



final class GuestApprovalService
{
    public function __construct(
        private readonly GuestApprovalRepositoryInterface $requests,
        private readonly VisitorNotificationRepositoryInterface $notifications,
        private readonly ?BorrowerContactNotificationInterface $contactNotifications = null,
    ) {
    }

    public function approve(int $requestId, string $notes): GuestReviewResult
    {
        $request = $this->requests->findPending($requestId);
        if ($request === null) {
            return GuestReviewResult::failure('Request not found.');
        }

        $this->requests->approve($requestId, $notes);
        $title = $request['title'];
        $this->notifications->notifyVisitor(
            $request['visitor_id'],
            'Borrow request approved',
            sprintf('"%s" has been approved and released.', $title),
        );
        $this->contactNotifications?->dispatch(new BorrowerContactNotification(
            'visitor',
            $request['visitor_id'],
            'borrow_approved',
            (string) $request['id'],
            [['title' => $title, 'quantity' => 1]],
            is_string($request['due_date'] ?? null) ? $request['due_date'] : null,
        ));

        return GuestReviewResult::success('Released', "Approved \u{2014} the guest can now view and print their receipt.");
    }

    public function reject(int $requestId, string $reason): GuestReviewResult
    {
        if (trim($reason) === '') {
            return GuestReviewResult::failure('A reason is required to reject a request.');
        }

        $request = $this->requests->findPending($requestId);
        if ($request === null) {
            return GuestReviewResult::failure('Request not found.');
        }

        $this->requests->reject($requestId, $reason);
        $this->notifications->notifyVisitor(
            $request['visitor_id'],
            'Borrow request rejected',
            sprintf('Your request for "%s" was rejected. Reason: %s', $request['title'], $reason),
        );

        return GuestReviewResult::success('Rejected', 'Request rejected.');
    }
}
