# ShopLedger

Fork of JayanGupta/ShopLedger for the GfG × OpenAI Codex workshop.

ShopLedger is a browser-based point-of-sale app with inventory tracking, customer Khata accounts, GST pricing, coupons, order history, and printable invoices. It uses Node.js, Express, and a local JSON data file.

## Workshop approach

The work followed: map → AGENTS.md → characterization tests → reproduce in a temporary copy → failing test → smallest fix → review. The original `data/db.json` checksum remained unchanged, and no dependencies were added.

## Tickets

| Ticket | Bug | Fix | Tests |
|---|---|---|---:|
| 1 | Invoice totals and GST differed from checkout | Use checkout HSN slabs and capped pre-tax discounts in invoice calculations | 5 |
| 2 | Order date sorting/filtering and string Khata settlements were incorrect | Normalize dates for sorting/filtering; coerce and validate settlement amounts | 12 |
| 3 | Last sellable unit was blocked and cancelled orders did not restore stock | Allow exact sellable quantity; restore order stock exactly once on cancellation | 7 |
| **Total** |  |  | **24** |

## Run locally

```sh
npm install
node server.js
```

The app listens on port 3000 by default; set `PORT` to override it. Run the tests separately:

```sh
node --test
```

## Known follow-ups

- Validate calendar dates strictly (for example, reject `31/02/2022`).
- `inventory.check` permits a zero quantity; the order route currently normalizes quantities before checking.
- `/admin/export` uses a hardcoded admin key in `config.js`.
- JSON database writes are synchronous and have no locking.
- The Express and body-parser dependency versions are old and should be reviewed.
