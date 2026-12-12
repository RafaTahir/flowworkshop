import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { releasedCities } from '../src/data/cityReleases.ts';
import { CityLocalTime, cityLocalTimeFormatter, cityTimeZones } from '../src/features/cities/CityLocalTime.ts';

test('all 24 published guides have an IANA zone with working local date and time', () => {
  const cityIds = releasedCities.map(city => city.id).sort();
  assert.deepEqual(Object.keys(cityTimeZones).sort(), cityIds);
  const instant = new Date('2026-01-15T12:00:00Z');
  for (const id of cityIds) {
    const fields = cityLocalTimeFormatter(id).formatToParts(instant);
    assert.ok(['weekday', 'month', 'day', 'hour', 'minute', 'dayPeriod']
      .every(field => fields.some(({ type, value }) => type === field && value)), id);
  }
});

test('local time respects seasonal changes, half-hour offsets and the local date', () => {
  const jan = new Date('2026-01-15T12:00:00Z');
  const jul = new Date('2026-07-15T12:00:00Z');
  const local = (id, instant) => {
    const parts = cityLocalTimeFormatter(id).formatToParts(instant);
    return ['day', 'hour', 'minute', 'dayPeriod'].map(field => parts.find(part => part.type === field).value);
  };
  assert.deepEqual(local('new-york', jan), ['15', '7', '00', 'AM']);
  assert.deepEqual(local('new-york', jul), ['15', '8', '00', 'AM']);
  assert.deepEqual(local('mexico-city', jan), ['15', '6', '00', 'AM']);
  assert.deepEqual(local('mexico-city', jul), ['15', '6', '00', 'AM']);
  assert.deepEqual(local('mumbai', jan), ['15', '5', '30', 'PM']);
  assert.deepEqual(local('auckland', jan), ['16', '1', '00', 'AM']);
});

test('the native HTML does not freeze a local clock at build time', () => {
  assert.equal(renderToStaticMarkup(createElement(CityLocalTime, { cityId: 'singapore' })), '');
});
