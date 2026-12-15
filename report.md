### Tickets Addressed
- Fixes #1 — Billing & GST calculation mismatch
- Fixes #2 — Last sellable unit boundary & order cancellation stock restoration
- Fixes #3 — Order history sorting, date-range filter & Khata settlement balance

---

### Root Cause & Changes Made

* **Ticket #1 (`lib/invoice.js`, `lib/pricing.js`, `lib/coupons.js`, `lib/reports.js`)**
  * **Root Cause:** Invoices defaulted to 18% GST, taxed gross amounts, and applied uncapped percent coupons on tax-inclusive totals.
  * **Fix:** Reused `pricing.computeTotals` (HSN slabs, post-discount base, caps, `includeInactive`, final-line rounding) and expanded `getGstReconciliation`.

* **Ticket #2 (`lib/inventory.js`, `lib/orders.js`)**
  * **Root Cause:** `check` rejected `qty >= sellable`; `release` queried `productId` instead of `id` and decremented `reserved` instead of restoring `stock`.
  * **Fix:** Changed boundary to `>` with SKU aggregation and restored `stock` by `id` once via `stockRestored`.

* **Ticket #3 (`lib/dates.js`, `lib/orders.js`, `lib/ledger.js`, `public/js/app.js`)**
  * **Root Cause:** Order history compared `DD/MM/YYYY` strings; settlements concatenated strings onto `totalSettled`.
  * **Fix:** Added `toSortKey` chronological sorting/filtering and integer-paise Khata arithmetic.

* **Additional Fixes:** Added HSN prefix lookup (`lib/tax.js`), `POST /api/orders` validation, dynamic FY fallback, config-driven `allowBackorder`/`defaultReorderLevel`/`defaultCreditLimit`/`jurisdiction`, dynamic UI categories/coupons/header, `escHtml`, and kept default port `3000`.

---

### How It Was Verified

1. **Automated Checks:**
   - `npm test` is unconfigured; `node --check` and Node `assert` suites passed.
2. **Edge-Case Checks:**
   - Verified `0` GST mismatches, last-unit orders, single-restore cancel, cross-month filters, Khata settlements, and live endpoints (`PORT=3001` as `3000` was busy).
