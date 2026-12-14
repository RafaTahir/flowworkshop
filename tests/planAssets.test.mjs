import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { nycResearchPages, renderNycResearchPage } from '../scripts/nyc-research-pages.ts';
import { investingResearchText } from '../src/features/entry/investingResearchData.ts';
import { investingKitEntries } from '../src/features/entry/investingKit.ts';
import { boroughGeography } from '../src/features/nyc/boroughAtlasRoute.ts';
import { fundCheckFile, nycIndexProfile, nycIndexReading, planAssetInfo, planAssetSources, planAssetTotals } from '../src/features/nyc/planAssets.ts';

test('the brokerage share is weighted by plan dollars, using both fiscal statements in USD thousands', () => {
  assert.deepEqual(planAssetTotals, [
    { year: 2024, selfDirected: 112288, investments: 32729128, share: 112288 / 32729128 },
    { year: 2025, selfDirected: 144951, investments: 36280315, share: 144951 / 36280315 },
  ]);
});

test('the static page, guide and kits preserve the dates, dollar scope and research links', async () => {
  const template = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const html = renderNycResearchPage(template, nycResearchPages.find(page => page.path === '/nyc/investing'));
  const panel = html.split('id="fi-plan-assets"')[1].split('</details></details>')[0];
  const text = investingResearchText();
  for (const fact of [planAssetInfo.title, planAssetInfo.limit, '0.34%', '0.40%', '$112.3m', '$145.0m', ...planAssetSources.map(s => s.url)]) {
    assert.ok(panel.includes(fact), fact);
    assert.ok(text.includes(fact), fact);
  }
  assert.ok(panel.includes(fundCheckFile.url));
  for (const fact of [nycIndexProfile.title, nycIndexProfile.period, nycIndexProfile.source.url,
    nycIndexProfile.note, nycIndexReading.holdings, '30.12%', '573 stocks']) {
    assert.ok(panel.includes(fact) && text.includes(fact), fact);
  }
  for (const id of [undefined, ...boroughGeography.map(row => row.id)]) {
    assert.deepEqual(investingKitEntries(id).filter(row => row.path === fundCheckFile.url), [{ name: '09 Fund check.pdf', path: fundCheckFile.url }]);
  }
});
