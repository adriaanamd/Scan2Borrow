<?php

declare(strict_types=1);

namespace App\Modules\Registration\Domain\Ports;

interface RegistrationAccountRepositoryInterface extends RegistrationUserRepositoryInterface
{
    /** @param array<string, string> $payload */
    public function createAccount(array $payload, ?string $photoPath): int;
}
