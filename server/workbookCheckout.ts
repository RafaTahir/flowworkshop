import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import type Stripe from 'stripe';
import {
  marketWorkbookOffer, marketWorkbookPricingPath, readMarketWorkbookPair,
  type MarketWorkbookOrder, type MarketWorkbookPair, type MarketWorkbookStatus,
} from '../src/features/commerce/offer.ts';

type CheckoutMode = NonNullable<MarketWorkbookStatus['mode']>;
type StripeCheckout = Pick<Stripe.Checkout.SessionsResource, 'create' | 'retrieve'>;
type Config = { origin: string; mode: CheckoutMode; stripeKey: string; cookieSecret: string };
type Receipt = MarketWorkbookPair & { sessionId: string; ref: string; created: number };
type Settings = {
  env: Readonly<Record<string, string | undefined>>;
  checkout: (key: string) => StripeCheckout;
  buildWorkbook: (first: MarketWorkbookPair['first'], second: MarketWorkbookPair['second']) => Promise<Buffer>;
  now?: () => number;
};

export const maxCheckoutBodyBytes = 240;

const sku = 'flow-market-decision-workbook-v1';
const currency = marketWorkbookOffer.currency.toLowerCase();
const receiptSeconds = marketWorkbookOffer.recoveryDays * 24 * 60 * 60;
const receiptPrefix = '__Host-flow-workbook-';
const browserCookie = '__Host-flow-workbook-browser';
const sessionPattern = /^cs_(?:test|live)_[A-Za-z0-9]{8,180}$/;
const randomTokenPattern = /^[A-Za-z0-9_-]{43}$/;
const canonicalOrigin = 'https://flowworkshop.vercel.app';
const searchLimit = 8;
const checkoutRetryWindowMs = 5 * 60_000;

function getConfig(env: Settings['env']): Config | null {
  const mode = env.FLOW_WORKBOOK_CHECKOUT_MODE;
  const stripeKey = env.STRIPE_SECRET_KEY;
  const cookieSecret = env.FLOW_WORKBOOK_COOKIE_SECRET;
  const origin = env.FLOW_WORKBOOK_ORIGIN;
  if ((mode !== 'test' && mode !== 'live') || !stripeKey || !cookieSecret || !origin
    || !new RegExp('^(?:sk|rk)_' + mode + '_[A-Za-z0-9]{8,}$').test(stripeKey)
    || !randomTokenPattern.test(cookieSecret)
    || Buffer.from(cookieSecret, 'base64url').toString('base64url') !== cookieSecret) return null;
  try {
    const url = new URL(origin);
    const localTest = mode === 'test' && url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
    if (url.origin !== origin || (url.protocol !== 'https:' && !localTest)) return null;
    if (mode === 'test' && (origin === canonicalOrigin || env.VERCEL_ENV === 'production')) return null;
    if (mode === 'live' && env.VERCEL_ENV !== 'production') return null;
    return { origin, mode, stripeKey, cookieSecret };
  } catch {
    return null;
  }
}

function hmac(secret: string, purpose: string, payload: string) {
  return createHmac('sha256', Buffer.from(secret, 'base64url')).update(purpose + ':' + payload).digest('base64url');
}

