<?php

declare(strict_types=1);

namespace App\Modules\Registration\Application\Ports;

interface EmailSenderInterface
{
    public function isConfigured(): bool;

    public function send(string $to, string $name, string $subject, string $html): bool;
}
