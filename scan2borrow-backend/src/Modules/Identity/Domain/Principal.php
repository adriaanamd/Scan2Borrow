<?php

declare(strict_types=1);

namespace App\Modules\Identity\Domain;

final readonly class Principal
{
    public function __construct(
        private int $id,
        private Role $role,
        private ?StaffAccessProfile $accessProfile = null,
        private ?string $name = null,
    ) {
    }

    public function id(): int
    {
        return $this->id;
    }

    public function role(): Role
    {
        return $this->role;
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
