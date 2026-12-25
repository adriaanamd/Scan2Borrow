<?php

declare(strict_types=1);

namespace App\Modules\Recommendations\Presentation\Controllers;

use App\Shared\Presentation\Requests\ServerRequest;
use App\Shared\Presentation\Responses\JsonResponse;
use App\Modules\Identity\Application\Services\CsrfService;
use App\Modules\Identity\Application\Services\SessionService;
use App\Modules\Identity\Domain\Role;
use App\Modules\Identity\Domain\SessionIdentity;
use App\Modules\Recommendations\Application\Services\RecommendationService;
use App\Modules\Recommendations\Application\Services\SearchHistoryService;
use InvalidArgumentException;


final readonly class BorrowerRecommendationController
{
    public function __construct(
        private SessionService $sessions,
        private CsrfService $csrf,
        private SearchHistoryService $history,
        private RecommendationService $recommendations,
    ) {
    }

    public function recordSearch(ServerRequest $request): JsonResponse
    {
        $identity = $this->borrower();
        if ($identity === null) {
            return $this->unauthorized();
        }

        try {
            $this->csrf->assertValid($this->string($request->body(), 'csrf'));
        } catch (InvalidArgumentException $exception) {
            return new JsonResponse(419, ['ok' => false, 'errors' => [$exception->getMessage()]]);
        }

        try {
            $this->history->record($identity->userId(), $this->string($request->body(), 'search'));
        } catch (InvalidArgumentException $exception) {
            return new JsonResponse(422, ['ok' => false, 'errors' => [$exception->getMessage()]]);
        }

        return new JsonResponse(200, ['ok' => true, 'data' => ['recorded' => true]]);
    }

    public function index(ServerRequest $request): JsonResponse
    {
        $identity = $this->borrower();
        if ($identity === null) {
            return $this->unauthorized();
        }

        $result = $this->recommendations->forBorrower($identity->userId());

        return new JsonResponse(200, [
            'ok' => true,
            'data' => [
                'books' => $result->books(),
                'personalized' => $result->personalized(),
            ],
        ]);
    }

    private function borrower(): ?SessionIdentity
    {
        $identity = $this->sessions->current();

        return $identity !== null && in_array($identity->role(), [Role::STUDENT, Role::TEACHER], true)
            ? $identity
            : null;
    }

    private function unauthorized(): JsonResponse
    {
        return new JsonResponse(401, ['ok' => false, 'errors' => ['Borrower authentication required.']]);
    }

    /** @param array<string, mixed> $input */
    private function string(array $input, string $key): string
    {
        $value = $input[$key] ?? '';

        return is_string($value) ? trim($value) : '';
    }
}
