import {
  getNYCSectorBrief, NYC_CHECKED_ON, NYC_QCEW_PERIOD, NYC_SECTOR_CODES, NYC_SOURCES,
  type NYCBoroughRow, type NYCSectorBrief, type NYCSectorCode,
} from '../nyc';

export const measures = {
  establishments: { label: 'Establishments', unit: 'Covered worksites', period: NYC_QCEW_PERIOD },
  jobs: { label: 'Jobs', unit: 'Covered payroll jobs', period: NYC_QCEW_PERIOD },
  annualWages: { label: 'Annual wages', unit: 'Total pay in US dollars', period: '2025 annual wage totals' },
} as const;
export type Measure = keyof typeof measures;
export type Pair = { left: NYCSectorCode; right: NYCSectorCode; measure: Measure };

// Editorial interview prompts. The QCEW measurements and source rows stay separate.
const buyerQuestions: Record<NYCSectorCode, string> = {
  '11': 'Which crop did you struggle to source last season, in what weekly quantities, and at what delivered price?',
  '21': 'For your last material order, how much did you pay per delivered ton and what share was hauling?',
  '22': 'Which bill or meter reading would justify a paid trial, and who can authorize access to the building?',
  '23': 'On your last renovation, which change order caused the largest delay or extra cost?',
  '31-33': 'What batch size, quality checks and delivered price would earn a repeat order from your purchasing team?',
  '42': 'Which products ran short on your last order, and what delivery minimum would you accept for a reliable restock?',
  '44-45': 'What did you buy on your last shopping trip, what did it cost, and why did you choose that shop?',
  '48-49': 'On your last delayed shipment, which service promise was missed and what did the delay cost?',
  '51': 'Which workflow do you already pay software to handle, and what outcome would justify switching at renewal?',
  '52': 'Which financial service did you use most recently, what fees did you pay, and what would make you switch?',
  '53': 'In the last lease you signed, which cost or term decided your choice between two locations?',
  '54': 'Which assignment did you last outsource, who signed off, and what result released the final payment?',
  '55': 'Which operating decision is funded centrally, and which executive approved the last shared-services contract?',
  '56': 'Which service issue triggered your last facilities contract review, and what performance standard did you require?',
  '61': 'Who paid for the last course, and what result persuaded them to fund another session?',
  '62': 'What happened the last time you tried to arrange this service, and how did payment or coverage affect the choice?',
  '71': 'Which event or activity did you last pay for, how did you find it, and what made the ticket worthwhile?',
  '72': 'For your last meal, stay, or catering order, which alternative did you consider and what drove the final choice?',
  '81': 'How did you find your last service appointment, and what would make you return at the same price?',
  '92': 'Which office approved the last purchase of this service, and what budget cycle and solicitation governed it?',
};

export const coverage = 'A worksite can be one of several locations operated by the same employer. Jobs count covered payroll positions. Open each industry’s evidence for separate Census figures on businesses without paid employees. Ask prospective buyers about their purchases to test demand.';
export const disclosure = 'BLS can publish the establishment count while withholding jobs or wages. A missing industry row and a withheld value are shown separately. A five-borough total requires a reported value in every borough.';
export const differentCohorts = 'These columns cover different employer groups. Public Administration includes federal, state and local government. The other column covers private employers.';
export const dataSources = [NYC_SOURCES.qcew, NYC_SOURCES.qcewDisclosure, NYC_SOURCES.blsRights];

function isCode(value: string | null): value is NYCSectorCode {
  return NYC_SECTOR_CODES.some(code => code === value);
}

export function comparisonPair(route: string): Pair {
  const params = new URLSearchParams(route.split('?')[1]);
  const left = params.get('left'), right = params.get('right'), measure = params.get('measure');
  const first = isCode(left) ? left : '52';
  const alternate = first === '44-45' ? '52' : '44-45';
  return {
    left: first, right: isCode(right) && right !== first ? right : alternate,
    measure: measure === 'jobs' || measure === 'annualWages' ? measure : 'establishments',
  };
}

export function comparisonHref(pair: Pair) {
  return '#/nyc/compare?' + new URLSearchParams(pair).toString();
}

export function comparisonContent(pair: Pair) {
  const side = (code: NYCSectorCode) => {
    const brief = getNYCSectorBrief(code)!;
    return { brief, question: buyerQuestions[code], evidence: '#/nyc/industries/' + code, plan: '#/entry/new-york?industry=' + code };
  };
  return { left: side(pair.left), right: side(pair.right), measure: pair.measure };
}

function valueText(value: number, measure: Measure) {
  return (measure === 'annualWages' ? '$' : '') + value.toLocaleString('en-US');
}

export function boroughValue(row: NYCBoroughRow, measure: Measure) {
  const value = row[measure];
  if (value !== null) return valueText(value, measure);
  return row.status === 'partly withheld' ? 'Withheld' : 'No row';
}

export function totalValue(brief: NYCSectorBrief, measure: Measure) {
  const value = brief.totals[measure];
  if (value !== null) return valueText(value, measure);
  return 'Unavailable · ' + brief.rows.filter(row => row[measure] !== null).length + '/5 boroughs reported';
}

export function comparisonDownload(data: ReturnType<typeof comparisonContent>, base: string) {
  const { left, right, measure } = data;
  const cleanBase = new URL(base);
  cleanBase.hash = '';
  cleanBase.search = '';
  const link = (path: string) => new URL(path, cleanBase).href;
  const pair = { left: left.brief.code, right: right.brief.code, measure };
  return [
    'FLOW · NYC INDUSTRY COMPARISON', left.brief.title + ' / ' + right.brief.title,
    'BLS Quarterly Census of Employment and Wages (QCEW) · ' + measures[measure].period + ' · Checked ' + NYC_CHECKED_ON,
    measures[measure].label + ' · ' + measures[measure].unit, link(comparisonHref(pair)), '',
    ...[left, right].map(({ brief }) => 'NAICS ' + brief.code + ' · ' + brief.title + ' · ' + brief.cohort),
    ...(left.brief.cohort !== right.brief.cohort ? [differentCohorts] : []),
    '', ['Borough', left.brief.title, right.brief.title].join('\t'),
    ...left.brief.rows.map((row, i) => [row.borough.name, boroughValue(row, measure), boroughValue(right.brief.rows[i], measure)].join('\t')),
    ['Five boroughs', totalValue(left.brief, measure), totalValue(right.brief, measure)].join('\t'),
    '', coverage, disclosure, '', 'BUYER INTERVIEWS',
    ...[left, right].flatMap(side => [side.brief.title, side.question, 'Sector evidence · ' + link(side.evidence), '90-day action plan · ' + link(side.plan), '']),
    'SOURCES', ...dataSources.map(source => source.publisher + ' · ' + source.title + ' · ' + source.url),
    ...left.brief.rows.map(row => row.borough.name + ' · ' + row.url), '',
  ].join('\n');
}
