<?php

declare(strict_types=1);

namespace App\Modules\Guests\Infrastructure\Persistence;

use App\Modules\Guests\Application\DTO\GuestBorrowRequest;
use App\Modules\Guests\Domain\Ports\GuestBorrowingRepositoryInterface;
use PDO;



final class PdoGuestBorrowingRepository implements GuestBorrowingRepositoryInterface
{
    public function __construct(private readonly PDO $pdo)
    {
    }

    public function lockForBorrowing(int $visitorId, int $bookId): void
    {
        // Always lock visitor before book to enforce a single deadlock-free acquisition order.
        $visitorStatement = $this->pdo->prepare(
            $this->forUpdate('SELECT id FROM visitors WHERE id = :visitor_id LIMIT 1')
        );
        $visitorStatement->execute(['visitor_id' => $visitorId]);
        $visitorStatement->fetchColumn();

        $bookStatement = $this->pdo->prepare(
            $this->forUpdate('SELECT id FROM books WHERE id = :book_id LIMIT 1')
        );
        $bookStatement->execute(['book_id' => $bookId]);
        $bookStatement->fetchColumn();
    }

    public function isBookAvailable(int $bookId): bool
    {
        $statement = $this->pdo->prepare(
            $this->forUpdate("SELECT id FROM books WHERE id = :id AND status = 'Available' AND deleted_at IS NULL LIMIT 1")
        );
        $statement->execute(['id' => $bookId]);
        if ($statement->fetchColumn() === false) {
            return false;
        }

        $activeRequest = $this->pdo->prepare(
            $this->forUpdate(
                "SELECT id FROM visitor_borrowing WHERE book_id = :book_id AND return_date IS NULL AND request_status IN ('Pending', 'Ready for Release', 'Released', 'Return Verification Pending') LIMIT 1"
            )
        );
        $activeRequest->execute(['book_id' => $bookId]);

        return $activeRequest->fetchColumn() === false;
    }

    public function activeCount(int $visitorId): int
    {
        $statement = $this->pdo->prepare(
            $this->forUpdate(
                "SELECT COUNT(*) FROM visitor_borrowing WHERE visitor_id = :visitor_id AND return_date IS NULL AND request_status IN ('Pending', 'Ready for Release', 'Released', 'Return Verification Pending')"
            )
        );
        $statement->execute(['visitor_id' => $visitorId]);

        return (int) $statement->fetchColumn();
    }

    public function createPending(GuestBorrowRequest $request, int $visitorId): array
    {
        $titleStatement = $this->pdo->prepare($this->forUpdate('SELECT title FROM books WHERE id = :id LIMIT 1'));
        $titleStatement->execute(['id' => $request->bookId()]);
        $titleValue = $titleStatement->fetchColumn();
        if ($titleValue === false) {
            throw new \RuntimeException('Book not found.');
        }
        $title = is_string($titleValue) ? trim($titleValue) : '';
        $borrowDate = new \DateTimeImmutable('today');
        $dueDate = $borrowDate->modify('+7 days')->format('Y-m-d');
        $statement = $this->pdo->prepare(
            "INSERT INTO visitor_borrowing (visitor_id, book_id, borrow_date, due_date, request_status, verification_photo, requested_at) VALUES (:visitor_id, :book_id, :borrow_date, :due_date, 'Pending', :verification_photo, CURRENT_TIMESTAMP)"
        );
        $statement->execute([
            'visitor_id' => $visitorId,
            'book_id' => $request->bookId(),
            'borrow_date' => $borrowDate->format('Y-m-d'),
            'due_date' => $dueDate,
            'verification_photo' => $request->verificationPhoto(),
        ]);

        return ['id' => (int) $this->pdo->lastInsertId(), 'title' => $title, 'due_date' => $dueDate];
    }

    public function findReleasedByBarcode(int $visitorId, string $bookBarcode): ?int
    {
        $statement = $this->pdo->prepare(
            $this->forUpdate(
                "SELECT vb.id FROM visitor_borrowing vb JOIN books b ON b.id = vb.book_id WHERE vb.visitor_id = :visitor_id AND b.barcode = :barcode AND vb.return_date IS NULL AND vb.request_status = 'Released' ORDER BY vb.id DESC LIMIT 1"
            )
        );
        $statement->execute(['visitor_id' => $visitorId, 'barcode' => trim($bookBarcode)]);
        $id = $statement->fetchColumn();

        return $id === false ? null : (int) $id;
    }

    public function markReturnVerification(int $borrowingId, string $photo): bool
    {
        $statement = $this->pdo->prepare(
            "UPDATE visitor_borrowing SET return_verification_photo = :photo, request_status = 'Return Verification Pending', return_requested_at = CURRENT_TIMESTAMP WHERE id = :id AND return_date IS NULL AND request_status = 'Released'"
        );
        $statement->execute(['photo' => $photo, 'id' => $borrowingId]);

        return $statement->rowCount() === 1;
    }

    private function forUpdate(string $query): string
    {
        return $this->pdo->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql' ? $query . ' FOR UPDATE' : $query;
    }
}
