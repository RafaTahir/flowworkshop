import { createReadStream } from 'node:fs';
import { basename, resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { Readable } from 'node:stream';
import { pathToFileURL } from 'node:url';
import { boroughGeography } from '../src/features/nyc/boroughAtlasRoute.ts';
import { NYC_SECTOR_CODES } from '../src/features/nyc/sectorNames.ts';

const year = 2023;
const csvName = `bds${year}_st_cty_sec.csv`;
const csvUrl = `https://www2.census.gov/programs-surveys/bds/tables/time-series/${year}/${csvName}`;
const sectorCodes = NYC_SECTOR_CODES.filter(code => code !== '92');
const countyFips = new Set(boroughGeography.map(borough => borough.fips));
const sourceColumns = ['year', 'st', 'cty', 'sector', 'estabs_entry', 'estabs_exit'];
const publicationFlags = new Set(['D', 'S', 'X', 'N']);

function readMeasure(value, cell) {
  if (publicationFlags.has(value)) return value;
  if (/^\d+$/.test(value) && Number.isSafeInteger(Number(value))) return Number(value);
  throw new Error(`Unexpected measure in ${cell}: ${value}`);
}

export async function extractNYCBusinessDynamics(input) {
  const lines = createInterface({ input, crlfDelay: Infinity });
  const snapshot = Object.fromEntries(sectorCodes.map(code => [code, {}]));
  let columns;

  for await (const line of lines) {
    if (!columns) {
      const header = line.split(',');
      columns = sourceColumns.map(name => header.indexOf(name));
      if (columns.includes(-1) || columns.slice(0, 2).join(',') !== '0,1') {
        throw new Error(`Unexpected ${csvName} column layout`);
      }
      continue;
    }

    if (!line.startsWith(`${year},36,`)) continue;
    const row = line.split(',');
    const [, state, county, sector, openings, closings] = columns.map(index => row[index]);
    const fips = state + county;
    if (!countyFips.has(fips)) continue;
    if (sector === '92') throw new Error('Review the published coverage of Public Administration');
    if (!sectorCodes.includes(sector)) continue;

    const cell = `${fips}/${sector}`;
    if (snapshot[sector][fips]) throw new Error(`Duplicate source row for ${cell}`);
    snapshot[sector][fips] = [readMeasure(openings, `${cell} openings`), readMeasure(closings, `${cell} closings`)];
  }

  for (const sector of sectorCodes) {
    for (const fips of countyFips) {
      if (!snapshot[sector][fips]) throw new Error(`Missing source row for ${fips}/${sector}`);
    }
  }
  return snapshot;
}

function renderSnapshot(snapshot) {
  const rows = sectorCodes.flatMap(sector => [
    `  '${sector}': {`,
    ...boroughGeography.map(({ fips }) => {
      const measures = snapshot[sector][fips].map(value => typeof value === 'string' ? `'${value}'` : value);
      return `    '${fips}': [${measures.join(', ')}],`;
    }),
    '  },',
  ]);

  return [
    `// Generated from the Census Bureau ${csvName} by scripts/${basename(import.meta.filename)}.`,
    '// Each sector maps county FIPS to [estabs_entry, estabs_exit].',
    `export const bdsDataYear = ${year};`,
    `export const bdsCountySectorCsv = '${csvUrl}';`,
    '',
    'export const businessDynamicsSnapshot = {',
    ...rows,
    '} as const;',
    '',
  ].join('\n');
}

async function main(args) {
  if (!args.length || args[0] === '--help') {
    process.stdout.write(`Usage: node --experimental-strip-types scripts/${basename(import.meta.filename)} <${csvName} | --download>\nWrites the generated TypeScript snapshot to stdout. --download streams the pinned Census CSV.\n`);
    return;
  }
  if (args.length !== 1 || (args[0].startsWith('-') && args[0] !== '--download')) {
    throw new Error('Provide one local CSV path or --download.');
  }

  let input;
  if (args[0] === '--download') {
    const response = await fetch(csvUrl, { signal: AbortSignal.timeout(240_000) });
    if (response.status !== 200 || !response.body) throw new Error(`Census returned HTTP ${response.status}`);
    input = Readable.fromWeb(response.body);
  } else {
    input = createReadStream(args[0]);
  }

  process.stdout.write(renderSnapshot(await extractNYCBusinessDynamics(input)));
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  main(process.argv.slice(2)).catch(error => {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
  });
}
