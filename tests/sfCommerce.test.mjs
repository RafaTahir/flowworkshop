import assert from 'node:assert/strict';
import test from 'node:test';
import { cents } from '../scripts/build-sf-commerce.mjs';
import { markets } from '../src/features/cities/localMarkets/data.ts';
import { markerPositions } from '../src/features/cities/localMarkets/streetLocations.ts';
import {
  areas, areaView, count, exact, guideAreas, labels, latest, money, quarter,
  sectorTotal, sectors, yearChange,
} from '../src/features/cities/localMarkets/sanFranciscoCommerce.ts';

const sf = markets['san-francisco'];
const area = name => areas.find(a => a.name === name);
const at = name => sf.places.findIndex(row => row[0] === name);
const guide = (first, second) => guideAreas({ city: 'san-francisco', first: at(first), second: at(second) });

test('all eight quarterly sums and disclosure counts match separate DataSF aggregate queries', () => {
  assert.equal(areas.length, 41);
  assert.equal(new Set(areas.map(a => a.name)).size, 41);
  assert.equal(labels.length, 8);
  assert.equal(quarter(0), 'Q3 2024');
  assert.equal(quarter(latest), 'Q2 2026');
  const totals = labels.map((_, i) => areas.reduce((sum, a) => sum + (a.history[i] ?? 0), 0));
  assert.deepEqual(totals, [3234260407, 3333258050, 3481458319, 3650908041,
    3517151836, 4080958157, 3474867675, 4066679352]);
  assert.deepEqual(labels.map((_, i) => areas.filter(a => a.history[i] !== null).length),
    [39, 38, 39, 39, 39, 39, 39, 39]);
  assert.equal(area('Inner Sunset').history[1], null);
  for (const name of ['Lincoln Park', 'McLaren Park']) assert.ok(area(name).history.every(n => n === null));
  assert.equal(yearChange(area('Mission'), latest), '+5.2% vs Q2 2025');
  assert.equal(yearChange(area('Inner Sunset'), 5), 'No comparison in this period');
  assert.equal(yearChange(area('Lincoln Park'), latest), 'No published total');
  assert.equal(exact(area('Mission').history[latest]), '$3,853,790.10');
  assert.equal(money(0), '$0');
  assert.equal(count(0), '0');
  assert.equal(money(null), 'No data');
  assert.equal(exact(null), 'Unpublished');
  assert.equal(cents('331.3'), 33130);
  assert.equal(cents('0'), 0);
  assert.equal(cents(undefined), null);
  for (const input of ['','0.002','-15','1e5', '9007199254740992']) assert.throws(() => cents(input));
});

test('counts distinct classified registrations and keeps unmatched and missing codes visible', () => {
  for (const [key, total] of [['total',98283], ['classified',67893], ['missing',20416], ['unmatched',9974]]) {
    assert.equal(areas.reduce((sum, a) => sum + a[key], 0), total);
  }
  const codes = new Set(sectors.map(row => row[0]));
  assert.equal(codes.size, 22);
  const main = sectors.filter(([id]) => !['721', '722'].includes(id));
  for (const a of areas) {
    assert.ok(Object.keys(a.codes).every(key => codes.has(key)));
    assert.equal(main.reduce((n, [key]) => n + sectorTotal(a, key), 0), a.classified);
    assert.equal(a.total, a.classified + a.missing + a.unmatched);
    assert.ok(sectorTotal(a, '721') + sectorTotal(a, '722') <= sectorTotal(a, '72'));
  }
  assert.equal(sectorTotal(area('Mission'), '722'), 467);
  assert.equal(sectorTotal(area('Marina'), '44-45'), 118);
  assert.equal(sectorTotal(area('Lincoln Park'), '44-45'), 0);
  assert.equal(areas.reduce((n, a) => n + sectorTotal(a, '722'), 0), 4806);
});

test('reconciles nine guide selections with wider geography, preserving shared and boundary disclosures', () => {
  const shared = guide('Marina','Cow Hollow');
  const names = ids => ids.map(id => areas.find(a => a.id === id).name);
  assert.deepEqual(names(shared.defaults), ['Marina','Mission']);
  assert.match(shared.notes.join(' '), /share Marina/);
  assert.match(guide('North Beach','Chinatown').notes.join(' '), /Chinatown side/);
  assert.deepEqual(names(guide('Castro','Cow Hollow').defaults), ['Castro/Upper Market','Marina']);
  for (const [i, [name]] of sf.places.entries()) {
    const linked = guide(name, name === 'Mission' ? 'Chinatown' : 'Mission');
    const selected = areas.find(a => a.id === linked.defaults[0]);
    assert.equal(selected.history[5], Math.round(sf.supplemental[1].values[i] * 100));
    const view = areaView(linked.defaults, latest, null);
    assert.equal(view.pair[0].value, selected.history[latest]);
  }
});

test('every area is reachable and A/B labels remain separate within the map', () => {
  const model = areaView(guide('Mission','Marina').defaults, latest, '722');
  assert.deepEqual(model.pair.map(a => a.value), [467, 181]);
  assert.equal(model.sectorMax, 467);
  assert.equal(new Set(model.groups.flatMap(g => g.sites.map(s => s.id))).size, 41);
  for (const a of areas) {
    const [x, y] = a.xy;
    const rings = a.path.split('M').filter(Boolean).map(r =>
      r.slice(0, -1).split(' ').map(p => p.split(',').map(Number)));
    const crossings = rings.flatMap(r => r.slice(1).map(([u, v], i) => {
      const [q, t] = r[i];
      return (t > y) !== (v > y) && x < q + (u - q) * (y - t) / (v - t);
    }));
    assert.equal(crossings.filter(Boolean).length % 2, 1);
    for (const b of areas) {
      if (a === b) continue;
      const [first, second] = markerPositions([a, b]);
      assert.ok(first.cx >= 12 && first.cx <= 238 && first.cy >= 12 && first.cy <= 248);
      assert.ok(Math.abs(first.cx - second.cx) > 24);
    }
  }
});
