<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Modules\Identity\Application\Services\CsrfService;
use App\Modules\Identity\Application\DTO\AuthenticationResult;
use App\Modules\Identity\Application\Ports\AuthenticationServiceInterface;
use App\Modules\Identity\Application\Services\SessionService;
use App\Modules\Identity\Domain\Principal;
use App\Modules\Identity\Domain\Role;
use App\Modules\Identity\Domain\StaffAccessProfile;
use App\Modules\Identity\Presentation\Controllers\AuthController;
use App\Shared\Presentation\Requests\ServerRequest;
use App\Shared\Presentation\Responses\ResponseInterface;
use App\Modules\Identity\Domain\Ports\SessionStoreInterface;
use App\Modules\Identity\Domain\Ports\UserRepositoryInterface;
use App\Modules\Identity\Domain\UserAccount;
use PHPUnit\Framework\TestCase;

final class AuthControllerTest extends TestCase
{
    private AuthController $controller;

    private AuthControllerSessionStore $store;

    protected function setUp(): void
    {
        parent::setUp();

        $this->store = new AuthControllerSessionStore();
        $sessions = new SessionService($this->store);
        $this->controller = new AuthController(
            $sessions,
            new CsrfService($this->store),
            new AuthControllerAuthenticationService(),
        );
        $_SERVER['REQUEST_METHOD'] = 'POST';
        $_SERVER['REQUEST_URI'] = '/api/auth/logout';
    }

    protected function tearDown(): void
    {
        unset($_SERVER['REQUEST_METHOD'], $_SERVER['REQUEST_URI'], $_SERVER['SCRIPT_NAME'], $_POST);

        parent::tearDown();
    }

    public function testSessionEndpointExposesAuthenticatedState(): void
    {
        $this->store->setPrincipal(new Principal(33, Role::TEACHER));

        $response = $this->controller->session(ServerRequest::fromGlobals());

        self::assertSame(200, $response->statusCode());
        self::assertSame(
            [
                'ok' => true,
                'data' => [
                    'authenticated' => true,
                    'csrf' => (new CsrfService($this->store))->token(),
                    'user_id' => 33,
                    'role' => 'teacher',
                ],
            ],
            json_decode($response->toString(), true, 512, JSON_THROW_ON_ERROR),
        );
    }

    public function testSessionEndpointExposesLibraryAideAccessProfile(): void
    {
        $this->store->setPrincipal(new Principal(37, Role::ADMIN, StaffAccessProfile::LIBRARY_AIDE));

        $response = $this->controller->session(ServerRequest::fromGlobals());

        self::assertSame(200, $response->statusCode());
        self::assertSame(
            [
                'ok' => true,
                'data' => [
                    'authenticated' => true,
                    'csrf' => (new CsrfService($this->store))->token(),
                    'user_id' => 37,
                    'role' => 'admin',
                    'access_profile' => 'library_aide',
                ],
            ],
            json_decode($response->toString(), true, 512, JSON_THROW_ON_ERROR),
        );
    }

    public function testSessionEndpointExposesUserNameFromIdentity(): void
    {
        $this->store->setPrincipal(new Principal(38, Role::STUDENT, null, 'Claire Abad'));

        $response = $this->controller->session(ServerRequest::fromGlobals());

        self::assertSame(200, $response->statusCode());
        self::assertSame(
            [
                'ok' => true,
                'data' => [
                    'authenticated' => true,
                    'csrf' => (new CsrfService($this->store))->token(),
                    'user_id' => 38,
                    'role' => 'student',
                    'name' => 'Claire Abad',
                ],
            ],
            json_decode($response->toString(), true, 512, JSON_THROW_ON_ERROR),
        );
    }

