<?php

declare(strict_types=1);

namespace App\Modules\Reservations\Application\Ports;

use App\Modules\Reservations\Domain\HoldRecord;
use DateTimeImmutable;


interface ReservationAvailabilityInterface
{
    public function advance(int $titleId, int $copyId, DateTimeImmutable $now): ?HoldRecord;
}
