<?php

declare(strict_types=1);

namespace App\Modules\Reservations\Domain\Ports;

interface ReservationCopyRepositoryInterface
{
    public function availableCopyForTitle(int $titleId): ?int;
}
