<?php

declare(strict_types=1);

namespace App\Modules\Renewals\Application\Services;

use App\Modules\Renewals\Application\DTO\RenewalRequest;
use App\Modules\Renewals\Application\DTO\RenewalResult;
use App\Modules\Renewals\Application\Ports\RenewalEligibilityInterface;
use App\Modules\Renewals\Domain\Ports\RenewalRepositoryInterface;



final readonly class RenewalService
{
    public function __construct(
        private RenewalEligibilityInterface $eligibility,
        private RenewalRepositoryInterface $repository,
    ) {
    }

    public function request(RenewalRequest $request): RenewalResult
    {
        $eligibility = $this->eligibility->check($request->userId, $request->loanId);
        if (!$eligibility->eligible() || $eligibility->loan() === null || $eligibility->requestedDueDate() === null) {
            return RenewalResult::failure($eligibility->message());
        }

        $record = $this->repository->create(
            $request->loanId,
            $request->userId,
            $eligibility->loan()->dueDate,
            $eligibility->requestedDueDate(),
            $request->reason,
        );

        return RenewalResult::success('Renewal request submitted for librarian approval.', $record);
    }

    /** @return list<\App\Modules\Renewals\Domain\RenewalRecord> */
    public function list(int $userId): array
    {
        return $this->repository->listForUser($userId);
    }

    /** @return array{total: int, pending: int, approved: int, rejected: int} */
    public function summary(int $userId): array
    {
        $records = $this->list($userId);
        $summary = ['total' => count($records), 'pending' => 0, 'approved' => 0, 'rejected' => 0];
        foreach ($records as $record) {
            if (isset($summary[$record->status()->value])) {
                $summary[$record->status()->value]++;
            }
        }

        return $summary;
    }
}
