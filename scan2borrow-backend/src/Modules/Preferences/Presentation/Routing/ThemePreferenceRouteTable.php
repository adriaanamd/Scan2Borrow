<?php

declare(strict_types=1);

namespace App\Modules\Preferences\Presentation\Routing;

use App\Modules\Preferences\Presentation\Controllers\ThemePreferenceController;
use App\Shared\Presentation\Routing\Route;

final class ThemePreferenceRouteTable
{
    /**
     * @return list<Route>
     */
    public function routes(ThemePreferenceController $controller): array
    {
        return [
            Route::create('GET', '/api/preferences/theme', [$controller, 'show']),
            Route::create('POST', '/api/preferences/theme', [$controller, 'update']),
        ];
    }
}
