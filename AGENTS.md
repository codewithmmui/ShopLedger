# Repository Guidelines

## Project Structure

`server.js` starts the Express app; `routes/` contains API handlers, `lib/` contains business logic, and `public/` contains the browser UI. `config.js` holds shop settings. `data/db.json` is the local JSON store. Tests live in `test/`; architecture documentation is in `docs/`.

## Development

- `npm install` installs the declared dependencies.
- `npm start` runs the app on port 3000 by default; set `PORT` to change it.
- `npm test` runs the Node built-in test suite.

## Testing

Run `npm test`. Add characterization tests before changing behavior, and add a failing regression test before each fix. Keep tests deterministic and use in-memory data where practical.

## Allowed Files

- Ticket 1: `lib/invoice.js`.
- Ticket 2: `lib/orders.js` (list only), `lib/dates.js`, `lib/ledger.js`.
- Ticket 3: `lib/inventory.js`, `lib/orders.js` (cancel only).
- Tests belong in `test/`.

Never edit `data/db.json` or add dependencies without explicit task authorization.

## Style and Safety

Use the existing CommonJS style, two-space indentation, single quotes, and semicolons. Keep route handlers thin and shared rules in `lib/`. Treat `data/db.json` as business data; use a copy for experiments. Review `config.js` before deployment because it contains shop-specific settings and an admin key.
