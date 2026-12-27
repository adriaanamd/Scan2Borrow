# Scan2Borrow Test Suite (`scan2borrow-test/`)

Centralized test suite for the entire Scan2Borrow repository, separating test code from application source while keeping each stack's native test runner intact.

## Architecture

```text
scan2borrow-test/
├── backend/              # PHPUnit 11.5 unit & feature tests (run via Composer in scan2borrow-backend/)
│   ├── phpunit.xml       # PHPUnit configuration targeting scan2borrow-backend/vendor/autoload.php
│   ├── Support/          # Shared path helpers (ProjectPaths, FrontendPagePaths) and PHPStan stubs
│   ├── Unit/             # Domain, application service, validator, and policy unit tests
│   └── Feature/          # Controller, routing, schema, markup, and contract tests
├── frontend/             # Angular 22 + Vitest specs (run via @angular/build:unit-test in scan2borrow-frontend/)
│   ├── core/             # API client, auth guards/session, layout, models, services, utils
│   ├── features/         # Role-grouped page, component, and service specs (auth, guest, staff, student, teacher)
│   └── shared/           # Shared UI components and utility specs
├── frontend-vanilla/     # Legacy vanilla JS Node.js tests (node --test)
├── e2e/                  # Playwright browser E2E specs (TC-01 to TC-10)
└── browser/              # HTTP/browser smoke and parity scripts (PowerShell)
```

## Running Tests

From the repository root:

```bash
# Angular unit & component tests (Vitest via @angular/build:unit-test)
npm run test:frontend

# Legacy vanilla frontend tests (Node built-in test runner)
npm run test:frontend-vanilla

# Browser E2E tests (Playwright + stateful mock backend by default; set E2E_LIVE=1 for Apache/PHP/MySQL)
npm run test:e2e

# Backend tests (PHPUnit) & static analysis (PHPStan level 9)
composer --working-dir=scan2borrow-backend run test
composer --working-dir=scan2borrow-backend run analyse
composer --working-dir=scan2borrow-backend run quality
```

From `scan2borrow-frontend/`:

```bash
npm test -- --watch=false
```

From `scan2borrow-backend/`:

```bash
composer run quality
```

## Path Conventions

- **Backend tests** use `Tests\Support\ProjectPaths` (e.g. `ProjectPaths::root()`, `ProjectPaths::backend()`, `ProjectPaths::vanillaFrontend()`, `ProjectPaths::sql()`, `ProjectPaths::config()`) instead of fragile `dirname(__DIR__, N)` chains.
- **Angular tests** mirror `scan2borrow-frontend/src/app/` and import application code through the `@app/*` TypeScript path alias configured in `scan2borrow-frontend/tsconfig.spec.json`.
- **Vanilla frontend tests** import modules from `../../scan2borrow-frontend-vanilla/`.
