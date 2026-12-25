<?php

declare(strict_types=1);

namespace App\Modules\Guests\Domain\Ports;

use App\Modules\Guests\Domain\VisitorAccount;


interface GuestIdentityProviderInterface
{
    public function current(): ?VisitorAccount;
}
