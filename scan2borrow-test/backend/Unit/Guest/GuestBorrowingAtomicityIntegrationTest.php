<?php

declare(strict_types=1);

namespace Tests\Unit\Guest;

use App\Modules\Guests\Application\DTO\GuestBorrowRequest;
use App\Modules\Guests\Application\Services\GuestBorrowingService;
use App\Modules\Guests\Domain\GuestBorrowingStatus;
use App\Modules\Guests\Domain\Ports\VisitorNotificationRepositoryInterface;
use App\Modules\Guests\Domain\VisitorAccount;
use App\Modules\Guests\Infrastructure\Persistence\PdoGuestBorrowingRepository;
use App\Modules\Guests\Infrastructure\Persistence\PdoVisitorNotificationRepository;
use App\Modules\Notifications\Application\Services\BorrowerContactNotificationService;
use App\Modules\Notifications\Infrastructure\Persistence\PdoContactNotificationDeliveryRepository;
use App\Modules\Registration\Application\Ports\EmailSenderInterface;
use App\Modules\Registration\Application\Ports\SmsSenderInterface;
use App\Shared\Infrastructure\Database\PdoTransactionManager;
use PDO;
use PHPUnit\Framework\TestCase;
use RuntimeException;

final class GuestBorrowingAtomicityIntegrationTest extends TestCase
{
    private PDO $pdo;

    protected function setUp(): void
    {
        $this->pdo = new PDO('sqlite::memory:');
        $this->pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
        $this->pdo->exec(
            'CREATE TABLE users (id INTEGER PRIMARY KEY, role TEXT, status TEXT, firstname TEXT, lastname TEXT, email TEXT, contact_no TEXT)',
        );
        $this->pdo->exec(
            'CREATE TABLE visitors (id INTEGER PRIMARY KEY, firstname TEXT, lastname TEXT, email TEXT, contact_no TEXT, id_barcode TEXT, account_status TEXT)',
        );
        $this->pdo->exec(
            'CREATE TABLE books (id INTEGER PRIMARY KEY, barcode TEXT, title TEXT, status TEXT, deleted_at TEXT)',
        );
        $this->pdo->exec(
            'CREATE TABLE visitor_borrowing (id INTEGER PRIMARY KEY AUTOINCREMENT, visitor_id INTEGER NOT NULL, book_id INTEGER NOT NULL, borrow_date TEXT NOT NULL, due_date TEXT NOT NULL, return_date TEXT, request_status TEXT NOT NULL, verification_photo TEXT, return_verification_photo TEXT, requested_at TEXT, return_requested_at TEXT)',
        );
        $this->pdo->exec(
            'CREATE TABLE visitor_notifications (id INTEGER PRIMARY KEY AUTOINCREMENT, visitor_id INTEGER NOT NULL, title TEXT NOT NULL, message TEXT NOT NULL)',
        );
        $this->pdo->exec(
            'CREATE TABLE notifications (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, type TEXT NOT NULL, title TEXT NOT NULL, message TEXT NOT NULL, related_id INTEGER)',
        );
        $this->pdo->exec(
            'CREATE TABLE contact_notification_deliveries ('
            . 'id INTEGER PRIMARY KEY AUTOINCREMENT, recipient_type TEXT NOT NULL, recipient_id INTEGER NOT NULL, '
            . 'event_type TEXT NOT NULL, borrowing_reference TEXT NOT NULL, channel TEXT NOT NULL, '
            . 'destination TEXT, subject TEXT, message TEXT NOT NULL, status TEXT NOT NULL DEFAULT \'pending\', '
            . 'attempts INTEGER NOT NULL DEFAULT 0, last_error TEXT, sent_at TEXT, created_at TEXT, updated_at TEXT, '
            . 'UNIQUE (recipient_type, recipient_id, event_type, borrowing_reference, channel))',
        );

        $this->pdo->exec("INSERT INTO users (id, role, status, firstname, lastname, email, contact_no) VALUES (1, 'librarian', 'active', 'Ada', 'Staff', 'ada@example.com', '09170000001')");
        $this->pdo->exec("INSERT INTO users (id, role, status, firstname, lastname, email, contact_no) VALUES (2, 'student', 'active', 'Bob', 'Student', 'bob@example.com', '09170000002')");
        $this->pdo->exec("INSERT INTO visitors (id, firstname, lastname, email, contact_no, id_barcode, account_status) VALUES (7, 'Lia', 'Santos', 'lia@example.com', '09170000007', 'GOV-7', 'Active')");
        $this->pdo->exec("INSERT INTO visitors (id, firstname, lastname, email, contact_no, id_barcode, account_status) VALUES (8, 'Kai', 'Reyes', 'kai@example.com', '09170000008', 'GOV-8', 'Active')");
        $this->pdo->exec("INSERT INTO books (id, barcode, title, status, deleted_at) VALUES (12, 'BK-12', 'Clean Code', 'Available', NULL)");
        $this->pdo->exec("INSERT INTO books (id, barcode, title, status, deleted_at) VALUES (13, 'BK-13', 'Refactoring', 'Available', NULL)");
    }