function equalSignature(a: string, b: string) {
  return randomTokenPattern.test(a) && timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

function readCookies(request: Request) {
  const pairs = (request.headers.get('cookie') ?? '').split(';').map(part => {
    const index = part.indexOf('=');
    return [part.slice(0, index).trim(), part.slice(index + 1).trim()] as const;
  });
  return new Map(pairs);
}

function cookie(name: string, value: string) {
  return name + '=' + value + '; Path=/; Max-Age=' + receiptSeconds + '; Secure; HttpOnly; SameSite=Lax';
}

function receiptName(sessionId: string) {
  return receiptPrefix + createHash('sha256').update(sessionId).digest('hex').slice(0, 24);
}

function encodeReceipt(receipt: Receipt, secret: string) {
  const payload = Buffer.from(JSON.stringify(receipt)).toString('base64url');
  return payload + '.' + hmac(secret, 'receipt', payload);
}

function readReceipt(name: string, value: string, config: Config, now: number): Receipt | null {
  if (name === browserCookie || !name.startsWith(receiptPrefix) || value.length > 850) return null;
  const [payload, signature, extra] = value.split('.');
  if (!payload || !signature || extra !== undefined || !equalSignature(signature, hmac(config.cookieSecret, 'receipt', payload))) return null;
  try {
    const record = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    const pair = readMarketWorkbookPair(record.first, record.second);
    if (!pair || typeof record.sessionId !== 'string' || !sessionPattern.test(record.sessionId)
      || !record.sessionId.startsWith('cs_' + config.mode + '_') || name !== receiptName(record.sessionId)
      || typeof record.ref !== 'string' || !randomTokenPattern.test(record.ref)
      || !Number.isSafeInteger(record.created) || record.created > now || now - record.created >= receiptSeconds * 1000) return null;
    return { ...pair, sessionId: record.sessionId, ref: record.ref, created: record.created };
  } catch {
    return null;
  }
}

function browserIdentity(cookies: Map<string, string>, secret: string) {
  const [token, signature, extra] = (cookies.get(browserCookie) ?? '').split('.');
  if (token && signature && extra === undefined && randomTokenPattern.test(token)
    && equalSignature(signature, hmac(secret, 'browser', token))) return { token, header: undefined };
  const fresh = randomBytes(32).toString('base64url');
  return { token: fresh, header: cookie(browserCookie, fresh + '.' + hmac(secret, 'browser', fresh)) };
}

function webHeaders() {
  return {
    'Cache-Control': 'private, no-store, max-age=0',
    'Referrer-Policy': 'no-referrer',
    'X-Content-Type-Options': 'nosniff',
  };
}

function json(body: unknown, status = 200, cookies: (string | undefined)[] = []) {
  const headers = new Headers(webHeaders());
  for (const value of cookies) if (value) headers.append('Set-Cookie', value);
  return Response.json(body, { status, headers });
}

function fail(error: string, status: number) {
  return json({ error }, status);
}

function matchesCheckout(session: Stripe.Checkout.Session, receipt: Receipt, mode: CheckoutMode) {
  const items = session.line_items;
  const item = items?.data[0];
  const price = item?.price;
  const product = price?.product;
  return session.id === receipt.sessionId && session.client_reference_id === receipt.ref
    && session.metadata?.flow_product === sku && session.metadata.first === receipt.first
    && session.metadata.second === receipt.second && session.mode === 'payment'
    && session.livemode === (mode === 'live') && session.currency === currency
    && session.amount_subtotal === marketWorkbookOffer.priceCents && items?.has_more === false && items.data.length === 1
    && item?.quantity === 1 && price?.currency === currency && price.unit_amount === marketWorkbookOffer.priceCents
    && price.type === 'one_time' && product && typeof product === 'object' && !product.deleted && product.metadata?.flow_product === sku;
}

function orderState(session: Stripe.Checkout.Session, receipt: Receipt, mode: CheckoutMode): MarketWorkbookOrder['state'] | null {
  if (!matchesCheckout(session, receipt, mode)) return null;
  if (session.status === 'expired') return 'expired';
  if (session.status === 'open') return 'open';
  if (session.status === 'complete' && session.payment_status === 'unpaid') return 'pending';
  if (session.status !== 'complete' || session.payment_status !== 'paid') return null;
  if (mode === 'live' && (!session.automatic_tax.enabled || session.automatic_tax.status !== 'complete')) return null;

  const payment = session.payment_intent;
  if (!payment || typeof payment === 'string' || payment.status !== 'succeeded' || payment.currency !== currency) return null;
  const charge = payment.latest_charge;
  if (!charge || typeof charge === 'string' || charge.status !== 'succeeded' || charge.currency !== currency || !charge.paid || !charge.captured) return null;
  const tax = session.total_details?.amount_tax ?? 0;
  const total = marketWorkbookOffer.priceCents + tax;
  if (!Number.isSafeInteger(tax) || tax < 0 || (mode === 'test' && tax !== 0) || session.amount_total !== total
    || charge.amount !== total || payment.amount_received !== total) return null;
  if (charge.refunded || charge.amount_refunded > 0) return 'refunded';
  if (charge.disputed) return 'disputed';
  return 'paid';
}

function stripeCheckoutUrl(value: string | null): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.origin === 'https://checkout.stripe.com' && !url.username && !url.password
      && url.pathname.startsWith('/c/pay/') ? url.href : null;
  } catch {
    return null;
  }
}

