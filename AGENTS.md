# ShopLedger workshop

Use Node 22+ and npm. Install with npm install --ignore-scripts --no-package-lock and run npm start in a disposable copy because checkout updates data/db.json. Preserve original data and lock files.

For ticket 1 keep application changes in lib/invoice.js. Use lib/pricing.js as the checkout reference. Keep the genuine discrepancy notice. Run node --test test/invoice.test.js since npm test is a placeholder. Check git diff --check and verify checkout through the printable invoice.
