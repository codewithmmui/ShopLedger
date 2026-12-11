# Repository Guidelines

## Project Structure & Module Organization

This is a small Node.js/Express application. `server.js` creates the HTTP app and mounts the routers in `routes/`. Put endpoint handlers in `routes/` and reusable business logic in `lib/` (pricing, tax, coupons, inventory, orders, ledger, invoices, reports, dates, and storage). `config.js` holds shop, tax, coupon, and inventory settings. The browser interface is in `public/` (`index.html`, `js/app.js`, `css/style.css`). `data/db.json` is the local JSON store. `docs/` contains project documentation. No test directory is present.

## Build, Test, and Development Commands

- `npm install` installs dependencies declared in `package.json`.
- `npm start` runs `node server.js`; the default port is 3000 and can be changed with `PORT`.
- `npm test` is currently a placeholder that exits with “Error: no test specified”; no test suite or build command is configured.

Do not use production data for local experiments. The application writes changes directly to `data/db.json`.

## Coding Style & Naming Conventions

Follow the existing CommonJS JavaScript style: two-space indentation, single quotes, semicolons, and `var` declarations. Use lower camel case for functions and variables, and descriptive lower-case filenames such as `pricing.js` or `orders.js`. Keep route handlers thin and place shared rules in `lib/`. There is no formatter or linter configured; match surrounding code and keep changes focused.

## Testing Guidelines

There is no configured test framework, coverage target, or test naming convention. For changes, manually review affected routes and UI flows, including invalid inputs and failure cases. Verify pricing and invoice calculations together when touching tax, coupons, or order totals. Do not claim `npm test` validates changes until a real test suite replaces the placeholder.

## Commit & Pull Request Guidelines

Git history is not available in this checkout, so no established commit convention could be confirmed. Use a concise imperative subject, for example `Validate coupon minimums`. Pull requests should explain behavior changes, list manual checks performed, link related work when available, and include screenshots for visible UI changes.

## Security & Configuration Tips

Keep credentials and deployment-specific secrets out of source control. Review `config.js` before deployment: it currently contains an admin key and shop-specific values. Treat `data/db.json` as mutable business data; back it up before manual edits and avoid concurrent writers.
