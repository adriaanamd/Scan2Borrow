<?php

declare(strict_types=1);

namespace Tests\Feature;

use PHPUnit\Framework\TestCase;
use Tests\Support\ProjectPaths;

final class RenewalNotificationSchemaTest extends TestCase
{
    public function testReservationMigrationAllowsHoldAndRenewalNotificationTypes(): void
    {
        $migration = (string) file_get_contents(ProjectPaths::sql() . DIRECTORY_SEPARATOR . 'upgrade_reservations.sql');
        self::assertStringContainsString("'hold_available'", $migration);
        self::assertStringContainsString("'renewal_approved'", $migration);
        self::assertStringContainsString("'renewal_rejected'", $migration);
        self::assertStringContainsString('MODIFY `type` ENUM', $migration);
    }
}
