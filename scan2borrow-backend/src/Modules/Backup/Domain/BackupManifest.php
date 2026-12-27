<?php

declare(strict_types=1);

namespace App\Modules\Backup\Domain;

final class BackupManifest
{
    public const FORMAT = 'scan2borrow-backup';
    public const VERSION = 1;

    /**
     * Canonical allowlist of Scan2Borrow-owned tables eligible for backup and restore.
     * Order respects typical parent-before-child dependencies.
     *
     * @var list<string>
     */
    public const ALLOWED_TABLES = [
        'courses',
        'users',
        'books',
        'book_titles',
        'book_copies',
        'keywords',
        'book_keywords',
        'book_title_keywords',
        'borrowing',
        'borrowing_transactions',
        'borrowing_items',
        'reservations',
        'renewal_requests',
        'barcode_print_batches',
        'barcode_print_batch_items',
        'profile_change_requests',
        'search_history',
        'book_views',
        'notifications',
        'return_notifications',
        'audit_events',
        'audit_log',
        'visitors',
        'visitor_borrowing',
        'visitor_notifications',
        'visitor_visit_history',
        'visitor_security_logs',
    ];

    /**
     * @param array<string, list<array<string, scalar|null>>> $tables
     */
    public static function checksum(array $tables): string
    {
        ksort($tables);
        $encoded = json_encode($tables, JSON_THROW_ON_ERROR | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);

        return hash('sha256', $encoded);
    }

    public static function isAllowedTable(string $table): bool
    {
        return in_array($table, self::ALLOWED_TABLES, true);
    }

    public static function isValidBackupId(string $id): bool
    {
        return preg_match('/\A[a-zA-Z0-9_-]{8,80}\z/', $id) === 1;
    }
}
