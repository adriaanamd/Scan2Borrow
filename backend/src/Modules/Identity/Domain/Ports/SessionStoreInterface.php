<?php

declare(strict_types=1);

namespace App\Modules\Identity\Domain\Ports;

interface SessionStoreInterface
{
    public function start(): void;

    public function regenerate(): void;

    public function id(): string;

    public function get(string $key): mixed;

    public function set(string $key, mixed $value): void;

    public function remove(string $key): void;
}
