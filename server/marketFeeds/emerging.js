import https from 'node:https';

const day = 86_400_000;
const iso = n => new Date(n).toISOString().slice(0, 10);
const display = n => new Date(n).toLocaleDateString('en-GB', {
  timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric',
});
const agent = 'Flow City Guides (https://flowworkshop.vercel.app)';

// Bound decoded bytes even when an origin omits or understates Content-Length.
async function read(response, limit) {
  if (!response.ok || !response.body || Number(response.headers.get('content-length')) > limit) {
    await response.body?.cancel();
    throw new Error('Report unavailable');
  }
  const decoder = new TextDecoder();
  let data = '';
  let bytes = 0;
  for await (const chunk of response.body) {
    if ((bytes += chunk.byteLength) > limit) throw new Error('Report size changed');
    data += decoder.decode(chunk, { stream: true });
  }
  return data + decoder.decode();
}

const stations = new Map([
  ['KG18: Bukit Bintang', 'Bukit Bintang'],
  ['KJ10: KLCC', 'KLCC'],
  ['KG21: Cochrane', 'Cheras'],
  ['KG20: Tun Razak Exchange', 'TRX'],
]);

async function railReport(year, today, signal) {
  // The annual file is hundreds of MB. The provider sorts by origin, destination,
  // day. The first block (A0) already totals each destination across all origins.
  const size = Math.min(1_500_000, 4200 * Math.ceil((today - Date.UTC(year, 0, 1)) / day + 1));
  const response = await fetch(`https://storage.data.gov.my/transportation/rail/rapidrail_${year}_daily.csv`, {
    headers: { Range: 'bytes=0-' + (size - 1), 'Accept-Encoding': 'identity', 'User-Agent': agent }, signal,
  });
  if (response.status !== 206 || !response.headers.get('content-range')?.startsWith('bytes 0-')) {
    // A new year's file may not have been published yet.
    await response.body?.cancel();
    if (response.status === 404) return [];
    throw new Error('Station totals unavailable');
  }
  const raw = await read(response, size);
  const lines = raw.slice(0, raw.lastIndexOf('\n')).split(/\r?\n/);
  if (lines.shift() !== 'origin,destination,date,ridership') return [];
  const dates = new Map();
  for (const line of lines) {
    const [origin, station, stamp, total, extra] = line.split(',');
    if (origin !== 'A0: All Stations' || !stations.has(station)) continue;
    const date = stamp?.match(/^(\d{4}-\d\d-\d\d)(?: 00:00:00)?$/)?.[1];
    const time = Date.parse(date);
    if (!Number.isFinite(time) || time >= today || time < today - 14 * day || iso(time) !== date || !date.startsWith(year + '-')) continue;
    if (!dates.has(time)) dates.set(time, new Map());
    const counts = dates.get(time);
    const valid = !counts.has(station) && extra === undefined && /^\d+$/.test(total) && Number.isSafeInteger(Number(total));
    counts.set(station, valid ? Number(total) : null);
  }
  for (const time of [...dates.keys()].sort((a, b) => b - a)) {
    const counts = dates.get(time);
    if (![...stations.keys()].every(name => Number.isSafeInteger(counts.get(name)))) continue;
    return [{
      kind: 'transit', title: 'Rail trips ending nearby', period: display(time), unit: 'trips',
      note: 'Daily arrivals at one selected station per area. Riders can return more than once and may skip the shopping centre.',
      source: 'Prasarana Malaysia / Ministry of Transport', url: 'https://data.gov.my/data-catalogue/ridership_od_rapidrail_daily',
      license: 'CC BY 4.0', licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
      rows: [...stations].map(([name, area]) => ({ name: name.replace(': ', ' · '), area, value: counts.get(name) })),
    }];
  }
  return [];
}

async function kualaLumpur({ now, signal }) {
  const today = Date.parse(iso(now + 8 * 3600_000));
  const year = new Date(today).getUTCFullYear();
  const reports = await railReport(year, today, signal);
  if (!reports.length && today - Date.UTC(year, 0, 1) < 14 * day) return railReport(year - 1, today, signal);
  return reports;
}

