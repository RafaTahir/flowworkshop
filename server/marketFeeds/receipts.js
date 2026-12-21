// Open Prices (Open Food Facts), ODbL. Publish aggregated receipt values only.
// Never store uploader IDs, proof images, purchase details or precise shop coordinates.
const base = 'https://prices.openfoodfacts.org/api/v1/';
const currency = new Map([
  ['paris', 'EUR'], ['singapore', 'SGD'], ['bangkok', 'THB'],
  ['lagos', 'NGN'], ['nairobi', 'KES'], ['ho-chi-minh-city', 'VND'],
]);
const day = 86400000;

async function read(path, params, signal) {
  const response = await fetch(base + path + '?' + new URLSearchParams(params), {
    signal, headers: { Accept: 'application/json', 'User-Agent': 'Flow City Guides/1.0 (https://flowworkshop.vercel.app; github.com/RafaTahir/flowworkshop)' },
  });
  if (!response.ok) throw Error('Open Prices unavailable');
  const body = await response.json();
  if (!Array.isArray(body?.items) || body.items.length > 100) throw Error('Unexpected Open Prices response');
  return body.items;
}

function closest(shop, places) {
  const lat = Number(shop.osm_lat), lon = Number(shop.osm_lon);
  let nearest = 2000, area;
  for (const [name, y, x] of places) {
    const distance = 111195 * Math.hypot(y - lat, (lon - x) * Math.cos(y * Math.PI / 180));
    if (distance <= nearest) { area = name; nearest = distance; }
  }
  return area;
}

const date = t => new Date(t).toISOString().slice(0, 10);
const mirrorCities = new Set(['bangkok', 'lagos', 'nairobi', 'ho-chi-minh-city']);
const dataset = 'openfoodfacts/open-prices';

// A second publication of Open Prices, maintained by Open Food Facts. Its
// rows are individual prices. One proof may appear on several rows. Only use
// complete small queries and never mix receipts from the two editions.
export async function releaseSample({ places, now, signal }, unit) {
  const bounds = (field, index) => {
    const coordinates = places.map(place => place[index]);
    // Pad by more than 2 km at these latitudes. Enforce distance again below.
    return '"' + field + '">=' + (Math.min(...coordinates) - 0.03).toFixed(3) +
      ' AND "' + field + '"<=' + (Math.max(...coordinates) + 0.03).toFixed(3);
  };
  const where = '"proof_type"=\'RECEIPT\' AND "proof_currency"=\'' + unit + '\' AND ' +
    bounds('location_osm_lat', 1) + ' AND ' + bounds('location_osm_lon', 2);
  const query = new URLSearchParams({ dataset, config: 'default', split: 'prices', where, length: '100' });
  const options = { signal, redirect: 'error' };
  const response = await fetch('https://datasets-server.huggingface.co/filter?' + query, options);
  const revision = response.headers.get('x-revision');
  if (!response.ok || !/^[0-9a-f]{40}$/.test(revision) || Number(response.headers.get('content-length')) > 2000000)
    throw Error('Open Prices release unavailable');
  const data = await response.json();
  const fields = new Set(data.features?.map(field => field.name));
  if (data.partial !== false || !Array.isArray(data.rows) || data.rows.length > 100 ||
    data.rows.length !== data.num_rows_total || !['proof_id', 'proof_type', 'proof_date', 'proof_currency',
      'proof_receipt_price_total', 'location_osm_lat', 'location_osm_lon', 'location_type'].every(key => fields.has(key)))
    throw Error('Incomplete release');
  const source = 'https://huggingface.co/';
  const metadata = await fetch(source + 'api/datasets/' + dataset + '/revision/' + revision, options);
  if (!metadata.ok) throw Error('Unknown publication date');
  const info = await metadata.json();
  const published = Date.parse(info.lastModified);
  if (info.sha !== revision || info.cardData?.license !== 'odbl' || !Number.isFinite(published) ||
      published > now || now - published > 7 * day) throw Error('Unexpected or stale release');
  const areas = new Map(), receipts = [];
  for (const { row } of data.rows) {
    if (row.proof_type !== 'RECEIPT' || row.proof_currency !== unit || row.location_type !== 'OSM' ||
        !Number.isFinite(row.location_osm_lat) || !Number.isFinite(row.location_osm_lon) ||
        !Number.isSafeInteger(row.location_id) || row.proof_date > date(published)) continue;
    const area = closest({ osm_lat: row.location_osm_lat, osm_lon: row.location_osm_lon }, places);
    if (!area) continue;
    areas.set(row.location_id, area);
    receipts.push({ id: row.proof_id, type: row.proof_type, location_id: row.location_id, currency: row.proof_currency,
      receipt_price_total: row.proof_receipt_price_total, date: row.proof_date });
  }
  return medians(receipts, areas, unit, now, {
    period: 'Open Prices release · ' + date(published),
    source: 'Open Prices · Open Food Facts on Hugging Face', url: source + 'datasets/' + dataset + '/tree/' + revision,
    note: 'Voluntary purchases in the past 365 days in the published price dataset. One total per receipt, nearest pin within 2 km, at least three receipts. Only receipts linked to price entries appear. This sample cannot represent all local spending.',
  });
}

