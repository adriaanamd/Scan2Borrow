<?php

declare(strict_types=1);

namespace App\Modules\Guests\Domain\Ports;

use App\Modules\Guests\Application\DTO\GuestRegistrationRequest;


interface VisitorRegistrationRepositoryInterface
{
    public function existsByIdBarcode(string $idBarcode): bool;

    public function create(GuestRegistrationRequest $request): int;
}
