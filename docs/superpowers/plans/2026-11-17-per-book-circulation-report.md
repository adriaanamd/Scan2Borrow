# Per-Book Circulation Report Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a title-level circulation report flow that opens a concise summary modal from Book Inventory and opens the selected book’s detailed report in the existing Circulation page.

**Architecture:** Add one read-only staff endpoint, `GET /api/staff/book-report?title_id={id}`, backed by `StaffRepositoryInterface::bookReport(int $titleId): ?array`. Reuse one frontend `StaffBookReportService` in the legacy-style Inventory controller and modular Circulation controller. Inventory owns the summary modal; Circulation owns the query-driven detailed report panel; the broad Reports page and transaction workflows remain unchanged.

**Tech Stack:** PHP 8.2+ with PDO and PHPUnit 11, PHPStan, vanilla ES modules, Bootstrap modals, native Node test runner, existing Scan2Borrow route/session/API abstractions.

## Global Constraints

- Keep the report staff-only and read-only; opening a report must not mutate database state.
- Use the exact endpoint `GET /api/staff/book-report?title_id={positive integer}`.
- Aggregate by catalog title across active physical copies; keep the existing Copies panel for copy-level editing and printing.
- Support both normalized `book_titles`/`book_copies`/`borrowing_transactions`/`borrowing_items` tables and legacy `books`/`borrowing` tables.
- Return `data.report.book`, `data.report.summary`, `data.report.recent_activity`, and `data.report.history` with the approved field names.
- `recent_activity` is the five newest history rows; `history` is the complete title-level history ordered newest first.
- Add the action to non-archived inventory rows only; archived inventory behavior remains unchanged.
- Keep the detailed report in `/staff/circulation?title_id={id}`; do not route this feature through the separate Reports page.
- Preserve all existing tests and existing borrow, return, request, borrower-history, inventory, copy, export, and navigation behavior.
- Never use focused or skipped tests, weakened assertions, swallowed failures, or disabled lint/typecheck/build steps.
- Run targeted checks first, then the complete backend CI-equivalent commands and `npm test`.
- Keep each implementation task independently testable and commit only scoped files.

## File Map

- Modify `backend/src/Infrastructure/Persistence/StaffRepositoryInterface.php` for the typed report lookup contract.
- Modify `backend/src/Infrastructure/Persistence/PdoStaffRepository.php` for title metadata, copy counts, and history in both schemas.
- Modify `backend/src/Http/Controllers/StaffController.php`, `backend/src/Http/Routing/StaffRouteTable.php`, and `backend/src/Http/Documentation/ApiEndpointCatalog.php` for the API boundary.
- Modify `backend/tests/Unit/Infrastructure/PdoStaffRepositoryTest.php`, `backend/tests/Feature/StaffReportControllerTest.php`, `backend/tests/Unit/StaffCirculation/StaffCirculationControllerTest.php`, and `backend/tests/Feature/StaffDashboardContractTest.php` for backend coverage and interface compatibility.
- Create `frontend/features/staff/services/book-report.service.js` and export it from `frontend/features/staff/services/index.js`.
- Modify `frontend/features/staff/pages/inventory/inventory.html` and `inventory.page.js` for the summary modal and View More link.
- Modify `frontend/features/staff/pages/circulation/entry.js`, `circulation.html`, `circulation.css`, and `circulation.page.js` for the detailed report.
- Modify `frontend/tests/staff-pages.test.js`, `frontend/tests/staff-circulation.test.js`, `backend/tests/Feature/InventoryMarkupParityTest.php`, and `backend/tests/Feature/InventoryBrowserParityTest.php`; create `frontend/tests/book-report.test.js`.

---

### Task 1: Add the title-level repository contract and database aggregation

**Files:**
- Modify: `backend/tests/Unit/Infrastructure/PdoStaffRepositoryTest.php`
- Modify: `backend/src/Infrastructure/Persistence/StaffRepositoryInterface.php`
- Modify: `backend/src/Infrastructure/Persistence/PdoStaffRepository.php`

**Interfaces:**
- Consumes: existing PDO schema detection through `hasTable()`, plus the repository’s `string()`, `number()`, and `date()` normalizers.
- Produces: `StaffRepositoryInterface::bookReport(int $titleId): ?array` with `book`, `summary`, `recent_activity`, and `history` keys.

- [ ] **Step 1: Write failing legacy-schema coverage.**

Add this test to `PdoStaffRepositoryTest` after the existing report tests:

