<?php

declare(strict_types=1);

namespace App\Modules\Renewals\Application\Ports;

use App\Modules\Renewals\Application\Services\RenewalEligibilityResult;

interface RenewalEligibilityInterface
{
    public function check(int $userId, int $loanId): RenewalEligibilityResult;

}
