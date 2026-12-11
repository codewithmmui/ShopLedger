# ShopLedger Workshop Report

Fork of JayanGupta/ShopLedger for the GfG × OpenAI Codex workshop.

ShopLedger is a Node.js and Express point-of-sale app for inventory, Khata accounts, GST invoicing, and order history.

Approach: map the app, write contributor guidance, characterize behavior, reproduce issues in a temporary copy, add failing regression tests, apply minimal fixes, and review. Each ticket followed characterization → failing regression test → smallest fix → full test run, all done within a single commit per ticket.

Ticket 1 aligned invoice calculations with checkout using each item's HSN GST slab and coupon discount cap before tax. Five tests cover example orders and checkout parity.

Ticket 2 fixed order history date sorting and filtering. Khata settlements coerce strings, reject invalid or nonpositive values, and use one rounded amount consistently. Twelve tests cover dates, malformed amounts, and balances.

Ticket 3 permits sales up to available stock and restores cancelled quantities once. Ten tests cover in-memory behavior and real DRY-001, SPC-001, and pending order #1007 fixtures read from the JSON store.

`npm test` passes all 27 tests. Reproduction and HTTP verification used a temporary copy. `data/db.json` remains unchanged; no dependencies or lock file were added.

Follow-ups: validate impossible dates, reject zero quantity at the inventory boundary, replace the hardcoded `/admin/export` key, protect synchronous JSON writes with locking or safer persistence, and update older Express and body-parser versions.
