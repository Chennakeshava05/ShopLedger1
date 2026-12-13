# Repository Guidelines

## Project Structure & Module Organization

`server.js` creates the Express app and mounts the API routers. Put HTTP endpoints in `routes/` and business logic in focused CommonJS modules under `lib/` (for example, pricing, inventory, and ledger operations). `config.js` holds application settings; `data/db.json` is the file-backed store. The browser interface lives in `public/` (`index.html`, `css/`, and `js/`), and `docs/` contains project documentation and diagrams. There is no dedicated test directory at present.

## Build, Test, and Development Commands

- `npm install` installs the dependencies recorded in `package-lock.json`.
- `npm start` runs the app at `http://localhost:3000`; set `PORT` to change the port.
- `npm test` currently exits with “Error: no test specified”; do not treat it as a passing test suite. No build or lint command is configured.

## Coding Style & Naming Conventions

Follow the existing JavaScript style: two spaces for indentation, semicolons, single-quoted strings, CommonJS `require`/`module.exports`, and descriptive camelCase names. Keep route handlers focused on request validation and responses; put reusable calculations and data operations in `lib/`. Name route files for their resource, such as `routes/customers.js`.

## Testing Guidelines

Automated tests and coverage thresholds are not yet configured. For changes, manually exercise the affected API or page against a local instance and verify success and error cases. Avoid changing production-like records in `data/db.json`; restore the file after any local data edits.

## Commit & Pull Request Guidelines

Git history is unavailable in this checkout, so existing commit conventions cannot be confirmed. Use concise imperative commit subjects (for example, `Fix coupon validation`). Pull requests should explain the behavior change, list manual verification steps, link a related issue when available, and include screenshots for visible UI changes.

## Security & Configuration

Keep credentials and environment-specific values out of source control. The current `config.js` includes an admin key intended for local/demo use; do not reuse it in a deployed environment. Treat `data/db.json` as mutable application data and avoid committing unintended changes.
