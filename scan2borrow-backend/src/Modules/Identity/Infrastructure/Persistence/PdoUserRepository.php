<?php

declare(strict_types=1);

namespace App\Modules\Identity\Infrastructure\Persistence;

use App\Modules\Identity\Domain\Ports\UserRepositoryInterface;
use App\Modules\Identity\Domain\Role;
use App\Modules\Identity\Domain\StaffAccessProfile;
use App\Modules\Identity\Domain\UserAccount;
use DateTimeImmutable;
use PDO;



final class PdoUserRepository implements UserRepositoryInterface
{
    public function __construct(private readonly PDO $pdo)
    {
    }

    public function findByBarcode(string $barcode): ?UserAccount
    {
        $statement = $this->pdo->prepare('SELECT id, barcode, firstname, lastname, role, status, password_hash, failed_attempts, locked_until, access_profile FROM users WHERE barcode = :barcode LIMIT 1');
        $statement->execute(['barcode' => $barcode]);

        return $this->hydrateUser($statement->fetch());
    }

    public function findById(int $id): ?UserAccount
    {
        $statement = $this->pdo->prepare('SELECT id, barcode, firstname, lastname, role, status, password_hash, failed_attempts, locked_until, access_profile FROM users WHERE id = :id LIMIT 1');
        $statement->execute(['id' => $id]);

        return $this->hydrateUser($statement->fetch());
    }

    private function hydrateUser(mixed $row): ?UserAccount
    {
        if (!is_array($row)) {
            return null;
        }

        $role = is_string($row['role'] ?? null) ? Role::tryFrom($row['role']) : null;
        if ($role === null) {
            return null;
        }

        $name = trim($this->stringValue($row['firstname'] ?? '') . ' ' . $this->stringValue($row['lastname'] ?? ''));

        return new UserAccount(
            $this->intValue($row['id'] ?? 0),
            $this->stringValue($row['barcode'] ?? ''),
            $role,
            $this->stringValue($row['status'] ?? 'inactive'),
            is_string($row['password_hash'] ?? null) ? $row['password_hash'] : null,
            $this->intValue($row['failed_attempts'] ?? 0),
            is_string($row['locked_until'] ?? null) && $row['locked_until'] > date('Y-m-d H:i:s'),
            is_string($row['access_profile'] ?? null) ? StaffAccessProfile::tryFrom($row['access_profile']) : null,
            $name !== '' ? $name : null,
        );
    }

    public function isLocked(string $barcode): bool
    {
        $statement = $this->pdo->prepare('SELECT locked_until FROM users WHERE barcode = :barcode LIMIT 1');
        $statement->execute(['barcode' => $barcode]);
        $lockedUntil = $statement->fetchColumn();

        return is_string($lockedUntil) && $lockedUntil > date('Y-m-d H:i:s');
    }

    public function recordLoginFailure(?int $userId, string $barcode): void
    {
        if ($userId === null) {
            return;
        }

        $statement = $this->pdo->prepare('UPDATE users SET failed_attempts = failed_attempts + 1 WHERE id = :id AND barcode = :barcode');
        $statement->execute(['id' => $userId, 'barcode' => $barcode]);
    }

    public function lock(string $barcode, int $minutes): void
    {
        $lockedUntil = (new DateTimeImmutable())->modify('+' . max(1, $minutes) . ' minutes')->format('Y-m-d H:i:s');
        $statement = $this->pdo->prepare('UPDATE users SET locked_until = :locked_until WHERE barcode = :barcode');
        $statement->execute(['locked_until' => $lockedUntil, 'barcode' => $barcode]);
    }

    public function recordLoginSuccess(int $userId, string $barcode): void
    {
        $statement = $this->pdo->prepare('UPDATE users SET failed_attempts = 0, locked_until = NULL, last_login = NOW() WHERE id = :id AND barcode = :barcode');
        $statement->execute(['id' => $userId, 'barcode' => $barcode]);
    }

    private function intValue(mixed $value): int
    {
        return is_int($value) ? $value : (is_string($value) && is_numeric($value) ? (int) $value : 0);
    }

    private function stringValue(mixed $value): string
    {
        return is_string($value) ? $value : '';
    }
}
