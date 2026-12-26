<?php

declare(strict_types=1);

namespace App\Modules\Preferences\Domain\Ports;

use App\Modules\Preferences\Domain\ThemePreference;

interface ThemePreferenceRepositoryInterface
{
    public function getUserTheme(int $userId): ThemePreference;

    public function setUserTheme(int $userId, ThemePreference $theme): void;

    public function getVisitorTheme(int $visitorId): ThemePreference;

    public function setVisitorTheme(int $visitorId, ThemePreference $theme): void;
}
