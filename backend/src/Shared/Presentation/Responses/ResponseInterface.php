<?php

declare(strict_types=1);

namespace App\Shared\Presentation\Responses;

interface ResponseInterface
{
    public function statusCode(): int;

    /**
     * @return array<string, string>
     */
    public function headers(): array;

    public function toString(): string;
}
