import assert from 'node:assert/strict';
import { test } from 'node:test';
import { build } from 'esbuild';
import { makeWorkbookCheckoutHandler } from '../server/workbookCheckout.ts';
import { marketWorkbookOffer, marketWorkbookPricingPath, readMarketWorkbookPair } from '../src/features/commerce/offer.ts';

const origin = 'https://preview.example.test';
const price = 3900;
const startDate = Date.UTC(2027, 0, 1);
const firstPair = { first: 'new-york', second: 'singapore' };
const secondPair = { first: 'london', second: 'tokyo' };

function settings(mode = 'test', overrides = {}) {
  return {
    FLOW_WORKBOOK_CHECKOUT_MODE: mode,
    FLOW_WORKBOOK_ORIGIN: origin,
    FLOW_WORKBOOK_COOKIE_SECRET: Buffer.alloc(32, 42).toString('base64url'),
    STRIPE_SECRET_KEY: ['sk', mode, 'onlyamockedstripekey'].join('_'),
    VERCEL_ENV: mode === 'test' ? 'preview' : 'production',
    ...overrides,
  };
}

function testShop(env = settings()) {
  let now = startDate;
  const orders = new Map();
  const retries = new Map();
  const created = [];
  const read = [];
  const fulfilled = [];
  const fakeCheckout = {
    async create(params, options) {
      created.push(params);
      const previous = retries.get(options.idempotencyKey);
      if (previous) return orders.get(previous);
      const mode = env.FLOW_WORKBOOK_CHECKOUT_MODE;
      const id = 'cs_' + mode + '_synthetic' + (orders.size + 1);
      const session = {
        id, livemode: mode === 'live', client_reference_id: params.client_reference_id,
        metadata: params.metadata, mode: 'payment', currency: 'usd', amount_subtotal: price,
        status: 'open', payment_status: 'unpaid', url: 'https://checkout.stripe.com/c/pay/' + id,
        automatic_tax: { enabled: params.automatic_tax.enabled, status: params.automatic_tax.enabled ? 'requires_location_inputs' : null },
        line_items: { has_more: false, data: [{ quantity: 1, price: {
          currency: 'usd', type: 'one_time', unit_amount: price,
          product: { metadata: { flow_product: params.line_items[0].price_data.product_data.metadata.flow_product } },
        } }] },
      };
      orders.set(id, session);
      retries.set(options.idempotencyKey, id);
      return session;
    },
    async retrieve(id, options) {
      read.push(id);
      assert.deepEqual(options.expand, ['line_items.data.price.product', 'payment_intent.latest_charge']);
      const entry = orders.get(id);
      if (!entry) throw Error('Synthetic order unavailable');
      return entry;
    },
  };
  const handler = makeWorkbookCheckoutHandler({
    env,
    checkout: () => fakeCheckout,
    now: () => now,
    buildWorkbook: async (first, second) => {
      fulfilled.push({ first, second });
      return Buffer.from('PK\n' + first + '\n' + second);
    },
  });
  return {
    created, read, fulfilled, orders,
    request(action, { method = 'GET', browser, body, query = {}, headers = {}, requestOrigin = origin } = {}) {
      const url = new URL(marketWorkbookOffer.endpoint, requestOrigin);
      url.search = new URLSearchParams({ action, ...query });
      return handler(new Request(url, {
        method, body,
        headers: { origin, ...browser && { cookie: [...browser.values()].join('; ') },
          ...body !== undefined && { 'content-type': 'application/json' }, ...headers },
      }));
    },
    advance(days) { now += days * 24 * 60 * 60 * 1000; },
    pay(id, tax = 0) {
      const session = orders.get(id);
      const total = price + tax;
      Object.assign(session, {
        status: 'complete', payment_status: 'paid', amount_total: total, total_details: { amount_tax: tax },
        automatic_tax: { ...session.automatic_tax, status: session.automatic_tax.enabled ? 'complete' : null },
        payment_intent: {
          status: 'succeeded', currency: 'usd', amount_received: total,
          latest_charge: { status: 'succeeded', currency: 'usd', amount: total, paid: true, captured: true, refunded: false, amount_refunded: 0, disputed: false },
        },
      });
      return session;
    },
  };
}

