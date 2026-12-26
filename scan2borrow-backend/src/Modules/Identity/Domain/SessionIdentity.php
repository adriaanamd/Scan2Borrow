<?php

declare(strict_types=1);

namespace App\Modules\Identity\Domain;

final readonly class SessionIdentity
{
    public function __construct(
        private int $userId,
        private Role $role,
        private string $sessionId,
        private ?StaffAccessProfile $accessProfile = null,
        private ?string $name = null,
    ) {
    }

    public function userId(): int
    {
        return $this->userId;
    }

    public function role(): Role
    {
        return $this->role;
    }

    public function sessionId(): string
    {
        return $this->sessionId;
    }

    public function accessProfile(): ?StaffAccessProfile
    {
        return $this->accessProfile;
    }

    public function name(): ?string
    {
        return $this->name ?? null;
    }
}
