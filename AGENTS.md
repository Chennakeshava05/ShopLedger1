# Repository Guidelines

## Project Structure

- `server.js` initializes Express, serves the browser UI, mounts the `/api` routers, and handles the printable invoice route.
- `routes/` contains HTTP handlers for products, orders, customers, and reports. Put reusable business rules in `lib/`, which owns pricing, GST, coupons, inventory, Khata, invoices, and storage.
- `public/` contains the HTML, CSS, and plain browser JavaScript. `config.js` holds shop settings and pricing rules. `data/db.json` is the tracked data store that the running app rewrites.

## Local Development

- `npm install` installs the dependencies declared in `package.json`.
- `npm start` runs `node server.js`. Open `http://localhost:3000` by default or set `PORT` to use another port.
- `npm test` runs a placeholder script that exits with an error. There is no build step, configured linter, or formatter.

## Coding Style

Use two-space indentation, single-quoted JavaScript strings, and semicolons. Match the existing CommonJS style with `require` and `exports` in server code. Use lowercase filenames such as `lib/pricing.js` and camelCase names such as `computeTotals`. Keep request parsing and HTTP responses in the router and reuse the existing library functions for domain logic.

## Testing Changes

There is no checked-in test suite, framework, coverage threshold, or test naming convention. Use a disposable checkout for write-path checks so normal POS activity does not change a working copy of `data/db.json`. For pricing changes, compare cart preview, saved order totals, the printable invoice, and GST reconciliation using mixed HSN slabs and a capped coupon. For order or Khata changes, verify stock, customer balances, and cancellation behavior. Record the checks and any remaining gaps in the pull request.

## Commits and Pull Requests

Recent commits use short, mostly lowercase subjects, such as `support hsn gst slabs and coupon maxDiscount caps`. Keep each subject specific to the change. In pull requests, describe the behavior change, summarize verification, link the issue when available, and include a screenshot for visible POS or invoice changes. Check the diff for incidental database changes and customer data before submitting.
