# Scan2Borrow

Scan2Borrow is a library management and borrowing system for Binalbagan Catholic College. It uses a vanilla HTML/CSS/JavaScript frontend with a framework-free modular-monolith backend and the existing MySQL schema. The backend requires a PHP2Shell-patched runtime: PHP 8.2.35+, 8.3.36+, 8.4.27+, or 8.5.12+ on the matching branch.

## Run locally

1. Put the project in `C:\xampp\htdocs\scan2borrow`.
2. For a fresh or disposable reset, import `sql/install.sql` once. It creates the complete current schema, seeds the default/sample records, and backfills the normalized borrowing model. This installer recreates Scan2Borrow-owned tables, so do not use it on a database whose data must be preserved. For an existing database, run the applicable upgrade scripts in this order: `upgrade.sql`, `upgrade_add_teacher_fields.sql`, `upgrade_approval_system.sql`, `upgrade_borrowing_control.sql`, `upgrade_notification_system.sql`, `upgrade_pending_status.sql`, `upgrade_security.sql`, `upgrade_library_aide_access.sql`, `upgrade_bulk_borrowing.sql`, `upgrade_approval_status_sync.sql`, `upgrade_return_approval.sql`, `upgrade_barcode_printing.sql`, `upgrade_copy_audit_trail.sql`, `upgrade_profile_change_requests.sql`, `upgrade_search_recommendations.sql`, `upgrade_courses.sql`, then `upgrade_theme_preference.sql`. Apply `upgrade_reservations.sql` after `upgrade_approval_system.sql` and `upgrade_bulk_borrowing.sql`, and apply `upgrade_renewals.sql` after `upgrade_bulk_borrowing.sql`, when those features are needed. Never run the fresh installer against an existing database that must be preserved.

### Staff access profiles

Fresh installs seed two staff accounts. `ADMIN001` remains the full system administrator with password `admin123`; `LIBRARY001` is the operational library aide with temporary password `library123`. Both passwords must be changed after first login. The aide keeps the database `admin` role for operational compatibility, while `access_profile = 'library_aide'` limits staff-account, permission, profile-approval, course, API documentation, and irreversible inventory actions.
3. Set `SCAN2BORROW_DB_HOST`, `SCAN2BORROW_DB_PORT`, `SCAN2BORROW_DB_NAME`, `SCAN2BORROW_DB_USER`, and `SCAN2BORROW_DB_PASSWORD` when the defaults are not suitable.
4. Start Apache and MySQL in XAMPP and open `http://localhost/scan2borrow/`.

Apache sends clean page and API routes through `backend/public/index.php`. Page files are feature-owned static HTML under `frontend/features`; they are streamed only after the server-side session and role policy has allowed the request.

### PHP runtime security

PHP2Shell (CVE-2026-109618 and CVE-2026-109619) is fixed in the PHP patch releases listed above. Upgrade the PHP runtime and restart every Apache/PHP worker before serving the application; the backend entrypoint also fails closed when an older or unknown branch is detected.

### Gmail registration email

Borrower registration lets the user choose whether the OTP is sent by email or cellphone number. The selected contact method is required; Gmail SMTP is used when email is selected. Guest-registration OTP behavior remains unchanged. Copy the variable names from `config/.env.example` into the local ignored `config/.env` file when setting up a new environment. The Gmail account must have 2-Step Verification enabled, and `MAIL_PASSWORD` must be a Gmail App Password rather than the normal account password.

The mailer uses `smtp.gmail.com` on port `587` with STARTTLS. `MAIL_FROM` defaults to the authenticated Gmail account, and `MAIL_FROM_NAME` controls the school-facing sender name. When testing email delivery, choose Email during registration, use an accessible address, complete the form, then enter the code received on the `/verify-otp` page. The same branded mail transport is used by staff borrower email notifications.

### TextBee registration SMS

Phone OTP delivery uses TextBee's REST API. Set `SMS_ENABLED=true`, `SMS_PROVIDER=textbee`, `SMS_API_KEY` to a TextBee API key, and `SMS_DEVICE_ID` to the paired Android device when a specific device should send the message. Set `SMS_SIM_SUBSCRIPTION_ID` to the active Android SIM subscription ID shown by TextBee (for example, `3`) so dual-SIM/default-SIM selection cannot send through the wrong radio. `SMS_COUNTRY_CODE=63` converts local Philippine numbers such as `09170000004` to the E.164 value `+639170000004`; numbers already supplied with `+` or `00` prefixes are preserved as international numbers. TextBee requires the sending Android device to be paired, enabled, online, and permitted to send SMS.

## Structure

```text
frontend/
  app/                   Application bootstrap, API, session, guards, and shared components
  features/              Auth, student, teacher, guest, and staff pages, entries, services, and models
  assets/css/            Preserved stylesheet and page styles
  assets/js/core/        Shared navbar, auth-brand, icon, media, and scanner helpers
  tests/                 Native Node frontend contract and parity tests
backend/
  public/index.php       Thin Apache entry point
  src/
    Bootstrap/           Application composition root
    Modules/             Identity, Registration, Catalog, Circulation, Guests,
                         Profiles, Reservations, Renewals, Recommendations,
                         Courses, Notifications, Audit, and Staff business modules
      <Module>/Domain/        Domain models, policies, and repository ports
      <Module>/Application/   Use cases, DTOs, validators, and application ports
      <Module>/Infrastructure/ PDO repositories and other adapters
      <Module>/Presentation/  HTTP controllers and route tables
    Shared/               HTTP primitives, database setup, and shared ports
  tests/                 PHPUnit contract and unit tests
sql/                     Canonical installer, schema, seed, dump, and upgrade scripts
uploads/                 Runtime photo storage
```

