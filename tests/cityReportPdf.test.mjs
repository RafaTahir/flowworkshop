import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildCityReportPdf } from '../src/features/cities/cityReportPdf.ts';
import { cityReportPdfFilename, cityReportPdfPath, cityReportSections } from '../src/features/cities/cityReportSections.ts';
import { marketSignals } from '../src/features/cities/marketSignals/index.ts';
import { screeningBenchmark } from '../src/features/cities/marketSignals/newYorkInvesting.ts';

test('the city report uses a stable native URL and seven independently selectable sections', async () => {
  assert.deepEqual(cityReportSections.map(section => section.id), [
    'demand', 'spending', 'competition', 'opportunity', 'atlas', 'evidence', 'plan',
  ]);
  assert.equal(cityReportPdfPath('london'), '/cities/london/guide.pdf');
  assert.equal(cityReportPdfFilename('london'), 'flow-london-market-guide.pdf');
  await assert.rejects(() => buildCityReportPdf('london', []), /report section/);
});

test('a selected city PDF embeds its font and only the relevant clickable sources', async () => {
  const bytes = Buffer.from(await buildCityReportPdf('london', ['spending']));
  const structure = bytes.toString('latin1');
  assert.ok(structure.startsWith('%PDF-'));
  assert.ok(structure.includes('/FontFile2'));
  assert.ok(structure.includes('/URI (' + marketSignals.london.spending.sources[0].url + ')'));
  assert.ok(!structure.includes(marketSignals.london.demand.sources[0].url));
});

test('New York competition PDF includes the advertised investing subscription sources', async () => {
  const selected = Buffer.from(await buildCityReportPdf('new-york', ['competition'])).toString('latin1');
  const unrelated = Buffer.from(await buildCityReportPdf('new-york', ['demand'])).toString('latin1');
  for (const { url } of screeningBenchmark.sources) {
    assert.ok(selected.includes('/URI (' + url + ')'));
    assert.ok(!unrelated.includes(url));
  }
});
