<?php

declare(strict_types=1);

namespace App\Modules\Registration\Presentation\Routing;

use App\Modules\Registration\Presentation\Controllers\RegistrationController;
use App\Shared\Presentation\Routing\Route;

final class RegistrationRouteTable
{
    /** @return list<Route> */
    public function routes(RegistrationController $controller): array
    {
        return [
            Route::create('POST', '/api/auth/register', [$controller, 'begin']),
            Route::create('POST', '/api/auth/otp', [$controller, 'verify']),
            Route::create('POST', '/api/auth/otp/resend', [$controller, 'resend']),
        ];
    }
}
