# MandiLink portal redesign

This update separates the original single-page demo into three distinct experiences:

- `/` — role selection / welcome page
- `/retailer` — retailer workspace (price comparison, supplier selection, checkout, recent orders)
- `/supplier` — supplier workspace (supplier profile selector, price publishing, own listings and incoming orders)

The existing SQLite schema and `/api/*`, `/health`, and `/metrics` endpoints are preserved. The frontend now uses separate `retailer.js` and `supplier.js` files. The old `app.js` may remain in the project but is no longer loaded by the new templates.

## Important MVP limitation

The portal selection and supplier profile selector are demo navigation controls, not authentication or authorization. The current APIs are still publicly callable. Do not expose this demo as a production marketplace with real supplier or retailer data until proper login, role-based API authorization, CSRF protection, and production secret management are implemented.

## Apply this update

Extract the overlay ZIP into the existing `mandilink-phase2` project folder and allow overwriting the matching files. It updates `src/app.py`, `src/templates/index.html`, adds `retailer.html` and `supplier.html`, updates `src/static/styles.css`, adds the two role-specific JavaScript files, and adds three portal route tests.
