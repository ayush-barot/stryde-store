# STRYDE

[Open the storefront](https://stryde-motion.parth-radadi-9362.chatgpt.site) · [Portfolio](https://aayushbarot.is-a.dev/#projects)

STRYDE is a sneaker storefront and order management app. The local server uses Node.js and SQLite. The hosted catalogue can change independently of the demo data in this repository.

## Explore without an account

1. Open the [storefront](https://stryde-motion.parth-radadi-9362.chatgpt.site) and choose a pair from the lineup.
2. Open a product to explore photos, choose a colour and check size availability.
3. Drag to rotate supported pairs or select **More angles** when available.

A visible product can still be unavailable for checkout. The shopper needs an account, and the store needs a verified listing, released stock in the selected size, a configured delivery zone and an available payment method.

## Run locally

Node.js 24 and Bash are sufficient. No dependency install is needed.

```sh
npm run build
npm run validate
npm test
npm start
```

Open http://127.0.0.1:3000 after the server starts.

| Check | What it covers |
| --- | --- |
| [Build validation](scripts/validate-artifact.mjs) | Checks the generated worker export and product viewer after the build. |
| [Store tests](test.mjs) | Exercises order ownership, two buyers competing for the last unit, repeat cancellations and SQLite recovery. |
| [Provider tests](provider-test.mjs) | Simulates payment and delivery updates, duplicate webhooks, refunds and expired reservations. |

### Set up a local administrator

Register via the profile icon. To grant admin to your own registered test account on your local machine, verify ownership and run the following with your registered address, then refresh.

```sh
node local.mjs admin owner@example.org
```

The standalone server uses SQLite, scrypt and server sessions. DB_FILE sets the persistent database location. HOST, PORT and ORIGIN control the listener and browser origin. Default to loopback. For local registration verification and password resets, configure RESEND_KEY and MAIL_FROM together. Without them the development server has no email verification or recovery. Test accounts must stay isolated. Managed deployment uses ChatGPT sign-in and account recovery instead, and checks STORE_ADMIN against the signed-in email on the server. Only use worker/index.js behind the managed identity gateway that supplies verified identity headers. The local adapter ignores incoming identity headers.

## Admin workflow

1. Under My profile / Admin panel / Delivery, tax & coupons, supply seller details, support, applicable tax and exact PIN rows. Each row is PIN, shipping fee in rupees, estimated days, COD yes or no. One optional coupon with minimum spend, discount and expiry is supported. Merchandise tax is treated as included, shipping as a separate gross fee.
2. Under Products & drops, verify the actual price, SKU, supplier and rights to media. Configure colourway groups, matching items, fit notes, care, licensed gallery URLs and optional GLB assets. Media should be public HTTPS files, hosted by a trusted provider with appropriate CORS. The optional viewer loads only on request. Future releases stay locked. Archiving hides a listing from the grid. Only mark verified after checking sourcing, details and media permissions.
3. Manage inventory per UK size. Listing verification alone never opens checkout. For local testing only, use synthetic stock and an isolated test PIN.
4. Manage orders through packing, shipping (courier name and AWB separated by a space), transit and delivery. Admin controls include CSV export, moderation and activity reporting. Opening orders checks pending provider updates, and open tracking pages refresh. Configure server monitoring before scale.
5. Cancellation releases eligible units once. A customer can request a return or size exchange for one entire line per delivered order within 14 days. The default pickup is the shipping address. Use the configured Shiprocket action or record an externally booked pickup. Inspect the returned pair before accepting. Exchange requests reserve replacement stock and create a linked shipment on approval. Rejected exchanges release the reservation. Reconcile returned stock after inspection. For captured Razorpay payments with a verified payment ID, administrators can submit a refund after explicit confirmation. Record external payouts only after completion. COD refunds are manual.

## Integrations and limits

Use server environment variables only. Never put secrets, personal data, real accounts or database files in Git. No live credentials are included.

- RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET enable hosted INR payment links. The server checks provider status, order reference, currency and amount. Retry from the same order. Open payment links lock cancellation until reconciled. Review interrupted or expired reservations. Configure signed webhooks as described below. Unlinked unpaid reservations expire after 30 minutes on the next stock or order check.
- SHIPROCKET_TOKEN enables AWB lookups during tracking. Maintain this token outside the app. Forward booking and exceptions remain manual. Reverse pickup requires warehouse settings and admin confirmation.
- RESEND_KEY and MAIL_FROM enable transactional emails. TWILIO_SID, TWILIO_TOKEN and SMS_FROM enable SMS. Customer opt-in is required. Check sender registration, delivery permissions and provider configuration before use. Delivery logs indicate API acceptance, not guaranteed inbox delivery. Watch alerts appear in the inbox. Stock and price changes can trigger opt-in browser push.
- Configure provider sandbox credentials and test end to end before switching to live money. Verify legal terms, invoices, privacy, service areas, tax rules and all imagery. Adapt the help text to the actual seller. Monitor backups, rate limits and failure alerts before commercial use. Never use synthetic test data as evidence of stock.

## Code and tests

- public/base.html contains the compressed archive, fonts, Three.js and concept experience. store.js, shop.js, sales.js and admin.js are assembled by scripts/build.mjs.
- worker/api.js handles identity checks and the account API. worker/commerce.js handles listing settings, quotes, transactions, after-sales flows and integrations. drizzle contains ordered SQLite migrations. The hosted database binding is DB.
- npm test checks isolated account permissions, last-unit contention, price validation, coupons, refunds, delivery, reviews, cart and backup integrity. provider-test.mjs uses simulated provider HTTP responses. No external payment, shipment or message is sent.
- This is an independent portfolio project with no brand affiliation. Product reference links and third-party font and Three.js notices are embedded in the catalogue.

## Operations

- Admin / Store health shows configuration flags, outstanding support requests and delivery failures. This is an operational snapshot, not a provider health guarantee. Use the customer-care inbox to answer support requests. Access is tied to signed-in identity.
- Stock import accepts a CSV headed `sku,size,qty` with up to 80 changed rows per batch. Download the template first. The database checks the previous count again on write. No CSV row can verify a listing. Archived or unverified products remain locked.
- The size helper uses the charts from [Nike](https://www.nike.com/gb/size-fit/mens-footwear), [adidas](https://support.dtb.adidas.com/static-content/size-charts/en_GB/footwear/size-shoes.html) and [PUMA](https://au.puma.com/au/en/help/size-guide). Numbers are approximate brand references. [Air Force 1](https://www.nike.com/t/air-force-1-07-mens-shoes-DZejrQoC/CW2288-111) and [Samba OG](https://www.adidas.co.in/blog/990616-the-adidas-samba-size-guide) have additional guidance. Product-specific notes take priority.
- Set STORE_PUSH_JWK to a server-only P-256 private JWK. Only the public application key goes to the browser. Subscriptions are optional and use empty-payload notifications without order details. Browser support varies. Delivery is best effort, limited to eight watch recipients per product update. Dated releases are checked in the inbox.
- Razorpay payment link events use POST /api/hooks/payment with RAZORPAY_WEBHOOK_SECRET. The server checks the raw signature then retrieves the link directly. Enable paid, expired and cancelled payment link events. The payment ID is used only for verified online refunds. Never retry a refund using a different idempotency key.
- Shiprocket delivery events use POST /api/hooks/carrier with SHIPROCKET_WEBHOOK_KEY in x-api-key. The server matches the airway bill and queries the provider. Configure RETURN_WAREHOUSE as private JSON with name, street, city, state, pin and phone. Pickup requires the real package measurements. Unconfirmed jobs are flagged for review instead of silently rebooking. Check courier records after ambiguous failures.
- Test provider behavior with real sandbox credentials before activation. The automated test suite stubs network calls. Physical inventory, legitimate supplier records, approved prices, seller tax details, delivery coverage, release dates, licensed media and 3D scans must be sourced independently. The repository contains no such attestations.

## Product photography

The build extracts covers into individually cacheable WebP files. Search reuses normalized product names and the viewer batches drag updates once per animation frame.


The /?view=angles link filters the catalogue to pairs with complete turntables. Drag, use arrows, or select a thumbnail. The other products have discrete galleries. Zoom works for both. Quick view and full product pages share public/viewer.js.

The capture manifest in public/angles.json lists the SKU and sources for each pair. The viewer loads WebP packs for locally stored views. Remote sets load when opened from /?view=angles or by selecting More angles on the product. The full-screen viewer preserves zoom and angle. Share on a product page links to the selected photo or rotation frame with a one-based frame parameter. Each frame is preceded by its byte length as a little-endian uint32. The Worker serves these at /views/v3/{id}.pack. Increment the path version when replacing assets. High-resolution upgrades load from original sources on demand. Source attribution does not establish commercial licensing. Verify rights before releasing inventory.

Use Buy now for a single size. This path keeps the existing bag, even after a successful checkout. Normal checkout still clears purchased bag contents.

## Shopping and launch tools

Use **Find my pair** to rank matches by availability and price. The UK size filter only returns released stock. The wishlist link contains a snapshot of product IDs. Recent views are stored on this device, and the delivery PIN lasts for the tab session. Open a product for fit guidance, photo reviews and delivery estimates.

From the admin panel, open **Launch checklist**. Verify listings and media rights, add seller and support details, configure serviceable PIN codes, and count inventory. The blank CSV template ignores empty quantities. A zero clears inventory for that size. Review the import before confirming. Enable public coupon display explicitly in store settings. The server checks expiry, minimum spend, availability and totals at checkout.

For a photographic multi-angle view, supply 12 to 72 distinct HTTPS image URLs in the product editor, in rotation order at equal angles with consistent framing. Omit the repeated end frame. The photo viewer appears in product details only for configured pairs. A single photograph supports zoom only.

## Extended catalogue

The first 40 products retain their original IDs and local packs. The additional rows in worker/range.json are append-only, starting at product 43. Each row contains brand, model, colour, style or retailer code, reference INR price, cut, activity, retailer URL and Shopify CDN image paths. Socks and sliders use the cut and activity fields for audience and category, plus a tenth field mapping inventory IDs to retailer size labels. CDC-prefixed IDs identify retailer products without a published style code. Do not reorder rows. For changes, update the versioned JSON route in the Worker, local server, validation test and browser together.

These are unverified preview listings from Superkicks, Limited Edt India and Crepdog Crew. Prices are snapshots, stock is managed separately, and external images can change or become unavailable. Confirm image permissions, SKU, fit and pricing before enabling sales.

## Photography and sizes

Open /?view=angles to browse all rotations. Products that also have a retailer gallery offer both modes. When a remote rotation is incomplete the viewer returns to the ordinary photographs. Sliders and socks can be opened at /?category=Sliders and /?category=Socks. Add &for=Women or &for=Men to include matching and unisex items. Use the provided size labels in inventory CSVs. Numeric stock keys remain internal.
