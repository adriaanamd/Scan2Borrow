<?php

declare(strict_types=1);

namespace App\Modules\Profiles\Presentation\Routing;

use App\Modules\Profiles\Presentation\Controllers\ProfileChangeRequestController;
use App\Shared\Presentation\Routing\Route;

final class ProfileRouteTable
{
    /** @return list<Route> */
    public function routes(ProfileChangeRequestController $controller): array
    {
        return [
            Route::create('GET', '/api/student/settings', [$controller, 'show']),
            Route::create('POST', '/api/student/settings', [$controller, 'submit']),
            Route::create('GET', '/api/teacher/settings', [$controller, 'show']),
            Route::create('POST', '/api/teacher/settings', [$controller, 'submit']),
        ];
    }
}
