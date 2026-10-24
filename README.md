# Pet & Palette

A single Next.js App Router storefront for personalized pet portraits, with Tailwind CSS, private Supabase storage, Whop embedded checkout, and a password-protected fulfillment dashboard. No customer accounts, AI-generation service, Gelato API, email service, or inventory system.

The website runs immediately in **studio preview** without credentials. Product selection, style selection, photo preview, shipping fields, validation, and the order summary work. In preview, the photo stays in the browser, no order is created, and no payment widget is loaded. Real checkout is disabled until the server configuration is complete and `STORE_LIVE=true`.

## Local development

Requires Node.js 22 or newer (this environment was validated with Node 24), npm, and optionally Chromium for browser tests.

```bash
cd /workspace/petportrait
npm ci --cache /tmp/petportrait-npm
npm run dev
```

For a local machine, use your checkout directory instead; a plain `npm ci` also works when your default npm cache is writable. Open the development server on port 3000. The onboarding environment does not publish a browser preview link.

```bash
npm run typecheck
npm test
npm run build
npm start
```

Unit/database tests use Node's test runner and an embedded PostgreSQL engine (PGlite). The SQL tests exercise real schema constraints, payment deduplication, status preservation, rate limits, and denial of public access. They stub only Supabase's storage metadata table and roles; they do not validate a remote Supabase project.

With the server running, run `npx playwright test`. The cloud environment has `/usr/bin/chromium`. Elsewhere set `CHROMIUM_PATH` to your installed browser, or change the Playwright configuration to use a browser installed with `npx playwright install chromium`. Browser tests expect **preview mode** and `http://localhost:3000`; use `TEST_BASE_URL` for another location. Tests cover desktop/mobile customization, file preview/removal, physical shipping validation, the private preview summary, policies, admin protection, and misleading success URLs.

## Configure Supabase

1. Create a Supabase project. Run [`supabase/schema.sql`](supabase/schema.sql) in its SQL editor. This creates `orders`, `payment_events`, `rate_limits`, two server-only functions, and the private `portrait-files` bucket.
2. Copy `.env.example` to `.env.local` without overwriting an existing file. Add your project URL and **server-side service role key**. Never use `NEXT_PUBLIC_` for any secret. The browser never talks to Supabase directly, so no public Supabase key is needed.
3. Leave the bucket private. Do not add public table or storage policies. The schema enables RLS and revokes table/function access from `anon` and `authenticated`. Only the service role can access customer data.
4. Original photos accept still JPG, PNG, or WebP up to 4 MB, at least 200 × 200 pixels, and at most 40 megapixels. The server decodes and normalizes them to JPEG, strips metadata, corrects rotation, and caps dimensions at 6000 pixels. Uploaded MIME labels alone are not trusted.
5. Admin downloads use signed storage URLs that expire after five minutes. Order detail pages are dynamic and require a valid admin cookie.

The service role bypasses RLS by design. Keep it only in server environment variables and restrict access to your hosting project. Supabase storage itself and the production deployment must be tested with your actual account before accepting orders.

## Whop setup

### Official references and version

