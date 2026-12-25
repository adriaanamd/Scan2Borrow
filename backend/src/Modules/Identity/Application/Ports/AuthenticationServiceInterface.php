<?php

declare(strict_types=1);

namespace App\Modules\Identity\Application\Ports;

use App\Modules\Identity\Application\DTO\AuthenticationResult;


interface AuthenticationServiceInterface
{
    public function loginBorrower(string $barcode): AuthenticationResult;

    public function loginStaff(string $barcode, string $password): AuthenticationResult;
}
