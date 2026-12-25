<?php

declare(strict_types=1);

namespace App\Modules\Circulation\Application;

final readonly class StaffCirculationReturnRequest
{
    /**
     * @param list<int|string> $loanIds
     * @param list<string> $copyBarcodes
     */
    public function __construct(
        public int $borrowerId,
        public array $loanIds = [],
        public array $copyBarcodes = [],
    ) {
    }
}
