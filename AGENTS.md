# Repository Guidelines

## Project Structure

This is a small CommonJS Node.js and Express application. `server.js` wires up the HTTP app; `routes/` contains API endpoints; `lib/` holds business logic for orders, inventory, pricing, tax, invoices, reports, and the ledger. Browser assets live in `public/` (`index.html`, `css/`, and `js/`). The JSON store is in `data/db.json`, architecture artwork in `docs/`, and automated checks in `test/`.

## Build, Run, and Test

- `npm install` installs the dependencies declared in `package.json`.
- `npm start` starts the server at `http://localhost:3000` (override with `PORT`).
- `npm test` (or `node --test`) runs the test files using Node’s built-in test runner.

There is no separate build or lint command configured. HTTP regression tests use a disposable copy of `data/db.json` selected with `SHOPLEDGER_DB_FILE`; never point that variable at the working data file when exercising mutating routes.

## Coding Style

Follow the existing JavaScript style: CommonJS `require`/`module.exports`, semicolons, single quotes, and two-space indentation. Keep route handlers in `routes/` and reusable domain logic in `lib/`. Use descriptive lower camel case for functions and variables; use kebab-case filenames, with tests named `<feature>.test.js`. Avoid adding dependencies for functionality available in Node or existing packages.

## Testing Guidelines

Tests use `node:test` and `node:assert/strict`. Add focused cases under `test/` for behavior changes, including relevant edge cases. Run the full suite with `npm test`; no coverage threshold is configured. Tests that mutate sample data should work on a deep copy or a temporary copy, as in `test/orders-khata.test.js` and `test/http-regressions.test.js`.

## Data and Configuration

`data/db.json` is the application’s local data store. Keep transient or backup data out of commits; `.gitignore` excludes `data/*.tmp.json` and `*.bak`. Server port configuration is read from `PORT` in `config.js`. `SHOPLEDGER_DB_FILE` can select a separate JSON file for isolated local verification. Review data and configuration changes carefully because the JSON file contains application records; tests must not mutate it.

## Commits and Pull Requests

Make atomic commits for each ticket with concise subjects. Before opening a pull request, run `node --test` and confirm `data/db.json` is unmodified. PRs should explain user-visible and data-model effects, list validation performed, link related work when applicable, and include screenshots for UI changes.
