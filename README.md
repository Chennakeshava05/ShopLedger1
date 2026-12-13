# ShopLedger

Small CommonJS and Express application for shop billing, inventory, printable invoices, and customer Khata accounts.

## Run

```powershell
npm install
npm start
```

The server listens on `http://localhost:3000`; set `PORT` to override the port.

## Tests

```powershell
npm test
```

The suite uses Node's built-in test runner and includes HTTP integration checks. Those checks make a disposable copy of `data/db.json` and use `SHOPLEDGER_DB_FILE`; the checked-in/local data file is not mutated. Use a separate disposable file when manually testing any mutating API route.

## Architecture

See [docs/architecture.svg](docs/architecture.svg) for the request and domain flow.
