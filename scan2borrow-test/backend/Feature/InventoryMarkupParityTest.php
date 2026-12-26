<?php

declare(strict_types=1);

namespace Tests\Feature;

use PHPUnit\Framework\TestCase;
use Tests\Support\FrontendPagePaths;
use Tests\Support\ProjectPaths;

final class InventoryMarkupParityTest extends TestCase
{
    /**
     * @var list<string>
     */
    private const REQUIRED_MARKERS = [
        'id="inv-search"',
        'id="inv-status"',
        'id="inv-select-all"',
        'id="bookDrawer"',
        'id="book-form"',
        'id="book-id"',
        'name="barcode"',
        'name="cover_file"',
        'id="cover-preview-wrap"',
        'data-scan-target="barcode"',
        'id="bookReportModal"',
        'id="book-report-title"',
        'id="book-report-catalog"',
        'id="book-report-total"',
        'id="book-report-activity"',
        'id="book-report-view-more"',
    ];

    public function testInventoryPagePreservesDomContract(): void
    {
        $path = FrontendPagePaths::path('staff-books');
        self::assertFileExists($path);
        $html = file_get_contents($path);
        self::assertIsString($html);

        foreach (self::REQUIRED_MARKERS as $marker) {
            self::assertStringContainsString($marker, $html, "Missing inventory marker: {$marker}");
        }

        self::assertStringContainsString('frontend/features/staff/pages/inventory/inventory.page.js', $html);
        self::assertStringContainsString('frontend/assets/css/style.css', $html);
    }

    public function testCanonicalInventoryPageUsesFeatureOwnedController(): void
    {
        $path = ProjectPaths::vanillaFrontend() . DIRECTORY_SEPARATOR . 'features' . DIRECTORY_SEPARATOR . 'staff' . DIRECTORY_SEPARATOR . 'pages' . DIRECTORY_SEPARATOR . 'inventory' . DIRECTORY_SEPARATOR . 'inventory.html';
        self::assertFileExists($path);
        $html = file_get_contents($path);
        self::assertIsString($html);
        self::assertStringContainsString('data-app-page="staff-inventory"', $html);
        self::assertStringContainsString('frontend/features/staff/pages/inventory/inventory.page.js', $html);
        foreach (self::REQUIRED_MARKERS as $marker) {
            self::assertStringContainsString($marker, $html);
        }
    }
}