- [Whop documentation](https://docs.whop.com/)
- [Official embedded checkout documentation](https://docs.whop.com/payments/checkout-embed)
- [Official TypeScript SDK and API reference](https://github.com/whopio/whopsdk-typescript)
- [Official React checkout package](https://www.npmjs.com/package/@whop/checkout)

This implementation uses the official `@whop/sdk` **2.6.0**, `@whop/checkout` **0.7.0**, and API date **2026-10-24**. The current published SDK types and its official reference were inspected for checkout configuration creation, metadata copied to payments, payment retrieval, and checkout deletion. The package's React types document `sessionId` for server-created metadata-bearing checkout sessions. Direct access to `docs.whop.com` returned a network-policy 403 in this cloud environment, so the web documentation and a live account round trip could not be independently verified here. Before launch, confirm the signing configuration and API version in your Whop account and run the end-to-end test below. There are no invented AI or print-provider endpoints.

### Plans and checkout

1. In your Whop business, create **two separate USD one-time payment plans**, not recurring memberships:
   - Digital Portrait: **$24.99** by default.
   - Canvas + Digital: **$59.99** by default, plus any shipping charge you configure. This plan's initial price must equal `CANVAS_PRICE_CENTS + SHIPPING_PRICE_CENTS`.
2. Set `WHOP_ACCOUNT_ID` (`biz_…`), `WHOP_DIGITAL_PLAN_ID`, `WHOP_CANVAS_PLAN_ID`, and a server-only `WHOP_API_KEY`. Give the key the scopes required to create/read/delete checkout configurations and list/read payment records, including metadata. The app uses your existing plans; it does not create products or invent prices through the browser.
3. Disable promotions, trials, recurring pricing, and adaptive/local-currency pricing for these plans. The server checks the configured plan's account, currency, one-time billing type, and initial price before exposing checkout. The webhook checks the exact expected USD subtotal; discounted or differently priced payments require manual reconciliation and are not automatically fulfilled. Tax may increase the final payment total. Any applicable Whop fees and taxes must be shown by Whop before the buyer pays.
4. Set `SITE_URL` to your exact HTTPS deployment origin, without a trailing slash. Local development uses `http://localhost:3000`. It is used for return URLs and mutation-origin checks.
5. Create a Whop webhook for **`payment.succeeded`** at `https://YOUR-DOMAIN/api/webhooks/whop`, API version **v1**, dated version **2026-10-24**. Store its Standard Webhooks signing secret as `WHOP_WEBHOOK_SECRET`. The handler requires the `webhook-id`, `webhook-timestamp`, and `webhook-signature` headers and verifies the untouched body using the Standard Webhooks library. Payloads with a different API shape/version fail closed. Do not use an unsigned custom webhook or a dashboard redirect as confirmation.

### How payment is associated with an order

The server validates the complete form, creates a pending order with a server-generated UUID, uploads the normalized photo privately, and creates a checkout configuration with the selected plan ID. Metadata contains `order_id` and a random `order_nonce` saved on that order. The official checkout configuration schema documents that metadata is copied to payments. An idempotency key protects the configuration API call from retry duplication. No addresses or photos are placed in Whop metadata.

The page mounts `WhopCheckoutEmbed` using the returned `sessionId`. The payment callback only navigates to the thank-you page. It never updates payment state. The signed webhook retrieves the authoritative payment through Whop's server API, then checks paid status, business account, plan, order ID, nonce, currency, subtotal, and total. A PostgreSQL transaction stores the unique webhook delivery ID and payment ID while marking a pending order paid. Replays do not reset fulfillment progress. A second different payment for the same order is rejected for manual review.

Order status is visible only to the browser holding the order's random HttpOnly cookie; only its hash is stored. Order UUIDs and success-page parameters alone reveal no customer details and cannot authorize fulfillment. A callback that arrives before the webhook shows a checking state and retries for one minute. Pending or failed payments never appear as paid in admin.

**Integration limitations:** Checkout configurations are reusable payment URLs. This implementation detects duplicate payment receipts and protects fulfillment, but cannot promise that Whop will prevent a buyer from attempting the same checkout twice. Reconcile any second payment and refund manually in Whop. Refunds and disputes are also handled manually in Whop; there is no automatic reversal/notification system here. Before fulfillment, check the associated payment if a refund or dispute has been reported. No claim is made that an untested Whop account, business approval, tax configuration, or unsupported webhook version will work.

## Configure the studio and canvas costs

Set `SELLER_NAME`, a real `SUPPORT_EMAIL`, delivery estimates, the canvas size, and the shipping policy. Review the policy pages for your business, the AI service you will actually use, data retention, and applicable consumer law. There are no invented reviews, customer counts, registration claims, or testimonials. Local sample artwork is labeled illustrative and display frames are not included.

All amounts are integer **USD cents** in environment variables. When a price changes, also change the corresponding Whop plan before opening sales. In-flight orders preserve their own expected amount and plan ID. To avoid breaking existing checkouts, prefer a new plan ID for a new price and keep the previous plan valid long enough to reconcile existing orders.

Canvas sales are separately disabled until `CANVAS_SALES_ENABLED=true`. First confirm Gelato's actual 12 × 16 inch (or your selected size) unframed canvas, production costs, US shipping costs, tax, and margin. Update the size, price, shipping amount, and customer-facing policy together. US delivery is the only supported shipping region in this version. The separate pre-payment shipping address is the fulfillment address; **never substitute Whop's billing address**.

## Admin and manual fulfillment

Set a unique `ADMIN_PASSWORD` of at least 16 characters and an independent random `ADMIN_SESSION_SECRET` of at least 32 characters. Generate a value locally with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` and enter it securely in environment settings. Never send secret values in chat or commit them. The `/admin` page redirects to `/admin/login`. Sessions are signed, expire after eight hours, and use HttpOnly, same-site cookies with Secure in production. Login attempts use the database-backed limiter. State-changing admin routes also require same-origin requests and recheck authentication.

The admin lists paid orders, 30 per page. Open an order to download the pet photo and view its style, name, instructions, customer email, and independently collected shipping address. Set Paid → In progress → Completed, or Shipped for canvas orders. A completed order needs finished artwork; a shipped order also needs tracking.

Upload finished JPG, PNG, WebP, or PDF artwork up to 4 MB, or save a private HTTPS link for larger print-ready files. Admin file links are temporary and are not permanent customer delivery links. Manually email the final artwork, attach the file or provide your customer-specific private delivery link, and update the order. The website does not send fulfillment email automatically.

For canvas orders, manually open Gelato, select the agreed canvas product, upload print-ready artwork, enter the **shipping address from admin**, pay the production/shipping costs, and record the tracking number. Also email the digital file to the customer. There is no Gelato API integration.

## Abandoned upload retention

`vercel.json` schedules `/api/cron/cleanup` daily. Set a random `CRON_SECRET`; Vercel sends it as `Authorization: Bearer …`. Verify that your Vercel plan supports the configured schedule, or use an external authenticated scheduler.

After `ABANDONED_RETENTION_DAYS` (default 7), the task scans Whop payments through complete pagination. Paid orders missed by a webhook are reconciled through the same matching checks and transaction. Pending/authorized/open or mismatched payments are retained for review. For an unpaid order with no outstanding payment, its checkout URL is revoked. The next eligible run, at least 24 hours later, reconciles again and removes the private photo and abandoned order. Thus ordinary deletion occurs after the retention period **plus a safety day and scheduler delay**. Scan limits, missing metadata, provider failures, or uncertain payments stop deletion safely; investigate cron failures rather than assuming files were deleted. Paid files are not removed by this task; establish your paid-file retention policy separately.

The task handles 30 candidate orders and at most 2000 payments per run. If your volume exceeds that, shorten the scan window, run more frequently on a supported plan, or implement a dedicated reconciliation worker before scaling. Use a dedicated Whop business/product context to keep reconciliation simple. Never manually delete an unpaid photo until you have confirmed that it has no payment in Whop.

## Vercel deployment

1. Push this source to your repository and import it into Vercel. Use the Next.js preset and Node.js 22 or 24. If the repository contains the app at its root, leave Vercel's Root Directory blank; if a parent workspace is deployed, select `petportrait`. Install: `npm ci`. Build: `npm run build`.
2. Add the environment variables from `.env.example` in Vercel. Secrets are server-only. Set the final HTTPS `SITE_URL`, real seller/contact details, correct Whop plan IDs, and strong admin/cron secrets. Keep preview deployments in `STORE_LIVE=false` and use separate credentials for testing.
3. Run the Supabase schema, configure the Whop webhook for this deployment, and verify `CRON_SECRET` and the scheduled job. Network access is needed to your project's `*.supabase.co` host and Whop's API. In restricted Codex cloud tasks, add your **specific Supabase project hostname**, `api.whop.com`, and `docs.whop.com` to environment networking settings. The buyer's browser also needs the Whop checkout hosts permitted by their network; this app does not proxy payment/card data.
4. Deploy, test on the real domain, and only then set `STORE_LIVE=true`. Set `CANVAS_SALES_ENABLED=true` after confirming costs and delivery policy. Redeploy whenever server environment variables change.

Vercel's function request-body limit is approximately 4.5 MB; customer and finished-file uploads are capped at 4 MB to leave room for multipart overhead. Use a private finished-artwork link for larger print files. Do not silently raise the browser limit without changing the upload architecture.

### Required live acceptance test (not executed without your accounts)

- With a test-enabled Whop configuration if your account supports it, complete one digital and one physical checkout. Otherwise arrange a controlled purchase you can reconcile/refund. Confirm the plan, total, metadata, separate shipping address, private file, and paid admin record.
- Confirm that the received webhook uses the configured signature headers and v1/date schema. Replay the same signed event and verify a single fulfillment transition. Replay after In progress and confirm the status does not regress.
- Cancel or fail a payment and confirm the pending order remains unfulfilled. Visit a fabricated thank-you URL and confirm it cannot mark anything paid. Complete payment in a checkout after an interruption and verify the webhook still finds the original pending order.
- Sign out and verify admin routes/download generation are inaccessible. Confirm anon Supabase clients cannot read tables or files.
- Upload finished artwork, save statuses, manually send the delivery email, and test the canvas tracking workflow.
- Run the authenticated cleanup on disposable unpaid test orders. Verify checkout revocation, the safety delay, payment reconciliation, and private-file deletion. Do not use real customer data for this test.

## Source map

- `components/storefront.tsx`, `app/globals.css`: responsive product page and customization.
- `app/api/orders`: validated pending-order creation, private upload, and checkout association.
- `app/api/webhooks/whop`: signature verification and authoritative payment checks.
- `app/admin`, `app/api/admin`: protected fulfillment dashboard.
- `app/api/cron/cleanup`: cautious abandoned-upload cleanup and reconciliation.
- `supabase/schema.sql`: private database/storage setup and atomic payment/rate-limit functions.
- `.env.example`: complete environment variable template.

No automatic deployment, Git push, real payment, remote database migration, or live fulfillment has been performed by creating this source code.
