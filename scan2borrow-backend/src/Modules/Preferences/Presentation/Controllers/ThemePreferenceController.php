<?php

declare(strict_types=1);

namespace App\Modules\Preferences\Presentation\Controllers;

use App\Modules\Identity\Application\Services\CsrfService;
use App\Modules\Identity\Application\Services\SessionService;
use App\Modules\Preferences\Domain\Ports\ThemePreferenceRepositoryInterface;
use App\Modules\Preferences\Domain\ThemePreference;
use App\Shared\Presentation\Requests\ServerRequest;
use App\Shared\Presentation\Responses\JsonResponse;
use InvalidArgumentException;

final readonly class ThemePreferenceController
{
    public function __construct(
        private SessionService $sessions,
        private CsrfService $csrf,
        private ThemePreferenceRepositoryInterface $preferences,
    ) {
    }

    public function show(ServerRequest $request): JsonResponse
    {
        $identity = $this->sessions->current();
        if ($identity !== null) {
            $theme = $this->preferences->getUserTheme($identity->userId());

            return new JsonResponse(200, [
                'ok' => true,
                'data' => [
                    'authenticated' => true,
                    'theme_preference' => $theme->value,
                ],
            ]);
        }

        $guestId = $this->sessions->currentGuestId();
        if ($guestId !== null) {
            $theme = $this->preferences->getVisitorTheme($guestId);

            return new JsonResponse(200, [
                'ok' => true,
                'data' => [
                    'authenticated' => true,
                    'theme_preference' => $theme->value,
                ],
            ]);
        }

        return new JsonResponse(200, [
            'ok' => true,
            'data' => [
                'authenticated' => false,
                'theme_preference' => ThemePreference::LIGHT->value,
            ],
        ]);
    }

    public function update(ServerRequest $request): JsonResponse
    {
        try {
            $this->csrf->assertValid($this->stringBodyValue($request, 'csrf'));
        } catch (InvalidArgumentException $exception) {
            return new JsonResponse(419, [
                'ok' => false,
                'errors' => [$exception->getMessage()],
            ]);
        }

        $rawTheme = strtolower(trim($this->stringBodyValue($request, 'theme')));
        if ($rawTheme === '') {
            $rawTheme = strtolower(trim($this->stringBodyValue($request, 'theme_preference')));
        }
        $theme = ThemePreference::tryFrom($rawTheme);
        if ($theme === null) {
            return new JsonResponse(422, [
                'ok' => false,
                'errors' => ['Theme preference must be "light" or "dark".'],
            ]);
        }

        $identity = $this->sessions->current();
        if ($identity !== null) {
            $this->preferences->setUserTheme($identity->userId(), $theme);

            return new JsonResponse(200, [
                'ok' => true,
                'message' => $theme === ThemePreference::DARK
                    ? 'Dark mode saved to your account.'
                    : 'Light mode saved to your account.',
                'data' => [
                    'theme_preference' => $theme->value,
                ],
            ]);
        }

        $guestId = $this->sessions->currentGuestId();
        if ($guestId !== null) {
            $this->preferences->setVisitorTheme($guestId, $theme);

            return new JsonResponse(200, [
                'ok' => true,
                'message' => $theme === ThemePreference::DARK
                    ? 'Dark mode saved to your visitor account.'
                    : 'Light mode saved to your visitor account.',
                'data' => [
                    'theme_preference' => $theme->value,
                ],
            ]);
        }

        return new JsonResponse(401, [
            'ok' => false,
            'errors' => ['Authentication required to save theme preference.'],
        ]);
    }

    private function stringBodyValue(ServerRequest $request, string $key): string
    {
        $value = $request->body()[$key] ?? '';

        return is_string($value) ? $value : '';
    }
}
