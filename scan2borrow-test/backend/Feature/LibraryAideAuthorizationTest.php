<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Modules\Courses\Application\Services\CourseService;
use App\Modules\Identity\Application\Services\CsrfService;
use App\Modules\Identity\Application\Services\SessionService;
use App\Modules\Catalog\Application\Services\BookQueryService;
use App\Modules\Catalog\Application\Validators\BookCopyMutationValidator;
use App\Modules\Identity\Domain\AuthorizationPolicy;
use App\Modules\Identity\Domain\Principal;
use App\Modules\Identity\Domain\Role;
use App\Modules\Identity\Domain\StaffAccessPolicy;
use App\Modules\Identity\Domain\StaffAccessProfile;
use App\Shared\Presentation\Controllers\ApiDocumentationController;
use App\Modules\Catalog\Presentation\Controllers\BookController;
use App\Modules\Catalog\Presentation\Controllers\BookCopyController;
use App\Modules\Courses\Presentation\Controllers\CourseController;
use App\Modules\Staff\Presentation\Controllers\StaffController;
use App\Shared\Presentation\Documentation\ApiEndpointCatalog;
use App\Shared\Presentation\Middleware\AuthorizationMiddleware;
use App\Shared\Presentation\Middleware\SessionPageAccessAuthorizer;
use App\Shared\Presentation\Requests\ServerRequest;
use App\Shared\Presentation\Routing\PageRouteTable;
use App\Modules\Catalog\Domain\Ports\BookAdministrationRepositoryInterface;
use App\Modules\Catalog\Domain\Ports\BookRepositoryInterface;
use App\Modules\Courses\Domain\Ports\CourseRepositoryInterface;
use App\Modules\Staff\Domain\Ports\StaffRepositoryInterface;
use App\Modules\Identity\Domain\Ports\SessionStoreInterface;
use PHPUnit\Framework\TestCase;
use Tests\Support\ProjectPaths;

final class LibraryAideAuthorizationTest extends TestCase
{
    protected function tearDown(): void
    {
        unset($_SERVER['REQUEST_METHOD'], $_SERVER['REQUEST_URI'], $_POST);
        parent::tearDown();
    }

    public function testLibraryAideCannotReachCriticalAdminEndpoints(): void
    {
        $store = $this->aideStore();
        $sessions = new SessionService($store);
        $access = new StaffAccessPolicy();
        $csrf = new CsrfService($store);

        $staff = new StaffController($sessions, $this->createMock(StaffRepositoryInterface::class), $csrf, access: $access);
        self::assertSame(401, $staff->adminStaff($this->request('GET', '/api/admin/staff'))->statusCode());
        self::assertSame(401, $staff->adminAction($this->request('POST', '/api/admin/staff-action'))->statusCode());
        self::assertSame(401, $staff->profileChangeRequests($this->request('GET', '/api/admin/profile-change-requests'))->statusCode());

        $courses = new CourseController(
            $sessions,
            $csrf,
            new CourseService($this->createMock(CourseRepositoryInterface::class)),
            $access,
        );
        self::assertSame(401, $courses->adminIndex($this->request('GET', '/api/admin/courses'))->statusCode());
        self::assertSame(401, $courses->store($this->request('POST', '/api/admin/courses'))->statusCode());

        $documentation = new ApiDocumentationController($sessions, new ApiEndpointCatalog(), $access);
        self::assertSame(403, $documentation->index($this->request('GET', '/api/admin/api-docs'))->statusCode());

        $books = new BookController(
            $sessions,
            new BookQueryService($this->createMock(BookRepositoryInterface::class)),
            access: $access,
        );
        self::assertSame(401, $books->mutate($this->request('POST', '/api/staff/books', ['action' => 'archive', 'id' => 1]))->statusCode());

        $copies = new BookCopyController(
            $sessions,
            $this->createMock(BookAdministrationRepositoryInterface::class),
            new BookCopyMutationValidator(),
            $csrf,
            $access,
        );
        self::assertSame(401, $copies->mutate($this->request('POST', '/api/staff/book-copies', ['action' => 'delete', 'copy_id' => 1]))->statusCode());
    }

    public function testLibraryAideCanUseOperationalPageRoutesButNotAdminPages(): void
    {
        $store = $this->aideStore();
        $sessions = new SessionService($store);
        $authorization = new AuthorizationPolicy();
        $access = new StaffAccessPolicy();
        $authorizer = new SessionPageAccessAuthorizer(
            $sessions,
            $authorization,
            new AuthorizationMiddleware($authorization, $access),
            $access,
        );
        $table = new PageRouteTable(ProjectPaths::vanillaFrontend());

        foreach ([
            '/staff/aide/dashboard',
            '/staff/dashboard',
            '/staff/circulation',
            '/staff/students',
            '/staff/books',
            '/staff/reports',
            '/staff/notify',
        ] as $path) {
            self::assertTrue($authorizer->allows($this->request('GET', $path), $table->forPath($path)), $path);
        }

        self::assertFalse($authorizer->allows($this->request('GET', '/admin/staff'), $table->forPath('/admin/staff')));
        self::assertFalse($authorizer->allows($this->request('GET', '/admin/api-docs'), $table->forPath('/admin/api-docs')));
    }

    private function aideStore(): LibraryAideAuthorizationSessionStore
    {
        $store = new LibraryAideAuthorizationSessionStore();
        (new SessionService($store))->login(new Principal(91, Role::ADMIN, StaffAccessProfile::LIBRARY_AIDE));

        return $store;
    }

    /** @param array<string, mixed> $body */
    private function request(string $method, string $uri, array $body = []): ServerRequest
    {
        $_SERVER['REQUEST_METHOD'] = $method;
        $_SERVER['REQUEST_URI'] = $uri;
        $_POST = $body;

        return ServerRequest::fromGlobals();
    }
}

final class LibraryAideAuthorizationSessionStore implements SessionStoreInterface
{
    /** @var array<string, mixed> */
    private array $values = [];

    public function start(): void {}
    public function regenerate(): void {}
    public function id(): string { return 'library-aide-authorization-test'; }
    public function get(string $key): mixed { return $this->values[$key] ?? null; }
    public function set(string $key, mixed $value): void { $this->values[$key] = $value; }
    public function remove(string $key): void { unset($this->values[$key]); }
}