```php
public function testLegacyBookReportReturnsSummaryAndHistoryForOneBook(): void
{
    $this->pdo->exec("INSERT INTO borrowing (id, transaction_code, user_id, book_id, approval_status, borrow_date, due_date, return_date, status, fine_amount) VALUES
        (2, 'TX-2', 2, 1, 'approved', '2026-08-01', '2026-08-08', '2026-08-09', 'Returned', 12.5)");

    $report = (new PdoStaffRepository($this->pdo))->bookReport(1);

    self::assertIsArray($report);
    self::assertSame([
        'title_id' => 1,
        'title' => 'Clean Code',
        'author' => 'Martin',
        'category_name' => 'Computer Science',
        'cover' => '',
    ], $report['book']);
    self::assertSame([
        'total_copies' => 1,
        'available_copies' => 1,
        'reserved_copies' => 0,
        'borrowed_copies' => 0,
        'active_loans' => 1,
        'returned_loans' => 1,
        'overdue_loans' => 0,
    ], $report['summary']);
    self::assertCount(2, $report['history']);
    self::assertSame('Grace Hopper', $report['history'][0]['borrower']);
    self::assertSame('BK-1', $report['history'][0]['copy_barcode']);
    self::assertSame('2026-08-01', $report['history'][0]['borrow_date']);
    self::assertSame('2026-08-08', $report['history'][0]['due_date']);
    self::assertSame('2026-08-09', $report['history'][0]['return_date']);
    self::assertSame('Returned', $report['history'][0]['status']);
    self::assertSame('12.50', $report['history'][0]['fine_amount']);
    self::assertSame('2026-08-20', $report['history'][1]['borrow_date']);
    self::assertSame('Pending', $report['history'][1]['status']);
    self::assertSame($report['history'], $report['recent_activity']);
}

public function testBookReportReturnsNullForMissingOrDeletedLegacyBook(): void
{
    self::assertNull((new PdoStaffRepository($this->pdo))->bookReport(999));

    $this->pdo->exec("UPDATE books SET deleted_at = '2026-11-17' WHERE id = 1");

    self::assertNull((new PdoStaffRepository($this->pdo))->bookReport(1));
}
```

The fixture’s `books.status` is `Available`, so the summary distinguishes current copy status from the pending active borrowing row. History status comes from the borrowing row.

- [ ] **Step 2: Add normalized-schema failing coverage.**

Add a private `normalizedBookReportFixture(): PDO` that creates `users`, `book_titles` with `cover_file`, `book_copies` with `deleted_at`, `borrowing_transactions`, and `borrowing_items`. Seed two active copies for title `1`, one available and one borrowed, plus one returned and one active item. Add:

```php
public function testNormalizedBookReportAggregatesCopiesAndHistoryByTitle(): void
{
    $pdo = $this->normalizedBookReportFixture();
    $report = (new PdoStaffRepository($pdo))->bookReport(1);

    self::assertIsArray($report);
    self::assertSame('Clean Code', $report['book']['title']);
    self::assertSame('uploads/photos/clean-code.jpg', $report['book']['cover']);
    self::assertSame([
        'total_copies' => 2,
        'available_copies' => 1,
        'reserved_copies' => 0,
        'borrowed_copies' => 1,
        'active_loans' => 1,
        'returned_loans' => 1,
        'overdue_loans' => 0,
    ], $report['summary']);
    self::assertCount(2, $report['history']);
    self::assertSame(['COPY-2', 'COPY-1'], array_column($report['history'], 'copy_barcode'));
    self::assertSame('Returned', $report['history'][0]['status']);
    self::assertSame('Borrowed', $report['history'][1]['status']);
}

public function testBookReportUsesOnlyNonDeletedNormalizedCopies(): void
{
    $pdo = $this->normalizedBookReportFixture();
    $pdo->exec("INSERT INTO book_copies (id, title_id, barcode, status, deleted_at) VALUES (3, 1, 'COPY-DELETED', 'Borrowed', '2026-11-17')");

    $report = (new PdoStaffRepository($pdo))->bookReport(1);

    self::assertIsArray($report);
    self::assertSame(2, $report['summary']['total_copies']);
    self::assertNotContains('COPY-DELETED', array_column($report['history'], 'copy_barcode'));
}
```

Use fixed dates and explicit rows; do not reuse a normalized fixture whose `book_titles` table lacks `cover_file`.

- [ ] **Step 3: Run the repository tests and confirm failure.**

```powershell
php backend/vendor/bin/phpunit --configuration=backend/phpunit.xml backend/tests/Unit/Infrastructure/PdoStaffRepositoryTest.php --filter "BookReport"
```

Expected: PHPUnit fails because `bookReport()` is not defined yet.

- [ ] **Step 4: Add the interface method and repository implementation.**

Add this PHPDoc contract and method to `StaffRepositoryInterface`:

