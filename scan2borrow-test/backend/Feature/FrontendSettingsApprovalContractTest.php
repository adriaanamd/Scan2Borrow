<?php

declare(strict_types=1);

namespace Tests\Feature;

use PHPUnit\Framework\TestCase;
use Tests\Support\ProjectPaths;

final class FrontendSettingsApprovalContractTest extends TestCase
{
    public function testSettingsStylesExposeScopedSwissApprovalSurface(): void
    {
        foreach (['student', 'teacher'] as $role) {
            $path = ProjectPaths::vanillaFrontend() . DIRECTORY_SEPARATOR . 'features' . DIRECTORY_SEPARATOR . $role . DIRECTORY_SEPARATOR . 'pages' . DIRECTORY_SEPARATOR . 'settings' . DIRECTORY_SEPARATOR . 'settings.css';
            self::assertFileExists($path);
            $css = (string) file_get_contents($path);
            foreach (['background: #fff', '--profile-blue: #002fa7', '.profile-request-diff', '@media (prefers-reduced-motion: reduce)'] as $marker) {
                self::assertStringContainsString($marker, $css, $role . ' settings style marker: ' . $marker);
            }
            self::assertStringNotContainsString('.sidebar', $css);
            if ($role === 'teacher') {
                self::assertDoesNotMatchRegularExpression('/\.profile-request-(?:card|status)\s*\{[^}]*box-shadow:/s', $css);
            }
        }
    }
}
