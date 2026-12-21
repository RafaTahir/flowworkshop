import { pdfPage } from './pdfPage.js';

// The signed fee proposal gives actual receipts on p. 3 and unrounded visit
// counts on p. 14. Exclude the 2026 forecast and the former province sites.
const museums = {
  period: '2025 · reported totals',
  source: 'HCMC Department of Culture and Sports · signed museum fee proposal',
  url: 'https://svhtt.hochiminhcity.gov.vn/documents/10184/441312/145.2.%C4%90%E1%BB%81%2B%C3%A1n%2Bph%C3%AD%2Btham%2Bquan%2Bc%C3%A1c%2Bb%E1%BA%A3o%2Bt%C3%A0ng%2C%2Bdi%2Bt%C3%ADch%2B-%2Bch%E1%BB%89nh%2Bs%E1%BB%ADa%2Btheo%2Bg%C3%B3p%2B%C3%BD%2BSTC%2B9.4%2Bch%C3%ADnh%2B%281%29.signed.signed.signed.pdf/7b9c408d-cb37-4369-b277-20c8427a1c3e',
};
const published = [
  {
    kind: 'footfall', title: 'Phở Day at Lê Văn Tám Park', period: '12–13 Dec 2026', unit: 'approximate visits',
    rows: [{ area: 'District 1', name: 'Lê Văn Tám Park', value: 150000, detail: '42 phở stalls · over 30,000 bowls served' }],
    note: 'The organiser estimated attendance at the two-day festival. Five participating brands sold over 13,000 products. The report gives no sales value or count of unique buyers.',
    source: 'Tuổi Trẻ · festival organiser',
    url: 'https://tuoitre.vn/cong-bo-sang-kien-ban-do-pho-toan-cau-ngay-cua-pho-2026-don-gan-150000-luot-khach-hen-gap-nam-sau-100261213210053877.htm',
  },
  {
    kind: 'footfall', title: 'Nguyễn Huệ Flower Street', period: '15–22 Feb 2026 · Tết', unit: 'visits · lower bound',
    rows: [{ area: 'District 1', name: 'Nguyễn Huệ pedestrian street', value: 1800000 }],
    note: 'The city reported over 1.8 million visits during eight festival days. Excludes two other displays. Holiday crowds can differ sharply from a typical week.',
    source: 'Vietnam Ministry of Culture, Sports and Tourism',
    url: 'https://bvhttdl.gov.vn/cac-hoat-dong-mung-xuan-tai-tphcm-thu-hut-hang-trieu-luot-khach-20260227112809905.htm',
  },
  {
    kind: 'spending', title: 'Book Street stall sales', period: 'Jan–Jun 2026', unit: 'million VND',
    rows: [{ area: 'District 1', name: 'Nguyễn Văn Bình Book Street', value: 17413 }],
    note: 'Retail sales of publications at the stalls were nearly flat year over year despite more visits. Wholesale, online sales and other merchandise are excluded.',
    source: 'HCMC Book Street Company via Công Lý',
    url: 'https://xahoi.congly.vn/duong-sach-tp-hcm-thu-hon-32-2-ty-dong-trong-6-thang-532687.html',
    mirrorUrl: 'https://thanhnien.vn/duong-sach-tphcm-day-manh-su-kien-tim-cach-vuc-suc-mua-sach-185260727164633956.htm',
    mirrorLabel: 'Thanh Niên',
  },
  {
    ...museums, kind: 'footfall', title: 'Museum visits', unit: 'visits', url: museums.url + '#page=14',
    rows: [
      { area: 'District 1', name: 'Three museums', value: 148333 + 175500 + 152000,
        detail: 'HCMC Museum 148,333 · History 175,500 · Fine Arts 152,000' },
      { area: 'District 3', name: 'War Remnants Museum', value: 1317000 },
    ],
    note: 'The city counted full-price and discounted admissions at four museums. These venue totals cannot measure passing pedestrians or unique visitors.',
  },
  {
    ...museums, kind: 'spending', title: 'Museum admission receipts', unit: 'million VND', url: museums.url + '#page=3',
    rows: [
      { area: 'District 1', name: 'Three museums', value: 3400 + 4187 + 5560,
        detail: 'HCMC Museum 3,400 · History 4,187 · Fine Arts 5,560' },
      { area: 'District 3', name: 'War Remnants Museum', value: 48600 },
    ],
    note: 'Reported ticket revenue only. The signed proposal lists 48.6 billion VND for War Remnants. A separate draft gives 48.006 billion VND.',
    mirrorUrl: 'https://svhtt.hochiminhcity.gov.vn/documents/10184/441312/145.4.DuThao_TTr-UBND.pdf/a7a62567-fe6d-4858-a85f-d08e55c902b1#page=5',
    mirrorLabel: 'City draft',
  },
];