function saveCookies(response, browser) {
  for (const header of response.headers.getSetCookie()) {
    assert.match(header, /; Path=\/; Max-Age=7776000; Secure; HttpOnly; SameSite=Lax$/);
    const [part] = header.split(';');
    browser.set(part.split('=')[0], part);
  }
}

async function checkout(shop, browser = new Map(), pair = firstPair) {
  const response = await shop.request('checkout', { method: 'POST', body: JSON.stringify(pair), browser });
  assert.equal(response.status, 201);
  assert.match(response.headers.get('cache-control'), /private, no-store/);
  saveCookies(response, browser);
  const { url } = await response.json();
  return { id: new URL(url).pathname.split('/').at(-1), browser };
}

test('the public offer validates released cities and preserves requested pair order', () => {
  assert.equal(marketWorkbookOffer.priceLabel, 'US$39');
  assert.equal(marketWorkbookOffer.priceCents, 3900);
  assert.deepEqual(readMarketWorkbookPair('new-york', 'singapore'), firstPair);
  assert.equal(readMarketWorkbookPair('new-york', 'new-york'), null);
  assert.equal(readMarketWorkbookPair('new-york', 'constructor'), null);
  assert.equal(marketWorkbookPricingPath(firstPair), '/pricing?city=new-york&compare=singapore');
  assert.equal(marketWorkbookPricingPath(null), '/pricing');
});

test('checkout is off with absent settings, wrong environment, key mode, cookie secret or host', async () => {
  for (const env of [
    {},
    settings('test', { VERCEL_ENV: 'production' }),
    settings('test', { FLOW_WORKBOOK_ORIGIN: 'https://flowworkshop.vercel.app' }),
    settings('test', { STRIPE_SECRET_KEY: ['sk', 'live', 'onlyamockedstripekey'].join('_') }),
    settings('test', { FLOW_WORKBOOK_COOKIE_SECRET: 'short-secret' }),
    settings('test', { FLOW_WORKBOOK_ORIGIN: 'https://preview.example.test/path' }),
    settings('live', { VERCEL_ENV: 'preview' }),
    settings('live', { VERCEL_ENV: undefined }),
  ]) {
    const shop = testShop(env);
    const status = await shop.request('status');
    assert.deepEqual(await status.json(), { available: false, mode: null });
    assert.equal((await shop.request('checkout', { method: 'POST', body: JSON.stringify(firstPair) })).status, 503);
    assert.equal(shop.created.length, 0);
  }
  const shop = testShop();
  const hostStatus = await shop.request('status', { requestOrigin: 'https://other.example.test' });
  assert.deepEqual(await hostStatus.json(), { available: false, mode: null });
});

test('checkout rejects cross-site, nonsensical, oversized and client-priced requests before calling Stripe', async () => {
  const shop = testShop();
  assert.equal((await shop.request('checkout')).status, 405);
  for (const body of ['[]', 'null', '{', '{"first":"new-york"}', JSON.stringify({
    ...firstPair, price: 1,
  }), JSON.stringify({ first: 'new-york', second: 'new-york' }), JSON.stringify({ first: 'fake', second: 'singapore' }),
  JSON.stringify({ ...firstPair, padding: 'x'.repeat(500) })]) {
    assert.equal((await shop.request('checkout', { method: 'POST', body })).status, 400, body);
  }
  for (const headers of [
    { origin: 'https://unknown.example.test' },
    { origin: 'null' },
  ]) assert.equal((await shop.request('checkout', { method: 'POST', body: JSON.stringify(firstPair), headers })).status, 403);
  assert.equal((await shop.request('checkout', {
    method: 'POST', body: JSON.stringify(firstPair), headers: { 'content-type': 'text/plain' },
  })).status, 400);
  assert.equal(shop.created.length, 0);
});

