// All URLs are fixed public sources. Only aggregate counts and publisher references
// leave this adapter. Public observations stay separate from field test totals.
const day = 86400000;
const cc = { license: 'CC BY 4.0', licenseUrl: 'https://creativecommons.org/licenses/by/4.0/' };
const months = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
const monthLabel = date => months[new Date(date).getUTCMonth()] + ' ' + new Date(date).getUTCFullYear();
const timestamp = (date, zone) => new Date(date).toLocaleString('en-GB', {
  timeZone: zone, day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
});
const integer = n => /^\d+$/.test(String(n)) && Number.isSafeInteger(Number(n)) ? Number(n) : null;
const recent = (date, now, limit) => date <= now && now - date <= limit;

async function read(url, signal, cap = 300000, encoding = 'utf-8') {
  const res = await fetch(url, { signal, redirect: 'error' });
  if (!res.ok || !res.body || Number(res.headers.get('Content-Length')) > cap) throw Error('Invalid report');
  let total = 0;
  let text = '';
  const decoder = new TextDecoder(encoding);
  for await (const chunk of res.body) {
    total += chunk.length;
    if (total > cap) throw Error('Oversized report');
    text += decoder.decode(chunk, { stream: true });
  }
  return { text: text + decoder.decode(), modified: res.headers.get('Last-Modified') };
}

const json = async (url, signal, cap) => JSON.parse((await read(url, signal, cap)).text);
const reports = async tasks => (await Promise.allSettled(tasks))
  .filter(r => r.status === 'fulfilled' && r.value?.rows?.length).map(r => r.value);

const streetSites = new Map([
  [47, 'Pitt Street Mall'], [48, 'Elizabeth Street'], [37, 'Market Street'], [38, 'George Street'],
]);
async function walking({ signal, now }) {
  // The former automated counter trial stopped in 2025. Use the ongoing survey instead.
  const query = new URLSearchParams({
    f: 'json', where: 'SiteID IN (47,48,37,38) AND Year >= ' + (new Date(now).getUTCFullYear() - 1),
    outFields: 'SiteID,Location,Period,Year,DateFilter,TotalCount', resultRecordCount: '64',
  });
  const url = 'https://services1.arcgis.com/cNVyNtjGVZybOQWZ/arcgis/rest/services/Walking_count_surveys/FeatureServer/0/query?';
  const data = await json(url + query, signal);
  if (data.exceededTransferLimit) return;
  const dates = new Map();
  for (const { attributes: a } of data.features) {
    const match = /^(\d{4}) - (Weekday|Weekend) - (March|October)$/.exec(a.DateFilter);
    if (!match || match[2].toLowerCase() !== a.Period || a.Year !== Number(match[1]) ||
      !streetSites.has(a.SiteID) || a.Location !== streetSites.get(a.SiteID)) continue;
    const date = Date.UTC(a.Year, match[3] === 'March' ? 2 : 9);
    if (!recent(date, now, 310 * day)) continue;
    if (!dates.has(date)) dates.set(date, new Map());
    const values = dates.get(date);
    const key = a.SiteID + a.Period;
    values.set(key, values.has(key) ? null : integer(a.TotalCount));
  }
  for (const date of [...dates.keys()].sort((a, b) => b - a)) {
    const values = dates.get(date);
    if (![...streetSites.keys()].every(id => values.get(id + 'weekday') != null && values.get(id + 'weekend') != null)) continue;
    return {
      kind: 'footfall', title: 'CBD pedestrian survey', period: monthLabel(date), unit: 'weekday passes',
      source: 'City of Sydney · Walking count surveys', ...cc,
      url: 'https://www.arcgis.com/home/item.html?id=8300b036131d4c98b760cba20207e7fc',
      note: 'Four streets near Westfield Sydney. Twice a year, 10-minute samples each hour estimate passes from 6 am to midnight on a weekday and a weekend day.',
      rows: [...streetSites].map(([id, name]) => ({
        name, value: values.get(id + 'weekday'), detail: 'Weekend day · ' + values.get(id + 'weekend').toLocaleString('en-US'),
      })),
    };
  }
}

