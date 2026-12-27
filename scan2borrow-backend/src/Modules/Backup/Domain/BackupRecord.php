<?php

declare(strict_types=1);

namespace App\Modules\Backup\Domain;

final readonly class BackupRecord
{
    /**
     * @param array<string, int> $rowCounts
     */
    public function __construct(
        public string $id,
        public string $filename,
        public string $createdAt,
        public int $createdBy,
        public int $sizeBytes,
        public string $checksum,
        public array $rowCounts,
    ) {
    }

    /**
     * @return array{
     *     id: string,
     *     filename: string,
     *     created_at: string,
     *     created_by: int,
     *     size_bytes: int,
     *     checksum: string,
     *     total_rows: int,
     *     table_count: int,
     *     row_counts: array<string, int>
     * }
     */
    public function toArray(): array
    {
        return [
            'id' => $this->id,
            'filename' => $this->filename,
            'created_at' => $this->createdAt,
            'created_by' => $this->createdBy,
            'size_bytes' => $this->sizeBytes,
            'checksum' => $this->checksum,
            'total_rows' => array_sum($this->rowCounts),
            'table_count' => count($this->rowCounts),
            'row_counts' => $this->rowCounts,
        ];
    }
}
