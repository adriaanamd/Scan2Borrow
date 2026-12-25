<?php

declare(strict_types=1);

namespace App\Modules\Notifications\Application\Ports;

use App\Modules\Notifications\Application\DTO\BorrowerContactNotification;


interface BorrowerContactNotificationInterface
{
    public function dispatch(BorrowerContactNotification $notification): void;
}