```php
/**
 * @return array{
 *   book: array{title_id: int, title: string, author: string, category_name: string, cover: string},
 *   summary: array{total_copies: int, available_copies: int, reserved_copies: int, borrowed_copies: int, active_loans: int, returned_loans: int, overdue_loans: int},
 *   recent_activity: list<array{borrower: string, copy_barcode: string, borrow_date: string, due_date: string, return_date: string, status: string, fine_amount: string}>,
 *   history: list<array{borrower: string, copy_barcode: string, borrow_date: string, due_date: string, return_date: string, status: string, fine_amount: string}>
 * }|null
 */
public function bookReport(int $titleId): ?array;
```

Implement the public repository method as a schema switch:

```php
public function bookReport(int $titleId): ?array
{
    if ($titleId < 1) {
        return null;
    }

    return $this->hasTable('book_copies')
        ? $this->normalizedBookReport($titleId)
        : $this->legacyBookReport($titleId);
}
```

Keep the two branches in private methods. The normalized branch must select title metadata only when an active copy exists, count non-deleted copies with `COUNT(*)` and `SUM(CASE WHEN ...)`, and join `borrowing_items`, `borrowing_transactions`, `book_copies`, and `users` for history filtered by `c.title_id`. The legacy branch must select one non-deleted `books` row by `b.id`, use `b.status` for the one-copy summary, and join `borrowing`, `books`, and `users` for history filtered by `br.book_id`.

Both branches must select borrower first/last names separately, normalize them in PHP, normalize dates through `date()`, format fines with `number_format($this->number($value), 2)`, and expose these exact row fields:

```php
[
    'borrower' => $name,
    'copy_barcode' => $barcode,
    'borrow_date' => $this->date($row['borrow_date'] ?? null),
    'due_date' => $this->date($row['due_date'] ?? null),
    'return_date' => $this->date($row['return_date'] ?? null),
    'status' => $status,
    'fine_amount' => number_format($this->number($row['fine_amount'] ?? null), 2),
]
```

Use `bi.return_date`/`bt.status` in normalized history, with returned rows exposed as `Returned`; use `br.return_date`/`br.status` in legacy history. Order normalized rows by `bt.id DESC, bi.id DESC` and legacy rows by `br.id DESC`. Return `null` for missing/deleted titles and set `recent_activity` to `array_slice($history, 0, 5)`.

- [ ] **Step 5: Run focused repository tests and the complete repository unit file.**

```powershell
php backend/vendor/bin/phpunit --configuration=backend/phpunit.xml backend/tests/Unit/Infrastructure/PdoStaffRepositoryTest.php --filter "BookReport"
php backend/vendor/bin/phpunit --configuration=backend/phpunit.xml backend/tests/Unit/Infrastructure/PdoStaffRepositoryTest.php
```

Expected: all selected report tests pass, followed by the complete repository test file with no warnings or risky-test output.

- [ ] **Step 6: Commit the repository contract and implementation.**

```powershell
git add -- backend/src/Infrastructure/Persistence/StaffRepositoryInterface.php backend/src/Infrastructure/Persistence/PdoStaffRepository.php backend/tests/Unit/Infrastructure/PdoStaffRepositoryTest.php
git commit -m "feat: add per-book circulation report repository"
```

### Task 2: Expose and document the staff API endpoint

**Files:**
- Modify: `backend/tests/Feature/StaffReportControllerTest.php`
- Modify: `backend/tests/Unit/StaffCirculation/StaffCirculationControllerTest.php`
- Modify: `backend/tests/Feature/StaffDashboardContractTest.php`
- Modify: `backend/src/Http/Controllers/StaffController.php`
- Modify: `backend/src/Http/Routing/StaffRouteTable.php`
- Modify: `backend/src/Http/Documentation/ApiEndpointCatalog.php`

**Interfaces:**
- Consumes: `StaffRepositoryInterface::bookReport(int $titleId): ?array` from Task 1.
- Produces: authorized GET `/api/staff/book-report` returning `{ ok: true, data: { report } }`.

- [ ] **Step 1: Write failing controller and route tests.**

Add these tests to `StaffReportControllerTest`:

