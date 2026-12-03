import { readFile } from 'node:fs/promises';
import { basename, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { boroughGeography } from '../src/features/nyc/boroughAtlasRoute.ts';
import { NYC_SECTOR_CODES } from '../src/features/nyc/sectorNames.ts';

const years = [2025, 2026];
const quarter = 2;
const referenceMonth = 'June';
const releaseDate = '2026-12-02';
const governmentOwners = ['1', '2', '3'];
const privateOwner = '5';
const countySectorLevel = '74';
const allSizes = '0';
const sectorCodes = new Set(NYC_SECTOR_CODES);

export const jobsTrendSlices = years.flatMap(year => boroughGeography.map(({ fips }) => ({
  year, fips,
  filename: `${year}-q${quarter}-${fips}.csv`,
  url: `https://data.bls.gov/cew/data/api/${year}/${quarter}/area/${fips}.csv`,
})));

const sourceHeader = `
  area_fips own_code industry_code agglvl_code size_code year qtr disclosure_code qtrly_estabs
  month1_emplvl month2_emplvl month3_emplvl total_qtrly_wages taxable_qtrly_wages qtrly_contributions avg_wkly_wage
  lq_disclosure_code lq_qtrly_estabs lq_month1_emplvl lq_month2_emplvl lq_month3_emplvl lq_total_qtrly_wages
  lq_taxable_qtrly_wages lq_qtrly_contributions lq_avg_wkly_wage oty_disclosure_code oty_qtrly_estabs_chg
  oty_qtrly_estabs_pct_chg oty_month1_emplvl_chg oty_month1_emplvl_pct_chg oty_month2_emplvl_chg
  oty_month2_emplvl_pct_chg oty_month3_emplvl_chg oty_month3_emplvl_pct_chg oty_total_qtrly_wages_chg
  oty_total_qtrly_wages_pct_chg oty_taxable_qtrly_wages_chg oty_taxable_qtrly_wages_pct_chg
  oty_qtrly_contributions_chg oty_qtrly_contributions_pct_chg oty_avg_wkly_wage_chg oty_avg_wkly_wage_pct_chg
`.trim().split(/\s+/);
const monthColumn = sourceHeader.indexOf('month3_emplvl');

// QCEW area slices have code and number fields only, with no embedded commas or line breaks.
function cells(line, context) {
  const raw = line.split(',');
  if (raw.length !== sourceHeader.length) throw new Error(`${context}: unexpected number of CSV fields`);
  return raw.map(part => {
    const match = /^(?:"([^"]*)"|([^"]*))$/.exec(part);
    if (!match) throw new Error(`${context}: malformed CSV field`);
    return match[1] ?? match[2];
  });
}

function publicAdministration(rows) {
  const parts = governmentOwners.map(owner => rows.get(`92/${owner}`));
  if (parts.includes('withheld')) return 'withheld';
  if (parts.every(value => value === undefined)) return 'absent';
  if (parts.some(value => value === undefined)) return 'incomplete';
  const jobs = parts.reduce((sum, value) => sum + value, 0);
  if (!Number.isSafeInteger(jobs)) throw new Error('Public Administration total exceeds the numeric range');
  return jobs;
}

