import assert from 'node:assert/strict';
import { test } from 'node:test';
import { investingPreferencesPdf } from '../src/features/entry/investingPreferencesPdf.ts';
import { comparisonCardFile, comparisonCards, volunteerComparison } from '../src/features/entry/screeningExample.ts';
import { comparisonCardPdf } from '../src/features/entry/screeningExamplePdf.ts';
import { preferencesFile } from '../src/features/entry/investingBenchmarks.ts';
import { investingResearchText } from '../src/features/entry/investingResearchData.ts';
import { boroughGeography } from '../src/features/nyc/boroughAtlasRoute.ts';
import {
  preferenceSources, preferenceStudy, productPreferences, topicShares,
} from '../src/features/nyc/halalInvestingInterest.ts';
import { screeningPilotPath } from '../src/features/pilot/screeningPilotRoute.ts';

test('volunteers see the same fictional result in either order with no price prompt', () => {
  assert.deepEqual(comparisonCards(true), comparisonCards().reverse());
  assert.doesNotMatch(comparisonCards().join(' '), /\$5\b|monthly|subscribe/i);
  assert.match(volunteerComparison.calculation, /32\.5%.*30%.*32%/);
  assert.doesNotMatch(volunteerComparison.plain, /%/);
  for (const calculationFirst of [false, true]) {
    const file = comparisonCardFile(calculationFirst);
    assert.equal(file.url, '/nyc/investing/examples/' + file.download);
    const pdf = Buffer.from(comparisonCardPdf(calculationFirst)).toString('latin1');
    assert.equal((pdf.match(/\/Type\s*\/Page\b/g) ?? []).length, 1);
    assert.deepEqual([...pdf.matchAll(/\/URI \(([^)]+)\)/g)].map(match => match[1]), volunteerComparison.sources.map(s => s.url));
  }
});

test('the full research separates rounded New York shares and four sitewide questions', () => {
  const research = investingResearchText();
  assert.equal(topicShares.reduce((sum, p) => sum + p.value, 0), 101);
  assert.deepEqual(productPreferences.map(group => group.total), [46, 45, 52, 8]);
  assert.match(preferenceStudy.picking, /3 of 52 answers.*6 of 8 answers/);
  assert.ok(research.includes(preferenceStudy.pickingLimit) && research.includes(preferenceStudy.ask));
  for (const point of topicShares) assert.ok(research.includes(point.label + ' · ' + point.value + '%'));
  for (const group of productPreferences) {
    assert.equal(group.points.reduce((sum, p) => sum + p.value, 0), group.total);
    for (const point of group.points) assert.ok(research.includes(point.label + ' · ' + point.value + ' of ' + group.total));
  }
  for (const label of [preferenceStudy.topics, preferenceStudy.scope, preferenceStudy.caution, preferenceStudy.credit]) {
    assert.ok(research.includes(label));
  }
});

test('each one-page preference chart uses the correct location for the next test and cites all sources', () => {
  for (const { id, name } of [{ name: 'New York City' }, ...boroughGeography]) {
    const file = preferencesFile(id);
    const base = 'preferences' + (id ? '-' + id : '') + '.pdf';
    assert.equal(file.url, '/nyc/investing/' + base);
    assert.equal(file.download, 'flow-nyc-investing-' + base);
    const pdf = Buffer.from(investingPreferencesPdf(id)).toString('latin1');
    assert.equal((pdf.match(/\/Type\s*\/Page\b/g) ?? []).length, 1, name);
    const urls = [...pdf.matchAll(/\/URI \(([^)]+)\)/g)].map(match => match[1]);
    assert.deepEqual(urls, ['https://flowworkshop.vercel.app' + screeningPilotPath(id), ...preferenceSources.map(source => source.url)]);
  }
});