```php
public function testBookReportForwardsTitleIdAndReturnsReport(): void
{
    /** @var StaffRepositoryInterface&MockObject $repository */
    $repository = $this->createMock(StaffRepositoryInterface::class);
    $report = [
        'book' => ['title_id' => 7, 'title' => 'Clean Code', 'author' => 'Martin', 'category_name' => 'Computer Science', 'cover' => ''],
        'summary' => ['total_copies' => 1, 'available_copies' => 1, 'reserved_copies' => 0, 'borrowed_copies' => 0, 'active_loans' => 0, 'returned_loans' => 0, 'overdue_loans' => 0],
        'recent_activity' => [],
        'history' => [],
    ];
    $repository->expects(self::once())->method('bookReport')->with(7)->willReturn($report);

    $response = $this->controller($repository)->bookReport($this->request('GET', '/api/staff/book-report?title_id=7'));
    $payload = json_decode($response->toString(), true, 512, JSON_THROW_ON_ERROR);

    self::assertSame(200, $response->statusCode());
    self::assertSame($report, $payload['data']['report']);
}

public function testBookReportRejectsInvalidTitleIdAndDoesNotCallRepository(): void
{
    /** @var StaffRepositoryInterface&MockObject $repository */
    $repository = $this->createMock(StaffRepositoryInterface::class);
    $repository->expects(self::never())->method('bookReport');

    $response = $this->controller($repository)->bookReport($this->request('GET', '/api/staff/book-report?title_id=0'));

    self::assertSame(422, $response->statusCode());
}

public function testBookReportReturnsNotFoundForUnknownTitle(): void
{
    /** @var StaffRepositoryInterface&MockObject $repository */
    $repository = $this->createMock(StaffRepositoryInterface::class);
    $repository->expects(self::once())->method('bookReport')->with(99)->willReturn(null);

    $response = $this->controller($repository)->bookReport($this->request('GET', '/api/staff/book-report?title_id=99'));

    self::assertSame(404, $response->statusCode());
}

public function testBookReportRemainsStaffProtected(): void
{
    /** @var StaffRepositoryInterface&MockObject $repository */
    $repository = $this->createMock(StaffRepositoryInterface::class);
    $repository->expects(self::never())->method('bookReport');

    $response = $this->controller($repository, false)->bookReport($this->request('GET', '/api/staff/book-report?title_id=7'));

    self::assertSame(401, $response->statusCode());
}
```

Extend the route-table list in `StaffCirculationControllerTest` with:

```php
['GET', '/api/staff/book-report'],
```

Add `public function bookReport(int $titleId): ?array { return null; }` to the anonymous `StaffRepositoryInterface` implementation in `StaffDashboardContractTest`.

- [ ] **Step 2: Run focused tests and verify failure.**

```powershell
php backend/vendor/bin/phpunit --configuration=backend/phpunit.xml backend/tests/Feature/StaffReportControllerTest.php backend/tests/Unit/StaffCirculation/StaffCirculationControllerTest.php backend/tests/Feature/StaffDashboardContractTest.php --filter "BookReport|StaffRouteTable|Dashboard"
```

Expected: failure because `StaffController::bookReport()` and the route are not registered yet.

- [ ] **Step 3: Implement the controller, route, and API catalog entry.**

Add this controller method:

```php
public function bookReport(ServerRequest $request): JsonResponse
{
    if (!$this->isStaff()) {
        return $this->unauthorized();
    }

    $titleId = $this->positiveInt($request->query()['title_id'] ?? null);
    if ($titleId < 1) {
        return new JsonResponse(422, ['ok' => false, 'errors' => ['A valid title ID is required.']]);
    }

    $report = $this->staff->bookReport($titleId);
    if ($report === null) {
        return new JsonResponse(404, ['ok' => false, 'errors' => ['Book not found.']]);
    }

    return new JsonResponse(200, ['ok' => true, 'data' => ['report' => $report]]);
}
```

Register `Route::create('GET', '/api/staff/book-report', [$controller, 'bookReport'])` beside the existing staff report routes. Add this API catalog entry:

```php
$this->endpoint('GET', '/api/staff/book-report', 'Staff', 'Read a book circulation report', 'Returns title metadata, copy-status summary, recent activity, and complete circulation history for one catalog title.', 'Admin or librarian', ['Query: title_id'], 'JSON title-level circulation report.'),
```

- [ ] **Step 4: Run focused endpoint contracts.**

```powershell
php backend/vendor/bin/phpunit --configuration=backend/phpunit.xml backend/tests/Feature/StaffReportControllerTest.php backend/tests/Unit/StaffCirculation/StaffCirculationControllerTest.php backend/tests/Feature/StaffDashboardContractTest.php
```

Expected: all selected tests pass without changing existing staff report behavior.

- [ ] **Step 5: Commit the API boundary.**

```powershell
git add -- backend/src/Http/Controllers/StaffController.php backend/src/Http/Routing/StaffRouteTable.php backend/src/Http/Documentation/ApiEndpointCatalog.php backend/tests/Feature/StaffReportControllerTest.php backend/tests/Unit/StaffCirculation/StaffCirculationControllerTest.php backend/tests/Feature/StaffDashboardContractTest.php
git commit -m "feat: expose per-book circulation report endpoint"
```

### Task 3: Add the shared frontend report service

