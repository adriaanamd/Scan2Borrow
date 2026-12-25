<?php

declare(strict_types=1);

namespace App\Modules\Identity\Domain\Ports;

use App\Modules\Guests\Domain\VisitorAccount;


interface GuestIdentityRepositoryInterface
{
    public function findByGovernmentId(string $barcode): ?VisitorAccount;
}
