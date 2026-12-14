import assert from 'node:assert/strict';
import { test } from 'node:test';
import { jsPDF } from 'jspdf';
import { boroughMarketEvidence, cellularSource } from '../src/features/entry/boroughMarketEvidence.ts';
import {
  forumBenchmarks, marketEvidenceFile, ownershipBenchmark, payingCustomers, subscriptionEconomics, subscriptionRevenue,
} from '../src/features/entry/investingBenchmarks.ts';
import { investingMarketBriefPdf } from '../src/features/entry/investingMarketBriefPdf.ts';
import { boroughGeography } from '../src/features/nyc/boroughAtlasRoute.ts';
import { bankAccessReport } from '../src/features/nyc/bankAccess.ts';
import { screeningPilotPath } from '../src/features/pilot/screeningPilotRoute.ts';
import { paidPilotRoute } from '../src/features/pilot/paidPilotGuide.ts';

const sharedSources = [bankAccessReport.url, 'https://flowworkshop.vercel.app' + marketEvidenceFile.url,
  ...[ownershipBenchmark, forumBenchmarks[0], subscriptionRevenue, payingCustomers]
  .flatMap(series => series.sources.map(source => source.url))];

for (const { id, name } of [{ id: undefined, name: 'NYC' }, ...boroughGeography]) {
  test(name + ' market brief keeps two pages and links only its own evidence and pilot', () => {
    const path = screeningPilotPath(id);
    const second = [];
    jsPDF.API.events.push(['preProcessText', function (event) {
      if (this.internal.getCurrentPageInfo().pageNumber === 2) second.push(...event.text);
    }]);
    let pdf;
    try { pdf = Buffer.from(investingMarketBriefPdf(path)).toString('latin1'); }
    finally { jsPDF.API.events.pop(); }
    assert.equal((pdf.match(/\/Type\s*\/Page\b/g) ?? []).length, 2);
    assert.ok(pdf.includes('/Subject (' + name + ' market brief'));
    const text = second.join(' ').replace(/\s+/g, ' ');
    assert.ok(text.includes(subscriptionEconomics.scope));
    assert.ok(text.includes(subscriptionRevenue.period));
    assert.match(text, /Year · USD Revenue Cost of revenue Gross loss/);
    assert.ok(text.includes('2024 $171,295 $215,071 -$43,776'));
    assert.ok(text.includes('2025 $280,818 $310,311 -$29,493'));
    assert.ok(text.includes(subscriptionEconomics.note));
    assert.match(text, /May 2026 October 2026 Over 10,400 Over 12,000/);
    assert.ok(text.includes(payingCustomers.note));
    assert.ok(text.includes(subscriptionEconomics.test));

    const local = boroughMarketEvidence.find(item => item.id === id);
    if (id) assert.ok(local, 'Missing evidence for ' + name);
    const expected = local ? [local.source.url, ...(local.filing ? [local.filing.url] : []), cellularSource.url, ...sharedSources] : sharedSources;
    const links = [...pdf.matchAll(/\/URI \(([^)]+)\)/g)].map(match => match[1]);
    assert.deepEqual(links.splice(-2), [path, paidPilotRoute(id).path].map(route => 'https://flowworkshop.vercel.app' + route));
    assert.deepEqual(links.sort(), [...expected].sort());
  });
}
