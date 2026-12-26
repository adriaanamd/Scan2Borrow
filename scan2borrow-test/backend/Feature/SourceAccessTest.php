<?php

declare(strict_types=1);

namespace Tests\Feature;

use PHPUnit\Framework\TestCase;
use Tests\Support\ProjectPaths;

final class SourceAccessTest extends TestCase
{
    public function testApacheDeniesApplicationSourceDirectories(): void
    {
        $htaccessPath = ProjectPaths::root('.htaccess');
        self::assertFileExists($htaccessPath);

        $rules = file_get_contents($htaccessPath);
        self::assertIsString($rules);
        self::assertStringContainsString('frontend|scan2borrow-frontend-vanilla)/pages', $rules);
        self::assertStringContainsString('frontend|scan2borrow-frontend-vanilla)/features/.+\\.html', $rules);
        self::assertStringNotContainsString('frontend/features)(?:/|$)', $rules);
        self::assertStringContainsString('backend|scan2borrow-backend)/(?:src|tests|config', $rules);
        self::assertStringContainsString('[F,L', $rules);
        self::assertStringContainsString('THE_REQUEST', $rules);
        self::assertStringContainsString('backend|scan2borrow-backend)/public/index\\.php', $rules);
    }
}
