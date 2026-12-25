<?php

declare(strict_types=1);

namespace App\Shared\Presentation\Middleware;

use App\Modules\Identity\Application\Services\SessionService;
use App\Modules\Identity\Domain\AuthorizationPolicy;
use App\Modules\Identity\Domain\Principal;
use App\Modules\Identity\Domain\StaffAccessPolicy;
use App\Modules\Identity\Domain\StaffAccessProfile;
use App\Shared\Presentation\Requests\ServerRequest;
use App\Shared\Presentation\Routing\PageAccessAuthorizerInterface;
use App\Shared\Presentation\Routing\PageRoute;

final class SessionPageAccessAuthorizer implements PageAccessAuthorizerInterface
{
    public function __construct(
        private readonly SessionService $sessions,
        private readonly AuthorizationPolicy $policy,
        private readonly AuthorizationMiddleware $middleware,
        private readonly ?StaffAccessPolicy $access = null,
    ) {
    }

    public function allows(ServerRequest $request, PageRoute $route): bool
    {
        if ($route->isPublic()) {
            return !$route->redirectsAuthenticated() || $this->principal() === null;
        }

        $principal = $this->principal();
        if (!$this->policy->allows(
            $principal,
            array_map(
                static fn (string $role): \App\Modules\Identity\Domain\Role => \App\Modules\Identity\Domain\Role::from($role),
                $route->allowedRoles(),
            ),
            $route->requiresGuest(),
        )) {
            return false;
        }

        return $this->profileAllows($principal, $route->requiredProfile());
    }

    public function denialLocation(ServerRequest $request, PageRoute $route): string
    {
        if ($route->requiresGuest()) {
            return $request->applicationPath('/guest/registration');
        }

        return $request->applicationPath($this->middleware->homeFor($this->principal()));
    }

    private function principal(): ?Principal
    {
        $identity = $this->sessions->current();
        if ($identity !== null) {
            return new Principal($identity->userId(), $identity->role(), $identity->accessProfile());
        }

        $guestId = $this->sessions->currentGuestId();

        return $guestId === null ? null : new Principal($guestId, \App\Modules\Identity\Domain\Role::GUEST);
    }

    private function profileAllows(?Principal $principal, ?StaffAccessProfile $requiredProfile): bool
    {
        if ($requiredProfile === null) {
            return true;
        }

        $access = $this->access ?? new StaffAccessPolicy();

        return $requiredProfile === StaffAccessProfile::SYSTEM_ADMIN
            ? $access->isSystemAdmin($principal)
            : $access->isLibraryAide($principal);
    }
}
