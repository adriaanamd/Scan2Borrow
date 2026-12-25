<?php

declare(strict_types=1);

namespace App\Modules\Audit\Presentation\Routing;

use App\Shared\Presentation\Routing\Route;
use App\Modules\Audit\Presentation\Controllers\CopyHistoryController;


final class CopyHistoryRouteTable
{
    /** @return list<Route> */
    public function routes(CopyHistoryController $controller): array
    {
        return [Route::create('GET', '/api/staff/copy-history', [$controller, 'index'])];
    }
}
