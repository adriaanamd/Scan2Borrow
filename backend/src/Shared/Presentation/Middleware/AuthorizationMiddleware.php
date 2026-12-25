<?php

declare(strict_types=1);

namespace App\Shared\Presentation\Middleware;

use App\Modules\Identity\Domain\AuthorizationPolicy;
use App\Modules\Identity\Domain\Principal;
use App\Modules\Identity\Domain\Role;
use App\Modules\Identity\Domain\StaffAccessPolicy;
use App\Shared\Presentation\RequestContext;
use App\Shared\Presentation\Responses\RedirectResponse;

final class AuthorizationMiddleware
{
    public function __construct(
        private readonly AuthorizationPolicy $policy,
        private readonly ?StaffAccessPolicy $access = null,
    ) {
    }

    /**
     * @param list<Role> $allowedRoles
     */
    public function guard(
        RequestContext $context,
        array $allowedRoles,
        bool $guestOnly = false,
    ): ?RedirectResponse {
        if ($this->policy->allows($context->principal(), $allowedRoles, $guestOnly)) {
            return null;
        }

        return new RedirectResponse(302, $this->homeFor($context->principal()));
    }

    public function homeFor(?Principal $principal): string
    {
        if ($principal === null) {
            return '/login';
        }

        if ($principal->role() === Role::ADMIN && $this->access?->isLibraryAide($principal)) {
            return '/staff/aide/dashboard';
        }

        return match ($principal->role()) {
            Role::ADMIN, Role::LIBRARIAN => '/staff/dashboard',
            Role::STUDENT => '/student/dashboard',
            Role::TEACHER => '/teacher/dashboard',
            Role::GUEST => '/guest/dashboard',
        };
    }
}
