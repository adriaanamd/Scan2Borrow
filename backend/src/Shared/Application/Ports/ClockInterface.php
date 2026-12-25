<?php

declare(strict_types=1);

namespace App\Shared\Application\Ports;

use DateTimeImmutable;


interface ClockInterface
{
    public function now(): DateTimeImmutable;
}
