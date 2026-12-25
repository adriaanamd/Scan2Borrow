<?php

declare(strict_types=1);

namespace App\Modules\Identity\Presentation\Routing;

use App\Shared\Presentation\Routing\Route;
use App\Modules\Identity\Presentation\Controllers\AuthController;


final class AuthRouteTable
{
    /**
     * @return list<Route>
     */
    public function routes(AuthController $controller): array
    {
        $routes = [
            Route::create('GET', '/api/auth/session', [$controller, 'session']),
            Route::create('POST', '/api/auth/logout', [$controller, 'logout']),
            Route::create('GET', '/logout', [$controller, 'logoutLegacy']),
            Route::create('POST', '/api/auth/borrower/login', [$controller, 'loginBorrower']),
            Route::create('POST', '/api/auth/student/login', [$controller, 'loginBorrower']),
            Route::create('POST', '/api/auth/staff/login', [$controller, 'loginStaff']),
        ];

        return $routes;
    }
}
