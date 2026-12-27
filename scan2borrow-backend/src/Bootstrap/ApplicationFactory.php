<?php

declare(strict_types=1);

namespace App\Bootstrap;

use App\Modules\Audit\Application\Services\CopyHistoryService;
use App\Modules\Audit\Infrastructure\Persistence\PdoAuditEventRepository;
use App\Modules\Audit\Presentation\Controllers\CopyHistoryController;
use App\Modules\Audit\Presentation\Routing\CopyHistoryRouteTable;
use App\Modules\Backup\Application\Services\BackupService;
use App\Modules\Backup\Infrastructure\Persistence\PdoDatabaseBackupAdapter;
use App\Modules\Backup\Presentation\Controllers\BackupController;
use App\Modules\Backup\Presentation\Routing\BackupRouteTable;
use App\Modules\Catalog\Application\Services\BarcodePrintService;
use App\Modules\Catalog\Application\Services\BookArchiveService;
use App\Modules\Catalog\Application\Services\BookMutationService;
use App\Modules\Catalog\Application\Services\BookQueryService;
use App\Modules\Catalog\Application\Validators\BookCopyMutationValidator;
use App\Modules\Catalog\Application\Validators\BookMutationValidator;
use App\Modules\Catalog\Infrastructure\Persistence\PdoBarcodePrintRepository;
use App\Modules\Catalog\Infrastructure\Persistence\PdoBookRepository;
use App\Modules\Catalog\Presentation\Controllers\BarcodePrintController;
use App\Modules\Catalog\Presentation\Controllers\BookController;
use App\Modules\Catalog\Presentation\Controllers\BookCopyController;
use App\Modules\Catalog\Presentation\Routing\BarcodePrintRouteTable;
use App\Modules\Catalog\Presentation\Routing\BookRouteTable;
use App\Modules\Circulation\Application\Services\BorrowingService;
use App\Modules\Circulation\Application\Services\ReturnApprovalService;
use App\Modules\Circulation\Application\Services\ReturnService;
use App\Modules\Circulation\Application\StaffCirculationService;
use App\Modules\Circulation\Domain\BorrowingPolicy;
use App\Modules\Circulation\Infrastructure\Persistence\PdoBorrowerPortalRepository;
use App\Modules\Circulation\Infrastructure\Persistence\PdoBorrowingRepository;
use App\Modules\Circulation\Infrastructure\Persistence\PdoReturnApprovalRepository;
use App\Modules\Circulation\Infrastructure\Persistence\PdoStaffCirculationRepository;
use App\Modules\Circulation\Presentation\Controllers\BorrowerController;
use App\Modules\Circulation\Presentation\Routing\BorrowerRouteTable;
use App\Modules\Courses\Application\Services\CourseService;
use App\Modules\Courses\Infrastructure\Persistence\PdoCourseRepository;
use App\Modules\Courses\Presentation\Controllers\CourseController;
use App\Modules\Courses\Presentation\Routing\CourseRouteTable;
use App\Modules\Guests\Application\Services\GuestApprovalService;
use App\Modules\Guests\Application\Services\GuestBorrowingService;
use App\Modules\Guests\Application\Services\GuestPortalService;
use App\Modules\Guests\Application\Services\GuestProfileCompletionService;
use App\Modules\Guests\Application\Services\GuestProfileService;
use App\Modules\Guests\Application\Services\GuestRegistrationCompletionService;
use App\Modules\Guests\Application\Services\GuestRegistrationService;
use App\Modules\Guests\Application\Validators\GuestRegistrationValidator;
use App\Modules\Guests\Infrastructure\Persistence\PdoGuestApprovalRepository;
use App\Modules\Guests\Infrastructure\Persistence\PdoGuestBorrowingRepository;
use App\Modules\Guests\Infrastructure\Persistence\PdoGuestPortalRepository;
use App\Modules\Guests\Infrastructure\Persistence\PdoVisitorDetailsRepository;
use App\Modules\Guests\Infrastructure\Persistence\PdoVisitorNotificationRepository;
use App\Modules\Guests\Infrastructure\Persistence\PdoVisitorRegistrationRepository;
use App\Modules\Guests\Infrastructure\Session\PdoGuestIdentityProvider;
use App\Modules\Guests\Presentation\Controllers\GuestAuthController;
use App\Modules\Guests\Presentation\Controllers\GuestBorrowingController;
use App\Modules\Guests\Presentation\Controllers\GuestDetailsController;
use App\Modules\Guests\Presentation\Routing\GuestRouteTable;
use App\Modules\Identity\Application\Services\AuthenticationService;
use App\Modules\Identity\Application\Services\CsrfService;
use App\Modules\Identity\Application\Services\SessionService;
use App\Modules\Identity\Domain\AuthorizationPolicy;
use App\Modules\Identity\Domain\StaffAccessPolicy;
use App\Modules\Identity\Infrastructure\Persistence\PdoGuestIdentityRepository;
use App\Modules\Identity\Infrastructure\Persistence\PdoUserRepository;
use App\Modules\Identity\Infrastructure\Session\NativeSessionStore;
use App\Modules\Identity\Presentation\Controllers\AuthController;
use App\Modules\Identity\Presentation\Routing\AuthRouteTable;
use App\Modules\Notifications\Application\Services\BorrowerContactNotificationService;
use App\Modules\Notifications\Application\Services\BorrowerNotificationService;
use App\Modules\Notifications\Infrastructure\Persistence\PdoCirculationNotificationRepository;
use App\Modules\Notifications\Infrastructure\Persistence\PdoContactNotificationDeliveryRepository;
use App\Modules\Preferences\Infrastructure\Persistence\PdoThemePreferenceRepository;
use App\Modules\Preferences\Presentation\Controllers\ThemePreferenceController;
use App\Modules\Preferences\Presentation\Routing\ThemePreferenceRouteTable;
use App\Modules\Profiles\Application\Services\LocalPhotoStorage;
use App\Modules\Profiles\Application\Services\ProfileChangeRequestService;
use App\Modules\Profiles\Application\Validators\ProfileChangeRequestValidator;
use App\Modules\Profiles\Infrastructure\Persistence\PdoProfileChangeNotificationRepository;
use App\Modules\Profiles\Infrastructure\Persistence\PdoProfileChangeRequestRepository;
use App\Modules\Profiles\Presentation\Controllers\ProfileChangeRequestController;
use App\Modules\Profiles\Presentation\Routing\ProfileRouteTable;
use App\Modules\Recommendations\Application\Services\RecommendationService;
use App\Modules\Recommendations\Application\Services\SearchHistoryService;
use App\Modules\Recommendations\Infrastructure\Persistence\PdoRecommendationRepository;
use App\Modules\Recommendations\Infrastructure\Persistence\PdoSearchHistoryRepository;
use App\Modules\Recommendations\Presentation\Controllers\BorrowerRecommendationController;
use App\Modules\Recommendations\Presentation\Routing\RecommendationRouteTable;
use App\Modules\Registration\Application\Services\OtpService;
use App\Modules\Registration\Application\Services\RegistrationCompletionService;
use App\Modules\Registration\Application\Services\RegistrationService;
use App\Modules\Registration\Application\Services\SmsSenderFactory;
use App\Modules\Registration\Application\Services\SmtpEmailSender;
use App\Modules\Registration\Application\Validators\RegistrationValidator;
use App\Modules\Registration\Infrastructure\Persistence\PdoOtpRepository;
use App\Modules\Registration\Infrastructure\Persistence\PdoRegistrationAccountRepository;
use App\Modules\Registration\Presentation\Controllers\RegistrationController;
use App\Modules\Registration\Presentation\Routing\RegistrationRouteTable;
use App\Modules\Renewals\Application\Services\RenewalApprovalService;
use App\Modules\Renewals\Application\Services\RenewalEligibilityPolicy;
use App\Modules\Renewals\Application\Services\RenewalService;
use App\Modules\Renewals\Infrastructure\Persistence\PdoRenewalEligibilityRepository;
use App\Modules\Renewals\Infrastructure\Persistence\PdoRenewalRepository;
use App\Modules\Renewals\Presentation\Controllers\RenewalController;
use App\Modules\Renewals\Presentation\Controllers\StaffRenewalController;
use App\Modules\Renewals\Presentation\Routing\RenewalRouteTable;
use App\Modules\Renewals\Presentation\Routing\StaffRenewalRouteTable;
use App\Modules\Reservations\Application\Services\ReservationAvailabilityService;
use App\Modules\Reservations\Application\Services\ReservationService;
use App\Modules\Reservations\Infrastructure\Persistence\PdoHoldRepository;
use App\Modules\Reservations\Presentation\Controllers\ReservationController;
use App\Modules\Reservations\Presentation\Controllers\StaffReservationController;
use App\Modules\Reservations\Presentation\Routing\ReservationRouteTable;
use App\Modules\Reservations\Presentation\Routing\StaffReservationRouteTable;
use App\Modules\Staff\Infrastructure\Persistence\PdoStaffRepository;
use App\Modules\Staff\Presentation\Controllers\StaffController;
use App\Modules\Staff\Presentation\Routing\StaffRouteTable;
use App\Shared\Application\Services\SystemClock;
use App\Shared\Infrastructure\Database\DatabaseConfig;
use App\Shared\Infrastructure\Database\PdoConnectionFactory;
use App\Shared\Infrastructure\Database\PdoTransactionManager;
use App\Shared\Presentation\Controllers\ApiDocumentationController;
use App\Shared\Presentation\Controllers\PageController;
use App\Shared\Presentation\Documentation\ApiEndpointCatalog;
use App\Shared\Presentation\Middleware\AuthorizationMiddleware;
use App\Shared\Presentation\Middleware\SessionPageAccessAuthorizer;
use App\Shared\Presentation\Responses\ResponseEmitter;
use App\Shared\Presentation\Routing\PageRouteTable;
use App\Shared\Presentation\Routing\Router;

