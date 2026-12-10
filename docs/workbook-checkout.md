# Market Decision Workbook checkout

The workbook costs US$39 for one pair of distinct published cities. Stripe Checkout displays any applicable tax and takes a single card payment. Existing Flow city guides, 90-day plans, and the workbook sample are public.

## Enable checkout

Use a Vercel plan that permits commercial use. The merchant needs to [create and activate their own Stripe account](https://docs.stripe.com/get-started/account) before enabling live Checkout. Before enabling live Checkout, set up [Stripe Tax](https://docs.stripe.com/tax/checkout), including the merchant’s registrations and the default tax classification for this digital workbook. Confirm the merchant identity, billing and refund terms, support contact and receipt delivery in Stripe. Start with a protected Vercel preview and Stripe test mode. Switch to live only after the merchant has verified the preview with test payments and approved activation. [Vercel plan terms](https://vercel.com/docs/limits/fair-use-guidelines)

Configure these as Vercel server environment variables for the intended deployment. Keep the sandbox and production settings separate.

| Variable | Purpose |
| --- | --- |
| STRIPE_SECRET_KEY | Stripe test or live secret key for the corresponding environment. A restricted key needs Checkout Sessions create/read and access to the expanded Prices, Products, PaymentIntents and Charges. |
| FLOW_WORKBOOK_COOKIE_SECRET | Stable independent random signing key encoded as 32 bytes in base64url (43 characters). Store it as a sensitive variable. Rotating it requires manual support for earlier browser orders. |
| FLOW_WORKBOOK_ORIGIN | Exact HTTPS origin of the deployment visitors use for Checkout, with no path or trailing slash. |
| FLOW_WORKBOOK_CHECKOUT_MODE | Explicitly use test in a protected preview or live in production. Both must match the Stripe key’s mode. Live uses Vercel’s VERCEL_ENV=production system variable. |

Do not use client-exposed environment variable prefixes for these settings. The Stripe SDK and workbook generator execute in the server function. Checkout stays disabled when its settings are absent, when the origin differs, or when the mode conflicts with the Vercel environment. The preview still needs its own key and signing secret. The function uses live Stripe Tax to add tax to the advertised US$39 price. Stripe collects and retains the checkout customer and billing details it needs. Flow stores the city pair, Stripe session identifier and a signed browser receipt. [Stripe key handling](https://docs.stripe.com/keys-best-practices)

## Server build

The Vercel function at /api/market-workbook is a Node HTTP adapter. The npm install and build lifecycles run the workbook API bundler, and the Vercel function includes the ignored JavaScript output. To regenerate that output alone, run npm run build:workbook-api. Leave the project’s npm lifecycle scripts enabled. Vite’s public output contains the sample file only. The function loads the paid workbook generator after payment verification.

## Purchase and recovery

1. Choose a pair and open Stripe-hosted Checkout. The session records the two city IDs and an opaque purchase reference. An open Stripe session can be resumed from the pricing page in the checkout browser.
2. Return to Flow and download the workbook after Stripe confirms the payment. The customer can reopen the pricing page in the same browser if the return tab was closed. The receipt cookie applies to the original order and expires after 90 days. Buying another workbook in the same browser keeps earlier order cookies. A saved pricing return link with its session identifier can reopen that exact order in the checkout browser.
3. Use the Stripe Dashboard to verify and recover a paid order if the purchaser changed browser or device, cleared cookies, or lost a receipt. Verify the Checkout Session, paid amount, purchase pair, and any refund or dispute before manually providing the matching workbook through the merchant’s support process. Flow keeps the order references in Stripe and does not send its own purchase emails. Switch on Stripe’s receipt delivery as appropriate.
4. Refund transactions through Stripe. Any full or partial refund prevents new downloads. An active dispute also blocks downloads. Customers can keep copies that were already downloaded. Keep the merchant’s published terms consistent with the handling.

The source of truth is the Stripe Checkout Session and settled charge. A URL parameter or client outcome alone cannot authorize the workbook. Flow rechecks payment and refunds when asked to serve the file. This first release uses request-time delivery plus manual lost-device recovery. Automatic email or cross-device delivery would require a durable fulfillment and support mechanism. [Stripe fulfillment and webhook guidance](https://docs.stripe.com/checkout/fulfillment.md?ui=full-page)

For live operation, apply rate limiting to POST requests for the checkout endpoint at the Vercel firewall. The server checks same-origin access, accepts only two city identifiers, reuses an existing open session in the browser and supplies a short-window Stripe idempotency key.
