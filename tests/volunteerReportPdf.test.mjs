import assert from 'node:assert/strict';
import test from 'node:test';
import { screeningTallyReport } from '../src/features/pilot/pilotExports.ts';
import {
  countAnswer, freshTally, screeningFinding, screeningOptions, screeningPaidTest,
  screeningReportingSource, screeningScope, screeningSource,
} from '../src/features/pilot/screeningTally.ts';
import { textReportPdf } from '../src/lib/textReportPdf.ts';

for (const total of [0, 1, 3, 10]) {
  test('The tally at ' + total + ' of 10 keeps the full scale and the payment caveat before results', async () => {
    let tally = freshTally();
    for (let i = 0; i < total; i++) {
      tally = countAnswer(tally, i < 2 ? 'free' : i < 7 ? 'monthly' : 'neither', i === 0 ? 'bn' : i === 1 ? 'ar' : 'en');
    }
    const report = screeningTallyReport(tally, total ? 'queens' : undefined);
    const progress = total + ' of 10 volunteer answers counted';
    assert.equal(report.description, screeningScope);
    assert.match(report.description, /No payment was collected.*small convenience sample/);
    assert.equal(report.chart.title, progress);
    assert.equal(report.chart.scaleMax, 10);
    assert.deepEqual(report.chart.points, screeningOptions.map(({ label, id }) => ({ label, value: tally.counts[id] })));
    assert.equal(report.lines[0], screeningFinding(tally));
    assert.ok(!report.lines.includes(progress) && !report.lines.includes(screeningScope));
    assert.equal(report.lines.includes(screeningPaidTest), total === 10);
    assert.equal(report.lines.some(line => line.includes('https://halal.sh/')), total === 10);
    assert.equal(report.lines.some(line => line.includes('Ask a separate group')), total === 10);
    assert.ok(report.subtitle.includes(total ? 'Queens' : 'Borough unspecified'));
    assert.match(report.subtitle, /Exported [A-Z][a-z]{2} \d{1,2}, \d{4}/);

    const pdf = Buffer.from(await textReportPdf(report)).toString('latin1');
    for (const source of [screeningSource, screeningReportingSource]) {
      assert.ok(pdf.includes('/URI (' + source.url + ')'));
      assert.ok(report.lines.includes(source.title + ' · ' + source.url));
    }
    assert.equal(pdf.includes('field-card-queens-bn.pdf'), total >= 1);
    assert.equal(pdf.includes('field-card-queens-ar.pdf'), total >= 2);
    assert.equal(pdf.includes('investing/paid-pilots/queens'), total === 10);
  });
}
