<?php

declare(strict_types=1);

use App\Modules\Notifications\Application\Services\BorrowerContactNotificationService;
use App\Modules\Notifications\Infrastructure\Persistence\PdoContactNotificationDeliveryRepository;
use App\Modules\Registration\Application\Services\SmsSenderFactory;
use App\Modules\Registration\Application\Services\SmtpEmailSender;
use App\Shared\Infrastructure\Database\DatabaseConfig;
use App\Shared\Infrastructure\Database\PdoConnectionFactory;

require dirname(__DIR__) . DIRECTORY_SEPARATOR . 'vendor' . DIRECTORY_SEPARATOR . 'autoload.php';

$limit = 50;
$maxAttempts = 5;
$rawArguments = $_SERVER['argv'] ?? [];
$arguments = is_array($rawArguments) ? array_slice($rawArguments, 1) : [];
foreach ($arguments as $argument) {
    if (!is_string($argument)) {
        continue;
    }
    if (str_starts_with($argument, '--limit=')) {
        $value = substr($argument, strlen('--limit='));
        if (ctype_digit($value) && (int) $value > 0) {
            $limit = (int) $value;
        }
    } elseif (str_starts_with($argument, '--max-attempts=')) {
        $value = substr($argument, strlen('--max-attempts='));
        if (ctype_digit($value) && (int) $value > 0) {
            $maxAttempts = (int) $value;
        }
    }
}

$pdo = (new PdoConnectionFactory())->create(DatabaseConfig::fromEnvironment());
$service = new BorrowerContactNotificationService(
    new PdoContactNotificationDeliveryRepository($pdo),
    new SmtpEmailSender(),
    SmsSenderFactory::create(),
);
$count = $service->processPending($limit, $maxAttempts);

fwrite(STDOUT, sprintf("Dispatched %d pending notification(s).%s", $count, PHP_EOL));
