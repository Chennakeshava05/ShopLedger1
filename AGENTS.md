# Repository Guidelines

## Project Structure

- `server.js` serves `public/`, mounts the routers in `routes/` under `/api`, and handles `GET /orders/:id/invoice` directly.
- Keep HTTP validation and responses in `routes/`. Put reusable business rules in `lib/`. Checkout uses `pricing.js`, `coupons.js`, and `tax.js`. Printable invoices and GST reconciliation both use `invoice.js`.
- Edit the browser UI in `public/index.html`, `public/js/app.js`, and `public/css/style.css`. See `docs/architecture.svg` for the order flow.
- `config.js` defines shop settings, GST slabs, and coupons. `lib/store.js` reads and rewrites the entire `data/db.json` file.

## Local Development

- Run `npm install` from the repository root to install dependencies.
- Run `npm start` to launch Express at `http://localhost:3000`. Use `PORT=3001 npm start` to change the port.
- No build step is required. Refresh the browser after editing static assets. Restart the server after changing server-side JavaScript.

## Coding Style

Follow the existing JavaScript style with two-space indentation, single quotes, and semicolons. Use CommonJS (`require` and `exports`) for server modules. Use lowercase filenames and camelCase function names such as `computeTotals` and `getRateForItem`. No formatter or linter is configured.

## Testing

`npm test` is a placeholder that exits with an error. There is no test suite, framework, coverage threshold, or established test naming convention. For new tests, consider `test/<module>.test.js`.

Use a disposable working copy with synthetic data for manual checks. Avoid committing changes to customer records, balances, or audit entries.

- For pricing changes, compare the preview, saved order, printable invoice, and GST reconciliation report. Include mixed GST slabs, a capped percentage coupon, and a flat discount. Check both GST and the final total.
- For Khata changes, record stock and balance before a credit sale, then cancel it and check whether both return to their starting values.

## Commits and Pull Requests

Git history was unavailable in this checkout. Use short imperative subjects such as `Fix invoice GST for mixed HSN slabs`. Describe the change, link relevant issues, and list checks performed. Include screenshots for UI changes and before-and-after figures for billing changes.
