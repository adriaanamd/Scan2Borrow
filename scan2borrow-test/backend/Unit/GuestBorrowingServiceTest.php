<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Modules\Guests\Application\DTO\GuestBorrowRequest;
use App\Modules\Circulation\Application\DTO\GuestReturnVerificationRequest;
use App\Modules\Notifications\Application\DTO\BorrowerContactNotification;
use App\Modules\Notifications\Application\Ports\ContactNotificationOutboxInterface;
use App\Modules\Guests\Application\Services\GuestBorrowingService;
use App\Modules\Guests\Domain\GuestBorrowingStatus;
use App\Modules\Guests\Domain\VisitorAccount;
use App\Modules\Guests\Domain\Ports\GuestBorrowingRepositoryInterface;
use App\Modules\Guests\Domain\Ports\VisitorNotificationRepositoryInterface;
use App\Shared\Application\Ports\TransactionManagerInterface;
use PHPUnit\Framework\MockObject\MockObject;
use PHPUnit\Framework\TestCase;

final class GuestBorrowingServiceTest extends TestCase
{
    private VisitorAccount $visitor;

    /** @var GuestBorrowingRepositoryInterface&MockObject */
    private GuestBorrowingRepositoryInterface $borrowings;

    /** @var VisitorNotificationRepositoryInterface&MockObject */
    private VisitorNotificationRepositoryInterface $notifications;

    /** @var ContactNotificationOutboxInterface&MockObject */
    private ContactNotificationOutboxInterface $contactNotifications;

    private TransactionManagerInterface $transactions;

    protected function setUp(): void
    {
        $this->visitor = new VisitorAccount(7, 'GOV-777', 'Active', 'Visitor One');
        $this->borrowings = $this->createMock(GuestBorrowingRepositoryInterface::class);
        $this->notifications = $this->createMock(VisitorNotificationRepositoryInterface::class);
        $this->contactNotifications = $this->createMock(ContactNotificationOutboxInterface::class);
        $this->transactions = new class () implements TransactionManagerInterface {
            public function transactional(callable $operation): mixed
            {
                return $operation();
            }
        };
    }

    public function testRequestRequiresMatchingGovernmentIdAndVerificationPhoto(): void
    {
        $service = new GuestBorrowingService($this->borrowings, $this->notifications, 3, $this->transactions);

        $missingId = $service->submitRequest($this->visitor, new GuestBorrowRequest(12, '', 'photo-data'));
        self::assertFalse($missingId->isSuccessful());
        self::assertSame('Scan the same government-issued ID barcode used during registration.', $missingId->message());

        $missingPhoto = $service->submitRequest($this->visitor, new GuestBorrowRequest(12, 'GOV-777', ''));
        self::assertFalse($missingPhoto->isSuccessful());
        self::assertSame('Capture a clear live verification photo before submitting.', $missingPhoto->message());
    }

