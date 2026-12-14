import assert from 'node:assert/strict';
import test from 'node:test';
import ExcelJS from 'exceljs';
import { boroughMarketEvidence, cellularSource } from '../src/features/entry/boroughMarketEvidence.ts';
import { fundHoldings } from '../src/features/entry/fundHoldings.ts';
import { benchmarkText, investingBenchmarks, ownershipBenchmark, payingCustomers, subscriptionEconomics, subscriptionRevenue } from '../src/features/entry/investingBenchmarks.ts';
import { investingMarketBriefPdf } from '../src/features/entry/investingMarketBriefPdf.ts';
import { investingBenchmarksWorkbook } from '../src/features/entry/investingBenchmarksWorkbook.ts';
import { halalInvestingInterest, preferenceSources, productPreferences } from '../src/features/nyc/halalInvestingInterest.ts';
import { NYC_SOURCES } from '../src/features/nyc/sources.ts';
import { bankAccessReport, bankAccessSummary, bankingExperience } from '../src/features/nyc/bankAccess.ts';
import { dividendSources } from '../src/features/nyc/dividendReturns.ts';
import { nycIndexProfile, planAssetInfo, planAssetSources } from '../src/features/nyc/planAssets.ts';
import { buildSelectionWorkbook } from '../src/lib/selectionWorkbook.ts';

test('boroughs link to local plans and dated evidence, with household shares and margins in distinct units', async () => {
  const report = investingBenchmarksWorkbook();
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(await buildSelectionWorkbook(report));
  const sheet = workbook.getWorksheet('NYC boroughs');
  assert.match(sheet.getCell('A3').value, /2025 ACS.*all households.*percentage points.*demand for a paid app/);
  assert.equal(sheet.conditionalFormattings[0].ref, 'B6:B10');
  assert.equal(sheet.conditionalFormattings[0].rules[0].cfvo[1].value, 1);
  assert.deepEqual(report.sheets[0].editableColumns, [6]);
  const links = workbook.getWorksheet('Sources').getColumn(2).values;
  for (const source of [cellularSource, NYC_SOURCES.acsPrecision,
    ...boroughMarketEvidence.flatMap(item => item.filing ? [item.source, item.filing] : [item.source])]) {
    assert.ok(links.some(link => link?.text === source.title && link.hyperlink === source.url), source.title);
  }
  const householdFigures = {
    bronx: [20.1, 1.2], brooklyn: [14.1, 0.8], manhattan: [14.5, 1.0], queens: [18.7, 0.9], 'staten-island': [16.2, 2.0],
  };
  assert.deepEqual(boroughMarketEvidence.map(item => item.id).sort(), Object.keys(householdFigures).sort());
  for (const [index, item] of boroughMarketEvidence.entries()) {
    const row = sheet.getRow(index + 6);
    const [share, margin] = householdFigures[item.id];
    assert.equal(row.getCell(1).text, item.name);
    assert.equal(row.getCell(1).hyperlink, 'https://flowworkshop.vercel.app/nyc/investing/launch-plans/' + item.id);
    assert.equal(row.getCell(2).value, share / 100);
    assert.equal(row.getCell(2).numFmt, '0.0%');
    assert.equal(row.getCell(3).value, margin);
    assert.equal(row.getCell(3).numFmt, '"±"0.0" pp"');
    assert.equal(row.getCell(4).text, item.period);
    assert.equal(row.getCell(4).hyperlink, item.source.url);
    assert.equal(row.getCell(5).value, item.finding);
    assert.equal(row.getCell(6).value, item.check);
    assert.equal(row.getCell(7).value, null);
  }
});