Backend modules follow the same four layers. `Bootstrap/ApplicationFactory` is
the composition root: it creates shared infrastructure, wires each module's
services and controllers, then combines the module route tables. Module source
and namespaces stay under `App\Modules\<Module>`; cross-module dependencies
are explicit imports, and database schema and public API paths remain unchanged.

### Bulk borrowing database model

Bulk borrowing uses `book_titles` for one catalog title and its total `quantity`, `book_copies` for individually barcoded physical copies, `borrowing_transactions` for one checkout session, and `borrowing_items` for each copy in that session. Available, reserved, and borrowed quantities are calculated from non-archived copy statuses. Fresh installs already contain this normalized schema and its seeded legacy-row backfill through `sql/install.sql`. Existing databases must run `sql/upgrade_bulk_borrowing.sql`, followed by `sql/upgrade_approval_status_sync.sql` to repair older approved requests whose item row still says `Pending`.

### Librarian-approved returns

Students, teachers, and guests can submit return requests, but submission only places the loan in the staff review queue. A librarian or administrator must approve the request before the loan gets a return date, the physical copy becomes available, or any reservation is advanced. Rejected requests remain active and require the book to be handed to staff again before resubmission.

### Inventory management

Staff inventory is managed in two levels: a catalog title stores shared metadata and total quantity, while each physical copy stores its own barcode, accession number, status, location, and loan dates. New titles may be created with any quantity; blank seed identifiers are generated for every copy. Edit title quantity from the inventory row, then use `View copies` to assign or correct individual identifiers and locations. A title quantity reduction archives available copies only and will refuse to remove copies involved in active loans. If the normalized tables are missing, inventory quantity operations return `Run sql/upgrade_bulk_borrowing.sql before managing quantities.`

### Printable barcodes

From a title's `View copies` panel, staff can export all active copies whose barcodes have not been exported before. Export generation permanently marks those physical copies as printed and stores an immutable batch snapshot. If no unprinted copy remains, the request is skipped. Existing batches can be exported again from their history without changing the printed state. The print-ready page uses the browser print dialog; choose `Save as PDF` to create the barcode-label PDF. Canceling that dialog does not reverse the printed marker because the irreversible step occurs when the export batch is generated.

### Profile change approval

Students and teachers can request changes to their name, contact details, academic or faculty information, and profile photo from Settings. Requests remain pending until an administrator reviews the before/after values in Admin > Staff. Barcode, role, status, password, and other security fields remain administrator-only. The request record retains the submitted values and final decision for business audit history.

### Search-based borrower recommendations

Student and teacher catalog shelves use a local content-based ranking over each borrower's latest 20 deliberate text searches. Terms are matched against normalized inventory keywords plus title, category, author, publisher, and description. Results are capped at five available titles, exclude the borrower's current loans, and fall back to newest available titles for a cold start. Search tracking is CSRF-protected and non-blocking; empty searches and filter-only changes are not stored.

The recommendation schema is **not** applied automatically when the application starts. Fresh installs already include it through `sql/install.sql`. Existing databases must run `sql/upgrade_search_recommendations.sql` last, after `sql/upgrade_bulk_borrowing.sql`. The migration is idempotent and adds the bounded history, keyword-mapping, full-text, availability, and current-loan indexes needed for concurrent local use. The complete second-checkout procedure, verification SQL, endpoint contract, and troubleshooting notes are in [`docs/SEARCH_RECOMMENDATIONS_SETUP.md`](docs/SEARCH_RECOMMENDATIONS_SETUP.md).

### Narrow mobile support

The frontend remains usable down to a 290px viewport without changing its visual language. Page controls and cards wrap at narrow widths, while dense tables and API/report details keep their existing surfaces and scroll internally when their content cannot be meaningfully compressed.

## Quality checks

```text
C:\xampp\php\php.exe backend\vendor\bin\phpunit --configuration=backend\phpunit.xml
C:\xampp\php\php.exe backend\vendor\bin\phpstan analyse --configuration=backend/phpstan.neon
```

The tests cover route authorization, clean-route gateway behavior, CSRF, authentication, borrower and guest workflows, inventory behavior, staff workflows, frontend markup/interaction contracts, and SQL/schema preservation.

## Security and compatibility

- Protected pages and APIs require a server-side session and role policy; typing a protected URL does not expose its HTML.
- State-changing requests require CSRF validation.
- PDO repositories retain the existing table names, columns, status values, and SQL behavior wherever possible.
- Credentials are read from environment variables; secrets are not stored in application source.
- The old procedural root entry points and duplicate `frontend/pages`, `frontend/assets/js/pages`, and `frontend/assets/js/guest` trees are removed. The public application surface is the clean route gateway plus static frontend assets.