function readOrderCookie(cookies: Map<string, string>, id: string | null, config: Config, now: number) {
  if (!id || !sessionPattern.test(id)) return null;
  const name = receiptName(id);
  const receipt = readReceipt(name, cookies.get(name) ?? '', config, now);
  return receipt?.sessionId === id ? receipt : null;
}

function matchingReceipts(cookies: Map<string, string>, config: Config, now: number, pair?: MarketWorkbookPair | null) {
  return [...cookies.entries()].map(([name, value]) => readReceipt(name, value, config, now))
    .filter((receipt): receipt is Receipt => receipt !== null
      && (!pair || (receipt.first === pair.first && receipt.second === pair.second)))
    .sort((a, b) => b.created - a.created)
    .slice(0, searchLimit);
}

async function getOrder(client: StripeCheckout, receipt: Receipt, mode: CheckoutMode): Promise<MarketWorkbookOrder | null> {
  const session = await client.retrieve(receipt.sessionId, { expand: ['line_items.data.price.product', 'payment_intent.latest_charge'] });
  const state = orderState(session, receipt, mode);
  if (!state) return null;
  const { sessionId, first, second } = receipt;
  const identity = { sessionId, first, second };
  if (state === 'open') {
    const resumeUrl = stripeCheckoutUrl(session.url);
    return resumeUrl ? { ...identity, state, resumeUrl } : null;
  }
  return { ...identity, state };
}

async function findOrder(client: StripeCheckout, receipts: Receipt[], mode: CheckoutMode) {
  let newest: Awaited<ReturnType<typeof getOrder>> = null;
  for (const receipt of receipts) {
    const record = await getOrder(client, receipt, mode);
    if (record?.state === 'paid') return record;
    newest ??= record;
  }
  return newest;
}

async function readPair(request: Request) {
  if (request.headers.get('content-type')?.split(';', 1)[0] !== 'application/json') return null;
  const reader = request.body?.getReader();
  if (!reader) return null;
  const bytes: number[] = [];
  for (;;) {
    const chunk = await reader.read();
    if (chunk.done) break;
    if (bytes.length + chunk.value.length > maxCheckoutBodyBytes) {
      await reader.cancel();
      return null;
    }
    for (const value of chunk.value) bytes.push(value);
  }
  try {
    const input: unknown = JSON.parse(new TextDecoder().decode(Uint8Array.from(bytes)));
    if (!input || typeof input !== 'object' || Array.isArray(input) || !('first' in input) || !('second' in input)
      || Object.keys(input).length !== 2) return null;
    return readMarketWorkbookPair(input.first, input.second);
  } catch {
    return null;
  }
}