    public function testRequestPreservesEligibilityAvailabilityLimitAndPendingStatus(): void
    {
        $events = new \ArrayObject();
        $transactions = new class ($events) implements TransactionManagerInterface {
            /** @param \ArrayObject<int, string> $events */
            public function __construct(private readonly \ArrayObject $events) {}

            public function transactional(callable $operation): mixed
            {
                $this->events->append('tx:begin');
                $result = $operation();
                $this->events->append('tx:commit');

                return $result;
            }
        };

        $this->borrowings->expects(self::once())->method('lockForBorrowing')->with(7, 12)
            ->willReturnCallback(static function () use ($events): void {
                $events->append('lock');
            });
        $this->borrowings->expects(self::once())->method('isBookAvailable')->with(12)
            ->willReturnCallback(static function () use ($events): bool {
                $events->append('available');

                return true;
            });
        $this->borrowings->expects(self::once())->method('activeCount')->with(7)
            ->willReturnCallback(static function () use ($events): int {
                $events->append('activeCount');

                return 0;
            });
        $this->borrowings->expects(self::once())->method('createPending')->with(
            self::callback(static fn (GuestBorrowRequest $request): bool => $request->bookId() === 12 && $request->governmentIdBarcode() === 'GOV-777' && $request->verificationPhoto() === 'photo-data'),
            7,
        )->willReturnCallback(static function () use ($events): array {
            $events->append('createPending');

            return ['id' => 41, 'title' => 'Clean Code', 'due_date' => '2026-09-04'];
        });
        $this->notifications->expects(self::once())->method('notifyVisitor')->with(7, 'Borrow request submitted', self::stringContains('pending staff approval'))
            ->willReturnCallback(static function () use ($events): void {
                $events->append('notifyVisitor');
            });
        $this->notifications->expects(self::once())->method('notifyStaff')->with(41, self::stringContains('requested to borrow'))
            ->willReturnCallback(static function () use ($events): void {
                $events->append('notifyStaff');
            });
        $this->contactNotifications->expects(self::once())
            ->method('enqueue')
            ->with(self::callback(static fn (BorrowerContactNotification $event): bool =>
                $event->recipientType === 'visitor'
                && $event->recipientId === 7
                && $event->eventType === 'borrow_requested'
                && $event->borrowingReference === '41'
                && $event->titles === [['title' => 'Clean Code', 'quantity' => 1]]
                && $event->dueDate === '2026-09-04'
            ))
            ->willReturnCallback(static function () use ($events): array {
                $events->append('enqueue');

                return [101, 102];
            });
        $this->contactNotifications->expects(self::once())
            ->method('deliverQueued')
            ->with([101, 102])
            ->willReturnCallback(static function () use ($events): int {
                $events->append('deliverQueued');

                return 2;
            });

        $service = new GuestBorrowingService($this->borrowings, $this->notifications, 3, $transactions, $this->contactNotifications);
        $result = $service->submitRequest($this->visitor, new GuestBorrowRequest(12, 'GOV-777', 'photo-data'));

        self::assertTrue($result->isSuccessful());
        self::assertSame(41, $result->borrowingId());
        self::assertSame(GuestBorrowingStatus::PENDING, $result->status());
        self::assertSame(
            ['tx:begin', 'lock', 'available', 'activeCount', 'createPending', 'notifyVisitor', 'notifyStaff', 'enqueue', 'tx:commit', 'deliverQueued'],
            $events->getArrayCopy(),
        );
    }

    public function testPostCommitDeliveryFailureDoesNotFailCommittedBorrowing(): void
    {
        $this->borrowings->expects(self::once())->method('lockForBorrowing')->with(7, 12);
        $this->borrowings->method('isBookAvailable')->willReturn(true);
        $this->borrowings->method('activeCount')->willReturn(0);
        $this->borrowings->method('createPending')->willReturn(['id' => 55, 'title' => 'Clean Code', 'due_date' => '2026-09-04']);
        $this->contactNotifications->method('enqueue')->willReturn([201]);
        $this->contactNotifications->method('deliverQueued')->willThrowException(new \RuntimeException('SMTP down'));

        $service = new GuestBorrowingService($this->borrowings, $this->notifications, 3, $this->transactions, $this->contactNotifications);
        $result = $service->submitRequest($this->visitor, new GuestBorrowRequest(12, 'GOV-777', 'photo-data'));

        self::assertTrue($result->isSuccessful());
        self::assertSame(55, $result->borrowingId());
        self::assertSame(GuestBorrowingStatus::PENDING, $result->status());
    }