test('server Checkout stays one-time, fixed USD and fixed return origin with independent cookies', async () => {
  const shop = testShop();
  const browser = new Map();
  const preflight = await shop.request('status', { browser });
  assert.deepEqual(await preflight.json(), { available: true, mode: 'test' });
  saveCookies(preflight, browser);
  const { id } = await checkout(shop, browser);
  const params = shop.created[0];
  assert.equal(params.mode, 'payment');
  assert.deepEqual(params.payment_method_types, ['card']);
  assert.equal(params.adaptive_pricing.enabled, false);
  assert.equal(params.automatic_tax.enabled, false);
  assert.equal(params.line_items[0].quantity, 1);
  assert.equal(params.line_items[0].price_data.unit_amount, price);
  assert.equal(params.line_items[0].price_data.currency, 'usd');
  assert.equal(params.line_items[0].price_data.tax_behavior, 'exclusive');
  assert.equal(params.success_url, origin + '/pricing?city=new-york&compare=singapore&session_id={CHECKOUT_SESSION_ID}');
  assert.equal(params.cancel_url, origin + '/pricing?city=new-york&compare=singapore&checkout=cancelled');
  assert.equal(params.metadata.first, firstPair.first);
  assert.equal(params.metadata.second, firstPair.second);
  assert.equal(browser.size, 2);
  assert.equal(shop.fulfilled.length, 0);

  const repeated = await shop.request('checkout', { method: 'POST', body: JSON.stringify(firstPair), browser });
  assert.equal(repeated.status, 200);
  assert.match((await repeated.json()).url, new RegExp(id + '$'));
  assert.equal(shop.created.length, 1);
  shop.orders.get(id).url = 'https://checkout.stripe.com.evil.example/c/pay/' + id;
  const unsafe = await shop.request('status', { browser, query: { session_id: id } });
  assert.equal((await unsafe.json()).order, undefined);
});

test('same-browser paid recovery selects the proper pair without allowing a copied session ID to unlock it', async () => {
  const shop = testShop();
  const { id, browser } = await checkout(shop);
  const unauthenticated = await shop.request('download', { query: { session_id: id } });
  assert.equal(unauthenticated.status, 404);
  const tampered = new Map([...browser].map(([name, value]) => [name, name.endsWith('-browser') ? value : value + 'x']));
  assert.equal((await shop.request('download', { query: { session_id: id }, browser: tampered })).status, 404);
  assert.equal(shop.read.length, 0);
  assert.equal((await shop.request('download', { query: { session_id: id }, browser })).status, 403);
  assert.deepEqual((await (await shop.request('status', { query: { session_id: id }, browser })).json()).order,
    { sessionId: id, ...firstPair, state: 'open', resumeUrl: 'https://checkout.stripe.com/c/pay/' + id });
  shop.orders.get(id).status = 'complete';
  const unsettled = await shop.request('status', { query: { session_id: id }, browser });
  assert.deepEqual((await unsettled.json()).order, { sessionId: id, ...firstPair, state: 'pending' });
  assert.equal((await shop.request('checkout', { method: 'POST', body: JSON.stringify(firstPair), browser })).status, 409);
  assert.equal(shop.fulfilled.length, 0);

  shop.pay(id);
  const { id: next } = await checkout(shop, browser, secondPair);
  assert.notEqual(next, id);
  assert.equal(browser.size, 3);
  const state = await (await shop.request('status', { browser })).json();
  assert.deepEqual(state.order, { sessionId: id, ...firstPair, state: 'paid' });
  const requested = await (await shop.request('status', { browser, query: { city: 'london', compare: 'tokyo' } })).json();
  assert.deepEqual(requested.order, { sessionId: next, ...secondPair, state: 'open', resumeUrl: 'https://checkout.stripe.com/c/pay/' + next });
  const file = await shop.request('download', { browser, query: { session_id: id, city: 'london', compare: 'tokyo' } });
  assert.equal(file.status, 200);
  assert.match(file.headers.get('content-type'), /spreadsheetml\.sheet/);
  assert.equal(file.headers.get('content-disposition'), 'attachment; filename="flow-market-decision-new-york-vs-singapore.xlsx"');
  assert.match(file.headers.get('cache-control'), /no-store/);
  assert.equal(await file.text(), 'PK\nnew-york\nsingapore');
  assert.deepEqual(shop.fulfilled, [firstPair]);

  const duplicate = await shop.request('checkout', { method: 'POST', body: JSON.stringify(firstPair), browser });
  assert.equal(duplicate.status, 409);
  shop.pay(next);
  assert.equal((await shop.request('download', { browser, query: { session_id: id } })).status, 200);
  assert.equal((await shop.request('download', { browser, query: { session_id: next } })).status, 200);
  assert.equal((await (await shop.request('status', { query: { session_id: id } })).json()).order, undefined);
});

