<?php

declare(strict_types=1);

namespace App\Modules\Backup\Domain\Ports;

use App\Modules\Backup\Domain\BackupRecord;

interface BackupRepositoryInterface
{
    public function createBackup(int $actorId): BackupRecord;

    /** @return list<BackupRecord> */
    public function listBackups(): array;

    public function readBackupJson(string $id): ?string;

    /**
     * @return array{
     *     restored_tables: int,
     *     restored_rows: int,
     *     row_counts: array<string, int>,
     *     checksum: string,
     *     verified: bool
     * }
     */
    public function restoreFromJson(string $rawJson): array;
}
