// Dated editions for the optional venue comparison. These never extend a live
// feed, change a neighbourhood pin or become a user's own field observation.
const proposal = 'https://svhtt.hochiminhcity.gov.vn/documents/10184/441312/145.2.%C4%90%E1%BB%81%2B%C3%A1n%2Bph%C3%AD%2Btham%2Bquan%2Bc%C3%A1c%2Bb%E1%BA%A3o%2Bt%C3%A0ng%2C%2Bdi%2Bt%C3%ADch%2B-%2Bch%E1%BB%89nh%2Bs%E1%BB%ADa%2Btheo%2Bg%C3%B3p%2B%C3%BD%2BSTC%2B9.4%2Bch%C3%ADnh%2B%281%29.signed.signed.signed.pdf/7b9c408d-cb37-4369-b277-20c8427a1c3e';
export const receipts = proposal + '#page=3';
export const admissions = proposal + '#page=14';
export const draft = 'https://svhtt.hochiminhcity.gov.vn/documents/10184/441312/145.4.DuThao_TTr-UBND.pdf/a7a62567-fe6d-4858-a85f-d08e55c902b1#page=5';

// HCMC Department of Culture and Sports. Only actuals for 2024 and 2025.
// Page 14 gives full and half-price admissions. Page 3 gives ticket income
// in billions of VND, converted here to millions. See docs/local-markets.md.
export const museums = [
  { name: 'HCMC Museum', area: 'District 1', full: [77067, 78333], half: [70000, 70000], fees: [3362, 3400] },
  { name: 'History Museum', area: 'District 1', full: [100200, 109800], half: [56100, 65700], fees: [3848, 4187] },
  { name: 'Fine Arts Museum', area: 'District 1', full: [120867, 125227], half: [36133, 26773], fees: [5607, 5560] },
  { name: 'War Remnants Museum', area: 'District 3', full: [1096625, 1113000], half: [154550, 204000], fees: [46956, 48600] },
];

// FilmOne / Comscore. Align 2024 and 2025 by cinema name in each table,
// never by ranking. Gross box office in nominal NGN before rounding.
export const cinemas = [
  { name: 'Silverbird Ikeja', area: 'Ikeja', tickets: [206440, 216857], gross: [829536225, 1117332000] },
  { name: 'EbonyLife Cinemas', area: 'Victoria Island', tickets: [138644, 136571], gross: [838745700, 1086316500] },
  { name: 'Filmhouse Lekki', area: 'Lekki', tickets: [133226, 136159], gross: [821388800, 1084707650] },
  { name: 'Filmhouse Surulere', area: 'Surulere', tickets: [77990, 102718], gross: [397224500, 662534550] },
  { name: 'Genesis Festival Mall', area: 'Festac', tickets: [64849, 64060], gross: [387318500, 452873000] },
  { name: 'Genesis Maryland Mall', area: 'Maryland', tickets: [64498, 61738], gross: [353119000, 420076300] },
  { name: 'Filmhouse Ikota', area: 'Ikota', tickets: [49805, 55463], gross: [301244500, 429540000] },
  { name: 'Filmhouse Circle Mall', area: 'Jakande', tickets: [45888, 50812], gross: [288720100, 408886400] },
];

// KNBS 2026 Economic Survey, tables 12.11 and 12.13. The first column is
// 2015, the last is provisional 2025. Keep published thousands to one
// decimal place. A blank cell in the workbook has no reported value.
export const tourism = 'https://www.knbs.or.ke/wp-content/uploads/2026/10/Chapter-12-Tourism-Sector.xlsx';
export const attractions = [
  { name: 'Nairobi National Park', area: 'Lang’ata', row: 'Nairobi', visits: [133.1, 153.1, 154.5, 196.7, 208.2, 203.6, 205.9, 280.4, 402.7, 431.2, 459.9] },
  { name: 'Safari Walk', area: 'Lang’ata', row: 'Nairobi Safari Walk', visits: [139.2, 149.3, 165.9, 158.7, 123.3, 75.9, 110, 150.5, 216.6, 286.2, 286.1] },
  { name: 'Animal Orphanage', area: 'Lang’ata', row: 'Nairobi Mini Orphanage', visits: [328.2, 390.4, 367.7, 414.8, 385, 120.5, 194.3, 348.6, 470.8, 455.6, 438.9] },
  { name: 'National Museum & Snake Park', area: 'Museum Hill', row: 'Nairobi National & Nairobi Snake Park', visits: [288, 304.8, 251.7, 239.4, 259.3, 35.2, 102.6, 245.8, 274.1, 364.6, 416.1] },
  { name: 'Nairobi Gallery', area: 'City centre', row: 'Nairobi Gallery', visits: [null, null, null, 5.7, 5.9, 2.2, 4.3, 4.4, 7.2, 4.7, 6.3] },
  { name: 'Karen Blixen Museum', area: 'Karen', row: 'Karen Blixen', visits: [25.9, 35.8, 42.4, 48.7, 51, 11.9, 17.1, 39.3, 42.3, 67.5, 65.7] },
];

