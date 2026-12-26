<?php

declare(strict_types=1);

namespace Tests\Feature;

use PHPUnit\Framework\TestCase;
use Tests\Support\FrontendPagePaths;
use Tests\Support\ProjectPaths;

final class TeacherSettingsMarkupTest extends TestCase
{
    public function testTeacherDashboardKeepsATeacherSettingsLink(): void
    {
        $dashboard = file_get_contents(FrontendPagePaths::path('teacher-dashboard'));
        self::assertIsString($dashboard);
        $navbar = $this->read('frontend/assets/js/core/app-navbar.js');

        self::assertStringContainsString('data-navbar-role="teacher"', $dashboard);
        self::assertStringContainsString('/scan2borrow/teacher/settings', $navbar);
    }

    public function testTeacherSettingsKeepsTeacherScopedNavigationAndAccountSurface(): void
    {
        $settings = file_get_contents(FrontendPagePaths::path('teacher-settings'));
        self::assertIsString($settings);

        self::assertStringContainsString('<title>Settings | Scan2Borrow</title>', $settings);
        self::assertStringContainsString('data-page="teacher-settings"', $settings);
        self::assertStringContainsString('data-navbar-role="teacher"', $settings);
        self::assertStringContainsString('frontend/features/teacher/pages/settings/teacher-settings.page.js', $settings);

        $navbar = $this->read('frontend/assets/js/core/app-navbar.js');
        self::assertStringContainsString('/scan2borrow/teacher/settings', $navbar);
        self::assertStringContainsString('/scan2borrow/teacher/dashboard', $navbar);
    }

    public function testCanonicalTeacherPagesUseFeatureOwnedModules(): void
    {
        $pages = [
            ['frontend/features/teacher/pages/dashboard/dashboard.html', 'teacher-dashboard', 'frontend/features/teacher/pages/dashboard/teacher-dashboard.page.js', ['Teacher Card', 'name="due_date"', 'data-scan-target="book_barcode"']],
            ['frontend/features/teacher/pages/settings/settings.html', 'teacher-settings', 'frontend/features/teacher/pages/settings/teacher-settings.page.js', ['id="teacher-settings-form"', 'data-navbar-role="teacher"']],
        ];
        foreach ($pages as [$relativePath, $pageName, $module, $markers]) {
            $html = $this->read($relativePath);
            self::assertStringContainsString('data-app-page="' . $pageName . '"', $html);
            self::assertStringContainsString($module, $html);
            foreach ($markers as $marker) {
                self::assertStringContainsString($marker, $html);
            }
        }
    }

    private function read(string $relativePath): string
    {
        $path = ProjectPaths::root(str_starts_with($relativePath, 'frontend/') ? 'scan2borrow-frontend-vanilla/' . substr($relativePath, 9) : $relativePath);
        self::assertFileExists($path);
        $contents = file_get_contents($path);
        self::assertIsString($contents);

        return $contents;
    }
}
