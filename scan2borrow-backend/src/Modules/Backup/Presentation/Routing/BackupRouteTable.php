<?php

declare(strict_types=1);

namespace App\Modules\Backup\Presentation\Routing;

use App\Modules\Backup\Presentation\Controllers\BackupController;
use App\Shared\Presentation\Routing\Route;

final class BackupRouteTable
{
    /** @return list<Route> */
    public function routes(BackupController $controller): array
    {
        return [
            Route::create('GET', '/api/admin/backups', [$controller, 'index']),
            Route::create('POST', '/api/admin/backups', [$controller, 'store']),
            Route::create('GET', '/api/admin/backups/download', [$controller, 'download']),
            Route::create('POST', '/api/admin/backups/restore', [$controller, 'restore']),
        ];
    }
}