export function extractQcewCountyJobs(csv, { year, fips }) {
  const context = `${year} Q${quarter} county ${fips}`;
  const lines = csv.replace(/^\uFEFF/, '').split(/\r?\n/);
  const [header, ...data] = lines.at(-1) === '' ? lines.slice(0, -1) : lines;
  if (!header || cells(header, context).join(',') !== sourceHeader.join(',')) throw new Error(`${context}: unexpected QCEW header`);

  const seen = new Set();
  const selected = new Map();
  let hasCountyTotal = false;
  for (const [index, line] of data.entries()) {
    const label = `${context} line ${index + 2}`;
    const record = cells(line, label);
    const [area, owner, industry, level, size, rowYear, rowQuarter, disclosure] = record;
    if (area !== fips || rowYear !== String(year) || rowQuarter !== String(quarter)) {
      throw new Error(`${label}: mismatched area or period`);
    }
    if (!/^[01235]$/.test(owner) || !/^(?:\d{2,6}|\d{2}-\d{2})$/.test(industry) || !/^\d{2}$/.test(level) || !/^\d$/.test(size)) {
      throw new Error(`${label}: malformed classification fields`);
    }
    if (disclosure !== '' && disclosure !== 'N' && disclosure !== '-') throw new Error(`${label}: invalid employment disclosure code`);

    const jobs = record[monthColumn];
    if (!(disclosure !== '' && jobs === '') && (!/^\d+$/.test(jobs) || !Number.isSafeInteger(Number(jobs)))) {
      throw new Error(`${label}: invalid June employment level`);
    }
    if (disclosure === '-' && jobs !== '' && jobs !== '0') throw new Error(`${label}: nonempty June level in an absent cell`);
    const key = `${level}/${size}/${industry}/${owner}`;
    if (seen.has(key)) throw new Error(`${label}: duplicate QCEW row ${key}`);
    seen.add(key);
    // A dash is a placeholder for a cell that does not exist in this period.
    if (disclosure === '-') continue;
    if (key === '70/0/10/0' && disclosure === '') hasCountyTotal = true;
    if (level !== countySectorLevel || size !== allSizes || !sectorCodes.has(industry)) continue;
    if (industry === '92' ? !governmentOwners.includes(owner) : owner !== privateOwner) continue;
    selected.set(`${industry}/${owner}`, disclosure === 'N' ? 'withheld' : Number(jobs));
  }

  if (!hasCountyTotal) throw new Error(`${context}: missing published county totals row`);
  return Object.fromEntries(NYC_SECTOR_CODES.map(sector => [
    sector, sector === '92' ? publicAdministration(selected) : selected.get(`${sector}/${privateOwner}`) ?? 'absent',
  ]));
}

export async function extractNYCQcewTrends(readSlice) {
  const counties = new Map(await Promise.all(jobsTrendSlices.map(async slice => [
    `${slice.year}/${slice.fips}`, extractQcewCountyJobs(await readSlice(slice), slice),
  ])));
  return Object.fromEntries(NYC_SECTOR_CODES.map(sector => [sector, Object.fromEntries(
    boroughGeography.map(({ fips }) => [fips, years.map(year => counties.get(`${year}/${fips}`)[sector])]),
  )]));
}

function renderSnapshot(snapshot) {
  const rows = NYC_SECTOR_CODES.flatMap(sector => [
    `  '${sector}': {`,
    ...boroughGeography.map(({ fips }) => {
      const values = snapshot[sector][fips].map(value => typeof value === 'string' ? `'${value}'` : value);
      return `    '${fips}': [${values.join(', ')}],`;
    }),
    '  },',
  ]);
  return [
    `// Generated from ten BLS QCEW county area files by scripts/${basename(import.meta.filename)}.`,
    '// Each sector maps county FIPS to June jobs in the order of jobsTrendYears.',
    '// Published levels are numeric. Incomplete Public Administration totals omit all component values.',
    `export const jobsTrendYears = [${years.join(', ')}] as const;`,
    `export const jobsTrendQuarter = ${quarter};`,
    `export const jobsTrendMonth = '${referenceMonth}';`,
    `export const jobsTrendReleaseDate = '${releaseDate}';`,
    "export type JobsTrendObservation = number | 'withheld' | 'absent' | 'incomplete';",
    '',
    'export const jobsTrendSnapshot = {',
    ...rows,
    '} as const;',
    '',
  ].join('\n');
}

async function downloadSlice({ url }) {
  const response = await fetch(url, { signal: AbortSignal.timeout(45_000) });
  if (response.status !== 200) throw new Error(`BLS returned HTTP ${response.status} for ${url}`);
  return response.text();
}

async function main(args) {
  if (!args.length || args[0] === '--help') {
    process.stdout.write(`Usage: node --experimental-strip-types scripts/${basename(import.meta.filename)} <CSV directory | --download>\nThe directory must contain all ten official files named ${jobsTrendSlices[0].filename} and equivalents for the five counties and two years. Writes a TypeScript snapshot to stdout after validation.\n`);
    return;
  }
  if (args.length !== 1 || (args[0].startsWith('-') && args[0] !== '--download')) throw new Error('Provide one local CSV directory or --download.');

  const readSlice = args[0] === '--download' ? downloadSlice : ({ filename }) => readFile(join(args[0], filename), 'utf8');
  const snapshot = await extractNYCQcewTrends(readSlice);
  process.stdout.write(renderSnapshot(snapshot));
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  main(process.argv.slice(2)).catch(error => {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
  });
}
