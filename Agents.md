# Repository Guidelines

## Project Structure & Module Organization

ShopLedger is a Node.js/Express shop billing app with a browser UI and JSON-file storage. `server.js` mounts the API and serves `public/`. Keep HTTP handlers in `routes/`, reusable business rules in `lib/`, shop settings in `config.js`, and application data in `data/db.json`. Browser assets belong in `public/index.html`, `public/js/`, and `public/css/`. `docs/` holds project documentation and diagrams. There is currently no test directory.

## Build, Test, and Development Commands

- `npm install` installs dependencies from `package.json` and `package-lock.json`.
- `npm start` runs the app at `http://localhost:3000` (or the port in `PORT`).
- `npm test` currently exits with “no test specified”; it does not run a test suite.

There is no separate build or lint command. `nodemon` is installed as a development dependency, but no npm script currently invokes it.

## Coding Style & Naming Conventions

Use CommonJS modules (`require`/`module.exports`) on the server and plain browser JavaScript. Follow the existing two-space indentation, semicolons, and single-quoted strings where practical. Use descriptive camelCase for functions and variables; name route files for their resource (for example, `orders.js`) and keep calculations in focused `lib/` modules. No formatter or linter is configured, so keep changes consistent with nearby code.

## Testing Guidelines

No test framework or coverage requirement is configured. For changes, manually verify the affected browser flow or API route and inspect `data/db.json` effects using a disposable copy of the data when practical. Do not treat `npm test` as verification until a real test script is added. If tests are introduced, place them in a clearly named `test/` or `tests/` directory and document the command here.

## Commit & Pull Request Guidelines

No Git history or established commit convention is available in this checkout. Use a short imperative commit subject, such as `Fix order date filtering`. Pull requests should explain the user-visible change, list the verification performed, link the relevant ticket, and include screenshots for UI changes. Call out any edits to sample data or API behavior.

## Data & Configuration

The app persists state by synchronously reading and rewriting `data/db.json`; preserve its existing structure and counters. Keep shop, tax, and coupon settings in `config.js`. Do not add real credentials or customer information to tracked source or sample data.