    public function testAtomicSubmissionPersistsBorrowingNotificationsAndDeliversOutbox(): void
    {
        $email = new RecordingEmailSender(true);
        $sms = new RecordingSmsSender();
        $service = $this->createService(3, $email, $sms);

        $result = $service->submitRequest(
            new VisitorAccount(7, 'GOV-7', 'Active', 'Lia Santos'),
            new GuestBorrowRequest(12, 'GOV-7', 'photo-data'),
        );

        self::assertTrue($result->isSuccessful());
        self::assertSame(GuestBorrowingStatus::PENDING, $result->status());
        self::assertSame(1, $this->countRows('visitor_borrowing'));
        self::assertSame(1, $this->countRows('visitor_notifications'));
        self::assertSame(1, $this->countRows('notifications'));
        self::assertSame(2, $this->countRows('contact_notification_deliveries'));
        self::assertSame(1, $email->sentCount);
        self::assertSame(1, $sms->sentCount);
        self::assertSame(['sent', 'sent'], $this->deliveryStatuses());

        // Second visitor cannot create a competing pending request for the same book.
        $competing = $service->submitRequest(
            new VisitorAccount(8, 'GOV-8', 'Active', 'Kai Reyes'),
            new GuestBorrowRequest(12, 'GOV-8', 'photo-data'),
        );
        self::assertFalse($competing->isSuccessful());
        self::assertSame('This book is no longer available.', $competing->message());
        self::assertSame(1, $this->countRows('visitor_borrowing'));
    }

    public function testBorrowingLimitRejectsAdditionalRequestsAtomically(): void
    {
        $service = $this->createService(1, new RecordingEmailSender(true), new RecordingSmsSender());
        $visitor = new VisitorAccount(7, 'GOV-7', 'Active', 'Lia Santos');

        self::assertTrue($service->submitRequest($visitor, new GuestBorrowRequest(12, 'GOV-7', 'photo-data'))->isSuccessful());

        $second = $service->submitRequest($visitor, new GuestBorrowRequest(13, 'GOV-7', 'photo-data'));
        self::assertFalse($second->isSuccessful());
        self::assertSame('You have reached the borrowing limit.', $second->message());
        self::assertSame(1, $this->countRows('visitor_borrowing'));
        self::assertSame(1, $this->countRows('visitor_notifications'));
        self::assertSame(1, $this->countRows('notifications'));
        self::assertSame(2, $this->countRows('contact_notification_deliveries'));
    }

