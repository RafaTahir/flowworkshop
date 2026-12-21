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

export async function receiptSample({ city, places, now, signal }) {
  const unit = currency.get(city);
  if (!unit) return [];
  const mean = i => (places.reduce((s, p) => s + p[i], 0) / places.length).toFixed(5);
  const locations = await read('locations/nearby', { lat: mean(1), lon: mean(2), radius_km: 30, size: 100 }, signal);
  const areas = new Map();
  for (const shop of locations) {
    if (shop.type !== 'OSM' || !Number.isSafeInteger(shop.id) || !(shop.proof_count > 0)) continue;
    const area = closest(shop, places);
    if (area) areas.set(shop.id, area);
  }
  if (!areas.size) return [];
  const date = t => new Date(t).toISOString().slice(0, 10);
  const start = date(now - 365 * day), end = date(now);
  const receipts = await read('proofs', { type: 'RECEIPT', currency: unit, date__gte: start, date__lte: end,
    location_id__in: [...areas.keys()].join(','), order_by: '-date', size: 100 }, signal);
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
    kind: 'spending', title: 'Median receipt total', period: 'Sample ending ' + end, unit, rows,
    note: 'Voluntary uploads from the past 365 days. Up to 100 recent receipts from a sample of up to 100 shops, assigned to the nearest pin within 2 km. Requires three receipts. Shoppers may repeat. This small sample cannot represent all local spending.',
    source: 'Open Prices · Open Food Facts', url: 'https://prices.openfoodfacts.org/',
    license: 'ODbL 1.0', licenseUrl: 'https://opendatacommons.org/licenses/odbl/1-0/',
  }];
}
