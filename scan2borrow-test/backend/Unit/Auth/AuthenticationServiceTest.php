<?php

declare(strict_types=1);

namespace Tests\Unit\Auth;

use App\Modules\Identity\Application\Services\AuthenticationService;
use App\Modules\Identity\Application\Services\SessionService;
use App\Modules\Identity\Domain\Role;
use App\Modules\Identity\Domain\StaffAccessProfile;
use App\Modules\Identity\Domain\UserAccount;
use App\Modules\Identity\Domain\Ports\UserRepositoryInterface;
use PHPUnit\Framework\TestCase;

final class AuthenticationServiceTest extends TestCase
{
    public function testActiveBorrowerLogsInAndReceivesRoleHome(): void
    {
        $repository = new FakeUserRepository();
        $repository->add(new UserAccount(10, '2024001', Role::STUDENT, 'active', null, 0, false, null, 'Claire Abad'));
        $sessions = new AuthenticationSessionStore();
        $service = new AuthenticationService($repository, new SessionService($sessions));

        $result = $service->loginBorrower(' 2024001 ');

        self::assertTrue($result->successful());
        self::assertSame('/student/dashboard', $result->redirectPath());
        self::assertSame(10, $sessions->identity()?->userId());
        self::assertSame('Claire Abad', $sessions->identity()?->name());
    }

    public function testInactiveBorrowerIsRejectedWithCurrentMessage(): void
    {
        $repository = new FakeUserRepository();
        $repository->add(new UserAccount(11, '2024002', Role::STUDENT, 'inactive'));
        $service = new AuthenticationService($repository, new SessionService(new AuthenticationSessionStore()));

        $result = $service->loginBorrower('2024002');

        self::assertFalse($result->successful());
        self::assertSame('This account is inactive. Please see the librarian.', $result->message());
    }

    public function testStaffPasswordAndLockContractsArePreserved(): void
    {
        $repository = new FakeUserRepository();
        $repository->add(new UserAccount(
            12,
            'ADMIN001',
            Role::ADMIN,
            'active',
            password_hash('admin123', PASSWORD_DEFAULT),
        ));
        $service = new AuthenticationService($repository, new SessionService(new AuthenticationSessionStore()));

        self::assertSame(
            'Invalid staff password.',
            $service->loginStaff('ADMIN001', 'wrong')->message(),
        );
        self::assertSame(
            'No staff account found for that ID.',
            $service->loginStaff('2024001', 'admin123')->message(),
        );

        for ($attempt = 0; $attempt < 3; $attempt++) {
            $service->loginStaff('ADMIN001', 'wrong');
        }

        self::assertSame(
            'Too many failed attempts. Account locked for 15 minutes.',
            $service->loginStaff('ADMIN001', 'wrong')->message(),
        );
        self::assertSame(
            'Account temporarily locked due to too many failed attempts. Please try again later.',
            $service->loginStaff('ADMIN001', 'admin123')->message(),
        );
    }

    public function testStaffLoginUsesTheLoadedUserForLockState(): void
    {
        $repository = new FakeUserRepository();
        $repository->add(new UserAccount(
            13,
            'ADMIN002',
            Role::ADMIN,
            'active',
            password_hash('admin123', PASSWORD_DEFAULT),
        ));
        $service = new AuthenticationService($repository, new SessionService(new AuthenticationSessionStore()));

        $service->loginStaff('ADMIN002', 'wrong');

        self::assertSame(0, $repository->lockChecks);
    }

    public function testLibraryAideStaffLoginUsesTheAideWorkspace(): void
    {
        $repository = new FakeUserRepository();
        $repository->add(new UserAccount(
            14,
            'LIBRARY001',
            Role::ADMIN,
            'active',
            password_hash('library123', PASSWORD_DEFAULT),
            0,
            false,
            StaffAccessProfile::LIBRARY_AIDE,
        ));
        $sessions = new AuthenticationSessionStore();
        $service = new AuthenticationService($repository, new SessionService($sessions));

        $result = $service->loginStaff('LIBRARY001', 'library123');

        self::assertTrue($result->successful());
        self::assertSame('/staff/aide/dashboard', $result->redirectPath());
        self::assertSame(StaffAccessProfile::LIBRARY_AIDE, $sessions->identity()?->accessProfile());
    }
}

final class FakeUserRepository implements UserRepositoryInterface
{
    public int $lockChecks = 0;

    /**
     * @var array<string, UserAccount>
     */
    private array $users = [];

    public function add(UserAccount $user): void
    {
        $this->users[$user->barcode()] = $user;
    }

    public function findByBarcode(string $barcode): ?UserAccount
    {
        return $this->users[$barcode] ?? null;
    }

    public function findById(int $id): ?UserAccount
    {
        foreach ($this->users as $user) {
            if ($user->id() === $id) {
                return $user;
            }
        }

        return null;
    }

    public function isLocked(string $barcode): bool
    {
        $this->lockChecks++;

        return isset($this->users[$barcode]) && $this->users[$barcode]->locked();
    }

    public function recordLoginFailure(?int $userId, string $barcode): void
    {
        if (isset($this->users[$barcode])) {
            $this->users[$barcode] = $this->users[$barcode]->withFailedAttempts(
                $this->users[$barcode]->failedAttempts() + 1,
            );
        }
    }

    public function lock(string $barcode, int $minutes): void
    {
        if (isset($this->users[$barcode])) {
            $this->users[$barcode] = $this->users[$barcode]->lockedCopy();
        }
    }

    public function recordLoginSuccess(int $userId, string $barcode): void
    {
    }
}

final class AuthenticationSessionStore implements \App\Modules\Identity\Domain\Ports\SessionStoreInterface
{
    /**
     * @var array<string, mixed>
     */
    private array $values = [];

    private string $sessionId = 'authentication-session';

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

    public function identity(): ?\App\Modules\Identity\Domain\SessionIdentity
    {
        $identity = $this->values['scan2borrow.identity'] ?? null;

        return $identity instanceof \App\Modules\Identity\Domain\SessionIdentity ? $identity : null;
    }
}