test('live checkout uses exclusive tax and requires a settled, branded, full-price payment', async () => {
  const shop = testShop(settings('live'));
  const { id, browser } = await checkout(shop);
  assert.equal(shop.created[0].automatic_tax.enabled, true);
  assert.equal(shop.created[0].customer_creation, 'always');
  const request = () => shop.request('download', { browser, query: { session_id: id } });
  const invalidPayments = [
    session => { session.amount_total = price; },
    session => { session.automatic_tax.status = 'requires_location_inputs'; },
    session => { session.amount_subtotal = 1; },
    session => { session.currency = 'cad'; },
    session => { session.livemode = false; },
    session => { session.metadata = { ...session.metadata, second: 'tokyo' }; },
    session => { session.client_reference_id = 'an-unrelated-checkout'; },
    session => { session.line_items = { ...session.line_items, has_more: true }; },
    session => { session.line_items = { has_more: false, data: [] }; },
    session => { session.payment_status = 'no_payment_required'; },
    session => { session.payment_intent.status = 'processing'; },
    session => { session.payment_intent.latest_charge.captured = false; },
  ];
  const unpaid = structuredClone(shop.orders.get(id));
  for (const invalid of invalidPayments) {
    shop.orders.set(id, structuredClone(unpaid));
    invalid(shop.pay(id, 351));
    assert.equal((await request()).status, 403);
  }
  assert.equal(shop.fulfilled.length, 0);
  shop.orders.set(id, structuredClone(unpaid));
  shop.pay(id, 351);
  assert.equal((await request()).status, 200);
  assert.deepEqual(shop.fulfilled, [firstPair]);
});

test('refunds, disputes, expired sessions and expired credentials cannot produce new downloads', async () => {
  const shop = testShop();
  const { id, browser } = await checkout(shop);
  const query = { session_id: id };
  const options = { browser, query };
  const session = shop.pay(id);
  const charge = session.payment_intent.latest_charge;
  for (const [changed, correctState] of [
    [{ amount_refunded: 1 }, 'refunded'],
    [{ refunded: true, amount_refunded: 3900 }, 'refunded'],
    [{ disputed: true, amount_refunded: 0, refunded: false }, 'disputed'],
  ]) {
    Object.assign(charge, changed);
    assert.equal((await shop.request('download', options)).status, 403);
    assert.equal((await (await shop.request('status', options)).json()).order.state, correctState);
  }
  session.status = 'expired';
  assert.equal((await shop.request('download', options)).status, 403);
  assert.equal((await (await shop.request('status', options)).json()).order.state, 'expired');

  shop.advance(90);
  assert.equal((await shop.request('download', options)).status, 404);
  assert.equal((await (await shop.request('status', options)).json()).order, undefined);
  assert.equal(shop.fulfilled.length, 0);
});


test('the Vercel API entry bundles the generator and SDK on the Node path alone', async () => {
  const settings = { bundle: true, write: false, metafile: true, format: 'esm' };
  const server = await build({ ...settings, platform: 'node', packages: 'external', entryPoints: ['api/market-workbook.ts'] });
  const inputs = Object.keys(server.metafile.inputs);
  assert.ok(inputs.includes('server/market-workbook.ts'));
  assert.ok(inputs.includes('server/workbookCheckout.ts'));
  assert.ok(server.metafile.inputs['api/market-workbook.ts'].imports.some(item =>
    item.path === 'server/market-workbook.ts' && item.kind === 'dynamic-import'));
  assert.match(server.outputFiles[0].text, /from "stripe"/);

  const client = await build({ ...settings, platform: 'browser', entryPoints: ['src/features/commerce/offer.ts'] });
  assert.ok(Object.keys(client.metafile.inputs).every(file => file.startsWith('src/')));
  assert.doesNotMatch(client.outputFiles[0].text, /STRIPE_SECRET_KEY|FLOW_WORKBOOK_COOKIE_SECRET|node:crypto|market-workbook\.ts/);
});
