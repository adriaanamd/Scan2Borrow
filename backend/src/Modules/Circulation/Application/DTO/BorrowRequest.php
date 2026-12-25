<?php

declare(strict_types=1);

namespace App\Modules\Circulation\Application\DTO;

use App\Modules\Identity\Domain\Role;


final readonly class BorrowRequest
{
    public function __construct(
        public int $userId,
        public Role $role,
        public string $bookBarcode,
        public ?string $requestedDueDate = null,
    ) {
    }
}
