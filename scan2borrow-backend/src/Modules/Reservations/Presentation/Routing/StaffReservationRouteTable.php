<?php

declare(strict_types=1);

namespace App\Modules\Reservations\Presentation\Routing;

use App\Shared\Presentation\Routing\Route;
use App\Modules\Reservations\Presentation\Controllers\StaffReservationController;


final class StaffReservationRouteTable
{
    /** @return list<Route> */
    public function routes(StaffReservationController $controller): array
    {
        return [
            Route::create('GET', '/api/staff/reservations', [$controller, 'index']),
            Route::create('POST', '/api/staff/reservations/action', [$controller, 'action']),
        ];
    }
}
