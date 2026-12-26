<?php

declare(strict_types=1);

namespace App\Modules\Notifications\Application\Ports;

use App\Modules\Notifications\Application\DTO\BorrowerContactNotification;

interface ContactNotificationOutboxInterface
{
    /**
     * Persists durable outbox rows without performing external delivery I/O.
     *
     * @return list<int> IDs of newly queued pending deliveries.
     */
    public function enqueue(BorrowerContactNotification $notification): array;

    /**
     * Best-effort delivery of specific queued outbox rows after commit.
     *
     * @param list<int> $deliveryIds
     */
    public function deliverQueued(array $deliveryIds, int $maxAttempts = 5): int;

    /**
     * Retries recoverable pending or failed outbox rows below maxAttempts.
     */
    public function processPending(int $limit = 50, int $maxAttempts = 5): int;
}