    public function testSessionEndpointResolvesMissingNameFromUserRepository(): void
    {
        $users = new AuthControllerUserRepository([
            39 => new UserAccount(39, '2024009', Role::STUDENT, 'active', null, 0, false, null, 'Ada Lovelace'),
        ]);
        $controller = new AuthController(
            new SessionService($this->store),
            new CsrfService($this->store),
            new AuthControllerAuthenticationService(),
            $users,
        );
        $this->store->setPrincipal(new Principal(39, Role::STUDENT));

        $response = $controller->session(ServerRequest::fromGlobals());

        self::assertSame(200, $response->statusCode());
        self::assertSame(
            [
                'ok' => true,
                'data' => [
                    'authenticated' => true,
                    'csrf' => (new CsrfService($this->store))->token(),
                    'user_id' => 39,
                    'role' => 'student',
                    'name' => 'Ada Lovelace',
                ],
            ],
            json_decode($response->toString(), true, 512, JSON_THROW_ON_ERROR),
        );
    }

    public function testLogoutRequiresCsrfAndClearsSession(): void
    {
        $this->store->setPrincipal(new Principal(34, Role::STUDENT));
        $token = (new CsrfService($this->store))->token();
        $_POST = ['csrf' => $token];

        $response = $this->controller->logout(ServerRequest::fromGlobals());

        self::assertSame(200, $response->statusCode());
        self::assertNull((new SessionService($this->store))->current());
    }

    public function testInvalidLogoutTokenDoesNotClearSession(): void
    {
        $this->store->setPrincipal(new Principal(35, Role::ADMIN));
        $_POST = ['csrf' => str_repeat('0', 64)];

        $response = $this->controller->logout(ServerRequest::fromGlobals());

        self::assertSame(419, $response->statusCode());
        self::assertNotNull((new SessionService($this->store))->current());
    }

    public function testLegacyLogoutRedirectsBrowserToLogin(): void
    {
        $this->store->setPrincipal(new Principal(36, Role::STUDENT));
        $_SERVER['REQUEST_METHOD'] = 'GET';
        $_SERVER['REQUEST_URI'] = '/scan2borrow/logout';
        $_SERVER['SCRIPT_NAME'] = '/scan2borrow/backend/public/index.php';

        $response = $this->controller->logoutLegacy(ServerRequest::fromGlobals());

        self::assertInstanceOf(ResponseInterface::class, $response);
        self::assertSame(302, $response->statusCode());
        self::assertSame('/scan2borrow/login', $response->headers()['Location']);
        self::assertSame('', $response->toString());
        self::assertNull((new SessionService($this->store))->current());
    }
}

final class AuthControllerSessionStore implements SessionStoreInterface
{
    /**
     * @var array<string, mixed>
     */
    private array $values = [];

    private string $sessionId = 'auth-controller-session';

    public function start(): void
    {
    }

    public function regenerate(): void
    {
        $this->sessionId .= '-regenerated';
    }

    public function id(): string
    {
        return $this->sessionId;
    }

    public function get(string $key): mixed
    {
        return $this->values[$key] ?? null;
    }

    public function set(string $key, mixed $value): void
    {
        $this->values[$key] = $value;
    }

    public function remove(string $key): void
    {
        unset($this->values[$key]);
    }

    public function setPrincipal(Principal $principal): void
    {
        (new SessionService($this))->login($principal);
    }
}

final class AuthControllerAuthenticationService implements AuthenticationServiceInterface
{
    public function loginBorrower(string $barcode): AuthenticationResult
    {
        return AuthenticationResult::failure('not used in this test');
    }

    public function loginStaff(string $barcode, string $password): AuthenticationResult
    {
        return AuthenticationResult::failure('not used in this test');
    }
}

final class AuthControllerUserRepository implements UserRepositoryInterface
{
    /**
     * @param array<int, UserAccount> $users
     */
    public function __construct(private array $users = [])
    {
    }

    public function findByBarcode(string $barcode): ?UserAccount
    {
        foreach ($this->users as $user) {
            if ($user->barcode() === $barcode) {
                return $user;
            }
        }

        return null;
    }

    public function findById(int $id): ?UserAccount
    {
        return $this->users[$id] ?? null;
    }

    public function isLocked(string $barcode): bool
    {
        return false;
    }

    public function recordLoginFailure(?int $userId, string $barcode): void
    {
    }

    public function lock(string $barcode, int $minutes): void
    {
    }

    public function recordLoginSuccess(int $userId, string $barcode): void
    {
    }
}
