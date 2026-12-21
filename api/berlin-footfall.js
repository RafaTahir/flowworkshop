// Selected street data adapted from Berlin zählt Mobilität (Telraam), CC BY 4.0.
// https://daten.berlin.de/datensaetze/berlin-zaehlt-mobilitaet
// https://creativecommons.org/licenses/by/4.0/ · https://berlin-zaehlt.de/csv/READ_ME
// Coordinates mark the start of each published street segment.
const counters = [
  { id: 9000009135, name: 'Lützowstraße · Tiergarten', lat: 52.503082, lon: 13.365680 },
  { id: 9000008993, name: 'Karl-Kunger-Straße · Alt-Treptow', lat: 52.489227, lon: 13.450523 },
  { id: 9000001833, name: 'Nipkowstraße · Adlershof', lat: 52.436898, lon: 13.548213 },
];
const hour = 3_600_000;
const maxAge = 72 * hour;
const berlin = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23',
});

// Station files use local wall time. The UTC offset changes on DST weekends.
// Restrict to midday, since Telraam cannot count pedestrians overnight.
function periods(now) {
  const slots = new Map();
  for (let end = Math.floor(now / hour) * hour; end > now - maxAge; end -= hour) {
    const fields = Object.fromEntries(berlin.formatToParts(end - hour).map(p => [p.type, p.value]));
    if (fields.hour === '12') slots.set(`${fields.year}-${fields.month}-${fields.day} 12:00`, end);
  }
  return slots;
}

async function readCounter(id, slots, signal) {
  const response = await fetch(`https://berlin-zaehlt.de/csv/segments/bzm_telraam_${id}.csv.gz`, {
    headers: { 'User-Agent': 'Flow City Guides (https://flowworkshop.vercel.app)' }, signal,
  });
  if (!response.ok || !response.body) throw new Error('Unavailable sensor');
  // The server uses Content-Encoding: gzip, which fetch expands transparently.
  // Retain only recent readings, with a cap on total decompressed input.
  const readings = new Map();
  let size = 0;
  let pending = '';
  let header = true;
  const decoder = new TextDecoder();
  function read(line) {
    if (header) {
      if (!line.startsWith('segment_id,date_local,uptime,ped_lft,ped_rgt,ped_total,')) throw new Error('Schema changed');
      header = false;
      return;
    }
    if (!line.startsWith(id + ',')) return;
    const [, date, uptime, , , total] = line.split(',', 7);
    if (!slots.has(date)) return;
    const n = Number(total);
    // A second reading at the same timestamp makes the interval ambiguous.
    const valid = !readings.has(date) && Number(uptime) >= 0.9 && Number(uptime) <= 1 &&
      /^\d+$/.test(total) && Number.isSafeInteger(n);
    readings.set(date, valid ? n : null);
  }
  for await (const chunk of response.body) {
    size += chunk.byteLength;
    if (size > 4_000_000) throw new Error('Oversized response');
    const lines = (pending + decoder.decode(chunk, { stream: true })).split(/\r?\n/);
    pending = lines.pop();
    if (pending.length > 1024) throw new Error('Malformed row');
    lines.forEach(read);
  }
  if (pending) read(pending + decoder.decode());
  return readings;
}

function send(request, response, status, data = {}, remaining = 0) {
  // Refresh at the edge, but never serve a cached hour beyond the age window.
  const ttl = Math.min(3_600, remaining);
  const grace = Math.min(21_600, remaining - ttl);
  response.statusCode = status;
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.setHeader('Cache-Control', ttl > 0 ? 'public, max-age=0, must-revalidate' : 'no-store');
  if (ttl > 0) response.setHeader('Vercel-CDN-Cache-Control',
    `public, s-maxage=${ttl}` + (grace ? `, stale-while-revalidate=${grace}` : ''));
  response.end(request.method === 'HEAD' ? undefined : JSON.stringify(data));
}

export default async function berlinFootfall(request, response) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.setHeader('Allow', 'GET, HEAD');
    return send(request, response, 405);
  }
  if (request.url?.includes('?')) return send(request, response, 400);
  const slots = periods(Date.now());
  const signal = AbortSignal.timeout(15_000);
  try {
    const reports = await Promise.all(counters.map(({ id }) => readCounter(id, slots, signal)));
    for (const [date, end] of slots) {
      const remaining = Math.floor((end + maxAge - Date.now()) / 1000);
      if (remaining <= 0 || !reports.every(r => Number.isSafeInteger(r.get(date)))) continue;
      const sites = counters.map(({ name, lat, lon }, i) => ({ name, lat, lon, count: reports[i].get(date) }));
      return send(request, response, 200, { asOf: new Date(end).toISOString(), sites }, remaining);
    }
  } catch {
    // A failed download must never look like a street with no foot traffic.
  }
  response.setHeader('Retry-After', '300');
  return send(request, response, 503);
}