test('New York topics retain rounded shares while US product questions use separate, sortable samples', async () => {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(await buildSelectionWorkbook(investingBenchmarksWorkbook()));
  const topics = workbook.getWorksheet('NY topics');
  const preferences = workbook.getWorksheet('Product preferences');
  for (const [sheet, range, filter, notes] of [
    [topics, 'B6:B13', 'A5:C13', 3],
    [preferences, 'E6:E19', 'A5:F19', 6],
  ]) {
    const context = sheet.getCell('A3').value;
    assert.ok(context.includes(halalInvestingInterest.period));
    assert.match(context, /July 2, 2026.*adapted.*HalalWallet.*CC BY 4\.0/i);
    assert.equal(sheet.autoFilter, filter);
    const bars = sheet.conditionalFormattings[0];
    assert.equal(bars.ref, range);
    assert.equal(bars.rules[0].type, 'dataBar');
    assert.deepEqual(bars.rules[0].cfvo.map(stop => stop.value), [0, 1]);
    for (let i = 6; i <= sheet.rowCount; i++) {
      const note = sheet.getRow(i).getCell(notes);
      assert.equal(note.value, null);
      assert.equal(note.fill.fgColor.argb, 'FFFFF1CC');
    }
  }

  assert.match(topics.getCell('A3').value, /New York State.*39 responses.*rounded.*101%.*cannot establish NYC demand/);
  assert.deepEqual(topics.getRow(5).values.slice(1), ['Topic selected', 'Published share', 'Field notes']);
  assert.deepEqual(topics.getColumn(1).values.slice(6), [
    'Vehicle financing', 'Halal investing', 'Home financing', 'Bank accounts',
    'Financial health', 'Business financing', 'Estate planning', 'Retirement',
  ]);
  const shares = topics.getColumn(2).values.slice(6);
  assert.deepEqual(shares, [.31, .23, .18, .13, .08, .05, .03, 0]);
  assert.equal(Math.round(shares.reduce((sum, share) => sum + share, 0) * 100), 101);
  for (let i = 6; i <= 13; i++) assert.equal(topics.getCell('B' + i).numFmt, '0%');

  assert.match(preferences.getCell('A3').value, /self-selected US.*not representative.*no New York breakdown.*cannot be paired/);
  assert.equal(preferences.rowCount, 19);
  const [control, screening, goals, stocks] = productPreferences;
  const responses = [
    [control.title, 'Hands-off', 21, 46], [control.title, 'Some control', 17, 46], [control.title, 'Full control', 8, 46],
    [screening.title, 'Strict AAOIFI', 24, 45], [screening.title, 'Moderate', 10, 45],
    [screening.title, 'Basic sector avoidance', 6, 45], [screening.title, 'Need guidance', 5, 45],
    [goals.title, 'Passive income', 17, 52], [goals.title, 'Long-term wealth', 13, 52],
    [goals.title, 'Retirement', 13, 52], [goals.title, 'Not sure', 6, 52], [goals.title, 'Halal stocks specifically', 3, 52],
    [stocks.title, 'Yes', 6, 8], [stocks.title, 'No', 2, 8],
  ];
  for (const [index, expected] of responses.entries()) {
    const row = preferences.getRow(6 + index);
    assert.deepEqual(row.values.slice(1, 5), expected);
    const share = row.getCell(5);
    assert.equal(share.numFmt, '0.0%');
    assert.equal(share.result, expected[2] / expected[3]);
    assert.match(share.formula, /^IFERROR\(/);
    assert.ok(share.formula.includes(`C${row.number}/D${row.number}`));
    assert.ok(share.formula.includes(`INT(C${row.number})`) && share.formula.includes(`INT(D${row.number})`));
    assert.doesNotMatch(share.formula, /\$/);
  }
  const links = workbook.getWorksheet('Sources').getColumn(2).values;
  for (const source of preferenceSources) {
    assert.ok(links.some(cell => cell?.text === source.title && cell.hyperlink === source.url), source.title);
  }
  for (const source of [halalInvestingInterest.dataset, halalInvestingInterest.table, halalInvestingInterest.license]) {
    assert.ok(links.some(cell => cell?.hyperlink === source.url), source.url);
  }
});

test('bank access uses percentage points and preserves the separately reported city total after sorting', async () => {
  const report = investingBenchmarksWorkbook();
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(await buildSelectionWorkbook(report));
  const sheet = workbook.getWorksheet('Bank access');
  assert.match(sheet.getCell('A3').text, /all households.*no breakdown by faith.*percentage points.*rounding/);
  assert.equal(sheet.autoFilter, 'A5:F10');
  assert.equal(sheet.conditionalFormattings[0].ref, 'C6:C10');
  assert.deepEqual(report.sheets.find(tab => tab.name === 'Bank access').editableColumns, [5]);
  assert.ok(workbook.getWorksheet('Sources').getColumn(2).values.some(link => link?.hyperlink === bankAccessReport.url));
  for (const [index, values] of [
    ['Bronx', 17.2, 13.5, -3.7, 72500], ['Brooklyn', 9.1, 6.6, -2.5, 68600],
    ['Manhattan', 8.1, 6.1, -2, 47700], ['Queens', 6.7, 4.9, -1.8, 42600],
    ['Staten Island', 4.8, 4.5, -0.3, 7600], ['New York City', 9.4, 7, -2.4, 238900],
  ].entries()) {
    const [area, earlier, latest, change, count] = values;
    const n = index === 5 ? 12 : index + 6;
    const row = sheet.getRow(n);
    assert.equal(row.getCell(1).text, area);
    assert.equal(row.getCell(2).value, earlier / 100);
    assert.equal(row.getCell(3).value, latest / 100);
    assert.equal(row.getCell(4).result, change);
    assert.match(row.getCell(4).numFmt, /pp/);
    assert.ok(row.getCell(4).formula.includes(`COUNT(B${n}:C${n})=2`));
    assert.ok(row.getCell(4).formula.includes(`ROUND(100*(C${n}-B${n}),1)`));
    assert.equal(row.getCell(5).value, count);
    assert.equal(row.getCell(6).value, null);
    const message = bankAccessSummary(bankAccessReport.boroughs[index]?.id);
    assert.ok(message.includes(count.toLocaleString('en-US')) && message.includes(earlier.toFixed(1) + '%'));
  }
});

test('IRS dividend shares use complete borough counts, sortable rows and a separate weighted NYC total', async () => {
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(await buildSelectionWorkbook(investingBenchmarksWorkbook()));
  const sheet = book.getWorksheet('Dividend returns');
  assert.match(sheet.getCell('A3').text, /IRS 2023.*processed in 2024.*rounds counts to tens.*joint return.*cannot identify faith.*demand for an app/i);
  assert.equal(sheet.autoFilter, 'A5:G10');
  const bars = sheet.conditionalFormattings[0];
  assert.equal(bars.ref, 'D6:D10');
  assert.deepEqual(bars.rules[0].cfvo.map(stop => stop.value), [0, 1]);
  const areas = [
    ['Bronx', 660180, 37580, 'Bronx County', 37],
    ['Brooklyn', 1259170, 234210, 'Kings County', 247],
    ['Manhattan', 862060, 346220, 'New York County', 317],
    ['Queens', 1193520, 188780, 'Queens County', 417],
    ['Staten Island', 236770, 48660, 'Richmond County', 437],
  ];
  for (const [index, [name, all, part, county, sourceRow]] of areas.entries()) {
    const n = index + 6;
    const row = sheet.getRow(n);
    assert.deepEqual(row.values.slice(1, 4), [name, all, part]);
    assert.equal(row.getCell(5).text, county);
    assert.equal(row.getCell(6).text, `C${sourceRow} and AB${sourceRow}`);
    assert.equal(row.getCell(6).hyperlink, dividendSources[0].url);
    for (const column of [2, 3]) {
      assert.equal(row.getCell(column).numFmt, '#,##0');
      assert.equal(row.getCell(column).dataValidation.type, 'whole');
    }
    assert.equal(row.getCell(7).value, null);
    assert.equal(row.getCell(7).fill.fgColor.argb, 'FFFFF1CC');
    const share = row.getCell(4);
    assert.equal(share.numFmt, '0.0%');
    assert.equal(share.result, part / all);
    assert.match(share.formula, /^IFERROR\(/);
    assert.doesNotMatch(share.formula, /\$/);
    for (const fragment of [`COUNT(B${n}:C${n})=2`, `B${n}>0`, `C${n}>=0`, `C${n}<=B${n}`,
      `INT(B${n})`, `INT(C${n})`, `C${n}/B${n}`, '"n.a."']) assert.ok(share.formula.includes(fragment), fragment);
  }
  assert.equal(sheet.getCell('A11').value, null);
  assert.equal(sheet.getCell('A12').text, 'New York City');
  for (const [column, result] of [['B', 4211700], ['C', 855450]]) {
    const total = sheet.getCell(column + '12');
    assert.equal(total.result, result);
    assert.ok(total.formula.includes('COUNT($D$6:$D$10)=5'));
    assert.ok(total.formula.includes(`SUM($${column}$6:$${column}$10)`));
    for (const [name] of areas) assert.ok(total.formula.includes(`COUNTIF($A$6:$A$10,"${name}")=1`));
  }
  assert.equal(sheet.getCell('D12').result, 855450 / 4211700);
  assert.match(sheet.getCell('D12').formula, /COUNT\(B12:C12\)=2.*B12>0.*C12\/B12/);
  assert.equal(sheet.getCell('F12').hyperlink, dividendSources[1].url);
  const links = book.getWorksheet('Sources').getColumn(2).values;
  for (const source of dividendSources) assert.ok(links.some(link => link?.text === source.title && link.hyperlink === source.url));
});

test('NYC employee plan shares use the investment denominator for each plan and date in USD thousands', async () => {
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(await buildSelectionWorkbook(investingBenchmarksWorkbook()));
  const sheet = book.getWorksheet('NYC plan assets');
  assert.equal(sheet.rowCount, 9);
  assert.equal(sheet.autoFilter, 'A5:F9');
  assert.equal(sheet.conditionalFormattings[0].ref, 'C6:C9');
  assert.equal(sheet.getCell('A2').text, planAssetInfo.title);
  for (const context of [planAssetInfo.period, planAssetInfo.scope, planAssetInfo.limit, planAssetInfo.test]) {
    assert.ok(sheet.getCell('A3').text.includes(context));
  }
  assert.match(sheet.getCell('C5').text, /Self-directed.*USD thousands/);
  assert.match(sheet.getCell('D5').text, /All plan investments.*USD thousands/);
  for (const [index, values] of [
    [2024, '457', 90779, 26637286], [2024, '401(k)', 21509, 6091842],
    [2025, '457', 117085, 29323125], [2025, '401(k)', 27866, 6957190],
  ].entries()) {
    const n = 6 + index;
    const row = sheet.getRow(n);
    assert.deepEqual(row.values.slice(1, 5), values);
    const share = row.getCell(5);
    assert.equal(share.result, values[2] / values[3]);
    assert.equal(share.numFmt, '0.000%');
    assert.match(share.formula, /^IFERROR\(.*"n\.a\."/);
    assert.doesNotMatch(share.formula, /\$|SUM|AVERAGE/);
    for (const fragment of [`A${n}=${values[0]}`, `(B${n}&"")="${values[1]}"`, `COUNT(C${n}:D${n})=2`,
      `C${n}>=0`, `D${n}>0`, `C${n}<=D${n}`, `C${n}/D${n}`]) assert.ok(share.formula.includes(fragment), fragment);
    assert.equal(row.getCell(6).value, null);
    assert.equal(row.getCell(6).fill.fgColor.argb, 'FFFFF1CC');
  }
  const sources = book.getWorksheet('Sources');
  const links = sources.getRows(6, sources.rowCount - 5)
    .filter(row => row.getCell(1).text === sheet.name).map(row => row.getCell(2).value);
  assert.equal(links.length, 2);
  assert.deepEqual(links, planAssetSources.map(({ title, url }) => ({ text: title, hyperlink: url })));
});

test('fund holdings use six issuer-specific positions and each fund’s own net assets, separate from NYC plans', async () => {
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(await buildSelectionWorkbook(investingBenchmarksWorkbook()));
  const sheet = book.getWorksheet('Fund holdings');
  assert.equal(sheet.autoFilter, 'A5:F11');
  assert.equal(sheet.rowCount, 11);
  assert.match(sheet.getCell('A3').text, /August 31, 2026.*historical snapshots.*do not describe NYC retirement plans or establish Shariah status/);
  const bars = sheet.conditionalFormattings[0];
  assert.equal(bars.ref, 'E6:E11');
  assert.deepEqual(bars.rules[0].cfvo.map(stop => stop.value), [0, 1]);
  for (const [index, [company, ticker, value, assets]] of [
    ['NVIDIA', 'SPUS', 433028840, 3135924601], ['NVIDIA', 'HLAL', 120886764, 944510034],
    ['Apple', 'SPUS', 376849667, 3135924601], ['Apple', 'HLAL', 109655765, 944510034],
    ['Microsoft', 'SPUS', 305161822, 3135924601], ['Microsoft', 'HLAL', 90213917, 944510034],
  ].entries()) {
    const n = index + 6, row = sheet.getRow(n);
    const filing = fundHoldings.sources.find(source => source.title.startsWith(ticker));
    assert.deepEqual(row.values.slice(1, 5), [company, { text: ticker, hyperlink: filing.url }, value, assets]);
    for (const column of [3, 4]) assert.equal(row.getCell(column).numFmt, '"$"#,##0');
    const share = row.getCell(5);
    assert.equal(share.numFmt, '0.00%');
    assert.equal(share.result, value / assets);
    assert.equal((share.result * 100).toFixed(2) + '%', fundHoldings.rows[Math.floor(index / 2)][ticker.toLowerCase()]);
    assert.match(share.formula, /^IFERROR\(.*"n\.a\."/);
    assert.doesNotMatch(share.formula, /\$|SUM|AVERAGE/);
    for (const fragment of [`A${n}="${company}"`, `B${n}="${ticker}"`, `COUNT(C${n}:D${n})=2`,
      `C${n}>=0`, `D${n}>0`, `C${n}<=D${n}`, `C${n}/D${n}`]) assert.ok(share.formula.includes(fragment), fragment);
    assert.equal(row.getCell(6).value, null);
    assert.equal(row.getCell(6).fill.fgColor.argb, 'FFFFF1CC');
  }
  const sources = book.getWorksheet('Sources');
  const links = sources.getRows(6, sources.rowCount - 5)
    .filter(row => row.getCell(1).text === sheet.name).map(row => row.getCell(2).value);
  assert.equal(links.length, 2);
  assert.deepEqual(links, fundHoldings.sources.map(({ title, url }) => ({ text: title, hyperlink: url })));
});

test('NYC fund profile separates three dated positions from the reported top ten and splits the portfolio once', async () => {
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(await buildSelectionWorkbook(investingBenchmarksWorkbook()));
  const sheet = book.getWorksheet('NYC fund profile');
  assert.equal(sheet.pageSetup.fitToHeight, 1);
  assert.equal(sheet.pageSetup.fitToWidth, 1);
  assert.equal(sheet.getCell('A2').text, nycIndexProfile.title);
  assert.match(sheet.getCell('A3').text, /June 30, 2026.*MSCI ACWI SRI.*573 stocks.*30\.12%.*cannot establish Shariah compliance/);
  assert.match(sheet.getCell('A12').text, /rounded NYC weights.*June 30, 2026.*SPUS and HLAL.*August 31, 2026/);
  assert.equal(sheet.autoFilter, 'A5:C8');
  assert.deepEqual(sheet.conditionalFormattings.map(rule => rule.ref).sort(), ['B14:B16', 'B6:B8']);
  for (const { rules } of sheet.conditionalFormattings) assert.deepEqual(rules[0].cfvo.map(stop => stop.value), [0, 1]);
  for (const [row, company, weight] of [[6, 'NVIDIA', 7.33], [7, 'Tesla', 4.35], [8, 'AMD', 3.72]]) {
    assert.equal(sheet.getCell('A' + row).text, company);
    assert.equal(sheet.getCell('B' + row).value, weight / 100);
    assert.equal(sheet.getCell('C' + row).value, null);
    assert.equal(sheet.getCell('C' + row).fill.fgColor.argb, 'FFFFF1CC');
  }
  assert.equal(sheet.getCell('B9').value, null);
  assert.equal(sheet.getCell('B10').value, 30.12 / 100);
  const { title, url } = nycIndexProfile.source;
  assert.equal(sheet.getCell('A10').hyperlink, url);
  assert.ok(book.getWorksheet('Sources').getColumn(2).values.some(link => link?.text === title && link.hyperlink === url));
  for (const n of [6, 7, 8, 10, 14, 15, 16]) assert.equal(sheet.getCell('B' + n).numFmt, '0.00%');
  for (const [row, share, expression] of [
    [14, .154, 'SUM($B$6:$B$8)'], [15, .1472, '$B$10-SUM($B$6:$B$8)'], [16, .6988, '1-$B$10'],
  ]) {
    const cell = sheet.getCell('B' + row);
    assert.equal(cell.result, share);
    assert.match(cell.formula, /^IFERROR\(.*"n\.a\."/);
    for (const fragment of ['COUNT($B$6:$B$8)=3', 'MIN($B$6:$B$8)>=0', 'COUNT($B$10)=1', '$B$10<=1',
      'SUM($B$6:$B$8)<=$B$10', 'ROUND(' + expression + ',4)']) assert.ok(cell.formula.includes(fragment), fragment);
    for (const item of nycIndexProfile.positions) assert.ok(cell.formula.includes(`COUNTIF($A$6:$A$8,"${item.company}")=1`));
  }
});

test('national bank experiences retain weighted survey percentages, overlapping sample sizes and methodology', async () => {
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(await buildSelectionWorkbook(investingBenchmarksWorkbook()));
  const survey = book.getWorksheet('US bank survey');
  assert.match(survey.getCell('A3').text, /2022.*weighted.*Seven adults.*both samples.*NYC/);
  assert.equal(survey.conditionalFormattings[0].ref, 'B6:B7');
  assert.deepEqual(survey.getRow(6).values.slice(1), ['Muslim adults', .27, 814]);
  assert.deepEqual(survey.getRow(7).values.slice(1), ['General public', .12, 1001]);
  assert.equal(survey.getCell('B6').numFmt, '0%');
  const text = benchmarkText().join('\n');
  assert.match(text, /Muslim adults · 27% · Sample of 814 adults/);
  assert.match(text, /General public · 12% · Sample of 1,001 adults/);
  for (const source of [...bankingExperience.sources, bankAccessReport]) {
    assert.ok(book.getWorksheet('Sources').getColumn(2).values.some(link => link?.hyperlink === source.url));
    assert.ok(text.includes(source.url));
  }
});

test('investing benchmark tabs keep event counts and company revenue separate with sourced annual changes', async () => {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(await buildSelectionWorkbook(investingBenchmarksWorkbook()));
  assert.deepEqual(workbook.worksheets.map(sheet => sheet.name),
    ['NYC boroughs', 'Bank access', 'Dividend returns', 'NYC plan assets', 'Fund holdings', 'NYC fund profile', 'US bank survey', 'NY topics', 'Product preferences', 'Household investing', 'Paying customers',
      'Delegates', 'Companies', 'Introductions', 'Subscriptions', 'Pilot expenses', 'Sources']);
  const sources = workbook.getWorksheet('Sources');
  for (const series of investingBenchmarks) {
    const sheet = workbook.getWorksheet(series.name);
    assert.ok(sheet.getCell('A3').value.includes(series.scope));
    assert.ok(sheet.getCell('A3').value.includes(series.period));
    assert.equal(sheet.getCell('B5').value, series === subscriptionRevenue ? 'Revenue (USD)' : series.unit);
    assert.equal(sheet.conditionalFormattings[0].ref, 'B6:B7');
    const [prior, current] = series.points;
    assert.equal(sheet.getCell('A6').value, Number(prior.label));
    assert.equal(sheet.getCell('B6').value, prior.value);
    assert.equal(sheet.getCell('B7').value, current.value);
    assert.equal(sheet.getCell('C6').value, null);
    assert.equal(sheet.getCell('C7').result, current.value / prior.value - 1);
    assert.match(sheet.getCell('C7').formula, /B7\/SUMIF\(\$A\$6:\$A\$7,A7-1,\$B\$6:\$B\$7\)/);
    assert.equal(sheet.getCell(series === subscriptionRevenue ? 'G7' : 'D7').value, null);
    const links = sources.getRows(6, sources.rowCount - 5)
      .filter(row => row.getCell(1).value === series.title).map(row => row.getCell(2).hyperlink);
    assert.deepEqual(links, series.sources.map(source => source.url));
  }
  assert.equal(workbook.getWorksheet('Subscriptions').getCell('B6').numFmt, '"$"#,##0');
  assert.ok(workbook.getWorksheet('Introductions').getCell('C7').result < 0);
  const ownership = workbook.getWorksheet('Household investing');
  const paid = workbook.getWorksheet('Paying customers');
  assert.deepEqual(ownership.getColumn(2).values.slice(6), [.38, .36, .34]);
  assert.equal(ownership.getCell('B6').numFmt, '0%');
  assert.equal(ownership.conditionalFormattings[0].rules[0].cfvo[1].value, 1);
  assert.deepEqual(paid.getColumn(2).values.slice(6), [10400, 12000]);
  for (const ref of ['B6', 'B7']) assert.match(paid.getCell(ref).numFmt, /Over/);
  assert.equal(paid.getCell('C7').value, null, 'Reported thresholds cannot support a growth calculation');
  for (const series of [ownershipBenchmark, payingCustomers]) {
    for (const source of series.sources) {
      assert.ok(sources.getColumn(2).values.some(cell => cell?.hyperlink === source.url));
      assert.ok(benchmarkText().join('\n').includes(source.url));
    }
  }
});

test('audited Musaffa figures stay separate from assumptions and show both years of gross losses', async () => {
  const report = investingBenchmarksWorkbook();
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(await buildSelectionWorkbook(report));
  const sheet = book.getWorksheet('Subscriptions');
  assert.deepEqual(report.sheets.find(item => item.name === sheet.name).editableColumns, [6]);
  assert.equal(sheet.autoFilter, 'A5:G7');
  assert.equal(sheet.pageSetup.fitToHeight, 1);
  assert.match(sheet.getCell('A3').text, /Company-wide.*no New York City breakdown.*Pilot expenses/);
  assert.deepEqual(sheet.getRow(5).values.slice(4, 7), ['Cost of revenue (USD)', 'Gross loss (USD)', 'Gross margin']);
  for (const [n, year, revenue, cost, gross] of [[6, 2024, 171295, 215071, -43776], [7, 2025, 280818, 310311, -29493]]) {
    const row = sheet.getRow(n);
    assert.deepEqual([1, 2, 4, 5].map(col => row.getCell(col).value), [year, revenue, cost, gross]);
    assert.equal(gross, revenue - cost);
    assert.match(row.getCell(5).numFmt, /\[Red\]/);
    const margin = row.getCell(6);
    assert.equal(margin.result, gross / revenue);
    assert.ok(margin.formula.includes(`E${n}=B${n}-D${n}`) && margin.formula.includes(`E${n}/B${n}`));
    assert.match(margin.formula, /Check filing/);
    assert.equal(row.getCell(7).fill.fgColor.argb, 'FFFFF1CC');
  }
  const urls = book.getWorksheet('Sources').getColumn(2).values.map(item => item?.hyperlink);
  assert.deepEqual(subscriptionEconomics.sources.map(item => item.url.split('#')[1]), ['page=71', 'page=77']);
  for (const { url } of subscriptionEconomics.sources) assert.ok(urls.includes(url));
});

test('monthly pilot estimates require a complete set of local inputs and survive sorting', async () => {
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(await buildSelectionWorkbook(investingBenchmarksWorkbook()));
  const sheet = book.getWorksheet('Pilot expenses');
  assert.equal(sheet.autoFilter, 'A5:C11');
  assert.equal(sheet.pageSetup.fitToHeight, 1);
  assert.match(sheet.getCell('A3').text, /whole cents.*zero.*unknowns blank/);
  assert.match(sheet.getCell('A14').text, /only your inputs.*refunds and taxes.*cannot establish profitability in NYC/);
  assert.deepEqual(sheet.getColumn(1).values.slice(6, 12), [
    'Monthly price (USD)', 'Paying subscribers', 'Payment or store fees (USD)',
    'Market data (USD)', 'Infrastructure (USD)', 'Acquisition spend (USD)',
  ]);
  const inputs = '$B$6:$B$11', labels = '$A$6:$A$11';
  const names = sheet.getColumn(1).values.slice(6, 12);
  const [price, count, ...costs] = names.map(label => `INDEX(${inputs},MATCH("${label}",${labels},0))`);
  for (let n = 6; n <= 11; n++) {
    const cell = sheet.getCell('B' + n);
    assert.equal(cell.value, n === 6 ? 5 : null);
    assert.equal(cell.fill.fgColor.argb, 'FFFFF1CC');
    if (n !== 7) assert.match(cell.numFmt, /0\.00/);
  }
  const billings = `ROUND(${price}*100,0)*${count}`;
  const expenses = `ROUND(SUM(${costs.join(',')})*100,0)`;
  for (const [row, expression] of [[16, billings], [17, expenses], [18, billings + '-' + expenses]]) {
    const cell = sheet.getCell('B' + row);
    assert.equal(cell.result, 'Unknown');
    assert.match(cell.numFmt, /0\.00;\[Red\]/);
    assert.doesNotMatch(cell.formula, /!|Subscriptions/);
    assert.match(cell.formula, /^IFERROR\(.*"Check inputs"/);
    for (const name of names) assert.ok(cell.formula.includes(`COUNTIF(${labels},"${name}")<>1`));
    for (const term of [`COUNT(${inputs})<>COUNTA(${inputs})`, `MIN(${inputs})<0`, `MAX(${inputs})>1000000000`,
      `INT(${count})<>${count}`, `ROUND(${inputs},2)<>${inputs}`, `${billings}>999999999999999`,
      `COUNTBLANK(${inputs}),"Unknown",(${expression})/100`]) assert.ok(cell.formula.includes(term), term);
  }
});

test('the two-page investing brief keeps the selected borough pilot and primary source links', () => {
  const pdf = Buffer.from(investingMarketBriefPdf('/nyc/investing/pilot/queens')).toString('latin1');
  assert.equal((pdf.match(/\/Type\s*\/Page\b/g) ?? []).length, 2);
  assert.ok(pdf.includes('https://flowworkshop.vercel.app/nyc/investing/pilot/queens'));
  for (const series of [...investingBenchmarks, ownershipBenchmark, payingCustomers]) {
    for (const link of series.sources) assert.ok(pdf.includes(link.url), link.url);
  }
});
