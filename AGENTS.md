# ShopLedger project instructions

- Read the existing code and ticket before editing. Preserve the CommonJS/Express structure and keep the application change narrow.
- Use Node.js 22+; install with `npm install --no-package-lock`, run with `npm start`, and test with `npm test` (Node built-in test runner).
- The original `data/db.json` is a tracked fixture. Never modify it during tests or demonstrations; clone it in memory or use a disposable copy of the application. Preserve existing lock files. Do not commit node_modules.
- For upstream Issue #2, restrict production changes to `lib/inventory.js` and `lib/orders.js` only if needed. Tests and docs may be added separately. Do not alter separate tax, date, or ledger behaviors.
- Add characterization tests before altering application logic; reproduce a regression failure before fixing, then run all tests and review the complete diff. Report actual commands, results and blockers, never fabricated test outcomes.
- Sellable stock equals physical stock less wholesale reservations. Cancelling an order must restore physical stock once and must not modify wholesale reservations.