const capeItem = '6a8b3147a6964afa81df67a61f272de4';
const capeBase = 'https://www.arcgis.com/sharing/rest/content/items/' + capeItem;
async function capeTown({ signal, places, now }) {
  const get = async (suffix, limit) => read(await fetch(capeBase + suffix, {
    headers: { 'User-Agent': agent }, signal,
  }), limit);
  const [meta, csv] = await Promise.all([get('?f=json', 64_000), get('/data', 1_500_000)]);
  const { id, owner, modified, type } = JSON.parse(meta);
  if (id !== capeItem || owner !== 'cctgis' || type !== 'CSV' || !Number.isSafeInteger(modified)
    || modified > now || modified < now - 730 * day) return [];
  const lines = csv.split(/\r?\n/);
  if (lines.shift() !== 'Business_Name,Suburb,Licence_Type') return [];
  const counts = new Map();
  for (const line of lines) {
    // Only use the last two columns. Business names can contain commas.
    const suburb = line.match(/,([^,]+),Food$/)?.[1].trim().toLowerCase();
    if (suburb) counts.set(suburb, 1 + (counts.get(suburb) ?? 0));
  }
  const rows = places.flatMap(([area]) => {
    const name = area === 'Waterfront' ? 'V & A Waterfront' : area;
    const value = counts.get(name.toLowerCase());
    return value ? [{ area, name, value }] : [];
  });
  return rows.length < 2 ? [] : [{
    kind: 'competition', title: 'Food licences by suburb', period: 'Register updated ' + display(modified), unit: 'licences',
    source: 'City of Cape Town · Policy and Strategy', url: 'https://www.arcgis.com/home/item.html?id=' + capeItem,
    license: 'Open data terms', licenseUrl: 'https://www.capetown.gov.za/general/city-of-cape-town-open-data-terms-of-use/',
    note: 'Dated municipal register with no fixed update cycle. Counts active food licences under matching suburb names. Premises can hold multiple licences. Excludes hawkers and spelling variants.',
    rows,
  }];
}

const jakartaSlug = 'data-kunjungan-wisatawan-nusantara-dan-wisatawan-mancanegara-ke-tourist-information-center-tic-provinsi-dki-jakarta';
const jakartaApi = 'https://ws.jakarta.go.id/gateway/DataPortalSatuDataJakarta/1.0/satudata?kategori=dataset&tipe=detail&url=' + jakartaSlug;
const centres = ['Djakarta Theater', 'Monas', 'Kota Tua', 'Jakarta Creative Zone', 'Blok M'];

// Jakarta's published gateway requires explicit HTTP/1.1 ALPN negotiation.
// Use Node's TLS defaults for certificate and hostname validation.
function jakartaReport(signal) {
  return new Promise((resolve, reject) => {
    const request = https.get(jakartaApi, {
      signal, ALPNProtocols: ['http/1.1'], headers: { Accept: 'application/json', 'User-Agent': agent },
    }, response => {
      if (response.statusCode !== 200) {
        response.destroy();
        reject(new Error('Tourism report unavailable'));
        return;
      }
      const chunks = [];
      let bytes = 0;
      response.on('error', reject);
      response.on('data', chunk => {
        if ((bytes += chunk.length) > 300_000) response.destroy(new Error('Tourism report too large'));
        else chunks.push(chunk);
      });
      response.on('end', () => resolve(Buffer.concat(chunks).toString()));
    });
    request.on('error', reject);
  });
}

async function jakarta({ now, signal }) {
  const { message, data, total_file } = JSON.parse(await jakartaReport(signal));
  if (message !== 'success' || !Array.isArray(data) || data.length !== total_file) return [];
  const months = new Map();
  for (const row of data) {
    if (typeof row?.periode_data !== 'string' || !/^20\d\d(0[1-9]|1[0-2])$/.test(row.periode_data) || typeof row?.lokasi !== 'string') continue;
    const site = centres.find(name => name.toUpperCase() === row.lokasi.trim().toUpperCase());
    if (!site) continue;
    const start = Date.UTC(Number(row.periode_data.slice(0, 4)), Number(row.periode_data.slice(4)) - 1, 1);
    const next = Date.UTC(Number(row.periode_data.slice(0, 4)), Number(row.periode_data.slice(4)), 1);
    if (next > now + 7 * 3600_000 || next < now - 180 * day) continue;
    if (!months.has(start)) months.set(start, new Map());
    const counts = months.get(start);
    const valid = !counts.has(site) && typeof row.jumlah === 'string' && /^\d+$/.test(row.jumlah) && Number.isSafeInteger(Number(row.jumlah));
    counts.set(site, valid ? Number(row.jumlah) : null);
  }
  for (const start of [...months.keys()].sort((a, b) => b - a)) {
    const counts = months.get(start);
    if (!centres.every(name => Number.isSafeInteger(counts.get(name)))) continue;
    return [{
      kind: 'footfall', title: 'Tourist information centre visits', unit: 'visits',
      period: new Date(start).toLocaleDateString('en-GB', { timeZone: 'UTC', month: 'long', year: 'numeric' }),
      note: 'Monthly visits by domestic and international tourists at these five help desks. These figures cover only desk visitors and cannot estimate passing crowds.',
      source: 'Dinas Pariwisata dan Ekonomi Kreatif · Satu Data Jakarta',
      url: 'https://satudata.jakarta.go.id/dataset/' + jakartaSlug,
      rows: centres.map(name => ({ name, value: counts.get(name) })),
    }];
  }
  return [];
}

