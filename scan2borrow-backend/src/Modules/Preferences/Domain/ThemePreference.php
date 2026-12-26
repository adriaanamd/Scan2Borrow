<?php

declare(strict_types=1);

namespace App\Modules\Preferences\Domain;

enum ThemePreference: string
{
    case LIGHT = 'light';
    case DARK = 'dark';
}
