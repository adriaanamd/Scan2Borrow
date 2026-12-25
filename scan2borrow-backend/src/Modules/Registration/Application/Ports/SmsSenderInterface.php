<?php

declare(strict_types=1);

namespace App\Modules\Registration\Application\Ports;

interface SmsSenderInterface
{
    public function send(string $phoneNumber, string $message): void;
}