export type HistoryCity = 'nairobi' | 'lagos' | 'ho-chi-minh-city';
export type HistoryProps = {
  city: HistoryCity;
  spending: boolean;
  selected: string[];
};
export type Reading = number | null;
type Venue = { name: string; area: string };
type Measure = { label: string; unit: string; history: Reading[][]; note: string };
type Study = {
  years: number[];
  sites: Venue[];
  initial: [number, number];
  measures: Measure[];
  context: string;
  sources: [string, string][];
};

const filmReport = (code: string, page: number) => 'https://online.fliphtml5.com/ogfbg/' + code + '/#p=' + page;
const kenya = 'https://www.knbs.or.ke/wp-content/uploads/2026/04/2026-Economic-Survey.pdf#page=';
export const studies: Record<HistoryCity, Study> = {
  nairobi: {
    years: Array.from({ length: 11 }, (_, n) => 2015 + n),
    sites: attractions,
    initial: [0, 3],
    measures: [{
      label: 'Visits', unit: 'Visits in thousands',
      history: attractions.map(a => a.visits),
      note: 'The 2025 counts are provisional. A dash means the bureau did not report a figure.',
    }],
    context: 'The museum and snake park share one total. Some park visitors travel by car. Repeat visits can count, and these figures cannot measure nearby street traffic.',
    sources: [
      ['KNBS · 2026 tourism tables (Excel)', tourism],
      ['Parks · Table 12.11', kenya + '331'],
      ['Museums · Table 12.13', kenya + '334'],
    ],
  },
  lagos: {
    years: [2024, 2025], sites: cinemas, initial: [0, 1],
    measures: [
      { label: 'Entries', unit: 'Cinema admissions', history: cinemas.map(c => c.tickets),
        note: 'One cinema in each area. A person who goes twice can count twice.' },
      { label: 'Box office', unit: 'Ticket sales in naira', history: cinemas.map(c => c.gross),
        note: 'Ticket receipts exclude food and drink. Higher receipts can come from higher prices even when admissions fall.' },
      { label: 'Per entry', unit: 'Naira per admission',
        history: cinemas.map(c => c.gross.map((value, i) => value / c.tickets[i])),
        note: 'Gross ticket sales divided by admissions at that cinema, rounded to the nearest naira. Individual ticket prices vary.' },
    ],
    context: 'The two yearbooks list these eight cinemas for both sales and admissions. Prices are in each year’s naira. The sample cannot represent all cinemas or neighbourhood spending.',
    sources: [
      ['2024 sales · FilmOne / Comscore', filmReport('sxhk', 26)],
      ['2024 admissions', filmReport('sxhk', 27)],
      ['2025 sales · FilmOne / Comscore', filmReport('abpz', 24)],
      ['2025 admissions', filmReport('abpz', 25)],
    ],
  },
  'ho-chi-minh-city': {
    years: [2024, 2025], sites: museums, initial: [1, 3],
    measures: [
      { label: 'Paid visits', unit: 'Paid museum admissions',
        history: museums.map(m => m.full.map((value, i) => value + m.half[i])),
        note: 'Full-price and half-price admissions combined. Free visits are excluded.' },
      { label: 'Receipts', unit: 'Ticket receipts in million VND', history: museums.map(m => m.fees),
        note: 'Reported admission fees in each year’s prices. Shop sales and other spending are excluded.' },
      { label: 'Full price', unit: 'Full-price admissions', history: museums.map(m => m.full),
        note: 'The city reports full-price and discounted visits separately.' },
      { label: 'Half price', unit: 'Half-price admissions', history: museums.map(m => m.half),
        note: 'Only entries with the 50% discount are included.' },
    ],
    context: 'The figures cover four museums. Repeat visits can count. District labels follow the guide’s earlier boundaries. The 2026 projections are excluded.',
    sources: [
      ['City report · Paid visits, p. 14', admissions],
      ['Ticket receipts, p. 3', receipts],
      ['City draft, p. 5', draft],
    ],
  },
};

export function startingPair(city: HistoryCity, selected: string[]): [number, number] {
  const { sites, initial } = studies[city];
  // Only Lagos has a one-to-one link between the venue sample and guide
  // areas. Do not turn a district into an arbitrary museum or park.
  if (city === 'lagos') {
    const [a, b] = selected.map(area => sites.findIndex(s => s.area === area));
    if (a >= 0 && b >= 0 && a !== b) return [a, b];
  }
  return initial;
}

// Keep last year's value on the same row, including a withheld prior year.
// For ticket yield compute the change on the unrounded ratio.
const rate = new Intl.NumberFormat('en-GB', { style: 'percent', signDisplay: 'exceptZero',
  minimumFractionDigits: 1, maximumFractionDigits: 1 });
export function movement(values: Reading[]) {
  const from = values[values.length - 2], to = values[values.length - 1];
  if (from == null || to == null || from <= 0) return;
  const change = to / from - 1;
  if (change !== 0 && Math.abs(change) < .0005) return change < 0 ? 'Down <0.1%' : 'Up <0.1%';
  return rate.format(change);
}

const integer = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 0 });
const decimal = new Intl.NumberFormat('en-GB', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
export function displayReading(city: HistoryCity, value: Reading) {
  return value === null ? '—' : (city === 'nairobi' ? decimal : integer).format(value);
}
