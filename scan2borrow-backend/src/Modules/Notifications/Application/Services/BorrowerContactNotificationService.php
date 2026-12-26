<?php

declare(strict_types=1);

namespace App\Modules\Notifications\Application\Services;

use App\Modules\Notifications\Application\DTO\BorrowerContactNotification;
use App\Modules\Notifications\Application\Ports\BorrowerContactNotificationInterface;
use App\Modules\Notifications\Application\Ports\ContactNotificationOutboxInterface;
use App\Modules\Notifications\Domain\Ports\ContactNotificationDeliveryRepositoryInterface;
use App\Modules\Notifications\Domain\Ports\ContactNotificationOutboxRepositoryInterface;
use App\Modules\Registration\Application\Ports\EmailSenderInterface;
use App\Modules\Registration\Application\Ports\SmsSenderInterface;
use DateTimeImmutable;



final class BorrowerContactNotificationService implements BorrowerContactNotificationInterface, ContactNotificationOutboxInterface
{
    private readonly ?ContactNotificationOutboxRepositoryInterface $outbox;

    public function __construct(
        private readonly ContactNotificationDeliveryRepositoryInterface $deliveries,
        private readonly EmailSenderInterface $email,
        private readonly ?SmsSenderInterface $sms = null,
        ?ContactNotificationOutboxRepositoryInterface $outbox = null,
    ) {
        $this->outbox = $outbox ?? ($deliveries instanceof ContactNotificationOutboxRepositoryInterface ? $deliveries : null);
    }

    public function dispatch(BorrowerContactNotification $notification): void
    {
        foreach ($this->createChannelDeliveries($notification) as $delivery) {
            $error = $this->attemptSend(
                $delivery['channel'],
                $delivery['destination'],
                $delivery['name'],
                $delivery['subject'],
                $delivery['message'],
            );
            if ($error === null) {
                $this->deliveries->markSent($delivery['id'], new DateTimeImmutable());
                continue;
            }

            $this->deliveries->markFailed($delivery['id'], $error);
        }
    }

    public function enqueue(BorrowerContactNotification $notification): array
    {
        $ids = [];
        foreach ($this->createChannelDeliveries($notification) as $delivery) {
            $ids[] = $delivery['id'];
        }

        return $ids;
    }

    public function deliverQueued(array $deliveryIds, int $maxAttempts = 5): int
    {
        if ($this->outbox === null || $deliveryIds === []) {
            return 0;
        }

        return $this->processOutboxRows($this->outbox->findPendingByIds($deliveryIds, $maxAttempts), $maxAttempts);
    }

    public function processPending(int $limit = 50, int $maxAttempts = 5): int
    {
        if ($this->outbox === null) {
            return 0;
        }

        return $this->processOutboxRows($this->outbox->findRecoverable($limit, $maxAttempts), $maxAttempts);
    }

    /**
     * @return list<array{id: int, channel: string, destination: string, name: string, subject: ?string, message: string}>
     */
    private function createChannelDeliveries(BorrowerContactNotification $notification): array
    {
        if ($notification->recipientId < 1 || trim($notification->borrowingReference) === '' || $notification->titles === []) {
            return [];
        }

        $recipient = $this->deliveries->findRecipient($notification->recipientType, $notification->recipientId);
        if ($recipient === null) {
            return [];
        }

        $queued = [];
        foreach (['email', 'sms'] as $channel) {
            $destination = $channel === 'email' ? $recipient['email'] : $recipient['phone'];
            $subject = $channel === 'email' ? $this->subject($notification->eventType) : null;
            $message = $channel === 'email'
                ? $this->htmlMessage($recipient['name'], $notification)
                : $this->smsMessage($recipient['name'], $notification);
            $destinationValue = is_string($destination) ? trim($destination) : '';
            $hasDestination = $destinationValue !== '';
            $status = $hasDestination ? 'pending' : 'skipped';
            $error = $hasDestination ? null : 'No contact value is on file.';

            $deliveryId = $this->deliveries->createDelivery(
                $notification->recipientType,
                $notification->recipientId,
                $notification->eventType,
                $notification->borrowingReference,
                $channel,
                $hasDestination ? $destinationValue : null,
                $subject,
                $message,
                $status,
                $error,
            );
            if ($deliveryId === null || !$hasDestination) {
                continue;
            }

            $queued[] = [
                'id' => $deliveryId,
                'channel' => $channel,
                'destination' => $destinationValue,
                'name' => $recipient['name'],
                'subject' => $subject,
                'message' => $message,
            ];
        }

        return $queued;
    }