    public function testRequestRejectsIneligibleVisitorUnavailableBookAndFullLimit(): void
    {
        $service = new GuestBorrowingService($this->borrowings, $this->notifications, 3, $this->transactions);
        $suspended = new VisitorAccount(7, 'GOV-777', 'Suspended', 'Visitor One');

        $ineligible = $service->submitRequest($suspended, new GuestBorrowRequest(12, 'GOV-777', 'photo-data'));
        self::assertSame('Your registration is not eligible for borrowing.', $ineligible->message());

        $this->borrowings->method('activeCount')->willReturn(0);
        $this->borrowings->method('isBookAvailable')->willReturn(false);
        $unavailable = $service->submitRequest($this->visitor, new GuestBorrowRequest(12, 'GOV-777', 'photo-data'));
        self::assertSame('This book is no longer available.', $unavailable->message());

        $fullBorrowings = $this->createMock(GuestBorrowingRepositoryInterface::class);
        $fullBorrowings->method('isBookAvailable')->willReturn(true);
        $fullBorrowings->method('activeCount')->willReturn(3);
        $full = (new GuestBorrowingService($fullBorrowings, $this->notifications, 3, $this->transactions))->submitRequest($this->visitor, new GuestBorrowRequest(12, 'GOV-777', 'photo-data'));
        self::assertSame('You have reached the borrowing limit.', $full->message());
    }

    public function testReturnVerificationRequiresEvidenceAndReleasedOwnedLoan(): void
    {
        $events = new \ArrayObject();
        $transactions = new class ($events) implements TransactionManagerInterface {
            /** @param \ArrayObject<int, string> $events */
            public function __construct(private readonly \ArrayObject $events) {}

            public function transactional(callable $operation): mixed
            {
                $this->events->append('tx:begin');
                $result = $operation();
                $this->events->append('tx:commit');

                return $result;
            }
        };

        $this->borrowings->expects(self::once())->method('findReleasedByBarcode')->with(7, 'BK-12')
            ->willReturnCallback(static function () use ($events): int {
                $events->append('find');

                return 99;
            });
        $this->borrowings->expects(self::once())->method('markReturnVerification')->with(99, 'return-photo')
            ->willReturnCallback(static function () use ($events): bool {
                $events->append('mark');

                return true;
            });

        $service = new GuestBorrowingService($this->borrowings, $this->notifications, 3, $transactions);
        $missingPhoto = $service->submitReturnVerification($this->visitor, new GuestReturnVerificationRequest('BK-12', ''));
        self::assertSame('Capture a live photo while holding the returned book.', $missingPhoto->message());

        $result = $service->submitReturnVerification($this->visitor, new GuestReturnVerificationRequest('BK-12', 'return-photo'));
        self::assertTrue($result->isSuccessful());
        self::assertSame(GuestBorrowingStatus::RETURN_VERIFICATION_PENDING, $result->status());
        self::assertSame('Return verification submitted. Please hand the book to the librarian; staff must verify and approve it before it is marked returned.', $result->message());
        self::assertSame(['tx:begin', 'find', 'mark', 'tx:commit'], $events->getArrayCopy());
    }

    public function testReturnVerificationRejectsStaleStatusTransition(): void
    {
        $this->borrowings->expects(self::once())->method('findReleasedByBarcode')->with(7, 'BK-12')->willReturn(99);
        $this->borrowings->expects(self::once())->method('markReturnVerification')->with(99, 'return-photo')->willReturn(false);
        $service = new GuestBorrowingService($this->borrowings, $this->notifications, 3, $this->transactions);

        $result = $service->submitReturnVerification($this->visitor, new GuestReturnVerificationRequest('BK-12', 'return-photo'));

        self::assertFalse($result->isSuccessful());
        self::assertSame('No active guest loan was found for that barcode.', $result->message());
    }

    public function testReturnVerificationRejectsUnknownOwnedLoan(): void
    {
        $this->borrowings->method('findReleasedByBarcode')->willReturn(null);
        $service = new GuestBorrowingService($this->borrowings, $this->notifications, 3, $this->transactions);

        $result = $service->submitReturnVerification($this->visitor, new GuestReturnVerificationRequest('BK-404', 'return-photo'));

        self::assertFalse($result->isSuccessful());
        self::assertSame('No active guest loan was found for that barcode.', $result->message());
    }
}
