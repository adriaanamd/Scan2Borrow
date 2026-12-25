<?php

declare(strict_types=1);

namespace App\Shared\Presentation\Routing;

use App\Shared\Presentation\Requests\ServerRequest;

interface PageAccessAuthorizerInterface
{
    public function allows(ServerRequest $request, PageRoute $route): bool;

    public function denialLocation(ServerRequest $request, PageRoute $route): string;
}