**Files:**
- Create: `frontend/features/staff/services/book-report.service.js`
- Modify: `frontend/features/staff/services/index.js`
- Create: `frontend/tests/book-report.test.js`

**Interfaces:**
- Consumes: an `ApiClient`-compatible object with `get(path, params)`.
- Produces: `StaffBookReportService.load(titleId)` calling the exact endpoint with `{ title_id: positive integer }`.

- [ ] **Step 1: Write the failing service contract.**

Create `frontend/tests/book-report.test.js`:

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { StaffBookReportService } from '../features/staff/services/book-report.service.js';

test('StaffBookReportService loads one title report with the title ID query', async () => {
  const calls = [];
  const service = new StaffBookReportService({
    api: { get: async (path, params) => { calls.push({ path, params }); return { ok: true, data: { report: { book: { title_id: 7 } } } }; } },
  });

  const response = await service.load('7');

  assert.deepEqual(calls, [{ path: '/scan2borrow/api/staff/book-report', params: { title_id: 7 } }]);
  assert.equal(response.data.report.book.title_id, 7);
});

test('StaffBookReportService rejects invalid title IDs before making a request', async () => {
  const service = new StaffBookReportService({ api: { get: async () => { throw new Error('must not call API'); } } });

  await assert.rejects(() => service.load('0'), /valid title/i);
  await assert.rejects(() => service.load('not-a-number'), /valid title/i);
});
```

- [ ] **Step 2: Run the new test and verify failure.**

```powershell
node --test frontend/tests/book-report.test.js
```

Expected: Node fails because the service module does not exist.

- [ ] **Step 3: Implement and export the service.**

Create:

```js
export class StaffBookReportService {
  constructor({ api } = {}) {
    this.api = api;
  }

  load(titleId) {
    const id = Number(titleId);
    if (!Number.isInteger(id) || id < 1) {
      return Promise.reject(new Error('A valid title ID is required.'));
    }
    return this.api.get('/scan2borrow/api/staff/book-report', { title_id: id });
  }
}
```

Export it from `frontend/features/staff/services/index.js`.

- [ ] **Step 4: Run the service tests.**

```powershell
node --test frontend/tests/book-report.test.js frontend/tests/staff-pages.test.js
```

Expected: all selected Node tests pass.

- [ ] **Step 5: Commit the shared frontend boundary.**

```powershell
git add -- frontend/features/staff/services/book-report.service.js frontend/features/staff/services/index.js frontend/tests/book-report.test.js
git commit -m "feat: add shared book report service"
```

### Task 4: Add the Inventory summary modal and View More navigation

**Files:**
- Modify: `frontend/features/staff/pages/inventory/inventory.html`
- Modify: `frontend/features/staff/pages/inventory/inventory.page.js`
- Modify: `backend/tests/Feature/InventoryMarkupParityTest.php`
- Modify: `backend/tests/Feature/InventoryBrowserParityTest.php`
- Modify: `frontend/tests/staff-pages.test.js`

**Interfaces:**
- Consumes: `StaffBookReportService.load(titleId)` from Task 3 and the existing Bootstrap `Modal` global.
- Produces: active inventory rows with `data-act="report"`, a Bootstrap `#bookReportModal`, and a `/staff/circulation?title_id={id}` View More link.

- [ ] **Step 1: Write failing markup and controller contract assertions.**

Extend the inventory required markers with:

```php
'id="bookReportModal"',
'id="book-report-title"',
'id="book-report-catalog"',
'id="book-report-total"',
'id="book-report-activity"',
'id="book-report-view-more"',
```

Extend the browser interaction markers with:

```php
'StaffBookReportService',
'data-act="report"',
'openBookReport',
'book-report-view-more',
'/staff/circulation?title_id=',
```

Add a Node assertion in `staff-pages.test.js` that `InventoryPage` exposes `openBookReport`, `renderBookReport`, and `bookReportUrl` methods.

- [ ] **Step 2: Run the affected tests and verify failure.**

```powershell
php backend/vendor/bin/phpunit --configuration=backend/phpunit.xml backend/tests/Feature/InventoryMarkupParityTest.php backend/tests/Feature/InventoryBrowserParityTest.php
node --test frontend/tests/staff-pages.test.js
```

Expected: the new markers and methods are absent.

- [ ] **Step 3: Add the summary modal markup.**

Add this Bootstrap modal after `#copyModal` in `inventory.html`:

