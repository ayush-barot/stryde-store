# STRYDE

A mobile-first sneaker storefront with 40 pairs, filters, a two-pair comparison tray, a 3D concept lab, account wishlists and cash-on-delivery orders.

## Run locally

Use Node.js 24 and Bash. No dependency installation is required.

```sh
npm run build
npm test
npm start
```

Open http://127.0.0.1:3000 and select the profile icon to register. Use the same hostname for the origin check. To grant a trusted registered account inventory and fulfillment access, run the following on the server, substituting its email, then refresh. Verify ownership first. Self-registration never gives admin rights.

```sh
node local.mjs admin owner@example.org
```

In My profile → Admin panel → Manage inventory, select a model and UK size. Enter the number of physical units and save. Inventory starts at zero. To try a purchase locally, set 1 unit for Air Force 1 ’07 UK 9. Use a second account in a private window to check out. A local order only reaches your local database.

Orders use INR, free domestic shipping and cash on delivery. Admins mark orders packed, enter the courier and waybill when shipping, then confirm delivery stages. The customer's open tracking screen refreshes every 12 seconds. There is no external courier API, card capture or online payment. Motion Lab prototypes cannot be ordered.

## Code

- public/base.html contains the optimized catalogue, fonts, compressed photography and bundled Three.js experience. public/store.js and public/store.css provide account and checkout screens.
- worker/api.js validates stock and pricing, checks account roles, and commits orders atomically. drizzle contains the SQLite schema.
- local.mjs implements local email/password accounts with scrypt and server sessions on SQLite. Use DB_FILE to specify a persistent file. HOST, PORT and ORIGIN configure the server. The default loopback server is for development.
- worker/index.js is a separate adapter for managed hosting with verified identity headers, D1 binding DB and server setting STORE_ADMIN. Only run behind the managed identity gateway that sets these headers. Never expose this adapter directly. The local server ignores such headers.
- npm test runs an isolated end-to-end API test. It does not access real orders.

## Launch checklist

Confirm product prices, stock, brand photography permissions, service areas, tax, privacy and return terms before accepting customer orders. Configure backups and HTTPS. For public password-based deployment add email verification and recovery and production rate limiting. Never commit credentials or customer databases. This independent portfolio project has no brand affiliation. Product sources are linked from each product. Third-party font and Three.js notices are included in the HTML.