const park = 'https://damsenwaterpark.com.vn';
const savedPark = {
  year: 2025, url: 'https://damsenwaterpark.com.vn/wp-content/uploads/2026/03/7.-Bao-cao-Ban-TGD-nam-2025-KH-2026-V-E.docx.pdf#page=14',
  visits: [1016972, 801005], tickets: [168611046744, 137741256316], food: [39650142558, 35457421938],
};

// The report places budgets between two actuals. Require that precise layout
// and check the printed prior-year comparison before accepting the third column.
function parkResults(page, year) {
  const heading = 'NET REVENUE FULL YEAR ' + year + ' ' + (year - 1) + ' Result ' + year + ' Plan ' + year + ' Result %/' + (year - 1) + ' %/Plan';
  const table = page.split(heading)[1]?.split('4 RENTAL INCOME')[0];
  if (!table?.includes('WATER PARK')) throw Error('Unexpected reporting year or columns');
  function results(label) {
    const cells = table.split(label + ' ')[1]?.split(' ', 4);
    if (cells?.length !== 4 || !cells.slice(0, 3).every(v => /^\d{1,3}(?:\.\d{3}){1,4}$/.test(v))
      || !/^\d{1,4}[.,]\d{2}$/.test(cells[3])) throw Error('Invalid park results');
    const [previous, , current] = cells.slice(0, 3).map(v => Number(v.replaceAll('.', '')));
    const percent = Number(cells[3].replace(',', '.'));
    if (!previous || !current || Math.abs(100 * current / previous - percent) > 0.01) throw Error('Mismatched park results');
    return [previous, current];
  }
  return { year, visits: results('1 VISITOR VOLUME'), tickets: results('a Entrance tickets'), food: results('3 FOOD & BEVERAGE') };
}

async function parkReport(now, signal) {
  const meeting = new Date(now).getUTCFullYear();
  const year = meeting - 1;
  const options = { signal, redirect: 'error' };
  const listing = await fetch(park + '/tai-lieu-hop-dhdcdtn-nam-' + meeting + '/', options);
  if (!listing.ok || Number(listing.headers.get('content-length')) > 750000) throw Error('Missing meeting documents');
  const html = await listing.text();
  // Only the operator's own management report. Never follow arbitrary links from the page.
  const report = html.match(/href="https:\/\/damsenwaterpark\.com\.vn(\/wp-content\/uploads\/\d{4}\/\d{2}\/[\w.-]*Bao-cao-Ban-TGD-nam-(\d{4})-KH-(\d{4})[\w.-]*\.pdf)"/i);
  if (Number(report?.[2]) !== year || Number(report[3]) !== meeting) throw Error('No matching annual results');
  const url = park + report[1];
  const response = await fetch(url, options);
  if (!response.ok || Number(response.headers.get('content-length')) > 3000000) throw Error('Missing annual results');
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (bytes.length > 3000000 || new TextDecoder().decode(bytes.subarray(0, 5)) !== '%PDF-') throw Error('Invalid annual results');
  return { ...parkResults(await pdfPage(bytes, 14), year), url: url + '#page=14' };
}

export async function saigon({ now = Date.now(), signal }) {
  const timeout = AbortSignal.timeout(5500);
  const data = await parkReport(now, signal ? AbortSignal.any([signal, timeout]) : timeout).catch(() => savedPark);
  const { year, url, visits, tickets, food } = data;
  const common = {
    period: (year - 1) + '–' + year + (data === savedPark ? ' · saved annual report' : ' · annual report'),
    source: 'Đầm Sen Water Park · executive board results, p. 14', url,
  };
  const prior = pair => (year - 1) + ' · ' + Math.round(pair[0] / 1e6).toLocaleString('en-US') + ' million VND';
  return [...published, {
    ...common, kind: 'footfall', title: 'Đầm Sen Water Park visits', unit: 'visits',
    rows: visits.map((value, i) => ({ name: 'District 11 · ' + (year - 1 + i), value })),
    note: 'Annual attendance at one park in the former District 11. A visit can include free admission. This count covers the park grounds only.',
  }, {
    ...common, kind: 'spending', title: 'Đầm Sen Water Park sales', unit: 'million VND',
    rows: [
      { name: year + ' · Entrance tickets', value: Math.round(tickets[1] / 1e6), detail: prior(tickets) },
      { name: year + ' · Food and drinks', value: Math.round(food[1] / 1e6), detail: prior(food) },
    ],
    note: 'Annual net sales in the former District 11, rounded to the nearest million VND. Excludes lockers, rent, sponsorships and other income.',
  }];
}
