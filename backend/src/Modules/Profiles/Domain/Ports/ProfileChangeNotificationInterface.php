<?php

declare(strict_types=1);

namespace App\Modules\Profiles\Domain\Ports;

interface ProfileChangeNotificationInterface
{
    public function notifyAdministrators(int $requestId, string $message): void;

    public function notifyBorrower(int $userId, int $requestId, string $title, string $message): void;
}