```html
<div class="modal fade" id="bookReportModal" tabindex="-1" aria-hidden="true" aria-labelledby="book-report-heading">
  <div class="modal-dialog modal-lg modal-dialog-scrollable">
    <div class="modal-content">
      <div class="modal-header">
        <h5 class="modal-title" id="book-report-heading">Book Summary Report</h5>
        <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close"></button>
      </div>
      <div class="modal-body">
        <div id="book-report-loading" class="text-center text-muted py-4">Loading report...</div>
        <div id="book-report-error" class="alert alert-danger d-none" role="alert"></div>
        <section id="book-report-content" hidden>
          <div class="d-flex gap-3 align-items-start mb-3">
            <img id="book-report-cover" class="rounded border" alt="" hidden style="width: 72px; height: 96px; object-fit: cover;" />
            <div>
              <h6 id="book-report-title" class="mb-1"></h6>
              <p id="book-report-author" class="text-muted mb-1"></p>
              <small id="book-report-category" class="text-muted"></small>
              <small id="book-report-catalog" class="text-muted d-block"></small>
            </div>
          </div>
          <div class="row row-cols-2 row-cols-md-4 g-2 mb-4">
            <div class="col"><div class="border rounded p-2"><small>Total copies</small><strong id="book-report-total" class="d-block"></strong></div></div>
            <div class="col"><div class="border rounded p-2"><small>Available</small><strong id="book-report-available" class="d-block"></strong></div></div>
            <div class="col"><div class="border rounded p-2"><small>Borrowed</small><strong id="book-report-borrowed" class="d-block"></strong></div></div>
            <div class="col"><div class="border rounded p-2"><small>Reserved</small><strong id="book-report-reserved" class="d-block"></strong></div></div>
          </div>
          <h6>Recent circulation</h6>
          <div id="book-report-activity" class="list-group small"></div>
        </section>
      </div>
      <div class="modal-footer">
        <a id="book-report-view-more" class="btn btn-primary" href="#">View More in Circulation</a>
      </div>
    </div>
  </div>
</div>
```

- [ ] **Step 4: Wire the modal into `InventoryPage`.**

Import `StaffBookReportService`, instantiate it with an adapter around `apiGet`, and update `apiGet` to accept either the current inventory default path or an explicit path:

```js
apiGet(pathOrParams, maybeParams = null) {
  const path = typeof pathOrParams === 'string' ? pathOrParams : this.api;
  const params = maybeParams || pathOrParams;
  const query = new URLSearchParams(params).toString();
  return fetch(path + (query ? '?' + query : ''), {
    headers: { 'X-Requested-With': 'fetch' },
  }).then((response) => response.json());
}
```

Add the active-row action:

```js
'<button class="btn btn-outline-info btn-sm" data-act="report" data-id="' + titleId + '">View Report</button> '
```

Handle `data-act="report"` before edit/copies actions, and implement `openBookReport(titleId)`, `renderBookReport(report)`, and `bookReportUrl(titleId)` with these rules:

- Show `#book-report-loading`, hide content/error, set the View More link to `#`, and call `this.bookReportService.load(titleId)`.
- On success, write book identity, catalog ID, and numeric summary values through `textContent`, render at most five activity rows with escaped values, set `href` to `/scan2borrow/staff/circulation?title_id=${encodeURIComponent(titleId)}`, reveal content, and call the Bootstrap modal’s `.show()`.
- On empty activity, render `No circulation activity recorded.`.
- On failure, hide content, set the error text from `error.message || 'Unable to load book report.'`, reveal the error alert, and still show the modal.
- Use `Scan2BorrowMedia.resolve` through `resolveCoverUrl()` when a cover exists; keep the image hidden when no cover is returned.
- Keep report opening independent from edit, copy, archive, restore, delete, selection, and pagination state.

- [ ] **Step 5: Run the Inventory contracts.**

```powershell
php backend/vendor/bin/phpunit --configuration=backend/phpunit.xml backend/tests/Feature/InventoryMarkupParityTest.php backend/tests/Feature/InventoryBrowserParityTest.php
node --test frontend/tests/staff-pages.test.js
```

Expected: all Inventory markup and controller contracts pass, including existing copy/action behavior.

- [ ] **Step 6: Commit the Inventory surface.**

```powershell
git add -- frontend/features/staff/pages/inventory/inventory.html frontend/features/staff/pages/inventory/inventory.page.js backend/tests/Feature/InventoryMarkupParityTest.php backend/tests/Feature/InventoryBrowserParityTest.php frontend/tests/staff-pages.test.js
git commit -m "feat: add inventory book report modal"
```

### Task 5: Open the detailed title report in Circulation

**Files:**
- Modify: `frontend/features/staff/pages/circulation/entry.js`
- Modify: `frontend/features/staff/pages/circulation/circulation.html`
- Modify: `frontend/features/staff/pages/circulation/circulation.css`
- Modify: `frontend/features/staff/pages/circulation/circulation.page.js`
- Modify: `frontend/tests/staff-circulation.test.js`
- Modify: `frontend/tests/staff-pages.test.js`