    /**
     * @param list<array{id: int, recipient_type: string, recipient_id: int, channel: string, destination: string, subject: ?string, message: string, attempts: int}> $rows
     */
    private function processOutboxRows(array $rows, int $maxAttempts): int
    {
        if ($this->outbox === null) {
            return 0;
        }

        $sent = 0;
        foreach ($rows as $row) {
            if (!$this->outbox->claimForAttempt($row['id'], $row['attempts'], $maxAttempts)) {
                continue;
            }

            try {
                $recipient = $this->deliveries->findRecipient($row['recipient_type'], $row['recipient_id']);
                $name = $recipient !== null ? $recipient['name'] : '';
                $error = $this->attemptSend(
                    $row['channel'],
                    $row['destination'],
                    $name,
                    $row['subject'],
                    $row['message'],
                );
            } catch (\Throwable $exception) {
                $message = trim($exception->getMessage());
                $error = $message !== '' ? $message : 'Could not send notification.';
            }

            if ($error === null) {
                $this->outbox->finishAttemptSent($row['id'], new DateTimeImmutable());
                $sent++;
                continue;
            }

            $this->outbox->finishAttemptFailed($row['id'], $error);
        }

        return $sent;
    }

    private function attemptSend(string $channel, string $destination, string $name, ?string $subject, string $message): ?string
    {
        if ($channel === 'email') {
            if (!$this->email->isConfigured()) {
                return 'Email is not configured.';
            }

            try {
                $sent = $this->email->send($destination, $name, $subject ?? 'Scan2Borrow Notification', $message);
            } catch (\Throwable) {
                return 'Could not send email.';
            }

            return $sent ? null : 'Could not send email.';
        }

        if ($this->sms === null) {
            return 'SMS is not configured.';
        }

        try {
            $this->sms->send($destination, $message);
        } catch (\Throwable $exception) {
            $error = trim($exception->getMessage());

            return $error !== '' ? $error : 'Could not send SMS.';
        }

        return null;
    }

    private function subject(string $eventType): string
    {
        return $eventType === 'borrow_approved'
            ? 'Scan2Borrow - Borrowing Approved'
            : 'Scan2Borrow - Borrow Request Received';
    }

    private function htmlMessage(string $name, BorrowerContactNotification $notification): string
    {
        $titleSummary = $this->titleSummary($notification, true);
        $status = $notification->eventType === 'borrow_approved'
            ? 'Your borrowing request was approved.'
            : 'Your borrowing request was received and is pending staff approval.';
        $due = $this->dueText($notification->dueDate);
        $dueLine = $due === '' ? '' : '<p>Due date: <strong>' . $this->escape($due) . '</strong></p>';

        return '<!doctype html><html><body>'
            . '<p>Dear <strong>' . $this->escape($name !== '' ? $name : 'Borrower') . '</strong>,</p>'
            . '<p>' . $this->escape($status) . '</p>'
            . '<p>Book(s): <strong>' . $titleSummary . '</strong></p>'
            . '<p>Reference: <strong>' . $this->escape($notification->borrowingReference) . '</strong></p>'
            . $dueLine
            . '<p>Scan2Borrow Library Services</p>'
            . '</body></html>';
    }

    private function smsMessage(string $name, BorrowerContactNotification $notification): string
    {
        $status = $notification->eventType === 'borrow_approved'
            ? 'approved'
            : 'received and pending staff approval';
        $due = $this->dueText($notification->dueDate);
        $dueLine = $due === '' ? '' : ' Due ' . $due . '.';

        return 'Scan2Borrow: Dear ' . ($name !== '' ? $name : 'Borrower') . ', your borrow request was ' . $status
            . '. Book(s): ' . $this->titleSummary($notification, false)
            . '. Ref: ' . $notification->borrowingReference . '.' . $dueLine;
    }

    private function titleSummary(BorrowerContactNotification $notification, bool $html): string
    {
        $titles = [];
        foreach ($notification->titles as $item) {
            $title = trim($item['title']);
            if ($title === '') {
                continue;
            }
            $quantity = max(1, $item['quantity']);
            $label = $quantity > 1 ? $title . ' (' . $quantity . ' copies)' : $title;
            $titles[] = $html ? $this->escape($label) : $label;
        }

        return implode(', ', $titles);
    }

    private function dueText(?string $dueDate): string
    {
        if ($dueDate === null || trim($dueDate) === '') {
            return '';
        }
        $parsed = DateTimeImmutable::createFromFormat('!Y-m-d', trim($dueDate));

        return $parsed === false ? trim($dueDate) : $parsed->format('M d, Y');
    }

    private function escape(string $value): string
    {
        return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    }
}
