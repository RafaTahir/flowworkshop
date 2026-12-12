// Refresh: node --experimental-strip-types scripts/refresh-atlas-climate.mjs
// Verify against NASA without updating the snapshot: add --check.
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { releasedCities } from '../src/data/cityReleases.ts';

const destination = new URL('../src/features/cities/atlasClimateData.json', import.meta.url);
const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const check = process.argv[2] === '--check';
assert.ok(process.argv.length === (check ? 3 : 2), 'Expected no arguments or --check');

function monthlyValues(response, key, unit, min, max) {
  assert.equal(response.parameters[key].units, unit, key);
  const series = response.properties.parameter[key];
  return months.map(month => {
    const value = series[month];
    assert.ok(Number.isFinite(value) && value !== response.header.fill_value && value >= min && value <= max, key + ' ' + month);
    return value;
  });
}

async function cityClimate({ id, lat, lng }) {
  const url = new URL('https://power.larc.nasa.gov/api/temporal/climatology/point');
  url.search = new URLSearchParams({
    parameters: 'T2M,PRECTOTCORR', community: 'AG', latitude: String(lat), longitude: String(lng),
    start: '1991', end: '2020', format: 'JSON',
  });
  const response = await fetch(url, { signal: AbortSignal.timeout(60_000) });
  assert.equal(response.status, 200, id + ' NASA POWER HTTP status');
  const data = await response.json();
  assert.equal(data.geometry.type, 'Point', id);
  assert.deepEqual(data.header.sources, ['MERRA2'], id);
  assert.match(data.header.range, /30-year.*January 1991 - December 2020/, id);
  // POWER echoes request coordinates rounded to three decimal places.
  const [x, y] = data.geometry.coordinates;
  assert.ok(Math.abs(x - lng) < 0.00051 && Math.abs(y - lat) < 0.00051, id + ' requested location');
  return {
    latitude: lat, longitude: lng,
    temperatureC: monthlyValues(data, 'T2M', 'C', -90, 65),
    precipitationMmPerDay: monthlyValues(data, 'PRECTOTCORR', 'mm/day', 0, 150),
    sourceUrl: url.href,
  };
}

// Serial requests keep the public service load low. Only publish a complete snapshot.
const snapshot = {};
for (const city of releasedCities) {
  snapshot[city.id] = await cityClimate(city);
}
if (check) {
  assert.deepEqual(JSON.parse(await readFile(destination, 'utf8')), snapshot);
  console.log(releasedCities.length + ' city climate records match the source.');
} else {
  const json = JSON.stringify(snapshot, null, 2).replace(/\[\s*([-\d.]+(?:,\s*[-\d.]+)*)\s*\]/g,
    (_, values) => '[' + values.replace(/\s+/g, ' ') + ']');
  await writeFile(destination, json + '\n');
  console.log('Updated climate records for ' + releasedCities.length + ' cities.');
}
