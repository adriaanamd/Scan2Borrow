<?php

declare(strict_types=1);

namespace App\Shared\Presentation\Controllers;

use App\Modules\Identity\Application\Services\SessionService;
use App\Modules\Identity\Domain\StaffAccessPolicy;
use App\Shared\Presentation\Documentation\ApiEndpointCatalog;
use App\Shared\Presentation\Requests\ServerRequest;
use App\Shared\Presentation\Responses\JsonResponse;

final readonly class ApiDocumentationController
{
    public function __construct(
        private SessionService $sessions,
        private ApiEndpointCatalog $catalog,
        private ?StaffAccessPolicy $access = null,
    ) {
    }

    public function index(ServerRequest $request): JsonResponse
    {
        $identity = $this->sessions->current();
        if ($identity === null) {
            return new JsonResponse(401, ['ok' => false, 'errors' => ['Authentication required.']]);
        }
        if (!($this->access ?? new StaffAccessPolicy())->isSystemAdmin($identity)) {
            return new JsonResponse(403, ['ok' => false, 'errors' => ['Administrator access required.']]);
        }

        return new JsonResponse(200, [
            'ok' => true,
            'data' => [
                'openapi' => '3.0.3',
                'title' => 'Scan2Borrow API',
                'endpoints' => $this->catalog->all(),
            ],
        ]);
    }
}
