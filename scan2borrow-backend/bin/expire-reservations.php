<?php

declare(strict_types=1);

use App\Modules\Reservations\Application\Services\HoldExpiryService;
use App\Modules\Reservations\Application\Services\ReservationAvailabilityService;
use App\Shared\Application\Services\SystemClock;
use App\Shared\Infrastructure\Database\DatabaseConfig;
use App\Shared\Infrastructure\Database\PdoConnectionFactory;
use App\Modules\Notifications\Infrastructure\Persistence\PdoCirculationNotificationRepository;
use App\Modules\Reservations\Infrastructure\Persistence\PdoHoldRepository;
use App\Modules\Reservations\Infrastructure\Persistence\PdoReservationCopyRepository;

require dirname(__DIR__) . DIRECTORY_SEPARATOR . 'vendor' . DIRECTORY_SEPARATOR . 'autoload.php';

$pdo = (new PdoConnectionFactory())->create(DatabaseConfig::fromEnvironment());
$holds = new PdoHoldRepository($pdo);
$notifications = new PdoCirculationNotificationRepository($pdo);
$count = (new HoldExpiryService(
    $holds,
    new PdoReservationCopyRepository($pdo),
    new ReservationAvailabilityService($holds, $notifications),
    new SystemClock(),
))->run();

fwrite(STDOUT, sprintf("Expired %d reservation offer(s).%s", $count, PHP_EOL));
