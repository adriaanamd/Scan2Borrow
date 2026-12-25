<?php

declare(strict_types=1);

namespace App\Modules\Guests\Domain\Ports;

use App\Modules\Guests\Application\DTO\GuestProfileUpdateRequest;


interface VisitorDetailsRepositoryInterface extends VisitorProfileRepositoryInterface
{
    /** @return array<string, mixed>|null */
    public function find(int $visitorId): ?array;

    /** @return array<string, mixed>|null */
    public function pass(int $visitorId): ?array;
}
