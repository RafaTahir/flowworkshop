import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatScreeningExample, getScreeningExample, screeningExampleDownloadPath, screeningExampleOptions, screeningExampleSources, screeningExampleViews,
  screeningCharts, screeningExamplePdfPath, screeningRuleChangeLink,
} from '../src/features/entry/screeningExample.ts';

test('each chart uses the example calculations and has a matching printable file', () => {
  const expected = { report: [20, 15], alert: [15, 20], 'rule-change': [32.5, 33, 30, 32] };
  for (const view of screeningExampleViews) {
    assert.equal(screeningExamplePdfPath(view), screeningExampleDownloadPath(view).replace(/\.txt$/, '.pdf'));
    const chart = screeningCharts[view];
    assert.deepEqual(chart.points.map(point => point.value), expected[view]);
    assert.ok(chart.points.every(point => point.value > 0 && point.value <= chart.scaleMax));
    assert.ok(chart.unit.includes('percentage'));
  }
});

test('each view has a distinct labeled text download', () => {
  assert.deepEqual(screeningExampleViews.map(view => screeningExampleOptions[view].label), ['Screening explanation', 'Change alert', 'Rule change']);
  assert.deepEqual(screeningExampleViews.map(view => screeningExampleOptions[view].downloadLabel), ['Download sample report', 'Download sample alert', 'Download rule change example']);
  assert.deepEqual(screeningExampleViews.map(screeningExampleDownloadPath), [
    '/nyc/investing/examples/flow-sample-screening-report.txt',
    '/nyc/investing/examples/flow-sample-change-alert.txt',
    '/nyc/investing/examples/flow-sample-rule-change.txt',
  ]);
  assert.deepEqual(screeningRuleChangeLink, { title: 'See a screening rule change', url: '/nyc/investing#fi-example-rule-change' });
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

test('the original two text exports preserve the model and identify source links as background', () => {
  for (const view of ['report', 'alert']) {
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

test('the rule change applies a dated threshold and buffer to the same fictional leverage inputs', () => {
  const model = getScreeningExample('rule-change');
  const [leverage, previous, updated] = model.measures;
  assert.equal(model.heading, 'When the screening rule changes');
  assert.equal(model.period, 'Published rule change · Effective after market close September 18, 2026');
  assert.equal(model.status, 'Pending human review');
  assert.match(model.summary, /same fictional inputs.*compliant at the prior review.*subject to the accounting screens/);
  assert.equal(leverage.value, '32.5%');
  assert.equal(leverage.detail, '$6.5 billion ÷ $20 billion in 36-month average market value of equity');
  assert.equal(previous.value, 'Below 33%');
  assert.match(previous.detail, /clears the previous leverage test/);
  assert.equal(updated.value, 'Below 30%');
  assert.match(updated.detail, /fails the updated leverage test.*32% upper buffer for a previously compliant stock/);
  assert.match(model.scope, /one leverage test.*business activity.*cash ratio.*eligibility/);
  assert.match(model.sourceNote, /rule and its effective date are published.*company, prior review result, and financial inputs are fictional/);
  assert.deepEqual(model.sources.map(({ url }) => url), [
    'https://www.spglobal.com/spdji/en/documents/indexnews/announcements/20260820-1484595/1484595_sp-shariah-indices-update-20260820.pdf#page=2',
    'https://www.spglobal.com/spdji/en/documents/methodologies/methodology-sp-shariah-indices.pdf#page=8',
    'https://www.spglobal.com/spdji/en/documents/methodologies/methodology-sp-shariah-indices.pdf#page=33',
  ]);
  assert.match(model.sources[0].detail, /rebalance before market open on September 21, 2026/);
  assert.match(model.sources[0].detail, /July 2026 comparison of 21,299 stocks across the affected indexes, 11,661 met the previous criteria and 9,809 met the updated criteria after the leverage and cash changes/);
  const text = formatScreeningExample('rule-change');
  for (const value of [model.heading, model.summary, model.period, model.scope, model.sourceNote]) assert.ok(text.includes(value));
  for (const { label, value, detail } of model.measures) assert.ok(text.includes(`${label} · ${value} · ${detail}`));
  for (const { title, detail, url } of model.sources) assert.ok(text.includes(`${title} · ${detail}\n${url}`));
  const referencesByView = screeningExampleViews.flatMap(view => getScreeningExample(view).sources);
  assert.deepEqual(screeningExampleSources, [...new Set(referencesByView)]);
});
