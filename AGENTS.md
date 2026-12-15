# Repository Guidelines

## Project Structure & Module Organization

ShopLedger is a small Express application. `server.js` wires middleware and routes; `routes/` contains HTTP handlers; `lib/` contains business logic for orders, pricing, tax, inventory, invoices, customers, and reports. `config.js` holds shop, tax, inventory, coupon, and port settings. The browser UI and assets are in `public/`. `data/db.json` is the file-backed application store and includes sample business data. `docs/architecture.svg` diagrams the verified application flow. There is no separate test directory.

## Build, Test, and Development Commands

- `npm install` installs dependencies from `package.json` (and the lockfile when present).
- `npm start` runs `node server.js`; open `http://localhost:3000` (or set `PORT`).
- `npm test` currently exits with “Error: no test specified”; no test framework is configured.

There is no build, lint, or formatting script in `package.json`.

## Coding Style & Naming Conventions

Follow the existing CommonJS JavaScript style: `var`, semicolons, single-quoted strings, and two-space indentation. Use lower camel case for functions and variables, and descriptive lower-case filenames such as `lib/pricing.js`. Keep route handlers in `routes/` and reusable calculations or domain behavior in `lib/`. Avoid adding dependencies or tooling without a clear need.

## Testing Guidelines

No automated tests or coverage requirements are currently defined. For behavior changes, manually exercise the affected HTTP route and browser flow, and compare persisted values in `data/db.json` where relevant. Be cautious: this file is the live local store, so preserve unrelated sample data. When introducing tests, add a test framework and a documented runnable command rather than relying on the placeholder `npm test`.

## Commit & Pull Request Guidelines

Git history is unavailable in this checkout, so no established commit convention could be verified. Use short imperative commit subjects (for example, `Align invoice GST with order pricing`). Pull requests should explain the behavior change, list affected routes/modules, include reproduction or verification steps, and attach screenshots for visible UI changes. Link the relevant ticket when available.

## Architecture & Configuration Notes

Order pricing resolves GST through `lib/tax.js`, while invoices and GST reconciliation use `lib/invoice.js`; changes to either calculation should be checked against the other and stored order totals. Set `PORT` through the environment for local runs. Review `config.js` before changing tax slabs, coupons, or the admin export key; do not commit real secrets or customer data.
