<?php

declare(strict_types=1);

namespace App\Modules\Renewals\Domain\Ports;

use App\Modules\Renewals\Domain\RenewalLoanSnapshot;


interface RenewalEligibilityRepositoryInterface
{
    public function loanForRenewal(int $loanId, int $userId): ?RenewalLoanSnapshot;

    public function activeHoldCountForTitle(int $titleId): int;

    public function accountInGoodStanding(int $userId): bool;
}
