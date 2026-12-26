<?php

declare(strict_types=1);

namespace App\Modules\Preferences\Infrastructure\Persistence;

use App\Modules\Preferences\Domain\Ports\ThemePreferenceRepositoryInterface;
use App\Modules\Preferences\Domain\ThemePreference;
use PDO;
use PDOException;

final class PdoThemePreferenceRepository implements ThemePreferenceRepositoryInterface
{
    public function __construct(private readonly PDO $pdo)
    {
    }

    public function getUserTheme(int $userId): ThemePreference
    {
        try {
            $statement = $this->pdo->prepare(
                'SELECT theme_preference FROM users WHERE id = :id LIMIT 1'
            );
            $statement->execute(['id' => $userId]);

            return $this->hydrate($statement->fetchColumn());
        } catch (PDOException $exception) {
            if ($this->isMissingColumn($exception)) {
                return ThemePreference::LIGHT;
            }
            throw $exception;
        }
    }

    public function setUserTheme(int $userId, ThemePreference $theme): void
    {
        $statement = $this->pdo->prepare(
            'UPDATE users SET theme_preference = :theme WHERE id = :id'
        );
        $statement->execute([
            'theme' => $theme->value,
            'id' => $userId,
        ]);
    }

    public function getVisitorTheme(int $visitorId): ThemePreference
    {
        try {
            $statement = $this->pdo->prepare(
                'SELECT theme_preference FROM visitors WHERE id = :id LIMIT 1'
            );
            $statement->execute(['id' => $visitorId]);

            return $this->hydrate($statement->fetchColumn());
        } catch (PDOException $exception) {
            if ($this->isMissingColumn($exception)) {
                return ThemePreference::LIGHT;
            }
            throw $exception;
        }
    }

    public function setVisitorTheme(int $visitorId, ThemePreference $theme): void
    {
        $statement = $this->pdo->prepare(
            'UPDATE visitors SET theme_preference = :theme WHERE id = :id'
        );
        $statement->execute([
            'theme' => $theme->value,
            'id' => $visitorId,
        ]);
    }

    private function isMissingColumn(PDOException $exception): bool
    {
        return $exception->getCode() === '42S22'
            || str_contains($exception->getMessage(), 'Unknown column');
    }

    private function hydrate(mixed $value): ThemePreference
    {
        if (is_string($value)) {
            $parsed = ThemePreference::tryFrom(strtolower(trim($value)));
            if ($parsed !== null) {
                return $parsed;
            }
        }

        return ThemePreference::LIGHT;
    }
}
