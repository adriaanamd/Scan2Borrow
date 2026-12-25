<?php

declare(strict_types=1);

namespace App\Shared\Presentation\Controllers;

use App\Modules\Identity\Application\Services\CsrfService;
use App\Shared\Presentation\Exceptions\HttpException;
use App\Shared\Presentation\Requests\ServerRequest;
use App\Shared\Presentation\Responses\HtmlResponse;
use App\Shared\Presentation\Responses\RedirectResponse;
use App\Shared\Presentation\Responses\ResponseInterface;
use App\Shared\Presentation\Routing\PageAccessAuthorizerInterface;
use App\Shared\Presentation\Routing\PageRoute;

final readonly class PageController
{
    public function __construct(
        private PageAccessAuthorizerInterface $authorizer,
        private ?CsrfService $csrf = null,
    ) {
    }

    public function __invoke(ServerRequest $request, PageRoute $route): ResponseInterface
    {
        if (!$this->authorizer->allows($request, $route)) {
            return new RedirectResponse(302, $this->authorizer->denialLocation($request, $route));
        }

        if (!is_file($route->templatePath()) || !is_readable($route->templatePath())) {
            throw new HttpException(404, ['Page not found.']);
        }

        $html = file_get_contents($route->templatePath());
        if ($html === false) {
            throw new HttpException(404, ['Page not found.']);
        }

        if ($this->csrf !== null) {
            $token = htmlspecialchars($this->csrf->token(), ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
            $injected = preg_replace(
                '/<meta\s+name="csrf"\s+content="[^"]*"\s*\/?\s*>/i',
                '<meta name="csrf" content="' . $token . '">',
                $html,
                1,
            );
            $html = is_string($injected) ? $injected : $html;
        }

        return new HtmlResponse(200, $html);
    }
}