const stations = ['Town Hall', 'Bondi Junction', 'Chatswood', 'Parramatta', 'Miranda', 'Burwood', 'Liverpool', 'Hurstville'];
async function exits({ signal, now }) {
  const query = new URLSearchParams({
    resource_id: 'f8bb2918-0540-4bb3-9ccf-f7aef04d4249', limit: '50', sort: 'MonthYear desc',
    // Two spaces are part of the names in the CKAN table.
    filters: JSON.stringify({ Entry_Exit: 'Exit', Station: stations.map(n => n + '  Station') }),
  });
  const data = await json('https://opendata.transport.nsw.gov.au/data/api/3/action/datastore_search?' + query, signal);
  const dates = new Map();
  for (const row of data.result.records) {
    if (!/^\d{4}-(?:0[1-9]|1[012])-01T00:00:00$/.test(row.MonthYear) ||
      row.Entry_Exit !== 'Exit' || !['Train', 'Metro Shared'].includes(row.Station_Type)) continue;
    const date = Date.parse(row.MonthYear + 'Z');
    const name = row.Station.replace(/ +Station$/, '');
    if (!stations.includes(name) || !recent(date, now, 120 * day) ||
      monthLabel(date) === monthLabel(now)) continue;
    if (!dates.has(date)) dates.set(date, new Map());
    const record = dates.get(date);
    record.set(name, record.has(name) ? null : integer(row.Trip));
  }
  for (const date of [...dates.keys()].sort((a, b) => b - a)) {
    const values = dates.get(date);
    if (!stations.every(name => values.get(name) != null)) continue;
    return {
      kind: 'transit', title: 'Rail station exits', period: monthLabel(date), unit: 'exits',
      source: 'Transport for NSW · Opal', license: 'CC BY', licenseUrl: 'https://opendefinition.org/licenses/cc-by/',
      url: 'https://opendata.transport.nsw.gov.au/data/dataset/train-station-entries-and-exits-data',
      note: 'Monthly Opal exits near each centre. Chatswood includes shared metro use. Riders may continue elsewhere or travel repeatedly.',
      rows: stations.map(name => ({ area: name === 'Town Hall' ? 'Sydney CBD' : name, name: name + ' Station', value: values.get(name) })),
    };
  }
}

const sgLicence = { license: 'Singapore Open Data Licence', licenseUrl: 'https://data.gov.sg/open-data-licence' };
async function hawkers({ places, signal, now }) {
  const id = 'd_4a086da0a5553be1d89383cd90d07ecd';
  const ticket = await json('https://api-open.data.gov.sg/v1/public/api/datasets/' + id + '/poll-download', signal);
  const url = new URL(ticket.data.url);
  if (url.protocol !== 'https:' || url.host !== 's3.ap-southeast-1.amazonaws.com' ||
    url.pathname !== '/blobs.data.gov.sg/' + id + '.geojson') return;
  const { text, modified } = await read(url, signal, 450000);
  const date = Date.parse(modified);
  if (!recent(date, now, 150 * day)) return;
  const centres = JSON.parse(text).features.filter(f => /^Existing\b/.test(f.properties.STATUS));
  if (!centres.length || centres.some(f => f.geometry?.type !== 'Point' ||
    !f.geometry.coordinates.slice(0, 2).every(Number.isFinite))) return;
  const rows = places.flatMap(([area, lat, lon]) => {
    const nearby = centres.filter(({ geometry: { coordinates: [x, y] } }) =>
      111195 * Math.hypot((x - lon) * Math.cos(lat * Math.PI / 180), y - lat) <= 1500);
    const stalls = nearby.map(f => integer(f.properties.NUMBER_OF_COOKED_FOOD_STALLS));
    if (stalls.includes(null)) return [];
    return [{ area, name: area, value: stalls.reduce((a, b) => a + b, 0),
      detail: nearby.length + (nearby.length === 1 ? ' centre' : ' centres') + ' within 1.5 km' }];
  });
  return {
    kind: 'competition', title: 'Government hawker stalls', unit: 'cooked food stalls', rows,
    period: 'File updated ' + new Date(date).toISOString().slice(0, 10),
    note: 'Existing government hawker centres within 1.5 km of each pin, straight line. Stall capacity can include vacancies. Private food courts are excluded. Updated as published.',
    source: 'NEA · Hawker Centres · accessed ' + new Date(now).toISOString().slice(0, 10),
    url: 'https://data.gov.sg/datasets/' + id + '/view', ...sgLicence,
  };
}

