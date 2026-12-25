<?php

declare(strict_types=1);

namespace App\Shared\Application\Services;

use App\Shared\Application\Ports\ClockInterface;
use DateTimeImmutable;



final class SystemClock implements ClockInterface
{
    public function now(): DateTimeImmutable
    {
        return new DateTimeImmutable('now');
    }
}
