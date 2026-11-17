# Per-Book Circulation Report from Inventory

## Context

Staff currently manage catalog titles from **Book Inventory** and use the separate **Circulation** page for desk transactions. The existing staff Reports page produces broad borrowed, returned, overdue, and inventory datasets, but it does not provide a focused report for one catalog title. The owner requested reports for each book in inventory, while keeping the detailed workflow in the existing Circulation tab.

The screenshot supplied with the request is product feedback, not repository instructions. Its relevant requirement is that a book-level circulation report should be visible when staff inspect a book; it does not define a separate report schema or a new navigation destination.

## Goal

Add a read-only, title-level circulation report flow:

1. Staff click **View Report** on an inventory title row.
2. A modal shows a concise book summary report.
3. **View More in Circulation** navigates to the existing `/staff/circulation` page with the selected title loaded and its detailed report opened.

The report aggregates all physical copies belonging to one catalog title. It does not replace the existing Copies panel, borrower workflow, or general Reports page.

## Recommended approach

Add a dedicated staff API endpoint and reuse its response shape in both frontend surfaces:

```text
GET /api/staff/book-report?title_id={positive integer}
```

The endpoint belongs to the existing staff route/controller/repository boundary. The repository branches between the normalized `book_titles`/`book_copies`/borrowing tables and the legacy `books`/`borrowing` tables in the same style as current staff reporting and inventory queries. No schema migration is required.

The Inventory page owns the compact modal. The Circulation page reads `title_id` from the query string, requests the same endpoint, and opens an in-page detailed report panel. The separate Reports page remains unchanged.

## Response contract

For a valid, non-deleted catalog title, the endpoint returns the existing JSON success envelope with a `data.report` object:

```json
{
  "ok": true,
  "data": {
    "report": {
      "book": {
        "title_id": 123,
        "title": "Example title",
        "author": "Example author",
        "category_name": "Literature",
        "cover": "..."
      },
      "summary": {
        "total_copies": 4,
        "available_copies": 2,
        "reserved_copies": 0,
        "borrowed_copies": 2,
        "active_loans": 2,
        "returned_loans": 5,
        "overdue_loans": 1
      },
      "recent_activity": [
        {
          "borrower": "Borrower name",
          "copy_barcode": "COPY-001",
          "borrow_date": "2026-11-17",
          "due_date": "2026-11-24",
          "return_date": null,
          "status": "Borrowed",
          "fine_amount": "0.00"
        }
      ],
      "history": []
    }
  }
}
```

The contract uses the exact field names shown above. `recent_activity` contains the five newest history rows ordered by borrow date descending, while `history` contains the complete title-level circulation list in the same order. Date and monetary values use the same normalization already used by staff reports. If a schema does not have a value, the response uses an empty string, `null`, or zero as appropriate rather than inventing data.

The endpoint is read-only, requires the same staff authorization as other staff report endpoints, validates `title_id` as a positive integer, and returns a safe not-found response when the title is missing, deleted, or inaccessible.

## Inventory experience

Each non-archived inventory title row gains a **View Report** action. Archived rows retain their existing restore/delete actions and are outside this report flow.

Clicking **View Report**:

1. Opens a Bootstrap modal associated with the inventory page.
2. Shows a loading state while requesting the selected title report.
3. Renders the book identity, four copy-status metrics, and a small recent-activity list.
4. Shows a useful empty state when the title has no circulation activity.
5. Shows a recoverable error message when the request fails.

The modal includes **View More in Circulation**. That control navigates to:

```text
/staff/circulation?title_id={title id}
```

No report data is mutated or persisted by opening the modal.

## Circulation experience

The existing `/staff/circulation` page remains the single detailed circulation destination. When `title_id` is present:

1. The page validates the query value locally before requesting data.
2. It loads the title report through the dedicated endpoint.
3. It opens the selected book report panel and scrolls it into view after rendering.
4. It shows the book identity, summary metrics, and full circulation history.
5. It leaves the borrower scan, borrow, return, request, and existing borrower-history workflows unchanged.

When `title_id` is absent, the page behaves exactly as it does today. If the selected title cannot be loaded, the page keeps the normal Circulation surface available and displays a non-blocking error state for the report panel.

## Components and boundaries

- `StaffController` exposes the new read-only report action.
- `StaffRouteTable` registers the new GET endpoint.
- `StaffRepositoryInterface` gains a typed book-report contract.
- `PdoStaffRepository` owns title lookup, schema compatibility, aggregation, and normalization.
- The inventory frontend adds the row action, modal markup, request handling, and summary rendering.
- The Circulation page adds query-driven report loading and detailed rendering, without coupling the borrower transaction state to the book report state.
- A small shared formatter/helper may be extracted only if both pages need the same escaping or date/metric rendering; unrelated frontend refactoring is out of scope.

## Error handling and compatibility

- Staff authorization is enforced server-side; the frontend does not treat a hidden button as security.
- Invalid IDs return the existing validation error envelope, missing titles return the existing not-found error envelope, and repository failures return a safe staff API error without SQL details.
- Empty history is rendered as an explicit empty state, not as a broken table.
- Both normalized and legacy schemas remain supported.
- Existing inventory, copy management, circulation transactions, broad reports, exports, and page routes remain behaviorally unchanged.
- No new database tables, migrations, background jobs, or PDF/export behavior are introduced.

## Testing

Add or update tests for:

### Backend

- Staff route/controller coverage for the new endpoint.
- Authorization and positive-integer `title_id` validation.
- Valid title summary and activity data.
- Empty activity history.
- Missing/deleted title handling.
- Normalized schema aggregation across multiple physical copies.
- Legacy schema compatibility.

### Frontend

- Inventory markup exposes the report action and modal contract.
- Inventory requests the selected title and renders the summary state.
- Inventory builds the Circulation URL with the selected `title_id`.
- Circulation loads a query-selected title report and opens the detailed panel.
- Circulation preserves the existing no-query borrower workflow.
- Loading, empty, and error states remain visible and safe.

Run the focused backend and frontend tests first. Then run the documented complete gates from the repository root:

```text
php backend/vendor/bin/phpunit --configuration=backend/phpunit.xml
php backend/vendor/bin/phpstan analyse --configuration=backend/phpstan.neon
npm test
```

No existing tests may be skipped, focused, weakened, or removed.

## Acceptance criteria

- Every active inventory title has a visible **View Report** action.
- Clicking it opens a modal summary for the selected title without leaving Inventory.
- The summary includes copy availability and recent circulation information.
- **View More in Circulation** opens the existing Circulation page with the selected title report already open.
- The detailed view includes full title-level history across physical copies.
- Staff authorization and safe error handling are enforced.
- Normalized and legacy schemas remain supported.
- Existing borrowing, returning, inventory, copy, and broad report behavior remains intact.
- All applicable local CI-equivalent checks pass with fresh output.