    public function testNotificationInsertFailureRollsBackBorrowingAndOutboxRows(): void
    {
        $failingNotifications = new class () implements VisitorNotificationRepositoryInterface {
            public function notifyVisitor(int $visitorId, string $title, string $message): void
            {
                throw new RuntimeException('Notification store unavailable.');
            }

            public function notifyStaff(int $borrowingId, string $message): void
            {
            }
        };

        $service = new GuestBorrowingService(
            new PdoGuestBorrowingRepository($this->pdo),
            $failingNotifications,
            3,
            new PdoTransactionManager($this->pdo),
            new BorrowerContactNotificationService(
                new PdoContactNotificationDeliveryRepository($this->pdo),
                new RecordingEmailSender(true),
                new RecordingSmsSender(),
            ),
        );

        $caught = null;
        try {
            $service->submitRequest(
                new VisitorAccount(7, 'GOV-7', 'Active', 'Lia Santos'),
                new GuestBorrowRequest(12, 'GOV-7', 'photo-data'),
            );
        } catch (RuntimeException $exception) {
            $caught = $exception;
        }

        self::assertInstanceOf(RuntimeException::class, $caught);
        self::assertSame('Notification store unavailable.', $caught->getMessage());
        self::assertFalse($this->pdo->inTransaction());
        self::assertSame(0, $this->countRows('visitor_borrowing'));
        self::assertSame(0, $this->countRows('visitor_notifications'));
        self::assertSame(0, $this->countRows('notifications'));
        self::assertSame(0, $this->countRows('contact_notification_deliveries'));
    }

    public function testFailedPostCommitDeliveryRemainsCommittedAndIsRecoverable(): void
    {
        $deliveries = new PdoContactNotificationDeliveryRepository($this->pdo);
        $service = $this->createService(3, new RecordingEmailSender(false), new RecordingSmsSender(true));

        $result = $service->submitRequest(
            new VisitorAccount(7, 'GOV-7', 'Active', 'Lia Santos'),
            new GuestBorrowRequest(12, 'GOV-7', 'photo-data'),
        );

        self::assertTrue($result->isSuccessful());
        self::assertSame(1, $this->countRows('visitor_borrowing'));
        self::assertSame(1, $this->countRows('visitor_notifications'));
        self::assertSame(1, $this->countRows('notifications'));
        self::assertSame(['failed', 'failed'], $this->deliveryStatuses());

        $recoveredEmail = new RecordingEmailSender(true);
        $recoveredSms = new RecordingSmsSender();
        $recovery = new BorrowerContactNotificationService($deliveries, $recoveredEmail, $recoveredSms);

        self::assertSame(2, $recovery->processPending(10, 5));
        self::assertSame(1, $recoveredEmail->sentCount);
        self::assertSame(1, $recoveredSms->sentCount);
        self::assertSame(['sent', 'sent'], $this->deliveryStatuses());
        self::assertSame(0, $recovery->processPending(10, 5));
    }

    private function createService(int $limit, EmailSenderInterface $email, SmsSenderInterface $sms): GuestBorrowingService
    {
        return new GuestBorrowingService(
            new PdoGuestBorrowingRepository($this->pdo),
            new PdoVisitorNotificationRepository($this->pdo),
            $limit,
            new PdoTransactionManager($this->pdo),
            new BorrowerContactNotificationService(
                new PdoContactNotificationDeliveryRepository($this->pdo),
                $email,
                $sms,
            ),
        );
    }

    private function countRows(string $table): int
    {
        $statement = $this->pdo->query("SELECT COUNT(*) FROM {$table}");
        self::assertNotFalse($statement);

        return (int) $statement->fetchColumn();
    }

    /** @return list<string> */
    private function deliveryStatuses(): array
    {
        $statement = $this->pdo->query('SELECT status FROM contact_notification_deliveries ORDER BY id');
        self::assertNotFalse($statement);
        /** @var list<string> $statuses */
        $statuses = $statement->fetchAll(PDO::FETCH_COLUMN);

        return $statuses;
    }
}

final class RecordingEmailSender implements EmailSenderInterface
{
    public int $sentCount = 0;

    public function __construct(private readonly bool $succeeds)
    {
    }

    public function isConfigured(): bool
    {
        return true;
    }

    public function send(string $to, string $name, string $subject, string $html): bool
    {
        if ($this->succeeds) {
            $this->sentCount++;
        }

        return $this->succeeds;
    }
}

final class RecordingSmsSender implements SmsSenderInterface
{
    public int $sentCount = 0;

    public function __construct(private readonly bool $shouldFail = false)
    {
    }

    public function send(string $phoneNumber, string $message): void
    {
        if ($this->shouldFail) {
            throw new RuntimeException('SMS gateway unavailable.');
        }

        $this->sentCount++;
    }
}
