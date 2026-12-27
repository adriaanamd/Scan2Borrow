<?php

declare(strict_types=1);

namespace App\Shared\Presentation\Documentation;

final class ApiEndpointCatalog
{
    /** @return list<array{method: string, path: string, tag: string, summary: string, description: string, auth: string, parameters: list<string>, response: string}> */
    public function all(): array
    {
        return array_values(array_map(
            static fn (ApiEndpoint $endpoint): array => $endpoint->toArray(),
            [
                $this->endpoint('GET', '/api/auth/session', 'Authentication', 'Read the current session', 'Returns the signed-in borrower, guest, or staff session.', 'Authenticated session', [], 'JSON session identity or an unauthenticated state.'),
                $this->endpoint('GET', '/api/preferences/theme', 'Preferences', 'Read the saved theme preference', 'Returns the authenticated account or visitor theme preference stored in the database.', 'Public or authenticated session', [], 'JSON light or dark theme preference.'),
                $this->endpoint('POST', '/api/preferences/theme', 'Preferences', 'Update the saved theme preference', 'Persists light or dark mode in the database for the current administrator, library aide, librarian, teacher, student, or guest account.', 'Authenticated session', ['Body: theme=light|dark, csrf'], 'JSON confirmation and saved theme preference.'),
                $this->endpoint('POST', '/api/auth/logout', 'Authentication', 'Log out the current session', 'Invalidates the current session and rotates the session identifier.', 'Authenticated session', ['Body: csrf'], 'JSON success response with a redirect path.'),
                $this->endpoint('GET', '/logout', 'Authentication', 'Legacy logout route', 'Compatibility route for navigation links that log out through a browser request.', 'Authenticated session', [], 'HTTP redirect to the login page.'),
                $this->endpoint('POST', '/api/auth/borrower/login', 'Authentication', 'Sign in a borrower by barcode', 'Authenticates a student or teacher using an ID barcode.', 'Public', ['Body: barcode'], 'JSON authentication result or registration requirement.'),
                $this->endpoint('POST', '/api/auth/student/login', 'Authentication', 'Sign in through the student login alias', 'Compatibility alias for borrower barcode login.', 'Public', ['Body: barcode'], 'JSON authentication result or registration requirement.'),
                $this->endpoint('POST', '/api/auth/staff/login', 'Authentication', 'Sign in a staff member', 'Authenticates an administrator or librarian with barcode and password.', 'Public', ['Body: barcode, password'], 'JSON authentication result with the staff dashboard redirect.'),
                $this->endpoint('POST', '/api/auth/register', 'Authentication', 'Begin borrower registration', 'Creates a pending student or teacher registration and sends an OTP through the selected email or cellphone channel.', 'Public', ['Body: barcode, role, profile fields, otp_channel=email|phone, photo_data'], 'JSON registration result with OTP verification redirect and selected channel.'),
                $this->endpoint('POST', '/api/auth/otp', 'Authentication', 'Verify borrower registration OTP', 'Completes the pending borrower registration after OTP validation.', 'Registration session', ['Body: otp'], 'JSON success response with login redirect.'),
                $this->endpoint('POST', '/api/auth/otp/resend', 'Authentication', 'Resend borrower registration OTP', 'Sends a replacement OTP for the pending borrower registration.', 'Registration session', ['Body: csrf'], 'JSON success response.'),

                $this->endpoint('GET', '/api/books', 'Books', 'List the staff book inventory', 'Returns inventory records for staff inventory management.', 'Admin or librarian', ['Query: search, status, category, floor'], 'JSON inventory list and filter metadata.'),
                $this->endpoint('GET', '/api/student/books', 'Books', 'Search available books', 'Returns the borrower catalog with availability and borrower-specific state.', 'Student or teacher', ['Query: search, category_name, status, floor, sort'], 'JSON book list, categories, floors, and total.'),
                $this->endpoint('GET', '/api/student/recommendations', 'Books', 'Read student recommendations', 'Returns up to five available books ranked from the authenticated student’s recent searches, with newest-book fallback for a cold start.', 'Student only', [], 'JSON recommended books and a personalized flag.'),
                $this->endpoint('GET', '/api/teacher/recommendations', 'Books', 'Read teacher recommendations', 'Returns up to five available books ranked from the authenticated teacher’s recent searches, with newest-book fallback for a cold start.', 'Teacher only', [], 'JSON recommended books and a personalized flag.'),
                $this->endpoint('POST', '/api/student/search-history', 'Books', 'Record a student search', 'Records one deliberate non-empty catalog search for later content-based recommendations.', 'Student only', ['Body: search, csrf'], 'JSON confirmation that the search was recorded.'),
                $this->endpoint('POST', '/api/teacher/search-history', 'Books', 'Record a teacher search', 'Records one deliberate non-empty catalog search for later content-based recommendations.', 'Teacher only', ['Body: search, csrf'], 'JSON confirmation that the search was recorded.'),
                $this->endpoint('POST', '/api/books', 'Books', 'Create or update a book', 'Creates a new physical copy or updates an existing inventory record.', 'Admin or librarian', ['Body: action, book fields, csrf'], 'JSON mutation result.'),
                $this->endpoint('GET', '/api/book-copies', 'Books', 'List physical copies for a title', 'Returns every active or archived physical copy belonging to one catalog title.', 'Admin or librarian', ['Query: title_id'], 'JSON copy list with barcode, accession, status, location, and loan dates.'),
                $this->endpoint('POST', '/api/book-copies', 'Books', 'Manage a physical copy', 'Updates, archives, restores, or permanently deletes physical copies by copy ID.', 'Admin or librarian', ['Body: action, copy_id or ids, copy fields, csrf'], 'JSON copy mutation result or a targeted 422 validation message.'),
                $this->endpoint('GET', '/api/barcode-print-batches', 'Books', 'Read barcode export history', 'Returns immutable barcode export batches for a title or one previously generated batch by token.', 'Admin or librarian', ['Query: title_id or batch_token'], 'JSON export history or immutable label snapshot.'),
                $this->endpoint('POST', '/api/barcode-print-batches', 'Books', 'Export unprinted barcodes', 'Creates one irreversible export batch for all active, unprinted physical copies of a title. The browser can save the returned print page as PDF.', 'Admin or librarian', ['Body: title_id, csrf'], 'JSON batch labels, or a skipped result when all active copies were already exported.'),
                $this->endpoint('GET', '/api/staff/copy-history', 'Staff', 'Read a physical copy audit trail', 'Returns the complete recorded lifetime of one physical copy, including acquisition, circulation, returns, status changes, printing, and archival actions.', 'Admin or librarian', ['Query: barcode'], 'JSON copy identity and reverse chronological business audit events.'),

                $this->endpoint('GET', '/api/student/dashboard', 'Borrower', 'Read the student dashboard', 'Returns the current borrower profile, loan stats, current loans, and recommendations.', 'Student or teacher', [], 'JSON borrower dashboard data.'),
                $this->endpoint('GET', '/api/teacher/dashboard', 'Borrower', 'Read the teacher dashboard', 'Returns the current teacher profile, loan stats, current loans, and recommendations.', 'Student or teacher', [], 'JSON borrower dashboard data.'),
                $this->endpoint('GET', '/api/student/history', 'Borrower', 'Read borrowing history', 'Returns the authenticated borrower’s complete borrowing history.', 'Student or teacher', [], 'JSON borrowing history list.'),
                $this->endpoint('GET', '/api/student/activity', 'Borrower', 'Read student account activity', 'Returns the complete account activity timeline for the authenticated student.', 'Student only', [], 'JSON student activity timeline.'),
                $this->endpoint('GET', '/api/teacher/activity', 'Borrower', 'Read teacher account activity', 'Returns the complete account activity timeline for the authenticated teacher.', 'Teacher only', [], 'JSON teacher activity timeline.'),
                $this->endpoint('GET', '/api/receipt', 'Borrower', 'Read a borrowing receipt', 'Returns a receipt only when its transaction belongs to the authenticated borrower.', 'Student or teacher', ['Query: code'], 'JSON receipt with borrower, book, dates, and status.'),
                $this->endpoint('POST', '/api/student/borrow', 'Borrower', 'Submit a borrow request', 'Creates a pending borrow request subject to the three-book capacity rule and staff approval.', 'Student or teacher', ['Body: action=borrow, book_barcode, due_date, csrf'], 'JSON transaction code and request message.'),
                $this->endpoint('POST', '/api/student/return', 'Borrower', 'Submit a return request', 'Submits a return request by barcode or transaction code for librarian verification; staff approval completes the return.', 'Student or teacher', ['Body: action=return_unified, return_input, csrf'], 'JSON return request result.'),
                $this->endpoint('POST', '/api/student/dashboard', 'Borrower', 'Borrower dashboard action', 'Compatibility action endpoint for borrower dashboard forms.', 'Student or teacher', ['Body: action, borrowing fields, csrf'], 'JSON borrowing or return result.'),
                $this->endpoint('POST', '/api/teacher/dashboard', 'Borrower', 'Teacher dashboard action', 'Compatibility action endpoint for teacher dashboard forms.', 'Student or teacher', ['Body: action, borrowing fields, csrf'], 'JSON borrowing or return result.'),
                $this->endpoint('GET', '/api/student/settings', 'Borrower', 'Read student profile settings', 'Returns the authenticated student profile and any pending profile change request.', 'Student only', [], 'JSON editable profile and request status.'),
                $this->endpoint('POST', '/api/student/settings', 'Borrower', 'Request student profile changes', 'Submits student profile and photo changes for administrator approval.', 'Student only', ['Body: profile fields, photo_data, csrf'], 'JSON pending request ID and message.'),
                $this->endpoint('GET', '/api/teacher/settings', 'Borrower', 'Read teacher profile settings', 'Returns the authenticated teacher profile and any pending profile change request.', 'Teacher only', [], 'JSON editable profile and request status.'),
                $this->endpoint('POST', '/api/teacher/settings', 'Borrower', 'Request teacher profile changes', 'Submits teacher profile and photo changes for administrator approval.', 'Teacher only', ['Body: profile fields, photo_data, csrf'], 'JSON pending request ID and message.'),

                $this->endpoint('GET', '/api/guest/dashboard', 'Guest', 'Read the guest dashboard', 'Returns the current visitor profile, borrowing summary, visits, and security activity.', 'Guest session', [], 'JSON guest dashboard data.'),
                $this->endpoint('GET', '/api/guest/books', 'Guest', 'Browse guest books', 'Returns available catalog records for a guest visitor.', 'Guest session', ['Query: search, category, floor, id'], 'JSON book list and total.'),
                $this->endpoint('GET', '/api/guest/history', 'Guest', 'Read guest borrowing history', 'Returns filtered visitor borrowing history.', 'Guest session', ['Query: status, from, to'], 'JSON visitor borrowing history.'),
                $this->endpoint('GET', '/api/guest/borrowed', 'Guest', 'Read active guest loans', 'Returns the visitor’s released books, including returns awaiting librarian verification.', 'Guest session', [], 'JSON active visitor loans.'),
                $this->endpoint('GET', '/api/guest/receipt', 'Guest', 'Read a guest receipt', 'Returns a receipt scoped to the current visitor.', 'Guest session', ['Query: id'], 'JSON visitor receipt.'),
                $this->endpoint('POST', '/api/guest/borrow', 'Guest', 'Submit a guest borrow request', 'Creates a visitor borrow request with verification photo.', 'Guest session', ['Body: book_id, verification_photo, csrf'], 'JSON pending request result.'),
                $this->endpoint('POST', '/api/guest/return', 'Guest', 'Submit a guest return request', 'Creates a return verification request for a released visitor loan.', 'Guest session', ['Body: barcode, photo_data, csrf'], 'JSON return request result.'),
                $this->endpoint('GET', '/api/guest/profile', 'Guest', 'Read guest profile', 'Returns the current visitor profile.', 'Guest session', [], 'JSON visitor profile.'),
                $this->endpoint('POST', '/api/guest/profile', 'Guest', 'Update guest profile', 'Updates editable visitor details after CSRF validation.', 'Guest session', ['Body: profile fields, csrf'], 'JSON profile update result.'),
                $this->endpoint('GET', '/api/guest/pass', 'Guest', 'Read guest visitor pass', 'Returns the current visitor pass data.', 'Guest session', [], 'JSON visitor pass.'),
                $this->endpoint('POST', '/api/auth/guest/register', 'Guest', 'Begin guest registration', 'Creates a pending guest visitor registration and sends an OTP.', 'Public', ['Body: visitor registration fields, photo_data, csrf'], 'JSON registration result.'),
                $this->endpoint('POST', '/api/auth/guest/otp', 'Guest', 'Verify guest registration OTP', 'Completes guest registration after OTP validation.', 'Guest registration session', ['Body: otp, csrf'], 'JSON success response with guest dashboard redirect.'),
                $this->endpoint('POST', '/api/auth/guest/otp/resend', 'Guest', 'Resend guest registration OTP', 'Sends a replacement OTP for a pending guest registration.', 'Guest registration session', ['Body: csrf'], 'JSON success response.'),

                $this->endpoint('GET', '/api/staff/dashboard', 'Staff', 'Read the staff dashboard', 'Returns staff metrics, pending borrower approvals, recent activity, and overview analytics.', 'Admin or librarian', [], 'JSON staff dashboard and overview payload.'),
                $this->endpoint('GET', '/api/staff/return-approvals', 'Staff', 'List pending return requests', 'Returns borrower and guest return requests waiting for physical verification by staff.', 'Admin or librarian', [], 'JSON pending return requests.'),
                $this->endpoint('GET', '/api/staff/borrowers', 'Staff', 'List borrowers', 'Returns student and teacher accounts with active and overdue loan counts.', 'Admin or librarian', ['Query: search'], 'JSON borrower list.'),
                $this->endpoint('GET', '/api/staff/borrower', 'Staff', 'Read borrower details', 'Returns a borrower profile, history, and loan summary.', 'Admin or librarian', ['Query: id'], 'JSON borrower details and history.'),
                $this->endpoint('POST', '/api/staff/borrower/photo', 'Staff', 'Update borrower photo', 'Updates a borrower ID photo.', 'Admin or librarian', ['Body: user_id, photo_data, csrf'], 'JSON update result.'),
                $this->endpoint('POST', '/api/staff/notify', 'Staff', 'Notify a borrower', 'Sends a borrower notification through the selected channel.', 'Admin or librarian', ['Body: user_id, channel, csrf'], 'JSON notification result.'),
                $this->endpoint('GET', '/api/staff/overdue', 'Staff', 'List overdue loans', 'Returns overdue borrower loans and calculated fines.', 'Admin or librarian', [], 'JSON overdue list and total fine.'),
                $this->endpoint('GET', '/api/staff/reports', 'Staff', 'Generate a report dataset', 'Returns a structured report for borrowing, returns, overdue loans, or inventory.', 'Admin or librarian', ['Query: type, from, to'], 'JSON report metadata, headers, and rows.'),
                $this->endpoint('GET', '/api/staff/book-report', 'Staff', 'Read a book circulation report', 'Returns title metadata, copy-status summary, recent activity, and complete circulation history for one catalog title.', 'Admin or librarian', ['Query: title_id'], 'JSON title-level circulation report.'),
                $this->endpoint('GET', '/api/staff/reports/export', 'Staff', 'Export a report', 'Downloads the selected report as CSV.', 'Admin or librarian', ['Query: type, from, to'], 'CSV report download.'),
                $this->endpoint('GET', '/api/staff/guest-requests', 'Staff', 'List guest requests', 'Returns pending guest borrow requests for staff review.', 'Admin or librarian', [], 'JSON guest request list.'),
                $this->endpoint('GET', '/api/admin/staff', 'Admin', 'List staff accounts', 'Returns staff accounts and borrower candidates for role management.', 'Admin only', ['Query: bsearch'], 'JSON staff and candidate lists.'),
                $this->endpoint('GET', '/api/admin/profile-change-requests', 'Admin', 'List profile change requests', 'Returns pending student and teacher profile changes awaiting administrator review.', 'Admin only', [], 'JSON pending profile change requests with before/after values.'),
                $this->endpoint('POST', '/api/admin/profile-change-request-action', 'Admin', 'Decide a profile change request', 'Approves or rejects a pending borrower profile change request.', 'Admin only', ['Body: request_id, action, review_note, csrf'], 'JSON decision result.'),
                $this->endpoint('GET', '/api/staff/notifications', 'Staff', 'Read staff notifications', 'Returns pending approvals or other staff notifications by action.', 'Admin or librarian', ['Query: action'], 'JSON notification list and count.'),
                $this->endpoint('POST', '/api/staff/borrowing-action', 'Staff', 'Approve or reject a borrow request', 'Applies a staff decision to a pending borrower request.', 'Admin or librarian', ['Body: action, borrowing_id, csrf'], 'JSON decision result.'),
                $this->endpoint('GET', '/api/staff/circulation/borrower', 'Staff', 'Look up a borrower by ID barcode', 'Retrieves a student or teacher account and active loans for in-person circulation.', 'Admin or librarian', ['Query: barcode'], 'JSON borrower details and active loans.'),
                $this->endpoint('POST', '/api/staff/circulation/borrow', 'Staff', 'Approve an in-person borrowing transaction', 'Creates an immediately approved borrowing transaction after staff confirms the scanned borrower and exact book copies.', 'Admin or librarian', ['Body: borrower_barcode, book_barcodes[], due_date, csrf'], 'JSON approved transaction and copied items.'),
                $this->endpoint('POST', '/api/staff/circulation/return', 'Staff', 'Process an in-person return', 'Returns selected active loans for a borrower identified by ID scan, calculates fines, and releases the copies.', 'Admin or librarian', ['Body: borrower_id, loan_ids[], copy_barcodes[], csrf'], 'JSON returned items and total fine.'),
                $this->endpoint('POST', '/api/staff/return-action', 'Staff', 'Approve or reject a return request', 'Approves a physically verified return or rejects it while leaving the loan active.', 'Admin or librarian', ['Body: type, id, action, note, csrf'], 'JSON decision result.'),
                $this->endpoint('POST', '/api/staff/guest-action', 'Staff', 'Approve or reject a guest request', 'Applies a staff decision to a pending guest request.', 'Admin or librarian', ['Body: action, id, notes, csrf'], 'JSON decision result.'),
                $this->endpoint('POST', '/api/admin/staff-action', 'Admin', 'Manage a staff account', 'Promotes, demotes, resets, or toggles a staff account.', 'Admin only', ['Body: action, user_id, role, password, csrf'], 'JSON account-management result.'),
                $this->endpoint('POST', '/api/staff/notifications/viewed', 'Staff', 'Mark a notification viewed', 'Marks a staff notification as read.', 'Admin or librarian', ['Body: notification_id, notification_type, csrf'], 'JSON update result.'),

                $this->endpoint('GET', '/api/admin/backups', 'Admin', 'List database backups', 'Returns metadata and SHA-256 checksums for stored Scan2Borrow database snapshots.', 'Admin only', [], 'JSON list of backup records.'),
                $this->endpoint('POST', '/api/admin/backups', 'Admin', 'Create a database backup', 'Creates a checksum-verified JSON snapshot of Scan2Borrow-owned database tables.', 'Admin only', ['Body: csrf'], 'JSON backup metadata and checksum.'),
                $this->endpoint('GET', '/api/admin/backups/download', 'Admin', 'Download a database backup', 'Downloads the stored JSON backup snapshot with its SHA-256 checksum header.', 'Admin only', ['Query: id'], 'JSON backup file attachment.'),
                $this->endpoint('POST', '/api/admin/backups/restore', 'Admin', 'Restore and verify a database backup', 'Validates format, version, table allowlist, and SHA-256 checksum before restoring inside a transaction and verifying row counts.', 'Admin only', ['Body: id or backup_json, csrf'], 'JSON restore verification summary.'),
                $this->endpoint('GET', '/api/admin/api-docs', 'Documentation', 'Read the API documentation catalog', 'Returns this Swagger-style endpoint catalog for the admin documentation page.', 'Admin only', [], 'JSON OpenAPI-style catalog payload.'),
            ],
        ));
    }

    /** @param list<string> $parameters */
    private function endpoint(
        string $method,
        string $path,
        string $tag,
        string $summary,
        string $description,
        string $auth,
        array $parameters,
        string $response,
    ): ApiEndpoint {
        return new ApiEndpoint($method, $path, $tag, $summary, $description, $auth, $parameters, $response);
    }
}
