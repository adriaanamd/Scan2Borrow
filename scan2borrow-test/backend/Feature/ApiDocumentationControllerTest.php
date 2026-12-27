<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Modules\Identity\Application\Services\SessionService;
use App\Modules\Identity\Domain\Principal;
use App\Modules\Identity\Domain\Role;
use App\Shared\Presentation\Controllers\ApiDocumentationController;
use App\Shared\Presentation\Documentation\ApiEndpointCatalog;
use App\Shared\Presentation\Requests\ServerRequest;
use App\Modules\Identity\Domain\Ports\SessionStoreInterface;
use PHPUnit\Framework\TestCase;

final class ApiDocumentationControllerTest extends TestCase
{
    protected function tearDown(): void
    {
        unset($_SERVER['REQUEST_METHOD'], $_SERVER['REQUEST_URI'], $_POST);
        parent::tearDown();
    }

    public function testDocumentationApiRejectsUnauthenticatedRequests(): void
    {
        $response = $this->controller(new ApiDocumentationSessionStore())->index($this->request());

        self::assertSame(401, $response->statusCode());
    }

    public function testDocumentationApiRejectsLibrarians(): void
    {
        $store = new ApiDocumentationSessionStore();
        $store->setPrincipal(new Principal(2, Role::LIBRARIAN));

        $response = $this->controller($store)->index($this->request());

        self::assertSame(403, $response->statusCode());
    }

    public function testDocumentationApiReturnsTheFullCatalogToAdmins(): void
    {
        $store = new ApiDocumentationSessionStore();
        $store->setPrincipal(new Principal(1, Role::ADMIN));

        $response = $this->controller($store)->index($this->request());
        /** @var array{ok: bool, data: array{endpoints: list<array{method: string, path: string, ...}>}} $payload */
        $payload = json_decode($response->toString(), true, 512, JSON_THROW_ON_ERROR);

        self::assertSame(200, $response->statusCode());
        self::assertTrue($payload['ok']);
        self::assertCount(78, $payload['data']['endpoints']);
        $paths = array_map(
            static fn (array $endpoint): string => $endpoint['method'] . ' ' . $endpoint['path'],
            $payload['data']['endpoints'],
        );
        self::assertContains('GET /api/admin/backups', $paths);
        self::assertContains('POST /api/admin/backups', $paths);
        self::assertContains('GET /api/admin/backups/download', $paths);
        self::assertContains('POST /api/admin/backups/restore', $paths);
        self::assertContains('GET /api/student/activity', $paths);
        self::assertContains('GET /api/teacher/activity', $paths);
        self::assertContains('GET /api/staff/return-approvals', $paths);
        self::assertContains('POST /api/staff/return-action', $paths);
        self::assertContains('GET /api/student/recommendations', $paths);
        self::assertContains('POST /api/teacher/search-history', $paths);
        self::assertContains('GET /api/staff/circulation/borrower', $paths);
        self::assertContains('POST /api/staff/circulation/borrow', $paths);
        self::assertContains('POST /api/staff/circulation/return', $paths);
        self::assertContains('GET /api/staff/book-report', $paths);
    }

    private function controller(ApiDocumentationSessionStore $store): ApiDocumentationController
    {
        return new ApiDocumentationController(new SessionService($store), new ApiEndpointCatalog());
    }

    private function request(): ServerRequest
    {
        $_SERVER['REQUEST_METHOD'] = 'GET';
        $_SERVER['REQUEST_URI'] = '/api/admin/api-docs';

        return ServerRequest::fromGlobals();
    }
}

final class ApiDocumentationSessionStore implements SessionStoreInterface
{
    /** @var array<string, mixed> */
    private array $values = [];

    public function start(): void {}
    public function regenerate(): void {}
    public function id(): string { return 'api-documentation-test'; }
    public function get(string $key): mixed { return $this->values[$key] ?? null; }
    public function set(string $key, mixed $value): void { $this->values[$key] = $value; }
    public function remove(string $key): void { unset($this->values[$key]); }

    public function setPrincipal(Principal $principal): void
    {
        (new SessionService($this))->login($principal);
    }
}