const districts = ['Mumbai', 'Mumbai Suburban', 'Thane'];
async function phonePe(kind, quarter, signal) {
  const path = 'data/map/' + kind + '/hover/country/india/state/maharashtra/' + quarter + '.json';
  const response = await fetch('https://raw.githubusercontent.com/PhonePe/pulse/main/' + path, {
    signal, headers: { 'User-Agent': agent },
  });
  if (response.status === 404) {
    await response.body?.cancel();
    return null;
  }
  const report = JSON.parse(await read(response, 80_000));
  return report.success === true && report.code === 'SUCCESS' ? report.data : null;
}

async function mumbai({ signal, now }) {
  const today = new Date(now + 5.5 * 3600_000);
  // Prefer the latest completed quarter. Allow one more quarter for publication lag.
  const end = 4 * today.getUTCFullYear() + Math.floor(today.getUTCMonth() / 3);
  for (const index of [end - 1, end - 2]) {
    const quarter = 1 + index % 4;
    const year = Math.floor(index / 4);
    const path = year + '/' + quarter;
    const records = (await phonePe('transaction', path, signal))?.hoverDataList;
    if (!Array.isArray(records)) continue;
    const values = districts.map(name => {
      const entries = records.filter(r => r?.name === name.toLowerCase() + ' district');
      const metrics = entries[0]?.metric;
      const m = metrics?.[0];
      return entries.length === 1 && metrics?.length === 1 && m?.type === 'TOTAL' &&
        Number.isSafeInteger(m.count) && m.count > 0 && Number.isFinite(m.amount) && m.amount > 0 ? m : null;
    });
    if (values.includes(null)) continue;
    const credit = {
      source: 'PhonePe Pulse', url: 'https://github.com/PhonePe/pulse',
      license: 'CDLA Permissive 2.0', licenseUrl: 'https://cdla.dev/permissive-2-0/',
      period: 'Q' + quarter + ' ' + year,
    };
    const reports = [{
      ...credit, kind: 'payments', title: 'PhonePe payments including transfers', unit: 'INR crore',
      note: 'Quarterly district totals across all PhonePe payment types, including transfers between people. They cannot measure local retail sales. One crore equals ten million rupees.',
      rows: districts.map((name, i) => ({ name: name + ' district', value: Math.round(values[i].amount / 1e7) })),
    }];
    const merchants = (await phonePe('merchant', path, signal).catch(() => null))?.hoverData;
    const totals = districts.map(name => merchants?.[name.toLowerCase() + ' district']?.registeredCount);
    if (totals.every(n => Number.isSafeInteger(n) && n >= 0)) reports.push({
      ...credit, kind: 'competition', title: 'PhonePe merchant registrations', unit: 'merchants',
      note: 'Cumulative unique merchants enrolled by quarter end across each district. Accounts may be inactive and can serve multiple shops. Other providers are excluded.',
      rows: districts.map((name, i) => ({ name: name + ' district', value: totals[i] })),
    });
    return reports;
  }
  return [];
}

const areas = new Map([
  ['downtown-dubai', 'Downtown'], ['dubai-marina', 'Dubai Marina'],
  ['palm-jumeirah', 'Palm Jumeirah'], ['jumeirah-village-circle', 'Jumeirah Village'],
]);

