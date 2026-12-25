<?php

declare(strict_types=1);

namespace App\Modules\Staff\Presentation\Routing;

use App\Shared\Presentation\Controllers\ApiDocumentationController;
use App\Shared\Presentation\Routing\Route;
use App\Modules\Staff\Presentation\Controllers\StaffController;


final class StaffRouteTable
{
    /** @return list<Route> */
    public function routes(StaffController $controller, ?ApiDocumentationController $documentation = null): array
    {
        $routes = [
            Route::create('GET', '/api/staff/dashboard', [$controller, 'dashboard']),
            Route::create('GET', '/api/staff/return-approvals', [$controller, 'returnApprovals']),
            Route::create('GET', '/api/staff/borrowers', [$controller, 'borrowers']),
            Route::create('GET', '/api/staff/borrower', [$controller, 'borrowerDetails']),
            Route::create('POST', '/api/staff/borrower/photo', [$controller, 'updateBorrowerPhoto']),
            Route::create('POST', '/api/staff/notify', [$controller, 'notifyBorrower']),
            Route::create('GET', '/api/staff/overdue', [$controller, 'overdue']),
            Route::create('GET', '/api/staff/reports', [$controller, 'report']),
            Route::create('GET', '/api/staff/book-report', [$controller, 'bookReport']),
            Route::create('GET', '/api/staff/reports/export', [$controller, 'exportReport']),
            Route::create('GET', '/api/staff/guest-requests', [$controller, 'guestRequests']),
            Route::create('GET', '/api/admin/staff', [$controller, 'adminStaff']),
            Route::create('GET', '/api/admin/profile-change-requests', [$controller, 'profileChangeRequests']),
            Route::create('GET', '/api/staff/notifications', [$controller, 'notifications']),
            Route::create('POST', '/api/staff/borrowing-action', [$controller, 'borrowingAction']),
            Route::create('GET', '/api/staff/circulation/borrower', [$controller, 'circulationBorrower']),
            Route::create('POST', '/api/staff/circulation/borrow', [$controller, 'circulationBorrow']),
            Route::create('POST', '/api/staff/circulation/return', [$controller, 'circulationReturn']),
            Route::create('POST', '/api/staff/return-action', [$controller, 'returnAction']),
            Route::create('POST', '/api/staff/guest-action', [$controller, 'guestAction']),
            Route::create('POST', '/api/admin/staff-action', [$controller, 'adminAction']),
            Route::create('POST', '/api/admin/profile-change-request-action', [$controller, 'profileChangeRequestAction']),
            Route::create('POST', '/api/staff/notifications/viewed', [$controller, 'markNotificationViewed']),
        ];

        if ($documentation !== null) {
            $routes[] = Route::create('GET', '/api/admin/api-docs', [$documentation, 'index']);
        }

        return $routes;
    }
}
