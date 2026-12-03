import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatScreeningExample, getScreeningExample, screeningExampleDownloadPath, screeningExampleOptions, screeningExampleViews,
} from '../src/features/entry/screeningExample.ts';

test('each view has a distinct labeled text download', () => {
  assert.deepEqual(screeningExampleViews.map(view => screeningExampleOptions[view].label), ['Screening explanation', 'Change alert']);
  assert.deepEqual(screeningExampleViews.map(view => screeningExampleOptions[view].downloadLabel), ['Download sample report', 'Download sample alert']);
  assert.deepEqual(screeningExampleViews.map(screeningExampleDownloadPath), [
    '/nyc/investing/examples/flow-sample-screening-report.txt',
    '/nyc/investing/examples/flow-sample-change-alert.txt',
  ]);
});

test('the report compares the same fictional debt with two denominators', () => {
  const report = getScreeningExample('report');
  assert.equal(report.heading, 'Example screening report');
  assert.equal(report.company, 'Example Company');
  assert.equal(report.status, 'Pending human review');
  assert.equal(report.period, 'Fictional reporting date · June 30, 2026');
  assert.equal(report.delivery, null);
  assert.deepEqual(report.measures, [
    { label: 'Debt as a share of total assets', value: '20%', detail: '$24 million ÷ $120 million in total assets' },
    { label: 'Debt as a share of market value', value: '15%', detail: '$24 million ÷ $160 million in stock market value' },
  ]);
  assert.match(report.summary, /market value is a fictional snapshot/);
  assert.match(report.scope, /one financial measure.*business activity.*chosen rulebook/);
});

test('the alert compares periods using the same assets measure and keeps delivery disabled', () => {
  const alert = getScreeningExample('alert');
  assert.equal(alert.heading, 'Example change alert');
  assert.equal(alert.company, 'Example Company');
  assert.equal(alert.status, 'Pending human review');
  assert.equal(alert.period, 'Fictional reporting dates · March 31, 2026 to June 30, 2026');
  assert.match(alert.summary, /\$18 million to \$24 million.*\$120 million at both reporting dates/);
  assert.deepEqual(alert.measures, [
    { label: 'Debt as a share of total assets', value: '15% → 20%', detail: '$18 million ÷ $120 million, then $24 million ÷ $120 million' },
    { label: 'Change since earlier report', value: '+5 percentage points', detail: '20% minus 15%' },
  ]);
  assert.match(alert.delivery, /Notification delivery is disabled/);
});

test('both text exports preserve the model and identify source links as background', () => {
  for (const view of screeningExampleViews) {
    const model = getScreeningExample(view);
    const output = formatScreeningExample(view);
    assert.ok(output.includes('Example Company · Proposed $5 monthly plan'));
    for (const content of [model.heading, model.company, model.status, model.period, model.summary, model.scope]) {
      assert.ok(output.includes(content));
    }
    assert.equal(output.match(/Fictional reporting dates?/g)?.length, 1);
    assert.equal(output.match(/A stock can pass a Shariah screen and still lose value\./g)?.length, 1);
    if (view === 'report') assert.doesNotMatch(output, /March 31, 2026/);
    for (const { label, value, detail } of model.measures) {
      assert.ok(output.includes(`${label} · ${value} · ${detail}`));
    }
    if (model.delivery) assert.ok(output.includes(model.delivery));
    assert.match(model.sourceNote, /Flow created the company, dates, and figures/);
    assert.deepEqual(model.sources.map(({ url }) => url), [
      'https://www.sec.gov/about/reports-publications/beginners-guide-financial-statements',
      'https://www.investor.gov/introduction-investing/investing-basics/glossary/market-capitalization',
      'https://www.msci.com/indexes/group/islamic-indexes',
    ]);
    const [example, references] = output.split(model.sourceNote);
    assert.doesNotMatch(example, /\bMSCI\b|\bapproved\b|\bticker\b|\bthreshold\b/i);
    for (const { title, detail, url } of model.sources) assert.ok(references.includes(`${title} · ${detail}\n${url}`));
  }
});
