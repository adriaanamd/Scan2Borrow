<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Modules\Identity\Application\Services\CsrfService;
use App\Modules\Identity\Application\Services\SessionService;
use App\Modules\Identity\Domain\Ports\SessionStoreInterface;
use App\Modules\Identity\Domain\Principal;
use App\Modules\Identity\Domain\Role;
use App\Modules\Identity\Domain\StaffAccessProfile;
use App\Modules\Preferences\Domain\Ports\ThemePreferenceRepositoryInterface;
use App\Modules\Preferences\Domain\ThemePreference;
use App\Modules\Preferences\Presentation\Controllers\ThemePreferenceController;
use App\Shared\Presentation\Requests\ServerRequest;
use PHPUnit\Framework\TestCase;
use Tests\Support\ProjectPaths;

final class ThemePreferenceControllerTest extends TestCase
{
    private InMemoryThemeSessionStore $store;
    private InMemoryThemePreferenceRepository $preferences;
    private ThemePreferenceController $controller;
    private SessionService $sessions;
    private CsrfService $csrf;

    protected function setUp(): void
    {
        parent::setUp();

        $this->store = new InMemoryThemeSessionStore();
        $this->sessions = new SessionService($this->store);
        $this->csrf = new CsrfService($this->store);
        $this->preferences = new InMemoryThemePreferenceRepository();
        $this->controller = new ThemePreferenceController(
            $this->sessions,
            $this->csrf,
            $this->preferences,
        );
        $_SERVER['REQUEST_METHOD'] = 'GET';
        $_SERVER['REQUEST_URI'] = '/api/preferences/theme';
        $_POST = [];
    }

    protected function tearDown(): void
    {
        unset($_SERVER['REQUEST_METHOD'], $_SERVER['REQUEST_URI'], $_POST);
        parent::tearDown();
    }

    public function testShowDefaultsToLightWhenUnauthenticated(): void
    {
        $response = $this->controller->show(ServerRequest::fromGlobals());

        self::assertSame(200, $response->statusCode());
        self::assertSame(
            [
                'ok' => true,
                'data' => [
                    'authenticated' => false,
                    'theme_preference' => 'light',
                ],
            ],
            json_decode($response->toString(), true, 512, JSON_THROW_ON_ERROR),
        );
    }

    public function testUserRolesPersistAndReadThemePreference(): void
    {
        $roles = [
            [1, Role::ADMIN, StaffAccessProfile::SYSTEM_ADMIN],
            [2, Role::ADMIN, StaffAccessProfile::LIBRARY_AIDE],
            [3, Role::TEACHER, null],
            [4, Role::STUDENT, null],
        ];

        foreach ($roles as [$userId, $role, $profile]) {
            $this->sessions->login(new Principal($userId, $role, $profile));
            $token = $this->csrf->token();
            $_SERVER['REQUEST_METHOD'] = 'POST';
            $_POST = ['theme' => 'dark', 'csrf' => $token];

            $update = $this->controller->update(ServerRequest::fromGlobals());
            self::assertSame(200, $update->statusCode());
            self::assertSame(ThemePreference::DARK, $this->preferences->getUserTheme($userId));

            $_SERVER['REQUEST_METHOD'] = 'GET';
            $_POST = [];
            $show = $this->controller->show(ServerRequest::fromGlobals());
            self::assertSame(200, $show->statusCode());
            self::assertSame(
                [
                    'ok' => true,
                    'data' => [
                        'authenticated' => true,
                        'theme_preference' => 'dark',
                    ],
                ],
                json_decode($show->toString(), true, 512, JSON_THROW_ON_ERROR),
            );
        }
    }

