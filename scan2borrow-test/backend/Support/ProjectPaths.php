<?php

declare(strict_types=1);

namespace Tests\Support;

final class ProjectPaths
{
    public static function root(string ...$segments): string
    {
        return self::join(dirname(__DIR__, 3), ...$segments);
    }

    public static function backend(string ...$segments): string
    {
        return self::join(self::root('scan2borrow-backend'), ...$segments);
    }

    public static function frontend(string ...$segments): string
    {
        return self::join(self::root('scan2borrow-frontend'), ...$segments);
    }

    public static function vanillaFrontend(string ...$segments): string
    {
        return self::join(self::root('scan2borrow-frontend-vanilla'), ...$segments);
    }

    public static function sql(string ...$segments): string
    {
        return self::join(self::root('sql'), ...$segments);
    }

    public static function config(string ...$segments): string
    {
        return self::join(self::root('config'), ...$segments);
    }

    public static function tests(string ...$segments): string
    {
        return self::join(self::root('scan2borrow-test'), ...$segments);
    }

    private static function join(string $base, string ...$segments): string
    {
        if ($segments === []) {
            return $base;
        }

        $normalized = array_map(
            static fn (string $segment): string => trim(str_replace(['/', '\\'], DIRECTORY_SEPARATOR, $segment), DIRECTORY_SEPARATOR),
            $segments,
        );

        return $base . DIRECTORY_SEPARATOR . implode(DIRECTORY_SEPARATOR, $normalized);
    }
}
