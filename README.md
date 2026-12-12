# ShopLedger — stock lifecycle fix (Issue #2)

Workshop project for the GeeksforGeeks × OpenAI Build with Codex programme. This is a small Node.js/Express wholesale and retail POS, Khata credit ledger and GST invoice application based on [JayanGupta/ShopLedger](https://github.com/JayanGupta/ShopLedger).

## Run locally

Prerequisites: Git, Node.js 22 or newer, npm.

```sh
npm install --no-package-lock
npm test
npm start
```

Open http://localhost:3000. The app uses the bundled `data/db.json`; back it up before manually placing or cancelling orders. Tests work with in-memory clones and a disposable copy; they do not write to the checked-in fixture. No external database or API credentials are needed.

## Architecture

![Verified module map](docs/architecture.svg)

- Browser UI: `public/index.html` and `public/js/app.js`.
- Express entry point: `server.js` mounts product, order, customer and reporting routes.
- Checkout: `routes/orders.js` resolves products and quantities, checks sellable stock via `lib/inventory.js`, validates coupons, computes totals, charges Khata if applicable, deducts stock, adds an order and writes the database via `lib/store.js`.
- Cancellation: `lib/orders.js` checks order existence/status, marks cancellation, releases inventory and reverses a Khata debit when required. The route saves the result and audit entry.
- Supporting modules: pricing, coupons, tax, ledger, dates, reports and invoice.

## Issue #2

The upstream issue reports two inventory faults. A purchase of the exact remaining sellable quantity was rejected, and cancellation failed to return stock.

The fix checks **cumulative requested quantity > sellable stock** instead of **>=**. Sellable stock already excludes wholesale reservations. Summing duplicate cart lines prevents the new exact-boundary allowance from enabling over-selling. Cancellation now looks up the stored line item's `id` and restores physical stock without reducing wholesale reservations. The existing repeated-cancellation guard remains in place.

| Scenario | Before | After |
|---|---|---|
| DRY-001: physical 1, reserved 0; buy 1 | Rejected | Accepted; sellable 0 |
| SPC-001: physical 4, reserved 3; buy 1 | Rejected | Accepted; physical 3, reserved 3 |
| Cancel #1007 | Order cancelled; stock unchanged | Ghee physical 1 → 3; oil 22 → 24; holds unchanged |
| Cancel #1007 twice | Repeat rejected | Repeat rejected; stock restored once |
| Duplicate lines totaling more than sellable | Could pass | Rejected |

See [checkpoint evidence](docs/checkpoints.md) for the test-first workflow and limitations.

## Verification

`npm test` runs ten tests: four characterization tests, five targeted regression tests, and one integration test exercising real HTTP routes against a temporary copy of the seed database.

Out of scope: the separate invoice/GST and order-history/Khata tickets; legacy file-store concurrency and authentication are unchanged. This repository is a synthetic workshop app, not a production point-of-sale system.