**Interfaces:**
- Consumes: `StaffBookReportService.load(titleId)` and `window.location.search`.
- Produces: hidden-by-default `#circulation-book-report-section` that opens when `title_id` is valid.

- [ ] **Step 1: Write failing Circulation behavior tests.**

Extend the fake Circulation document with the report panel nodes and add:

```js
test('CirculationPage opens the requested title report from the title_id query', async () => {
  const document = circulationDocument();
  const calls = [];
  const reportService = {
    load: async (titleId) => {
      calls.push(titleId);
      return { data: { report: {
        book: { title_id: 7, title: 'Clean Code', author: 'Martin', category_name: 'Computer Science', cover: '' },
        summary: { total_copies: 2, available_copies: 1, reserved_copies: 0, borrowed_copies: 1, active_loans: 1, returned_loans: 3, overdue_loans: 0 },
        history: [{ borrower: 'Grace Hopper', copy_barcode: 'COPY-2', borrow_date: '2026-08-01', due_date: '2026-08-08', return_date: '', status: 'Borrowed', fine_amount: '0.00' }],
        recent_activity: [],
      } } };
    },
  };
  const page = new CirculationPage(document, { service: {}, reportService, document, window: { location: { search: '?title_id=7' } } });

  page.start();
  await page.bookReportPromise;

  assert.deepEqual(calls, [7]);
  assert.equal(document.getElementById('circulation-book-report-section').hidden, false);
  assert.match(document.getElementById('circulation-book-report-title').textContent, /Clean Code/);
  assert.match(document.getElementById('circulation-book-report-history').innerHTML, /Grace Hopper/);
});

test('CirculationPage leaves the title report hidden without a title_id query', async () => {
  const document = circulationDocument();
  let calls = 0;
  const page = new CirculationPage(document, {
    service: {}, reportService: { load: async () => { calls += 1; } }, document,
    window: { location: { search: '' } },
  });

  page.start();
  await page.bookReportPromise;

  assert.equal(calls, 0);
  assert.equal(document.getElementById('circulation-book-report-section').hidden, true);
});
```

Add markup contract assertions for `circulation-book-report-section`, `circulation-book-report-title`, `circulation-book-report-total`, and `circulation-book-report-history` in `staff-pages.test.js`.

- [ ] **Step 2: Run the Circulation tests and verify failure.**

```powershell
node --test frontend/tests/staff-circulation.test.js frontend/tests/staff-pages.test.js
```

Expected: the new test fails because `reportService`, `bookReportPromise`, and the report panel do not exist.

- [ ] **Step 3: Add the detailed report panel markup and styles.**

Insert a hidden section before the existing Circulation Actions section:

```html
<section id="circulation-book-report-section" class="circulation-section circulation-book-report" hidden aria-labelledby="circulation-book-report-heading">
  <div class="circulation-section__heading">
    <div><span class="circulation-section__number">06.</span><h2 id="circulation-book-report-heading">Book Circulation Report</h2></div>
    <button type="button" class="circulation-link" data-circulation-book-report-close>Close report</button>
  </div>
  <div id="circulation-book-report-loading" class="circulation-empty">Loading book report...</div>
  <div id="circulation-book-report-error" class="circulation-empty" hidden></div>
  <div id="circulation-book-report-content" hidden>
    <div class="circulation-book-report__identity"><h3 id="circulation-book-report-title"></h3><p id="circulation-book-report-meta"></p></div>
    <div class="circulation-summary__grid circulation-book-report__metrics">
      <div><span>Total copies</span><strong id="circulation-book-report-total">0</strong></div>
      <div><span>Available</span><strong id="circulation-book-report-available">0</strong></div>
      <div><span>Borrowed</span><strong id="circulation-book-report-borrowed">0</strong></div>
      <div><span>Reserved</span><strong id="circulation-book-report-reserved">0</strong></div>
    </div>
    <div id="circulation-book-report-history" class="circulation-history-list"></div>
  </div>
</section>
```

Add styles reusing existing circulation cards and add a narrow breakpoint that changes the metric grid to one column at the existing `max-width: 520px` breakpoint. Do not change existing borrower-history selectors or reorder the borrower workflow sections.

- [ ] **Step 4: Inject the service and implement query-driven loading.**

Update `circulation/entry.js` to import `StaffBookReportService`, construct it with `context.api`, and pass it as `reportService` to `CirculationPage`:

```js
const reportService = new StaffBookReportService({ api: context.api });
return new CirculationPage(document, { service, reportService, document, window }).start();
```

Add `this.bookReport = null` and `this.bookReportPromise = Promise.resolve(null)` to the page state. In `start()`, set `this.bookReportPromise = this.applyBookReportQuery()` after the existing handoff promise is assigned. Implement:

```js
applyBookReportQuery() {
  const rawId = new URLSearchParams(this.window?.location?.search || '').get('title_id');
  const titleId = Number(rawId);
  if (!Number.isInteger(titleId) || titleId < 1 || !this.reportService) {
    this.renderBookReportState('hidden');
    return Promise.resolve(null);
  }

  this.renderBookReportState('loading');
  return this.reportService.load(titleId)
    .then((response) => {
      const report = response?.data?.report || response?.report || null;
      if (!report) throw new Error('Book report could not be loaded.');
      this.bookReport = report;
      this.renderBookReport(report);
      this.document.getElementById('circulation-book-report-section')?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
      return report;
    })
    .catch((error) => {
      this.bookReport = null;
      this.renderBookReportState('error', error?.message || 'Book report could not be loaded.');
      return null;
    });
}
```

Implement `renderBookReportState(state, message = '')`, `renderBookReport(report)`, and `renderBookReportHistory(rows)` with these rules:

- `hidden` hides the section and clears loading/error/content.
- `loading` shows the section and loading message only.
- `error` shows the section error and leaves normal Circulation controls usable.
- `renderBookReport` writes identity/metrics through `textContent`, maps history rows through the existing `escape()` helper, and uses `borrow_date`, `due_date`, `return_date`, `status`, and `fine_amount`.
- The close control is handled by delegated `onClick()` using `data-circulation-book-report-close` and hides only the report section.
- A report query must not set `borrower`, `returnLoans`, borrower `history`, borrower `summary`, or borrow/return mode.

- [ ] **Step 5: Run the Circulation tests and frontend parity contracts.**

```powershell
node --test frontend/tests/staff-circulation.test.js frontend/tests/staff-pages.test.js frontend/tests/book-report.test.js
```

Expected: the new query/opening tests and all existing borrower circulation tests pass.

- [ ] **Step 6: Commit the Circulation detail surface.**

```powershell
git add -- frontend/features/staff/pages/circulation/entry.js frontend/features/staff/pages/circulation/circulation.html frontend/features/staff/pages/circulation/circulation.css frontend/features/staff/pages/circulation/circulation.page.js frontend/tests/staff-circulation.test.js frontend/tests/staff-pages.test.js
git commit -m "feat: open book reports in circulation"
```

### Task 6: Run the complete CI-equivalent verification and finish the change

**Files:**
- No source files expected unless a verified test or static-analysis failure requires a scoped fix.
- Review: all files in the preceding commits and `docs/superpowers/specs/2026-11-17-per-book-circulation-report-design.md`.

**Interfaces:**
- Consumes: the endpoint, shared service, Inventory modal, Circulation panel, and focused tests from Tasks 1–5.
- Produces: fresh local evidence for backend CI, frontend tests, diff integrity, and scope compliance.

- [ ] **Step 1: Run the full backend CI workflow locally.**

```powershell
Push-Location backend
composer validate --no-check-publish
composer install --prefer-dist --no-interaction --no-progress
composer run quality
Pop-Location
```

Expected: Composer validation succeeds, locked dependencies install without modification, PHPUnit has zero failures/warnings/risky tests, and PHPStan reports no errors. The GitHub Actions job is limited to 10 minutes and its Composer quality command to 110 seconds; do not increase those limits to mask failures.

- [ ] **Step 2: Run the complete frontend suite.**

```powershell
npm test
```

Expected: every existing and new Node test passes.

- [ ] **Step 3: Run diff and repository hygiene checks.**

```powershell
git diff --check
git status --short
git log --oneline -8
```

Expected: `git diff --check` is clean; status contains no unrelated generated files; commits contain only the approved spec/plan, backend endpoint/repository changes, shared service, Inventory modal, Circulation panel, and their tests.

- [ ] **Step 4: Reconcile the acceptance criteria against fresh output.**

Confirm:

```text
[ ] Active inventory rows expose View Report.
[ ] Inventory opens a title summary modal without leaving the page.
[ ] The modal includes copy metrics and recent activity.
[ ] View More opens /staff/circulation?title_id={id}.
[ ] Circulation automatically opens the selected title report.
[ ] Detailed history aggregates all physical copies for the title.
[ ] Staff authorization and safe invalid/not-found handling are covered.
[ ] Normalized and legacy schemas are covered.
[ ] Existing borrow/return/inventory/report behavior remains green.
```

- [ ] **Step 5: Commit only verified fixes.**

If verification finds a scoped defect, fix it with a test first, rerun the smallest relevant gate, rerun the full gate, and commit with a message naming the defect. If no defect remains, do not create an empty commit.