async function dubai({ now, signal }) {
  const url = 'https://huggingface.co/datasets/datadubai/dubai-real-estate-dld';
  const csv = await read(await fetch(url + '/raw/main/data/community_monthly.csv', {
    signal, headers: { 'User-Agent': agent },
  }), 1_000_000);
  const lines = csv.split(/\r?\n/);
  if (lines.shift() !== 'community,community_slug,month,label,n,median,q1,q3,price,n_sales') return [];
  const months = new Map();
  for (const line of lines) {
    const fields = line.split(',');
    const [, slug, month, , , , , , price, sales] = fields;
    if (!areas.has(slug) || !/^20\d\d-(0[1-9]|1[0-2])$/.test(month) || fields.length !== 10) continue;
    const end = Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)), 1);
    if (end > now + 4 * 3600_000 || end < now - 120 * day) continue;
    if (!months.has(month)) months.set(month, new Map());
    const records = months.get(month);
    const valid = !records.has(slug) && /^\d+(\.\d+)?$/.test(price) && Number.isSafeInteger(Math.round(Number(price))) &&
      Number(price) > 0 && /^\d+$/.test(sales) && Number.isSafeInteger(Number(sales)) && Number(sales) >= 10;
    records.set(slug, valid ? { price: Math.round(Number(price)), sales: Number(sales) } : null);
  }
  for (const month of [...months.keys()].sort().reverse()) {
    const records = months.get(month);
    if (![...areas.keys()].every(slug => records.get(slug))) continue;
    return [{
      kind: 'payments', title: 'Median property sale price', unit: 'AED',
      period: new Date(month + '-01').toLocaleDateString('en-GB', { timeZone: 'UTC', month: 'long', year: 'numeric' }),
      note: 'Registered property purchases by community, updated weekly. Excludes rents, hotel bills, retail spending and foot traffic. Medians reflect the mix of properties sold.',
      source: 'Data Dubai · Continental Club Property, based on Dubai Land Department open data',
      url, license: 'CC BY 4.0', licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
      rows: [...areas].map(([slug, area]) => ({
        area, name: area === 'Jumeirah Village' ? 'Jumeirah Village Circle' : area,
        value: records.get(slug).price, detail: records.get(slug).sales + ' registered sales',
      })),
    }];
  }
  return [];
}

async function manila({ signal, now }) {
  // Use only the operator's public quarterly results, limited to matching
  // first-party URLs and specific venue sections. Skip consolidated figures.
  const load = async url => read(await fetch(url, {
    signal, redirect: 'error', headers: { 'User-Agent': agent },
  }), 200_000);
  const news = await load('https://bloomberry.ph/news');
  const urls = news.matchAll(/href="(https:\/\/bloomberry\.ph\/news\/[a-z0-9-]+-([1-4])q(20\d\d)-[a-z0-9-]+)"/gi);
  for (const [, url, q, year] of urls) {
    const end = Date.UTC(Number(year), Number(q) * 3, 1);
    if (end > now || end < now - 270 * day) continue;
    const html = await load(url);
    if (!html.includes(q + 'Q' + year + ' HIGHLIGHTS')) return [];
    const venues = [
      ['Entertainment City', 'Solaire Resort Entertainment City (SEC)'],
      ['Vertis North', 'Solaire Resort Quezon City (SQC)'],
    ];
    const rows = [];
    for (const [area, venue] of venues) {
      const section = html.split('<p><strong>' + venue + '</strong></p>');
      if (section.length !== 2) return [];
      const values = [...section[1].split('<p><strong>')[0].matchAll(/<p>Non-gaming revenue was P(\d+(?:\.\d+)?) billion[, .]/g)];
      if (values.length !== 1 || Number(values[0][1]) <= 0 || !Number.isFinite(Number(values[0][1]))) return [];
      rows.push({ area, name: venue.split(' (')[0], value: Number(values[0][1]) });
    }
    return [{
      kind: 'payments', title: 'Non-gaming resort revenue', period: 'Q' + q + ' ' + year, unit: 'PHP billion',
      note: 'Quarterly company figures for two resorts only. Includes multiple services, excludes gaming and cannot measure neighbourhood spending or visitor counts.',
      source: 'Bloomberry Resorts Corporation', url, rows,
    }];
  }
  return [];
}

export const feeds = { 'kuala-lumpur': kualaLumpur, 'cape-town': capeTown, jakarta, mumbai, dubai, manila };
