<?php

declare(strict_types=1);

namespace App\Modules\Notifications\Domain\Ports;

use DateTimeImmutable;

interface ContactNotificationOutboxRepositoryInterface
{
    /**
     * @param list<int> $deliveryIds
     * @return list<array{id: int, recipient_type: string, recipient_id: int, channel: string, destination: string, subject: ?string, message: string, attempts: int}>
     */
    public function findPendingByIds(array $deliveryIds, int $maxAttempts = 5): array;

    /**
     * @return list<array{id: int, recipient_type: string, recipient_id: int, channel: string, destination: string, subject: ?string, message: string, attempts: int}>
     */
    public function findRecoverable(int $limit = 50, int $maxAttempts = 5): array;

    public function claimForAttempt(int $deliveryId, int $expectedAttempts, int $maxAttempts = 5): bool;

    public function finishAttemptSent(int $deliveryId, DateTimeImmutable $sentAt): void;

    public function finishAttemptFailed(int $deliveryId, string $error): void;
}
