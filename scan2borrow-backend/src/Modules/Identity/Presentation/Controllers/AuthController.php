<?php

declare(strict_types=1);

namespace App\Modules\Identity\Presentation\Controllers;

use App\Shared\Presentation\Requests\ServerRequest;
use App\Shared\Presentation\Responses\JsonResponse;
use App\Shared\Presentation\Responses\RedirectResponse;
use App\Modules\Identity\Application\DTO\AuthenticationResult;
use App\Modules\Identity\Application\Ports\AuthenticationServiceInterface;
use App\Modules\Identity\Application\Services\CsrfService;
use App\Modules\Identity\Application\Services\SessionService;
use App\Modules\Guests\Domain\Ports\GuestIdentityProviderInterface;
use App\Modules\Identity\Domain\Ports\UserRepositoryInterface;
use App\Modules\Identity\Domain\Role;
use App\Modules\Identity\Domain\SessionIdentity;
use App\Modules\Preferences\Domain\Ports\ThemePreferenceRepositoryInterface;
use InvalidArgumentException;


final readonly class AuthController
{
    public function __construct(
        private SessionService $sessions,
        private CsrfService $csrf,
        private AuthenticationServiceInterface $authentication,
        private ?UserRepositoryInterface $users = null,
        private ?ThemePreferenceRepositoryInterface $themePreferences = null,
        private ?GuestIdentityProviderInterface $guestIdentity = null,
    ) {
    }

    public function session(ServerRequest $request): JsonResponse
    {
        $identity = $this->sessions->current();

        return new JsonResponse(200, [
            'ok' => true,
            'data' => $this->sessionData($identity),
        ]);
    }

    public function logout(ServerRequest $request): JsonResponse
    {
        try {
            $this->csrf->assertValid($this->submittedToken($request));
        } catch (InvalidArgumentException $exception) {
            return new JsonResponse(419, [
                'ok' => false,
                'errors' => [$exception->getMessage()],
            ]);
        }

        $this->sessions->logout();

        return new JsonResponse(200, ['ok' => true, 'data' => []]);
    }

    public function logoutLegacy(ServerRequest $request): RedirectResponse
    {
        $this->sessions->logout();

        return new RedirectResponse(302, $request->applicationPath('/login'));
    }

    public function loginBorrower(ServerRequest $request): JsonResponse
    {
        $csrfError = $this->csrfFailure($request);
        if ($csrfError !== null) {
            return $csrfError;
        }

        return $this->loginResult(
            $this->authentication->loginBorrower($this->stringBodyValue($request, 'barcode')),
            $request->applicationPrefix(),
        );
    }

    public function loginStaff(ServerRequest $request): JsonResponse
    {
        $csrfError = $this->csrfFailure($request);
        if ($csrfError !== null) {
            return $csrfError;
        }

        return $this->loginResult(
            $this->authentication->loginStaff(
                $this->stringBodyValue($request, 'barcode'),
                $this->stringBodyValue($request, 'password'),
            ),
            $request->applicationPrefix(),
        );
    }

    /**
     * @return array{authenticated: bool, csrf: string, user_id?: int, role?: string, name?: string, access_profile?: string, theme_preference?: string}
     */
    private function sessionData(?SessionIdentity $identity): array
    {
        $csrfToken = $this->csrf->token();
        if ($identity === null) {
            $guestId = $this->sessions->currentGuestId();
            if ($guestId !== null) {
                $guest = $this->guestIdentity?->current();
                $guestData = [
                    'authenticated' => true,
                    'csrf' => $csrfToken,
                    'user_id' => $guestId,
                    'role' => Role::GUEST->value,
                ];
                $guestName = trim($guest?->name() ?? '');
                if ($guestName !== '') {
                    $guestData['name'] = $guestName;
                }
                if ($this->themePreferences !== null) {
                    $guestData['theme_preference'] = $this->themePreferences->getVisitorTheme($guestId)->value;
                }

                return $guestData;
            }

            return ['authenticated' => false, 'csrf' => $csrfToken];
        }

        $data = [
            'authenticated' => true,
            'csrf' => $csrfToken,
            'user_id' => $identity->userId(),
            'role' => $identity->role()->value,
        ];

        $name = trim($identity->name() ?? '');
        if ($name === '' && $this->users !== null) {
            $name = trim($this->users->findById($identity->userId())?->name() ?? '');
        }
        if ($name !== '') {
            $data['name'] = $name;
        }

        if (in_array($identity->role(), [Role::ADMIN, Role::LIBRARIAN], true)
            && $identity->accessProfile() !== null) {
            $data['access_profile'] = $identity->accessProfile()->value;
        }

        if ($this->themePreferences !== null) {
            $data['theme_preference'] = $this->themePreferences->getUserTheme($identity->userId())->value;
        }

        return $data;
    }

    private function submittedToken(ServerRequest $request): string
    {
        return $this->stringBodyValue($request, 'csrf');
    }

    private function stringBodyValue(ServerRequest $request, string $key): string
    {
        $value = $request->body()[$key] ?? '';

        return is_string($value) ? $value : '';
    }

    private function csrfFailure(ServerRequest $request): ?JsonResponse
    {
        try {
            $this->csrf->assertValid($this->submittedToken($request));
        } catch (InvalidArgumentException $exception) {
            return new JsonResponse(419, [
                'ok' => false,
                'errors' => [$exception->getMessage()],
            ]);
        }

        return null;
    }

    private function loginResult(AuthenticationResult $result, string $prefix): JsonResponse
    {
        if (!$result->successful()) {
            if ($result->registrationRole() !== null) {
                return new JsonResponse(422, [
                    'ok' => false,
                    'data' => [
                        'registration_required' => true,
                        'role' => $result->registrationRole()->value,
                    ],
                    'errors' => [],
                ]);
            }

            $errors = $result->message() === '' ? ['Registration required.'] : [$result->message()];

            return new JsonResponse(422, ['ok' => false, 'errors' => $errors]);
        }

        return new JsonResponse(200, [
            'ok' => true,
            'data' => ['redirect' => $prefix . $result->redirectPath()],
        ]);
    }
}
