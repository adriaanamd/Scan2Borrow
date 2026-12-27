<?php

declare(strict_types=1);

namespace Tests\Unit\Documentation;

use App\Shared\Presentation\Documentation\ApiEndpointCatalog;
use PHPUnit\Framework\TestCase;

final class ApiEndpointCatalogTest extends TestCase
{
    public function testCatalogDocumentsEveryApplicationApiRoute(): void
    {
        $endpoints = (new ApiEndpointCatalog())->all();
        $paths = array_map(static fn (array $endpoint): string => $endpoint['method'] . ' ' . $endpoint['path'], $endpoints);

        self::assertCount(78, $endpoints);
        self::assertCount(count(array_unique($paths)), $paths);
        self::assertContains('GET /api/admin/api-docs', $paths);
        self::assertContains('GET /api/student/activity', $paths);
        self::assertContains('GET /api/teacher/activity', $paths);
        self::assertContains('POST /api/student/borrow', $paths);
        self::assertContains('POST /api/guest/return', $paths);
        self::assertContains('POST /api/admin/staff-action', $paths);
        self::assertContains('GET /api/book-copies', $paths);
        self::assertContains('POST /api/book-copies', $paths);
        self::assertContains('GET /api/barcode-print-batches', $paths);
        self::assertContains('POST /api/barcode-print-batches', $paths);
        self::assertContains('GET /api/staff/copy-history', $paths);
        self::assertContains('GET /api/staff/return-approvals', $paths);
        self::assertContains('POST /api/staff/return-action', $paths);
        self::assertContains('GET /api/staff/circulation/borrower', $paths);
        self::assertContains('POST /api/staff/circulation/borrow', $paths);
        self::assertContains('POST /api/staff/circulation/return', $paths);
        self::assertContains('GET /api/staff/book-report', $paths);
        self::assertContains('GET /api/student/recommendations', $paths);
        self::assertContains('POST /api/teacher/search-history', $paths);
        self::assertContains('GET /api/admin/backups', $paths);
        self::assertContains('POST /api/admin/backups', $paths);
        self::assertContains('GET /api/admin/backups/download', $paths);
        self::assertContains('POST /api/admin/backups/restore', $paths);
    }

    public function testCatalogEntriesContainSwaggerOperationFields(): void
    {
        $endpoint = (new ApiEndpointCatalog())->all()[0];

        self::assertSame(['method', 'path', 'tag', 'summary', 'description', 'auth', 'parameters', 'response'], array_keys($endpoint));
        self::assertNotEmpty($endpoint['method']);
        self::assertNotEmpty($endpoint['path']);
        self::assertNotEmpty($endpoint['tag']);
        self::assertNotEmpty($endpoint['summary']);
        self::assertNotEmpty($endpoint['response']);
    }
}
