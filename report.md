# ShopLedger Workshop Report

This report summarizes the Codex workshop changes delivered to the ShopLedger fork for the GfG × OpenAI Codex workshop. The work mapped the application, added contributor guidance and an architecture diagram, then addressed three documented defects with characterization and regression tests.

Ticket 1 aligned printable invoice calculations with checkout: invoices now use each product’s HSN GST slab and apply the configured coupon discount, including its cap, before tax. Five tests cover the recorded order examples and checkout parity.

Ticket 2 corrected order history sorting and date filtering by normalizing stored and picker dates to sortable keys. Khata settlements now convert string amounts to numbers, reject invalid or nonpositive values, and use rounded amounts consistently. Twelve tests cover date behavior and ledger balances, including malformed amounts and existing string totals.

Ticket 3 allows purchasing exactly the remaining sellable stock, rejects requests above availability (including duplicate product lines), and restores cancelled order quantities through the inventory release helper exactly once. Seven tests check quantities, stock, and reserved units.

The full Node test suite passes all 24 tests. Reproduction and HTTP verification ran against a temporary project copy; no new dependencies were added. The original `data/db.json` checksum remained unchanged, and no package lock or dependency directory was added to the fork.

Known follow-ups include strict calendar-date validation, zero-quantity validation at the inventory boundary, replacing the hardcoded `/admin/export` key, adding locking or safer persistence for JSON writes, and reviewing the older Express and body-parser versions.
