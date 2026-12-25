<?php

declare(strict_types=1);

namespace App\Modules\Guests\Domain\Ports;

use App\Modules\Guests\Application\DTO\GuestProfileUpdateRequest;


interface VisitorProfileRepositoryInterface
{
    public function updateProfile(int $visitorId, GuestProfileUpdateRequest $request): void;
}