export async function receiptSample(params) {
  const unit = currency.get(params.city);
  if (!unit) return [];
  if (!mirrorCities.has(params.city)) return directSample(params, unit);
  try {
    const signal = AbortSignal.any([params.signal, AbortSignal.timeout(2800)]);
    return await directSample({ ...params, signal }, unit);
  } catch {
    params.signal.throwIfAborted();
    return releaseSample(params, unit);
  }
}

async function directSample({ places, now, signal }, unit) {
  const mean = i => (places.reduce((s, p) => s + p[i], 0) / places.length).toFixed(5);
  const locations = await read('locations/nearby', { lat: mean(1), lon: mean(2), radius_km: 30, size: 100 }, signal);
  const areas = new Map();
  for (const shop of locations) {
    if (shop.type !== 'OSM' || !Number.isSafeInteger(shop.id) || !(shop.proof_count > 0)) continue;
    const area = closest(shop, places);
    if (area) areas.set(shop.id, area);
  }
  if (!areas.size) return [];
  const start = date(now - 365 * day), end = date(now);
  const receipts = await read('proofs', { type: 'RECEIPT', currency: unit, date__gte: start, date__lte: end,
    location_id__in: [...areas.keys()].join(','), order_by: '-date', size: 100 }, signal);
  return medians(receipts, areas, unit, now, {
    period: 'Sample ending ' + end, source: 'Open Prices · Open Food Facts', url: 'https://prices.openfoodfacts.org/',
    note: 'Voluntary uploads from the past 365 days. Up to 100 recent receipts from a sample of up to 100 shops, assigned to the nearest pin within 2 km. Requires three receipts. Shoppers may repeat. This small sample cannot represent all local spending.',
  });
}

function medians(receipts, areas, unit, now, source) {
  const start = date(now - 365 * day), end = date(now);
  const seen = new Set(), groups = new Map();
  for (const item of receipts) {
    const area = areas.get(item.location_id);
    const price = Number(item.receipt_price_total);
    if (!area || item.type !== 'RECEIPT' || item.currency !== unit || item.draft ||
      !Number.isSafeInteger(item.id) || seen.has(item.id) || !(price > 0 && Number.isFinite(price)) ||
      !/^\d{4}-\d\d-\d\d$/.test(item.date) || item.date < start || item.date > end ||
      !Number.isFinite(Date.parse(item.date)) || date(item.date) !== item.date) continue;
    const key = item.image_md5_hash || item.id;
    if (seen.has(key)) continue;
    seen.add(item.id);
    seen.add(key);
    if (!groups.has(area)) groups.set(area, []);
    groups.get(area).push({ price, date: item.date });
  }
  const rows = [];
  for (const [area, purchases] of groups) {
    if (purchases.length < 3) continue;
    const dates = purchases.map(p => p.date).sort();
    const values = purchases.map(p => p.price).sort((a, b) => a - b);
    const median = (values[Math.floor((values.length - 1) / 2)] + values[Math.floor(values.length / 2)]) / 2;
    rows.push({ area, name: area, value: Number(median.toFixed(2)), detail: dates.length + ' receipts · ' + dates[0] + ' – ' + dates.at(-1) });
  }
  return !rows.length ? [] : [{
    kind: 'spending', title: 'Median receipt total', ...source, unit, rows,
    license: 'ODbL 1.0', licenseUrl: 'https://opendatacommons.org/licenses/odbl/1-0/',
  }];
}
