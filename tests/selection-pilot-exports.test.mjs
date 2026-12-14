import assert from 'node:assert/strict';
import test from 'node:test';
import { read as readWorkbook } from 'xlsx';
import { buildBoroughInvestingPlan } from '../src/features/entry/boroughInvestingPlan.ts';
import { downloadPlanPdf } from '../src/features/entry/actionPlanPdf.ts';
import { downloadPaidPilotPdf, downloadPrivatePilotPdf, downloadScreeningPdf } from '../src/features/pilot/pilotExports.ts';
import { downloadPaidPilotWorkbook, downloadPrivatePilotWorkbook, downloadScreeningWorkbook } from '../src/features/pilot/pilotWorkbooks.ts';
import { blankPilot } from '../src/features/pilot/pilotMath.ts';
import { countAnswer, freshTally, screeningSource } from '../src/features/pilot/screeningTally.ts';

const syntheticTally = countAnswer(countAnswer(freshTally(), 'free', 'bn'), 'monthly', 'ar');
const syntheticCohorts = {
  A: { price: 5, qualified: 40, paid: 8, spend: 100, eligible: 5, renewed: 4 },
  B: { qualified: 0 },
};
const privatePilots = [
  { ...blankPilot(), ...syntheticCohorts.A, conversionTarget: 12, costTarget: 20, renewalTarget: 75 },
  blankPilot(),
];

function captureDownloads(t) {
  const blobs = new Map();
  const sent = [];
  const savedGlobals = { document: globalThis.document, window: globalThis.window };
  t.after(() => {
    for (const [name, original] of Object.entries(savedGlobals)) {
      if (original === undefined) delete globalThis[name];
      else globalThis[name] = original;
    }
  });
  t.mock.method(URL, 'createObjectURL', blob => {
    const url = 'blob:test/' + blobs.size;
    blobs.set(url, blob);
    return url;
  });
  globalThis.window = { setTimeout() {} };
  globalThis.document = {
    body: { appendChild() {}, append() {} },
    createElement(tagName) {
      assert.equal(tagName, 'a');
      return { click() { sent.push([this.download, blobs.get(this.href)]); }, remove() {} };
    },
  };
  return async (name, type, download) => {
    await download();
    const [filename, blob] = sent.shift() ?? [];
    assert.equal(filename, name);
    assert.equal(blob?.type, type);
    return Buffer.from(await blob.arrayBuffer());
  };
}

test('selection-specific PDF downloads contain pages and clickable public source links', async t => {
  const capture = captureDownloads(t);
  const fixtures = [
    ['queens.pdf', () => downloadPlanPdf('queens.txt', buildBoroughInvestingPlan('queens'), ['customers'], 'Queens halal investing launch plan')],
    ['tally.pdf', () => downloadScreeningPdf('tally.txt', syntheticTally, 'queens')],
    ['cohorts.pdf', () => downloadPaidPilotPdf('cohorts.txt', syntheticCohorts, 'queens')],
    ['private.pdf', () => downloadPrivatePilotPdf('private.txt', privatePilots)],
  ];
  let tallyPdf;
  for (const [filename, save] of fixtures) {
    const bytes = await capture(filename, 'application/pdf', save);
    const content = bytes.toString('latin1');
    assert.ok(content.startsWith('%PDF-'), filename);
    assert.match(content, /\/Type \/Page\b/, filename);
    if (filename === 'tally.pdf') tallyPdf = content;
  }
  assert.ok(tallyPdf.includes(screeningSource.url));
  assert.match(tallyPdf, /field-card-queens-bn\.pdf/);
  assert.match(tallyPdf, /field-card-queens-ar\.pdf/);
});

