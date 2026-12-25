<?php

declare(strict_types=1);

namespace App\Modules\Profiles\Application\Ports;

interface PhotoStorageInterface
{
    public function store(string $data, string $filenameSeed): ?string;
}
