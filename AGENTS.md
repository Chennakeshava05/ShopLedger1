# Repository Guidelines

## Project Structure

- `server.js` serves `public/`, mounts the four Express routers in `routes/` under `/api`, and handles `GET /orders/:id/invoice` directly.
- `lib/` contains business logic and storage. Start with `pricing.js`, `coupons.js`, and `tax.js` for checkout. Printable invoices use a separate calculation in `invoice.js`. See [the architecture diagram](docs/architecture.svg) for the order flow.
- `public/index.html`, `public/js/app.js`, and `public/css/style.css` form the browser UI.
- `config.js` defines shop settings, GST slabs, coupons, and inventory defaults. `lib/store.js` reads and rewrites `data/db.json`.

## Local Development

Run these commands from the directory containing `package.json`. No build step is required.

- `npm install` installs Express and body-parser.
- `npm start` runs `node server.js`. Open `http://localhost:3000`. Set `PORT` to override the default.
- `npm test` runs a placeholder that always exits with an error.

## Coding Style

Follow the existing JavaScript style. Use two-space indentation, single quotes, semicolons, and camelCase names such as `computeTotals`. Use lowercase module filenames and CommonJS imports and exports. Keep HTTP handling in `routes/` and reusable calculations in `lib/`. No formatter or linter is configured.

## Testing Guidelines

There is no automated suite, coverage threshold, or established test naming convention. Use a disposable copy of the app for manual checks because orders and settlements overwrite the JSON database.

For pricing changes, compare the cart preview, saved order, printable invoice, and GST reconciliation report. Check discounts and GST separately even when totals match. Order #1004 exercises the 5% slab and the ₹150 cap on `SAVE10`. For Khata or inventory changes, check balances and stock before and after a sale, repayment, and cancellation.

## Commits and Pull Requests

No commit history or PR template is available in this checkout. Use short, imperative subjects such as `Fix coupon cap on printed invoices`. Describe the behavior change, link any relevant issue, and list checks performed. Include screenshots for visible changes and before-and-after amounts for billing fixes. Exclude local transactions and credentials.