test('editable pilot workbooks retain actual counts, zero, missing values and live formulas', async t => {
  const download = captureDownloads(t);
  const capture = async (filename, save) => {
    const bytes = await download(filename, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', save);
    return readWorkbook(bytes, { type: 'buffer', cellNF: true });
  };

  const tally = await capture('tally.xlsx', () => downloadScreeningWorkbook('tally.txt', syntheticTally, 'queens'));
  assert.deepEqual(tally.SheetNames, ['Volunteer tally']);
  const answers = tally.Sheets['Volunteer tally'];
  assert.equal(answers.B6.v, 1);
  assert.equal(answers.B8.v, 0);
  assert.equal(answers.C6.v, 0.5);
  assert.equal(answers.C6.z, '0.0%');
  assert.equal(answers['!autofilter'].ref, 'A5:C8');
  assert.equal(answers.B9, undefined, 'Leave space so desktop Excel keeps the total out of the filter');
  assert.ok(answers.B10.f.includes('SUM($B$6:$B$8)'));
  assert.ok(answers.B10.f.includes('Check counts'));
  assert.ok(answers.A3.v.includes('No payments were collected'));
  assert.equal(answers.B10.v, 2);

  const comparison = await capture('cohorts.xlsx', () => downloadPaidPilotWorkbook('cohorts.txt', syntheticCohorts, 'queens'));
  const cells = comparison.Sheets['Cohort inputs'];
  assert.equal(cells.B7.v, 40);
  assert.equal(cells.C7.v, 0);
  assert.equal(cells.C8, undefined);
  const rates = comparison.Sheets['Calculated measures'];
  assert.equal(rates.B6.v, 0.2);
  assert.equal(rates.B6.z, '0.0%');
  assert.equal(rates.B7.v, 12.5);
  assert.equal(rates.B7.z, '"$"#,##0.00');
  assert.equal(rates.B8.v, 0.8);
  assert.equal(rates.C6.v, 'Undefined');
  assert.equal(rates.C7.v, 'Unknown');
  assert.deepEqual([rates.B9.v, rates.B10.v, rates.B11.v], [40, 20, -40]);
  assert.deepEqual([rates.C9.v, rates.C10.v, rates.C11.v], ['Unknown', 'Unknown', 'Unknown']);
  for (const row of [9, 10, 11]) assert.equal(rates['B' + row].z, rates.B7.z);

  const privateBook = await capture('private.xlsx', () => downloadPrivatePilotWorkbook('private.txt', privatePilots));
  const pilot = privateBook.Sheets['Calculated measures'];
  assert.equal(pilot.B6.v, 0.2);
  assert.equal(pilot.C6.v, 'Unknown');
  assert.deepEqual([pilot.B9.v, pilot.B10.v, pilot.B11.v], [0.12, 20, 0.75]);
  assert.equal(pilot.C9.v, 'Unknown');
  assert.equal(privateBook.Sheets['Cohort inputs'].B7.v, 0.12);
  assert.equal(privateBook.Sheets['Cohort inputs'].B7.z, '0.0%');

  for (const [file, end, metrics] of [[comparison, 13, 6], [privateBook, 17, 6]]) {
    const inputs = file.Sheets['Cohort inputs'];
    const results = file.Sheets['Calculated measures'];
    assert.equal(inputs['!autofilter'].ref, 'A5:C' + end);
    for (const column of ['B', 'C']) {
      const check = inputs[column + (end + 2)];
      assert.equal(check.v, 'OK');
      assert.ok(check.f.includes('COUNTIF(') && check.f.includes('MOD('));
      assert.ok(check.f.includes('Check inputs') && check.f.length < 8192);
      for (let row = 6; row < 6 + metrics; row++) {
        const formula = results[column + row].f;
        assert.ok(formula.includes("'Cohort inputs'!$" + column + '$' + (end + 2) + '="OK"'));
        assert.ok(formula.includes("'Cohort inputs'!$" + column + '$6:$' + column + '$' + end + ',MATCH('));
        assert.ok(formula.includes("'Cohort inputs'!$A$6:$A$" + end + ',0)'));
        assert.doesNotMatch(formula, /TEXT\(|'Cohort inputs'![BC]\d/);
      }
    }
    assert.match(results.B6.f, /MATCH\("First-month paying subscribers"/);
    assert.match(results.B7.f, /MATCH\("Acquisition spend for this cohort \(USD\)"/);
    assert.match(results.B8.f, /MATCH\("Successful second-month payments"/);
  }
});

test('private workbook guards skipped stages in cached results and sortable formulas', async t => {
  const download = captureDownloads(t);
  const trial = { ...blankPilot(), qualified: 1, eligible: 5, renewed: 5, renewalTarget: 75 };
  const bytes = await download('private.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    () => downloadPrivatePilotWorkbook('private.txt', [trial, { ...trial, qualified: 5 }]));
  const { Sheets } = readWorkbook(bytes, { type: 'buffer' });
  const inputs = Sheets['Cohort inputs'], results = Sheets['Calculated measures'];
  assert.equal(inputs.B11, undefined);
  assert.equal(inputs.B19.v, 'Check inputs');
  assert.equal(inputs.C19.v, 'OK');
  for (let row = 6; row <= 11; row++) assert.equal(results['B' + row].v, 'Check inputs');
  assert.deepEqual([results.C6.v, results.C7.v, results.C8.v, results.C11.v], ['Unknown', 'Unknown', 1, 0.75]);
  for (const column of ['B', 'C']) {
    const ref = row => `INDEX($${column}$6:$${column}$17,MATCH("${inputs['A' + row].v}",$A$6:$A$17,0))`;
    for (const [later, earlier] of [[13, 10], [14, 10], [14, 11]]) {
      const a = ref(later), b = ref(earlier);
      assert.ok(inputs[column + 19].f.includes(`AND(COUNT(${a},${b})=2,${a}>${b})`));
    }
  }
});
