import assert from 'node:assert/strict';
import test from 'node:test';
import { releasedCities } from '../src/data/cityReleases.ts';
import { atlasClimate, atlasClimateInfo, atlasClimateMonths } from '../src/features/cities/atlasClimate.ts';

test('each released city has twelve monthly values traceable to its POWER point and reference period', () => {
  assert.deepEqual(Object.keys(atlasClimate).sort(), releasedCities.map(city => city.id).sort());
  assert.deepEqual(atlasClimateMonths, ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']);
  assert.equal(atlasClimateInfo.period, '1991–2020');
  for (const city of releasedCities) {
    const series = atlasClimate[city.id];
    assert.deepEqual([series.latitude, series.longitude], [city.lat, city.lng]);
    assert.equal(series.temperatureC.length, 12);
    assert.equal(series.precipitationMmPerDay.length, 12);
    assert.ok(series.temperatureC.every(value => Number.isFinite(value) && value > -90 && value < 65));
    assert.ok(series.precipitationMmPerDay.every(value => Number.isFinite(value) && value >= 0));
    const url = new URL(series.sourceUrl);
    assert.equal(url.origin + url.pathname, 'https://power.larc.nasa.gov/api/temporal/climatology/point');
    assert.deepEqual(['parameters', 'latitude', 'longitude', 'start', 'end'].map(key => url.searchParams.get(key)),
      ['T2M,PRECTOTCORR', String(city.lat), String(city.lng), '1991', '2020']);
  }
});

test('NYC winter, Sydney winter and Mumbai monsoon retain source month order and precipitation units', () => {
  assert.equal(atlasClimate['new-york'].temperatureC[0], 1.13);
  assert.equal(atlasClimate.sydney.temperatureC[6], 13.83);
  assert.equal(atlasClimate.mumbai.precipitationMmPerDay[6], 25.57);
  assert.match(atlasClimateInfo.precipitationLabel, /mm\/day/);
});
