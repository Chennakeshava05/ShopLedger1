# Build with Codex — Issue #2 checkpoint evidence

Participant GitHub: `vinnymadasu`. Upstream: [JayanGupta/ShopLedger](https://github.com/JayanGupta/ShopLedger), base commit `68c85a9e1cb97c470b4bfd9d1a3f99488cec8639`. Ticket: [Issue #2](https://github.com/JayanGupta/ShopLedger/issues/2).

Official reference: [workshop deck](https://codex-workshop-jayan.radiantbuffalo1.chatgpt.site/). The current deck groups work into Understand & map and Test & fix; the following five checkpoints break those steps into auditable stages.

## 1. Understand and map (read first)
- Verified: `routes/orders.js` resolves incoming products to line items with `id`, not `productId`. The checkout checks, deducts inventory, persists an order and an audit log. Cancel calls `inventory.release` then reverses the Khata debit.
- Verified: `getSellableStock` subtracts independent wholesale reservations from physical stock. The route normalizes quantities to positive integers. The seed includes products DRY-001 and SPC-001 with one sellable unit, and pending Khata order #1007.
- Risks: the shared JSON store lacks transactional concurrency; repeated product IDs may bypass per-line stock validation; modifying the seed during testing can make results irreproducible. The latter two were addressed within the test/fix scope; concurrency remains out of scope.
- Assumption: wholesale reservations are separate from committed retail sales, consistent with the comments and arithmetic in inventory.js. Historical orders use the same `id` structure as new orders.
- Deliverable: `docs/architecture.svg`; first commit changes only that diagram.

## 2. Characterize current behavior
Added four passing tests before modifying production code: sellable calculation, under/over quantity and unknown SKU, deduction without altering reservations, cancellation status and Khata reversal/repeat guard.

Command: `node --test test/characterization.test.js`. Result: 4 passed, 0 failed.

## 3. Reproduce and write failing regression tests
Copied the original commit into a temporary directory, added regression tests and ran `node --test test/issue-2.test.js`. Result: 0 passed, 5 failed (exit 1), demonstrating the exact-quantity, reserve, duplicate-quantity, cancellation, and release round-trip defects.

Root causes:
- `inventory.check` uses >= instead of > and validates individual lines independently.
- `inventory.release` reads an absent `productId` key, and incorrectly decreases wholesale reservations instead of incrementing physical stock.

## 4. Implement minimal fix and verify
Changed only `lib/inventory.js` for production behavior. Aggregate requested quantities by resolved product id, allow equality, and restore physical stock from item.id. The existing `orders.cancel` guard already prevents duplicate restoration and did not need to change. Updated the npm test script and added an HTTP lifecycle integration test in a temporary copy of the application.

Command: `npm test`. Result: **10 passed, 0 failed**.

The integration test verifies HTTP 201 for exact purchase, HTTP 409 for over-stock, HTTP 200 for cancellation, HTTP 400 for repeat cancellation, plus persisted stock and unchanged reservations. Seed file bytes are checked before and after. `git diff --exit-code main -- data/db.json` and `git diff --check` passed. Upstream has no tracked package lock; installation used --no-package-lock.

## 5. Review and prepare pull request
Reviewed the complete diff. The fix is restricted to inventory behavior plus test infrastructure and documentation. No unrelated GST, date filtering, UI, or ledger logic changed. The synthetic data fixture is unchanged. PR should reference the upstream issue, explain the two defects and report ten passing tests. No claim is made that organizers have reviewed or accepted the work.

## Codex workflow disclosure
The task was completed interactively in the ChatGPT Codex-enabled workspace using code inspection, shell editing, and automated tests. The Codex CLI reported authenticated through ChatGPT but a separate non-interactive `codex exec` attempt could not initialize because its state filesystem was read-only. Do not claim a separate successful CLI run or use a fabricated session ID. Actual local checks: Node.js v24.24.0, npm 11.21.3, Git 2.56.1, Python 3.12.16, Codex CLI 0.172.0-alpha.2, Linux/bash. The workshop activation form requires an authentic screenshot and the registered account email; this guide does not substitute for it.

## Additional official practice requirement
The expanded [self-guided workshop](https://codex-by-geeksforgeeks.cheekyring256.chatgpt.site/) specifies a project guide via `/init`. An equivalent project-scoped AGENTS.md was added after verifying this requirement. The literal desktop /init command was not run; the separate CLI attempt was blocked as noted above.
The self-guided challenge has a different target (HMS Medico); its bug report must be 200–250 words with a screenshot of authentic Codex output. Issue #2 is the mandatory ShopLedger practice project, not the separate bounty report.