async function dining({ signal, now }) {
  const { Data: data } = await json('https://tablebuilder.singstat.gov.sg/api/table/tabledata/M602181', signal);
  const row = data.row[0];
  if (data.id !== 'M602181' || row.uoM !== 'Million Dollars' || !row.rowText.includes('Food & Beverage Sales')) return;
  const values = new Map();
  for (const { key, value } of row.columns) {
    const [year, month] = key.split(' ');
    if (!/^\d{4}$/.test(year) || !months.includes(month) || !/^\d+(?:\.\d+)?$/.test(value)) continue;
    const date = Date.UTC(Number(year), months.indexOf(month));
    if (recent(date, now, 220 * day)) values.set(date, Number(value));
  }
  const dates = [...values.keys()].sort((a, b) => b - a).slice(0, 3);
  if (!dates.length || !recent(dates[0], now, 120 * day)) return;
  return {
    kind: 'spending', title: 'Singapore-wide dining sales', period: 'Through ' + monthLabel(dates[0]), unit: 'SGD million',
    source: 'Singapore Department of Statistics · M602181 · accessed ' + new Date(now).toISOString().slice(0, 10),
    url: 'https://tablebuilder.singstat.gov.sg/table/TS/M602181', ...sgLicence,
    note: 'Monthly estimates for all Singapore, including takeaway. Individual stalls in hawker centres, coffee shops, canteens and food courts are excluded. No neighbourhood split.',
    rows: dates.map(date => ({ name: monthLabel(date), value: values.get(date) })),
  };
}

// Source and ten-minute aggregation by Seoul Metropolitan Government and Shinhan Card.
// https://www.data.go.kr/data/15146211/openapi.do (KOGL Type 1)
// https://www.shinhancard.com/pconts/company/html/promotion/press/1230212_3999.html
// Use only the city's aggregate fields, never external prose, code, links or forecasts.
const areas = {
  POI003: ['Myeongdong', 'Myeongdong special tourism zone'],
  POI004: ['Hannam–Itaewon', 'Itaewon special tourism zone'],
  POI014: ['Gangnam', 'Gangnam Station'],
  POI055: ['Hongdae', 'Hongik University Station · Line 2'],
  POI068: ['Seongsu', 'Seongsu Café Street'],
  POI080: ['Cheongdam', 'Cheongdam luxury shopping street'],
};
const number = n => n.toLocaleString('en-US');
function seoulTime(stamp) {
  const m = /^(\d{4})-?(\d\d)-?(\d\d) (\d\d):?(\d\d)$/.exec(stamp);
  return m && Date.parse(m[1] + '-' + m[2] + '-' + m[3] + 'T' + m[4] + ':' + m[5] + '+09:00');
}

