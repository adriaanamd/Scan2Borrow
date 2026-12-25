<?php

declare(strict_types=1);

namespace App\Modules\Guests\Presentation\Controllers;

use App\Shared\Presentation\Requests\ServerRequest;
use App\Shared\Presentation\Responses\JsonResponse;
use App\Modules\Guests\Application\DTO\GuestRegistrationRequest;
use App\Modules\Guests\Application\Services\GuestProfileCompletionService;
use App\Modules\Guests\Application\Services\GuestRegistrationCompletionService;
use App\Modules\Guests\Application\Services\GuestRegistrationService;
use App\Modules\Identity\Application\Services\CsrfService;
use App\Modules\Identity\Application\Services\SessionService;
use App\Modules\Registration\Application\Services\OtpDeliveryException;
use App\Modules\Registration\Application\Services\OtpService;
use InvalidArgumentException;


final readonly class GuestAuthController
{
    public function __construct(
        private GuestRegistrationService $registrations,
        private GuestRegistrationCompletionService $completion,
        private OtpService $otp,
        private SessionService $sessions,
        private CsrfService $csrf,
        private ?GuestProfileCompletionService $profileCompletion = null,
    ) {
    }

    public function register(ServerRequest $request): JsonResponse
    {
        $csrf = $this->csrfFailure($request);
        if ($csrf !== null) {
            return $csrf;
        }

        $body = $request->body();
        try {
            $result = $this->registrations->begin(new GuestRegistrationRequest(
                $this->string($body, 'firstname'),
                $this->string($body, 'middlename'),
                $this->string($body, 'lastname'),
                $this->string($body, 'suffix'),
                $this->string($body, 'gender'),
                $this->string($body, 'birthdate'),
                $this->string($body, 'contact_no'),
                $this->string($body, 'email'),
                $this->string($body, 'house_no'),
                $this->string($body, 'street'),
                $this->string($body, 'barangay'),
                $this->string($body, 'municipality'),
                $this->string($body, 'province'),
                $this->string($body, 'purpose'),
                $this->string($body, 'purpose_other'),
                $this->string($body, 'id_type'),
                $this->string($body, 'id_barcode'),
                $this->string($body, 'photo_data'),
            ));
        } catch (OtpDeliveryException $exception) {
            return new JsonResponse(503, ['ok' => false, 'errors' => [$exception->getMessage()]]);
        }
        if (!$result->successful()) {
            return new JsonResponse(422, ['ok' => false, 'errors' => [$result->message()]]);
        }

        $this->sessions->setGuestOtpToken((string) $result->barcode());

        return new JsonResponse(200, ['ok' => true, 'data' => ['redirect' => $request->applicationPath('/guest/verify-otp')]]);
    }

    public function verify(ServerRequest $request): JsonResponse
    {
        $csrf = $this->csrfFailure($request);
        if ($csrf !== null) {
            return $csrf;
        }

        $token = $this->sessions->guestOtpToken();
        $verified = str_starts_with($token, 'GUEST-UPD-')
            ? ($this->profileCompletion?->complete($token, $this->string($request->body(), 'otp')) ?? false)
            : $this->completion->complete($token, $this->string($request->body(), 'otp'));
        if (!$verified) {
            return new JsonResponse(422, ['ok' => false, 'errors' => ['Invalid or expired OTP code. Please try again.']]);
        }

        if (str_starts_with($token, 'GUEST-UPD-')) {
            $this->sessions->clearRegistrationState();

            return new JsonResponse(200, ['ok' => true, 'message' => 'Profile updated.', 'data' => ['redirect' => $request->applicationPath('/guest/profile')]]);
        }

        $this->sessions->clearRegistrationState();

        return new JsonResponse(200, ['ok' => true, 'data' => ['redirect' => $request->applicationPath('/guest/dashboard')]]);
    }

    public function resend(ServerRequest $request): JsonResponse
    {
        $csrf = $this->csrfFailure($request);
        if ($csrf !== null) {
            return $csrf;
        }

        try {
            $code = $this->otp->resend($this->sessions->guestOtpToken());
        } catch (OtpDeliveryException $exception) {
            return new JsonResponse(503, ['ok' => false, 'errors' => [$exception->getMessage()]]);
        }
        if ($code === null) {
            return new JsonResponse(422, ['ok' => false, 'errors' => ['Unable to resend OTP. Please try again later.']]);
        }

        return new JsonResponse(200, ['ok' => true, 'message' => 'New OTP code sent successfully!', 'data' => []]);
    }

    /** @param array<string, mixed> $body */
    private function string(array $body, string $key): string
    {
        $value = $body[$key] ?? '';

        return is_string($value) ? trim($value) : '';
    }

    private function csrfFailure(ServerRequest $request): ?JsonResponse
    {
        try {
            $this->csrf->assertValid($this->string($request->body(), 'csrf'));
        } catch (InvalidArgumentException $exception) {
            return new JsonResponse(419, ['ok' => false, 'errors' => [$exception->getMessage()]]);
        }

        return null;
    }
}