final class ApplicationFactory
{
    public static function create(string $environment = 'production'): Application
    {
        if ($environment === 'testing') {
            return new Application($environment);
        }

        $pdo = (new PdoConnectionFactory())->create(DatabaseConfig::fromEnvironment());
        $sessions = new SessionService(new NativeSessionStore());
        $accessPolicy = new StaffAccessPolicy();
        $csrf = new CsrfService(new NativeSessionStore());
        $otp = new OtpService(new PdoOtpRepository($pdo), new SystemClock(), SmsSenderFactory::create(), new SmtpEmailSender());
        $courseRepository = new PdoCourseRepository($pdo);
        $courseService = new CourseService($courseRepository);
        $registrationAccounts = new PdoRegistrationAccountRepository($pdo);
        $registration = new RegistrationController(
            new RegistrationService(new RegistrationValidator(), $registrationAccounts, $otp, $courseRepository),
            new RegistrationCompletionService($otp, $registrationAccounts, new LocalPhotoStorage(dirname(__DIR__, 3) . DIRECTORY_SEPARATOR . 'uploads', '/scan2borrow/uploads')),
            $otp,
            $sessions,
            $csrf,
        );
        $guestVisitors = new PdoVisitorRegistrationRepository($pdo);
        $guestIdentity = new PdoGuestIdentityProvider($sessions, $pdo);
        $themePreferences = new PdoThemePreferenceRepository($pdo);
        $themePreferenceController = new ThemePreferenceController($sessions, $csrf, $themePreferences);
        $userRepository = new PdoUserRepository($pdo);
        $authentication = new AuthenticationService($userRepository, $sessions, new PdoGuestIdentityRepository($pdo));
        $authController = new AuthController($sessions, $csrf, $authentication, $userRepository, $themePreferences, $guestIdentity);
        $auditRepository = new PdoAuditEventRepository($pdo);
        $bookRepository = new PdoBookRepository($pdo, $auditRepository);
        $bookController = new BookController(
            $sessions,
            new BookQueryService($bookRepository),
            new BookMutationService(new BookMutationValidator(), $bookRepository),
            new BookArchiveService($bookRepository),
            $csrf,
            $accessPolicy,
        );
        $bookCopyController = new BookCopyController(
            $sessions,
            $bookRepository,
            new BookCopyMutationValidator(),
            $csrf,
            $accessPolicy,
        );
        $searchHistoryRepository = new PdoSearchHistoryRepository($pdo);
        $recommendationController = new BorrowerRecommendationController(
            $sessions,
            $csrf,
            new SearchHistoryService($searchHistoryRepository),
            new RecommendationService(
                $searchHistoryRepository,
                new PdoRecommendationRepository($pdo),
            ),
        );
        $barcodePrintController = new BarcodePrintController(
            $sessions,
            new BarcodePrintService(new PdoBarcodePrintRepository($pdo, $auditRepository)),
            $csrf,
        );
        $contactNotifications = new BorrowerContactNotificationService(
            new PdoContactNotificationDeliveryRepository($pdo),
            new SmtpEmailSender(),
            SmsSenderFactory::create(),
        );
        $borrowings = new PdoBorrowingRepository($pdo, $auditRepository);
        $holds = new PdoHoldRepository($pdo);
        $reservationAvailability = new ReservationAvailabilityService(
            $holds,
            new PdoCirculationNotificationRepository($pdo),
        );
        $returnApprovalService = new ReturnApprovalService(
            new PdoReturnApprovalRepository($pdo, $auditRepository),
            new SystemClock(),
            20.0,
            $reservationAvailability,
        );
        $staffCirculation = new StaffCirculationService(
            new PdoStaffCirculationRepository($pdo, $auditRepository, $reservationAvailability, 3),
            new BorrowingPolicy(3, 7, 30, false),
            new SystemClock(),
            20.0,
            $contactNotifications,
        );
        $reservationService = new ReservationService($holds);
        $renewalRepository = new PdoRenewalRepository($pdo);
        $renewalService = new RenewalService(
            new RenewalEligibilityPolicy(
                new PdoRenewalEligibilityRepository($pdo),
                $renewalRepository,
                7,
            ),
            $renewalRepository,
        );
        $renewalApproval = new RenewalApprovalService(
            $renewalRepository,
            new PdoCirculationNotificationRepository($pdo),
            new SystemClock(),
        );
        $borrowerController = new BorrowerController(
            $sessions,
            $csrf,
            new BorrowingService($borrowings, new BorrowingPolicy(3, 7, 30, true), new SystemClock(), $contactNotifications),
            new ReturnService($borrowings),
            new PdoBorrowerPortalRepository($pdo),
        );
        $profileChangeService = new ProfileChangeRequestService(
            new PdoProfileChangeRequestRepository($pdo),
            new PdoProfileChangeNotificationRepository($pdo),
            new ProfileChangeRequestValidator(),
            new LocalPhotoStorage(dirname(__DIR__, 3) . DIRECTORY_SEPARATOR . 'uploads', '/scan2borrow/uploads'),
        );
        $profileChangeController = new ProfileChangeRequestController($sessions, $csrf, $profileChangeService);
        $reservationController = new ReservationController(
            $sessions,
            $csrf,
            $reservationService,
        );
        $staffReservationController = new StaffReservationController($sessions, $csrf, $reservationService);
        $renewalController = new RenewalController($sessions, $csrf, $renewalService);
        $staffRenewalController = new StaffRenewalController($sessions, $csrf, $renewalRepository, $renewalApproval);
        $guestBorrowing = new GuestBorrowingController(
            $guestIdentity,
            new GuestPortalService(new PdoGuestPortalRepository($pdo)),
            new GuestBorrowingService(
                new PdoGuestBorrowingRepository($pdo),
                new PdoVisitorNotificationRepository($pdo),
                3,
                new PdoTransactionManager($pdo),
                $contactNotifications,
            ),
            $csrf,
        );
        $visitorDetails = new PdoVisitorDetailsRepository($pdo);
        $guestDetails = new GuestDetailsController(
            $guestIdentity,
            $visitorDetails,
            new GuestProfileService($visitorDetails, $otp),
            $sessions,
            $csrf,
        );
        $guestAuth = new GuestAuthController(
            new GuestRegistrationService(new GuestRegistrationValidator(new SystemClock()), $guestVisitors, $otp),
            new GuestRegistrationCompletionService($otp, $guestVisitors, $sessions),
            $otp,
            $sessions,
            $csrf,
            new GuestProfileCompletionService($otp, $visitorDetails),
        );
        $courseController = new CourseController($sessions, $csrf, $courseService, $accessPolicy);
        $staffRepository = new PdoStaffRepository(
            $pdo,
            $auditRepository,
            new PdoCirculationNotificationRepository($pdo),
            $contactNotifications,
        );
        $staffController = new StaffController(
            $sessions,
            $staffRepository,
            $csrf,
            new GuestApprovalService(
                new PdoGuestApprovalRepository($pdo),
                new PdoVisitorNotificationRepository($pdo),
                $contactNotifications,
            ),
            new LocalPhotoStorage(dirname(__DIR__, 3) . DIRECTORY_SEPARATOR . 'uploads', '/scan2borrow/uploads'),
            new BorrowerNotificationService(
                $staffRepository,
                new SmtpEmailSender(),
                SmsSenderFactory::create(),
            ),
            $profileChangeService,
            $returnApprovalService,
            $staffCirculation,
            $accessPolicy,
        );
        $apiDocumentationController = new ApiDocumentationController($sessions, new ApiEndpointCatalog(), $accessPolicy);
        $backupController = new BackupController(
            $sessions,
            $csrf,
            new BackupService(new PdoDatabaseBackupAdapter(
                $pdo,
                dirname(__DIR__, 2) . DIRECTORY_SEPARATOR . 'var' . DIRECTORY_SEPARATOR . 'backups',
            )),
            $accessPolicy,
        );
        $apiRouter = new Router(array_merge(
            (new AuthRouteTable())->routes($authController),
            (new ThemePreferenceRouteTable())->routes($themePreferenceController),
            (new RegistrationRouteTable())->routes($registration),
            (new BookRouteTable())->routes($bookController, $bookCopyController),
            (new RecommendationRouteTable())->routes($recommendationController),
            (new BarcodePrintRouteTable())->routes($barcodePrintController),
            (new CopyHistoryRouteTable())->routes(new CopyHistoryController(
                $sessions,
                new CopyHistoryService($auditRepository),
            )),
            (new BorrowerRouteTable())->routes($borrowerController),
            (new ProfileRouteTable())->routes($profileChangeController),
            (new ReservationRouteTable())->routes($reservationController),
            (new StaffReservationRouteTable())->routes($staffReservationController),
            (new RenewalRouteTable())->routes($renewalController),
            (new StaffRenewalRouteTable())->routes($staffRenewalController),
            (new GuestRouteTable())->routes($guestBorrowing, $guestDetails, $guestAuth),
            (new CourseRouteTable())->routes($courseController),
            (new BackupRouteTable())->routes($backupController),
            (new StaffRouteTable())->routes($staffController, $apiDocumentationController),
        ));
        $policy = new AuthorizationPolicy();
        $pageController = new PageController(new SessionPageAccessAuthorizer(
            $sessions,
            $policy,
            new AuthorizationMiddleware($policy, $accessPolicy),
            $accessPolicy,
        ), $csrf);

        $root = dirname(__DIR__, 3);
        $frontendRoot = is_dir($root . DIRECTORY_SEPARATOR . 'frontend')
            ? $root . DIRECTORY_SEPARATOR . 'frontend'
            : $root . DIRECTORY_SEPARATOR . 'scan2borrow-frontend-vanilla';

        return new Application(
            $environment,
            $apiRouter,
            new PageRouteTable($frontendRoot),
            $pageController,
            new ResponseEmitter(),
        );
    }
}