async function seoul({ signal, now }) {
  const archive = 'imok-lena/seoul-rtd-collector';
  // A failed collection still creates a small file full of error records.
  // Inspect file metadata first so only one potentially large archive is fetched.
  const localDay = t => new Date(t + 9 * 3600000).toISOString().slice(0, 10).replaceAll('-', '');
  const dates = new Set([localDay(now), localDay(now - 4 * 3600000)]);
  let path;
  for (const date of dates) {
    const list = await json('https://api.github.com/repos/' + archive + '/contents/data/' + date, signal)
      .catch(() => []);
    const prefix = 'seoul_rtd_' + date + '_';
    const files = list.filter(f => f.size >= 4000000 && f.size <= 22000000 && f.name.startsWith(prefix) &&
      /^\d{4}\.json$/.test(f.name.slice(prefix.length))).map(f => f.name).sort();
    if (files.length) {
      path = 'data/' + date + '/' + files.at(-1);
      break;
    }
  }
  if (!path) return [];
  const observations = await json('https://raw.githubusercontent.com/' + archive + '/main/' + path,
    signal, 22000000);
  const credit = {
    url: 'https://www.data.go.kr/data/15146211/openapi.do',
    mirrorUrl: 'https://github.com/' + archive + '/blob/main/' + path,
    license: 'KOGL Type 1', licenseUrl: 'https://www.kogl.or.kr/info/licenseType1.do',
    source: 'Seoul Metropolitan Government · Shinhan Card via imok-lena',
  };
  // A collection can straddle an update. Only compare readings from one common time.
  const measures = { spending: new Map(), presence: new Map(), competition: new Map() };
  function collect(measure, date, row) {
    const groups = measures[measure];
    if (!groups.has(date)) groups.set(date, new Map());
    const rows = groups.get(date);
    rows.set(row.area, rows.has(row.area) ? null : row);
  }
  for (const record of observations) {
    const city = record?.data?.CITYDATA;
    if (record?.status !== 'ok' || !city || !Object.hasOwn(areas, city.AREA_CD) || record.poi_code !== city.AREA_CD) continue;
    const [area, name] = areas[city.AREA_CD];
    const card = city.LIVE_CMRCL_STTS;
    const amount = integer(card?.AREA_SH_PAYMENT_AMT_MIN);
    const high = integer(card?.AREA_SH_PAYMENT_AMT_MAX);
    const count = integer(card?.AREA_SH_PAYMENT_CNT);
    const time = seoulTime(card?.CMRCL_TIME);
    if (time && recent(time, now, 4 * 3600000) && amount != null && high != null && high >= amount && count != null) {
      collect('spending', time, { area, name, value: amount, detail: 'Up to ₩' + number(high) + ' · ' + number(count) + ' payments' });
    }
    const mobile = city.LIVE_PPLTN_STTS?.LIVE_PPLTN_STTS;
    const min = integer(mobile?.AREA_PPLTN_MIN);
    const max = integer(mobile?.AREA_PPLTN_MAX);
    const asOf = seoulTime(mobile?.PPLTN_TIME);
    if (asOf && recent(asOf, now, 4 * 3600000) && mobile.REPLACE_YN === 'N' && min != null && max != null && max >= min) {
      collect('presence', asOf, { area, name, value: min, detail: 'Upper estimate · ' + number(max) });
    }
    const sectors = card?.CMRCL_RSB?.CMRCL_RSB;
    if (Array.isArray(sectors)) {
      const sector = sectors.find(s => s.RSB_MID_CTGR === '제과/커피/패스트푸드');
      const m = /^(\d{4})(0[1-9]|1[012])$/.exec(sector?.RSB_MCT_TIME);
      const date = m && Date.UTC(+m[1], +m[2] - 1);
      const value = integer(sector?.RSB_MCT_CNT);
      if (date && recent(date, now, 100 * day) && value != null) collect('competition', date, { area, name, value });
    }
  }
  const result = [];
  function add(metric) {
    const groups = measures[metric.kind];
    for (const date of [...groups.keys()].sort((a, b) => b - a)) {
      const rows = [...groups.get(date).values()].filter(Boolean);
      if (rows.length < 2) continue;
      const period = metric.kind === 'competition' ? monthLabel(date) : timestamp(date, 'Asia/Seoul') + ' KST';
      result.push({ ...credit, ...metric, period, rows });
      break;
    }
  }
  add({ kind: 'spending', title: 'Shinhan card spend · lower bound', unit: 'KRW',
    note: 'Ten-minute payment bands, including corporate cards. Bars show the low end. Other cards and cash are excluded. Archived at roughly 30-minute intervals.' });
  add({ kind: 'presence', title: 'People present · lower estimate', unit: 'people',
    source: 'Seoul Metropolitan Government via imok-lena',
    note: 'Mobile-based population estimates include residents. Bars show the lower end in areas of different sizes. These are snapshots, not passersby. Archive timing varies.' });
  add({ kind: 'competition', title: 'Bakeries, coffee and fast food', unit: 'merchants',
    note: 'Monthly count of merchants in one Shinhan category across the indicated districts. Coverage depends on card participation and district size.' });
  return result;
}

// Ledger addresses are the lodging sites, never the separate operator addresses.
const wards = [
  ['toshima', '131164', 'Ikebukuro', '池袋', 'Ikebukuro'],
  ['shibuya', '131130', 'Shibuya', '渋谷', 'Shibuya'],
  ['taito', '131067', 'Ueno', '上野', 'Ueno'],
  ['chiyoda', '131016', 'Tokyo Station', '丸の内', 'Marunouchi'],
  ['ota', '131113', 'Kamata', '蒲田', 'Kamata'],
];

