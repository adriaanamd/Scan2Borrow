<?php

declare(strict_types=1);

namespace App\Modules\Notifications\Infrastructure\Persistence;

use App\Modules\Notifications\Domain\Ports\ContactNotificationDeliveryRepositoryInterface;
use App\Modules\Notifications\Domain\Ports\ContactNotificationOutboxRepositoryInterface;
use DateTimeImmutable;
use PDO;



final class PdoContactNotificationDeliveryRepository implements ContactNotificationDeliveryRepositoryInterface, ContactNotificationOutboxRepositoryInterface
{
    public function __construct(private readonly PDO $pdo)
    {
    }

    public function findRecipient(string $recipientType, int $recipientId): ?array
    {
        if ($recipientId < 1) {
            return null;
        }

        $table = $recipientType === 'visitor' ? 'visitors' : 'users';
        $statement = $this->pdo->prepare(
            "SELECT firstname, lastname, email, contact_no FROM {$table} WHERE id = :id LIMIT 1",
        );
        $statement->execute(['id' => $recipientId]);
        /** @var array<string, mixed>|false $row */
        $row = $statement->fetch(PDO::FETCH_ASSOC);
        if ($row === false) {
            return null;
        }

        return [
            'name' => trim($this->stringValue($row['firstname'] ?? null) . ' ' . $this->stringValue($row['lastname'] ?? null)),
            'email' => $this->nullableString($row['email'] ?? null),
            'phone' => $this->nullableString($row['contact_no'] ?? null),
        ];
    }

    public function createDelivery(
        string $recipientType,
        int $recipientId,
        string $eventType,
        string $borrowingReference,
        string $channel,
        ?string $destination,
        ?string $subject,
        string $message,
        string $status,
        ?string $lastError = null,
    ): ?int {
        $sql = $this->pdo->getAttribute(PDO::ATTR_DRIVER_NAME) === 'sqlite'
            ? 'INSERT OR IGNORE INTO contact_notification_deliveries '
                . '(recipient_type, recipient_id, event_type, borrowing_reference, channel, destination, subject, message, status, last_error, created_at, updated_at) '
                . 'VALUES (:recipient_type, :recipient_id, :event_type, :borrowing_reference, :channel, :destination, :subject, :message, :status, :last_error, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)'
            : 'INSERT IGNORE INTO contact_notification_deliveries '
                . '(recipient_type, recipient_id, event_type, borrowing_reference, channel, destination, subject, message, status, last_error) '
                . 'VALUES (:recipient_type, :recipient_id, :event_type, :borrowing_reference, :channel, :destination, :subject, :message, :status, :last_error)';
        $statement = $this->pdo->prepare($sql);
        $statement->execute([
            'recipient_type' => $recipientType,
            'recipient_id' => $recipientId,
            'event_type' => $eventType,
            'borrowing_reference' => $borrowingReference,
            'channel' => $channel,
            'destination' => $destination,
            'subject' => $subject,
            'message' => $message,
            'status' => $status,
            'last_error' => $lastError,
        ]);

        return $statement->rowCount() === 1 ? (int) $this->pdo->lastInsertId() : null;
    }

    public function markSent(int $deliveryId, DateTimeImmutable $sentAt): void
    {
        $statement = $this->pdo->prepare(
            "UPDATE contact_notification_deliveries
             SET status = 'sent', attempts = attempts + 1, last_error = NULL, sent_at = :sent_at, updated_at = CURRENT_TIMESTAMP
             WHERE id = :id",
        );
        $statement->execute(['id' => $deliveryId, 'sent_at' => $sentAt->format('Y-m-d H:i:s')]);
    }

    public function markFailed(int $deliveryId, string $error): void
    {
        $statement = $this->pdo->prepare(
            "UPDATE contact_notification_deliveries
             SET status = 'failed', attempts = attempts + 1, last_error = :last_error, updated_at = CURRENT_TIMESTAMP
             WHERE id = :id",
        );
        $statement->execute(['id' => $deliveryId, 'last_error' => mb_substr(trim($error), 0, 500)]);
    }

