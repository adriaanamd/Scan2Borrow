<?php

declare(strict_types=1);

namespace App\Modules\Registration\Application\Services;

use App\Modules\Registration\Application\Ports\SmsSenderInterface;

final class NullSmsSender implements SmsSenderInterface
{
    public function send(string $phoneNumber, string $message): void
    {
        throw new OtpDeliveryException('Unable to send the SMS verification code because no SMS provider is configured.');

    }
}
