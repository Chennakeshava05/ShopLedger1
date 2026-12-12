# Repository Guidelines

## Project Structure

ShopLedger is a Node.js/Express POS and Khata ledger. `server.js` configures the app; `routes/` contains Express endpoints; `lib/` holds pricing, tax, coupon, inventory, order, ledger, report, date, invoice, and storage logic. `config.js` contains shop settings and defaults. `data/db.json` is the local data store. Browser assets live in `public/` (`index.html`, `js/`, and `css/`), and diagrams or other documentation belong in `docs/`. There is no test directory or test suite in this checkout.

## Development Commands

- `npm start` runs `node server.js` and listens on the configured port (default `3000`). Use only with a safe local copy of `data/db.json`, since requests can modify it.
- `npm test` currently exits with “Error: no test specified”; it is a placeholder, not a test run.

Dependencies are declared in `package.json` and locked in `package-lock.json`. Do not update one without updating the other.

## Style and Naming

Match the existing CommonJS JavaScript style: two-space indentation, `var` declarations, semicolons, single-quoted strings, and callback-based Express handlers. Use `camelCase` for functions and variables, descriptive route paths, and lowercase filenames such as `gst-reconciliation` only when matching an established path. Keep business calculations in `lib/` and request/response handling in `routes/`.

## Testing and Changes

No automated testing framework or coverage requirement is configured. For behavior changes, add focused tests when introducing a test setup, and otherwise document manual verification steps in the pull request. Avoid tests or development actions that overwrite the tracked `data/db.json`; use a disposable copy when exercising write routes.

## Commits and Pull Requests

Git history is not available in this checkout, so no existing commit convention could be confirmed. Use concise imperative subjects, for example `Fix coupon discount cap`. Pull requests should explain the behavior change, list affected routes or modules, describe verification performed, and include screenshots for visible UI changes. Link a related issue when one exists.

## Security and Data

Do not commit real customer information, credentials, or production database exports. Treat `config.js` secrets and `data/db.json` as sensitive; move secrets to environment configuration before changing deployment or access-control behavior.
