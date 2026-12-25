<?php

declare(strict_types=1);

namespace App\Modules\Circulation\Application\DTO;

use App\Modules\Identity\Domain\Role;


final readonly class BulkBorrowRequest
{
    /** @param list<BulkBorrowItem> $items */
    public function __construct(
        public int $userId,
        public Role $role,
        public array $items,
        public ?string $requestedDueDate = null,
    ) {
    }
}
