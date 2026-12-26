<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Shared\Presentation\Routing\PageRouteTable;
use App\Modules\Identity\Domain\StaffAccessProfile;
use PHPUnit\Framework\TestCase;
use Tests\Support\ProjectPaths;

final class PageRouteTableTest extends TestCase
{
    public function testDefinesPublicAndProtectedPagePolicies(): void
    {
        $table = new PageRouteTable(ProjectPaths::vanillaFrontend());

        self::assertTrue($table->forPath('/login')->isPublic());
        self::assertSame([], $table->forPath('/login')->allowedRoles());

        self::assertSame(['admin', 'librarian'], $table->forPath('/staff/dashboard')->allowedRoles());
        self::assertSame(['student'], $table->forPath('/student/dashboard')->allowedRoles());
        self::assertSame(['student'], $table->forPath('/student/activity')->allowedRoles());
        self::assertSame(['teacher'], $table->forPath('/teacher/dashboard')->allowedRoles());
        self::assertSame(['teacher'], $table->forPath('/teacher/borrow')->allowedRoles());
        self::assertSame(['teacher'], $table->forPath('/teacher/history')->allowedRoles());
        self::assertSame(['teacher'], $table->forPath('/teacher/settings')->allowedRoles());
        self::assertSame(['teacher'], $table->forPath('/teacher/activity')->allowedRoles());
        self::assertTrue($table->forPath('/guest/dashboard')->requiresGuest());
        self::assertSame(['admin', 'librarian'], $table->forPath('/staff/books')->allowedRoles());
        self::assertSame(['admin', 'librarian'], $table->forPath('/staff/copy-history')->allowedRoles());
        self::assertSame(['admin', 'librarian'], $table->forPath('/staff/circulation')->allowedRoles());
        self::assertSame(['admin', 'librarian'], $table->forPath('/staff/barcodes/print')->allowedRoles());
        self::assertSame(['admin'], $table->forPath('/admin/staff')->allowedRoles());
        self::assertSame(['admin'], $table->forPath('/admin/api-docs')->allowedRoles());
        self::assertSame(['admin'], $table->forPath('/staff/aide/dashboard')->allowedRoles());
        self::assertSame(StaffAccessProfile::LIBRARY_AIDE, $table->forPath('/staff/aide/dashboard')->requiredProfile());
        self::assertSame(StaffAccessProfile::SYSTEM_ADMIN, $table->forPath('/admin/staff')->requiredProfile());
        self::assertSame(StaffAccessProfile::SYSTEM_ADMIN, $table->forPath('/admin/api-docs')->requiredProfile());
    }

    public function testEveryPageRouteResolvesToFeatureOwnedTemplate(): void
    {
        $table = new PageRouteTable(ProjectPaths::vanillaFrontend());
        foreach (['/login', '/register', '/verify-otp', '/student/dashboard', '/student/search', '/student/activity', '/teacher/dashboard', '/teacher/borrow', '/teacher/history', '/teacher/activity', '/staff/dashboard', '/staff/books', '/staff/copy-history', '/staff/circulation', '/staff/barcodes/print', '/guest/dashboard', '/guest/registration', '/guest/receipt', '/admin/api-docs'] as $path) {
            $template = $table->forPath($path)->templatePath();
            self::assertStringContainsString(DIRECTORY_SEPARATOR . 'scan2borrow-frontend-vanilla' . DIRECTORY_SEPARATOR . 'features' . DIRECTORY_SEPARATOR, $template, $path);
            self::assertFileExists($template, $path);
        }
    }
}
