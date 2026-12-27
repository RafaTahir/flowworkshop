import { readBytes } from './sourceBytes.js';

const publisher = 'https://crowding.data.tfl.gov.uk/';
const index = 'https://s3-eu-west-1.amazonaws.com/crowding.data.tfl.gov.uk/?list-type=2&max-keys=30&prefix=Network%20Demand%2FStationFootfall_';
const prefix = 'Network Demand/';
const headerBytes = 256;
const tailBytes = 65536;
const day = 86_400_000;
// Station or interchange centres [latitude, longitude] from https://api.tfl.gov.uk/StopPoint/{id}, checked 2026-12-27.
// These are separate from the shopping centre pins and individual entry gates.
const stations = new Map([
  ['White City', { station: 'Wood Lane', point: [51.509669, -0.22453] }], // 940GZZLUWLA
  ['Stratford', { station: 'Stratford', point: [51.541508, -0.00241] }], // HUBSRA
  ['Walthamstow', { station: 'Walthamstow Central', point: [51.582948, -0.019842] }], // HUBWHC
  ['Brent Cross', { station: 'Brent Cross', point: [51.57665, -0.213622] }], // 940GZZLUBTX
]);
const stationNames = new Set([...stations.values()].map(stop => stop.station));

async function latestArchive(signal, currentYear) {
  const response = await fetch(index, { signal, redirect: 'error' });
  const xml = new TextDecoder().decode(await readBytes(response, 24000));
  if (!xml.includes('<IsTruncated>false</IsTruncated>')) throw Error('Incomplete TfL archive list');
  let latest;
  for (const [, entry] of xml.matchAll(/<Contents>([^]*?)<\/Contents>/g)) {
    const key = /<Key>(Network Demand\/StationFootfall_(20\d\d)_(20\d\d) ?\.csv)<\/Key>/.exec(entry);
    if (!key || +key[2] + 1 !== +key[3] || +key[3] < currentYear - 1 || +key[3] > currentYear) continue;
    const size = Number(/<Size>(\d+)<\/Size>/.exec(entry)?.[1]);
    const updated = Date.parse(/<LastModified>([^<]+)<\/LastModified>/.exec(entry)?.[1] ?? '');
    if (!Number.isSafeInteger(size) || size <= tailBytes + headerBytes || !Number.isFinite(updated)) continue;
    const year = +key[3];
    if (!latest || year > latest.year || (year === latest.year && updated > latest.updated)) {
      const file = prefix + encodeURIComponent(key[1].slice(prefix.length));
      latest = { url: new URL(file, publisher).href, size, year, updated };
    }
  }
  if (!latest) throw Error('No current TfL station archive');
  return latest;
}

async function archiveSlice({ url, size }, range, start, length, signal) {
  const response = await fetch(url, {
    signal, redirect: 'error', headers: { Range: range, 'Accept-Encoding': 'identity' },
  });
  if (response.status !== 206 || response.headers.get('content-range') !== 'bytes ' + start + '-' + (start + length - 1) + '/' + size) {
    await response.body?.cancel();
    throw Error('Incorrect TfL data range');
  }
  const bytes = await readBytes(response, length);
  if (bytes.length !== length) throw Error('Truncated TfL data');
  return { text: new TextDecoder().decode(bytes), etag: response.headers.get('etag') };
}

function entriesByDay(tail, today) {
  const days = new Map();
  const lines = tail.split(/\r?\n/);
  const last = lines.pop();
  if (last !== '') throw Error('Incomplete TfL final row');
  let previous = '';
  // A suffix can start in the middle of a record. Only use whole lines after it.
  for (const row of lines.slice(1)) {
    if (!row) continue;
    const fields = /^(\d{4})(\d{2})(\d{2}),[A-Za-z]+,(?:"((?:[^"]|"")*)"|([^,]+)),([^,]*),([^,]*)$/.exec(row);
    if (!fields) throw Error('Unexpected TfL station row');
    const [, year, month, date, quoted, name, entries] = fields;
    const iso = year + '-' + month + '-' + date;
    const timestamp = Date.parse(iso);
    if (!Number.isFinite(timestamp) || new Date(timestamp).toISOString().slice(0, 10) !== iso || iso < previous) {
      throw Error('Unexpected TfL travel date order');
    }
    previous = iso;
    const station = quoted === undefined ? name : quoted.replaceAll('""', '"');
    if (!stationNames.has(station) || timestamp >= today || timestamp < today - 14 * day) continue;
    if (!days.has(iso)) days.set(iso, new Map());
    const matches = days.get(iso);
    const value = /^\d+$/.test(entries) ? Number(entries) : NaN;
    // A repeated station label makes that date ambiguous, even if the values agree.
    matches.set(station, matches.has(station) ? NaN : value);
  }
  return [...days].reverse().find(([, rows]) =>
    rows.size === stationNames.size && [...rows.values()].every(Number.isSafeInteger));
}

export async function stationEntries({ signal, places, now }) {
  const localDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London' }).format(now);
  const archive = await latestArchive(signal, Number(localDate.slice(0, 4)));
  const [header, tail] = await Promise.all([
    archiveSlice(archive, 'bytes=0-255', 0, headerBytes, signal),
    archiveSlice(archive, 'bytes=-' + tailBytes, archive.size - tailBytes, tailBytes, signal),
  ]);
  if (header.text.split(/\r?\n/, 1)[0] !== 'TravelDate,DayOfWeek,Station,EntryTapCount,ExitTapCount' ||
      header.etag !== tail.etag) throw Error('TfL archive changed or has an unexpected header');
  const match = entriesByDay(tail.text, Date.parse(localDate));
  if (!match) return [];
  const [period, readings] = match;
  const rows = places.flatMap(([area, lat, lon]) => {
    const stop = stations.get(area);
    if (!stop) return [];
    const [stationLat, stationLon] = stop.point;
    const metres = 111195 * Math.hypot(lat - stationLat, (lon - stationLon) * Math.cos(lat * Math.PI / 180));
    return [{ area, name: stop.station, value: readings.get(stop.station), point: stop.point,
      detail: 'About ' + Math.round(metres / 10) * 10 + ' m from the guide pin' }];
  });
  if (rows.length !== stationNames.size) return [];
  return [{
    kind: 'transit', title: 'Rail station entry taps', unit: 'entry taps', period, rows,
    note: 'Latest shared date within 14 days. Taps include repeat entries. Maps show the station or interchange, which can have several gates. Distances from guide pins are straight-line estimates. See the guide for mall visits and spending. Contains OS data © Crown copyright and database rights 2016. Geomni UK Map data © and database rights [2019].',
    source: 'Powered by TfL Open Data', url: 'https://crowding.data.tfl.gov.uk/#!Network%20Demand%2F',
    license: 'TfL data licence', licenseUrl: 'https://tfl.gov.uk/corporate/terms-and-conditions/transport-data-service',
    mirrorUrl: archive.url, mirrorLabel: 'Station counts CSV',
  }];
}