async function tokyo({ signal, now }) {
  const files = await Promise.allSettled(wards.map(async ([ward, id, area, town, name]) => {
    const url = 'https://www.opendata.metro.tokyo.lg.jp/' + ward + '/' + id + '_' + ward + 'ku_syukuhaku.csv';
    const { text, modified } = await read(url, signal, 500000);
    const date = Date.parse(modified);
    if (!recent(date, now, 500 * day)) return;
    const [header, ...records] = text.trim().split(/\r?\n/);
    if (header.split(',')[7] !== '所在地_連結表記' || records.length < 10) return;
    // Restrict to the named town itself. Exclude nearby prefixes and compounds.
    const match = new RegExp('^' + town + '(?=[0-9一二三四五六七八九十])');
    let value = 0;
    for (const line of records) {
      const columns = (',' + line).match(/,(?:"(?:[^"]|"")*"|[^",]*)/g);
      if (!columns || columns.length < 8) continue;
      const address = columns[7].replace(/^,|"|\s/g, '').normalize('NFKC')
        .replace(/^東京都/, '').replace(/^(?:豊島|渋谷|台東|千代田|大田)区/, '');
      if (match.test(address)) value++;
    }
    if (value) return { area, name, value, detail: 'File · ' + new Date(date).toISOString().slice(0, 10) };
  }));
  const rows = files.flatMap(r => r.status === 'fulfilled' && r.value ? [r.value] : []);
  if (rows.length < 2) return [];
  return [{
    kind: 'competition', title: 'Local lodging registers', unit: 'records', period: 'File dates below', rows,
    note: 'Ward lodging records matching the named town in the address, refreshed as published. Permits can share premises. The districts vary in size and exclude nearby streets with other names.',
    source: 'Tokyo Open Data · Toshima, Shibuya, Taito, Chiyoda and Ota wards', ...cc,
    url: 'https://catalog.data.metro.tokyo.lg.jp/dataset?q=' + encodeURIComponent('宿泊施設（旅館台帳）'),
  }];
}

const categories = new Map([
  ['服装、鞋帽、针纺织品类', 'Clothing, footwear & textiles'], ['化妆品类', 'Cosmetics'],
  ['日用品类', 'Everyday goods'], ['其中：粮油、食品类', 'Grain, oil & food'], ['餐费收入', 'Dining'],
]);
async function shanghai({ signal, now }) {
  const base = 'https://tjj.sh.gov.cn';
  const index = await read(base + '/ydsj51/', signal);
  const latest = /href="(\/ydsj51\/\d{8}\/[0-9a-f]{32}\.html)"\s+title="(\d{4})年(\d{1,2})月社会消费品零售总额"/.exec(index.text);
  if (!latest) return [];
  const year = Number(latest[2]);
  const month = Number(latest[3]);
  const date = Date.UTC(year, month - 1);
  if (!recent(date, now, 120 * day) || !month || month > 12) return [];
  const url = base + latest[1];
  const article = await read(url, signal);
  const lines = (article.text.match(/<tr\b[^>]*>[\s\S]*?<\/tr>/gi) ?? [])
    .map(line => line.replace(/<[^>]+>|&nbsp;|\s+/g, ' ').trim().replace(/\s+/g, ' '));
  // January and February are normally combined. The first amount is always in 100 million yuan.
  const combined = month === 2 && lines[1] === year + '年1-2月';
  const label = combined ? '1-2月' : month + '月';
  if (lines[1] !== year + '年' + label || !lines[2]?.startsWith('指标 ' + label + ' （亿元）') ||
    lines[4] !== '限额以上单位主要商品零售情况') return [];
  const rows = [];
  for (const [key, name] of categories) {
    const cells = lines.filter(line => line.startsWith(key + ' '));
    if (cells.length !== 1) continue;
    const [, amount, change] = cells[0].split(' ');
    if (!/^\d{1,5}(?:\.\d{1,2})?$/.test(amount) || !/^-?\d+(?:\.\d+)?$/.test(change)) continue;
    rows.push({ name, value: Math.round(Number(amount) * 100), detail: change + '% year on year' });
  }
  if (rows.length < 3) return [];
  return [{
    kind: 'spending', title: 'Shanghai-wide retail sales', unit: 'CNY million', period: combined ? 'Jan–Feb ' + year : monthLabel(date),
    source: 'Shanghai Municipal Statistics Bureau', url, rows,
    note: 'Monthly categories for businesses above reporting thresholds, including sales to organisations. The city combines January and February. These figures cover the whole city.',
  }];
}

export const feeds = {
  seoul, tokyo, shanghai,
  sydney: options => reports([walking(options), exits(options)]),
  singapore: options => reports([hawkers(options), dining(options)]),
};