async function startCheckout(request: Request, cookies: Map<string, string>, config: Config, settings: Settings, now: number) {
  if (request.headers.get('origin') !== config.origin) return fail('Start checkout from the pricing page.', 403);
  const pair = await readPair(request);
  if (!pair) return fail('Choose two different published cities.', 400);
  const stripe = settings.checkout(config.stripeKey);
  const existing = await findOrder(stripe, matchingReceipts(cookies, config, now, pair), config.mode);
  if (existing?.state === 'paid') return fail('This workbook is already available in this browser.', 409);
  if (existing?.state === 'open') return json({ url: existing.resumeUrl });
  if (existing?.state === 'pending') return fail('Payment for this workbook is still being confirmed.', 409);

  const identity = browserIdentity(cookies, config.cookieSecret);
  const windowId = Math.floor(now / checkoutRetryWindowMs);
  const reference = hmac(config.cookieSecret, 'checkout', [identity.token, pair.first, pair.second, windowId].join('/'));
  const destination = config.origin + marketWorkbookPricingPath(pair);
  const session = await stripe.create({
    mode: 'payment',
    payment_method_types: ['card'],
    adaptive_pricing: { enabled: false },
    automatic_tax: { enabled: config.mode === 'live' },
    customer_creation: config.mode === 'live' ? 'always' : 'if_required',
    line_items: [{
      quantity: 1,
      price_data: {
        currency, unit_amount: marketWorkbookOffer.priceCents, tax_behavior: 'exclusive',
        product_data: { name: marketWorkbookOffer.name, metadata: { flow_product: sku } },
      },
    }],
    client_reference_id: reference,
    metadata: { flow_product: sku, ...pair },
    success_url: destination + '&session_id={CHECKOUT_SESSION_ID}',
    cancel_url: destination + '&checkout=cancelled',
  }, { idempotencyKey: reference });

  const url = stripeCheckoutUrl(session.url);
  if (!url || !sessionPattern.test(session.id) || !session.id.startsWith('cs_' + config.mode + '_')
    || session.livemode !== (config.mode === 'live')) return fail('Checkout is temporarily unavailable.', 502);
  const receipt: Receipt = { ...pair, sessionId: session.id, ref: reference, created: now };
  return json({ url }, 201, [identity.header, cookie(receiptName(session.id), encodeReceipt(receipt, config.cookieSecret))]);
}

export function makeWorkbookCheckoutHandler(settings: Settings) {
  return async (request: Request): Promise<Response> => {
    const url = new URL(request.url);
    const action = url.searchParams.get('action');
    const status = action === 'status' && request.method === 'GET';
    const download = action === 'download' && request.method === 'GET';
    const start = action === 'checkout' && request.method === 'POST';
    if (!status && !download && !start) return fail('This workbook action is unavailable.', 405);

    const config = getConfig(settings.env);
    if (!config || url.origin !== config.origin) {
      return status ? json({ available: false, mode: null } satisfies MarketWorkbookStatus)
        : fail('Checkout is currently unavailable. You can still explore the sample workbook.', 503);
    }
    const now = (settings.now ?? Date.now)();
    const cookies = readCookies(request);

    try {
      if (start) return await startCheckout(request, cookies, config, settings, now);
      const sessionId = url.searchParams.get('session_id');
      const receipt = readOrderCookie(cookies, sessionId, config, now);
      if (download && !receipt) return fail('Open your paid workbook in the browser used for checkout.', 404);
      const hasPair = url.searchParams.has('city') || url.searchParams.has('compare');
      const pair = readMarketWorkbookPair(url.searchParams.get('city'), url.searchParams.get('compare'));
      if (status && hasPair && !pair) return fail('Choose two different published cities.', 400);

      const receipts = receipt ? [receipt] : sessionId ? [] : matchingReceipts(cookies, config, now, pair);
      const record = receipts.length ? await findOrder(settings.checkout(config.stripeKey), receipts, config.mode) : null;
      if (status) {
        const identity = browserIdentity(cookies, config.cookieSecret);
        const response: MarketWorkbookStatus = { available: true, mode: config.mode, ...(record && { order: record }) };
        return json(response, 200, [identity.header]);
      }
      if (record?.state !== 'paid' || !receipt) return fail('Payment is not available for this workbook.', 403);
      const bytes = await settings.buildWorkbook(receipt.first, receipt.second);
      const filename = 'flow-market-decision-' + receipt.first + '-vs-' + receipt.second + '.xlsx';
      return new Response(new Uint8Array(bytes), { headers: {
        ...webHeaders(),
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': 'attachment; filename="' + filename + '"',
      } });
    } catch {
      return fail('The workbook service is temporarily unavailable. Please retry from the pricing page.', 502);
    }
  };
}
