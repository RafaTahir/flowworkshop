import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boroughMarketEvidence, cellularSource } from '../src/features/entry/boroughMarketEvidence.ts';
import {
  forumBenchmarks, ownershipBenchmark, payingCustomers, subscriptionRevenue,
} from '../src/features/entry/investingBenchmarks.ts';
import { investingMarketBriefPdf } from '../src/features/entry/investingMarketBriefPdf.ts';
import { boroughGeography } from '../src/features/nyc/boroughAtlasRoute.ts';
import { bankAccessReport } from '../src/features/nyc/bankAccess.ts';
import { screeningPilotPath } from '../src/features/pilot/screeningPilotRoute.ts';
import { paidPilotRoute } from '../src/features/pilot/paidPilotGuide.ts';

const sharedSources = [bankAccessReport.url, ...[ownershipBenchmark, forumBenchmarks[0], subscriptionRevenue, payingCustomers]
  .flatMap(series => series.sources.map(source => source.url))];

for (const { id, name } of [{ id: undefined, name: 'NYC' }, ...boroughGeography]) {
  test(name + ' market brief keeps two pages and links only its own evidence and pilot', () => {
    const path = screeningPilotPath(id);
    const pdf = Buffer.from(investingMarketBriefPdf(path)).toString('latin1');
    assert.equal((pdf.match(/\/Type\s*\/Page\b/g) ?? []).length, 2);
    assert.ok(pdf.includes('/Subject (' + name + ' market brief'));

    const local = boroughMarketEvidence.find(item => item.id === id);
    if (id) assert.ok(local, 'Missing evidence for ' + name);
    const expected = local ? [local.source.url, cellularSource.url, ...sharedSources] : sharedSources;
    const links = [...pdf.matchAll(/\/URI \(([^)]+)\)/g)].map(match => match[1]);
    assert.deepEqual(links.splice(-2), [path, paidPilotRoute(id).path].map(route => 'https://flowworkshop.vercel.app' + route));
    assert.deepEqual(links.sort(), [...expected].sort());
  });
}