    public function testGuestVisitorPersistsAndReadsThemePreference(): void
    {
        $this->sessions->loginGuest(42);
        $token = $this->csrf->token();
        $_SERVER['REQUEST_METHOD'] = 'POST';
        $_POST = ['theme' => 'dark', 'csrf' => $token];

        $update = $this->controller->update(ServerRequest::fromGlobals());
        self::assertSame(200, $update->statusCode());
        self::assertSame(ThemePreference::DARK, $this->preferences->getVisitorTheme(42));

        $_SERVER['REQUEST_METHOD'] = 'GET';
        $_POST = [];
        $show = $this->controller->show(ServerRequest::fromGlobals());
        self::assertSame(
            [
                'ok' => true,
                'data' => [
                    'authenticated' => true,
                    'theme_preference' => 'dark',
                ],
            ],
            json_decode($show->toString(), true, 512, JSON_THROW_ON_ERROR),
        );
    }

    public function testUpdateRejectsInvalidCsrfToken(): void
    {
        $this->sessions->login(new Principal(10, Role::STUDENT));
        $_SERVER['REQUEST_METHOD'] = 'POST';
        $_POST = ['theme' => 'dark', 'csrf' => str_repeat('0', 64)];

        $response = $this->controller->update(ServerRequest::fromGlobals());

        self::assertSame(419, $response->statusCode());
        self::assertSame(ThemePreference::LIGHT, $this->preferences->getUserTheme(10));
    }

    public function testUpdateRejectsInvalidThemeValue(): void
    {
        $this->sessions->login(new Principal(11, Role::TEACHER));
        $_SERVER['REQUEST_METHOD'] = 'POST';
        $_POST = ['theme' => 'neon', 'csrf' => $this->csrf->token()];

        $response = $this->controller->update(ServerRequest::fromGlobals());

        self::assertSame(422, $response->statusCode());
    }

    public function testUpdateRequiresAuthentication(): void
    {
        $_SERVER['REQUEST_METHOD'] = 'POST';
        $_POST = ['theme' => 'dark', 'csrf' => $this->csrf->token()];

        $response = $this->controller->update(ServerRequest::fromGlobals());

        self::assertSame(401, $response->statusCode());
    }

    public function testSchemaFilesIncludeThemePreferenceColumns(): void
    {
        $root = ProjectPaths::root();
        $installSql = (string) file_get_contents($root . DIRECTORY_SEPARATOR . 'sql' . DIRECTORY_SEPARATOR . 'install.sql');
        $upgradeSql = (string) file_get_contents($root . DIRECTORY_SEPARATOR . 'sql' . DIRECTORY_SEPARATOR . 'upgrade_theme_preference.sql');

        self::assertSame(2, substr_count($installSql, "`theme_preference` ENUM('light','dark') NOT NULL DEFAULT 'light'"));
        self::assertStringContainsString("TABLE_NAME = 'users'", $upgradeSql);
        self::assertStringContainsString("TABLE_NAME = 'visitors'", $upgradeSql);
        self::assertStringContainsString('theme_preference', $upgradeSql);
    }
}

final class InMemoryThemeSessionStore implements SessionStoreInterface
{
    /** @var array<string, mixed> */
    private array $values = [];
    private string $sessionId = 'theme-session';

    public function start(): void
    {
    }

    public function regenerate(): void
    {
        $this->sessionId .= '-next';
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
}

final class InMemoryThemePreferenceRepository implements ThemePreferenceRepositoryInterface
{
    /** @var array<int, ThemePreference> */
    private array $users = [];
    /** @var array<int, ThemePreference> */
    private array $visitors = [];

    public function getUserTheme(int $userId): ThemePreference
    {
        return $this->users[$userId] ?? ThemePreference::LIGHT;
    }

    public function setUserTheme(int $userId, ThemePreference $theme): void
    {
        $this->users[$userId] = $theme;
    }

    public function getVisitorTheme(int $visitorId): ThemePreference
    {
        return $this->visitors[$visitorId] ?? ThemePreference::LIGHT;
    }

    public function setVisitorTheme(int $visitorId, ThemePreference $theme): void
    {
        $this->visitors[$visitorId] = $theme;
    }
}
