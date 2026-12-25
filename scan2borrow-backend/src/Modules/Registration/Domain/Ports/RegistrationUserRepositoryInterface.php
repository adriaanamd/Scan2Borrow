<?php

declare(strict_types=1);

namespace App\Modules\Registration\Domain\Ports;

interface RegistrationUserRepositoryInterface
{
    public function existsByBarcode(string $barcode): bool;
}