    public function findPendingByIds(array $deliveryIds, int $maxAttempts = 5): array
    {
        $ids = array_values(array_unique(array_filter(
            $deliveryIds,
            static fn (int $id): bool => $id > 0,
        )));
        if ($ids === []) {
            return [];
        }

        $placeholders = implode(',', array_fill(0, count($ids), '?'));
        $statement = $this->pdo->prepare(
            "SELECT id, recipient_type, recipient_id, channel, destination, subject, message, attempts
             FROM contact_notification_deliveries
             WHERE id IN ({$placeholders})
               AND status IN ('pending', 'failed')
               AND attempts < ?
               AND destination IS NOT NULL
               AND TRIM(destination) <> ''
             ORDER BY id ASC",
        );
        $statement->execute([...$ids, max(1, $maxAttempts)]);
        /** @var list<array<string, mixed>> $rows */
        $rows = $statement->fetchAll(PDO::FETCH_ASSOC);

        return $this->mapOutboxRows($rows);
    }

    public function findRecoverable(int $limit = 50, int $maxAttempts = 5): array
    {
        $boundedLimit = max(1, $limit);
        $statement = $this->pdo->prepare(
            "SELECT id, recipient_type, recipient_id, channel, destination, subject, message, attempts
             FROM contact_notification_deliveries
             WHERE status IN ('pending', 'failed')
               AND attempts < :max_attempts
               AND destination IS NOT NULL
               AND TRIM(destination) <> ''
             ORDER BY id ASC
             LIMIT :limit",
        );
        $statement->bindValue(':max_attempts', max(1, $maxAttempts), PDO::PARAM_INT);
        $statement->bindValue(':limit', $boundedLimit, PDO::PARAM_INT);
        $statement->execute();
        /** @var list<array<string, mixed>> $rows */
        $rows = $statement->fetchAll(PDO::FETCH_ASSOC);

        return $this->mapOutboxRows($rows);
    }

    public function claimForAttempt(int $deliveryId, int $expectedAttempts, int $maxAttempts = 5): bool
    {
        $statement = $this->pdo->prepare(
            "UPDATE contact_notification_deliveries
             SET attempts = attempts + 1, updated_at = CURRENT_TIMESTAMP
             WHERE id = :id
               AND status IN ('pending', 'failed')
               AND attempts = :expected_attempts
               AND attempts < :max_attempts",
        );
        $statement->execute([
            'id' => $deliveryId,
            'expected_attempts' => max(0, $expectedAttempts),
            'max_attempts' => max(1, $maxAttempts),
        ]);

        return $statement->rowCount() === 1;
    }

    public function finishAttemptSent(int $deliveryId, DateTimeImmutable $sentAt): void
    {
        $statement = $this->pdo->prepare(
            "UPDATE contact_notification_deliveries
             SET status = 'sent', last_error = NULL, sent_at = :sent_at, updated_at = CURRENT_TIMESTAMP
             WHERE id = :id",
        );
        $statement->execute(['id' => $deliveryId, 'sent_at' => $sentAt->format('Y-m-d H:i:s')]);
    }

    public function finishAttemptFailed(int $deliveryId, string $error): void
    {
        $statement = $this->pdo->prepare(
            "UPDATE contact_notification_deliveries
             SET status = 'failed', last_error = :last_error, updated_at = CURRENT_TIMESTAMP
             WHERE id = :id",
        );
        $statement->execute(['id' => $deliveryId, 'last_error' => mb_substr(trim($error), 0, 500)]);
    }

    /**
     * @param list<array<string, mixed>> $rows
     * @return list<array{id: int, recipient_type: string, recipient_id: int, channel: string, destination: string, subject: ?string, message: string, attempts: int}>
     */
    private function mapOutboxRows(array $rows): array
    {
        $mapped = [];
        foreach ($rows as $row) {
            $mapped[] = [
                'id' => $this->intValue($row['id'] ?? null),
                'recipient_type' => $this->stringValue($row['recipient_type'] ?? null),
                'recipient_id' => $this->intValue($row['recipient_id'] ?? null),
                'channel' => $this->stringValue($row['channel'] ?? null),
                'destination' => $this->stringValue($row['destination'] ?? null),
                'subject' => $this->nullableString($row['subject'] ?? null),
                'message' => is_string($row['message'] ?? null) ? $row['message'] : '',
                'attempts' => $this->intValue($row['attempts'] ?? null),
            ];
        }

        return $mapped;
    }

    private function intValue(mixed $value): int
    {
        return is_int($value) ? $value : (is_string($value) && is_numeric($value) ? (int) $value : 0);
    }

    private function nullableString(mixed $value): ?string
    {
        $value = $this->stringValue($value);

        return $value === '' ? null : $value;
    }

    private function stringValue(mixed $value): string
    {
        return is_string($value) ? trim($value) : '';
    }
}
