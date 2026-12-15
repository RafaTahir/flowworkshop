// Run against a preview containing the generated /cities/:id/guide.pdf files.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import ExcelJS from 'exceljs';
import { cityReportPdfFilename, cityReportPdfPath, cityReportSections } from '../src/features/cities/cityReportSections.ts';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.FLOW_PLAYWRIGHT || 'playwright');
const base = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const browser = await chromium.launch({ headless: true, channel: process.env.FLOW_BROWSER_CHANNEL });
const city = 'sydney';
const url = base + '/cities/' + city;
const fullName = cityReportPdfFilename(city);
const timeout = Number(process.env.FLOW_BROWSER_TIMEOUT || 30_000);

async function fileFrom(page, action, filename) {
  const [file] = await Promise.all([page.waitForEvent('download'), action()]);
  assert.equal(file.suggestedFilename(), filename);
  assert.equal(await file.failure(), null);
  return readFile(await file.path());
}

function checkPdf(bytes) {
  assert.match(bytes.subarray(0, 8).toString(), /^%PDF-/);
  assert.match(bytes.subarray(-100).toString(), /%%EOF/);
  return (bytes.toString('latin1').match(/\/Type\s*\/Page\b/g) || []).length;
}

try {
  const native = await browser.newContext({ javaScriptEnabled: false, acceptDownloads: true, viewport: { width: 320, height: 844 }, isMobile: true, hasTouch: true });
  native.setDefaultTimeout(timeout);
  const phone = await native.newPage();
  await phone.goto(url, { waitUntil: 'domcontentloaded' });
  const direct = phone.getByRole('link', { name: 'Download PDF', exact: true });
  assert.equal(await direct.getAttribute('href'), cityReportPdfPath(city));
  assert.equal(await phone.getByRole('button', { name: 'Customize PDF or Excel' }).count(), 0);
  const full = await fileFrom(phone, () => direct.tap(), fullName);
  const pages = checkPdf(full);
  assert.ok(pages > 1);
  await native.close();

  const touch = await browser.newContext({ viewport: { width: 320, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce', acceptDownloads: true });
  touch.setDefaultTimeout(timeout);
  const page = await touch.newPage();
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  const open = page.getByRole('button', { name: 'Customize PDF or Excel' });
  await open.tap();
  const dialog = page.getByRole('dialog', { name: 'Customize PDF or Excel' });
  const tiles = dialog.getByRole('group', { name: 'Report sections' });
  const pdf = dialog.getByRole('button', { name: 'Download PDF' });
  const xlsx = dialog.getByRole('button', { name: 'Download Excel' });
  assert.equal(await tiles.getByRole('button', { pressed: true }).count(), cityReportSections.length);
  assert.ok(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().width <= innerWidth));
  await dialog.getByRole('button', { name: 'Clear', exact: true }).tap();
  assert.ok(await pdf.isDisabled() && await xlsx.isDisabled());
  await tiles.getByRole('button', { name: '90-day plan' }).tap();
  assert.ok(await pdf.isEnabled() && await xlsx.isEnabled());
  const planOnly = new ExcelJS.Workbook();
  const xlsxName = 'flow-sydney-market-data.xlsx';
  const planBytes = await fileFrom(page, () => xlsx.tap(), 'flow-sydney-90-day-plan.xlsx');
  await planOnly.xlsx.load(planBytes);
  assert.deepEqual(planOnly.worksheets.map(sheet => sheet.name), ['90-day plan', 'Sources']);
  assert.equal(planOnly.getWorksheet('90-day plan').getCell('F6').dataValidation.type, 'list');
  const saveExcel = dialog.getByRole('link', { name: 'Save selected Excel file again' });
  assert.deepEqual(await fileFrom(page, () => saveExcel.tap(), 'flow-sydney-90-day-plan.xlsx'), planBytes);
  await tiles.getByRole('button', { name: 'Spending' }).tap();
  assert.equal(await saveExcel.count(), 0);
  const partName = 'flow-sydney-spending-90-day-plan.pdf';
  const partial = await fileFrom(page, () => pdf.tap(), partName);
  const selectedPages = checkPdf(partial);
  assert.ok(selectedPages > 0 && selectedPages < pages);
  const directSave = dialog.getByRole('link', { name: 'Save selected PDF again' });
  assert.deepEqual(await fileFrom(page, () => directSave.tap(), partName), partial);
  const data = await fileFrom(page, () => xlsx.tap(), 'flow-sydney-spending-90-day-plan.xlsx');
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(data);
  assert.deepEqual(workbook.worksheets.map(sheet => sheet.name), ['Spending', 'Household budget', '90-day plan', 'Sources']);
  await dialog.getByRole('button', { name: 'Clear', exact: true }).tap();
  await tiles.getByRole('button', { name: 'City atlas' }).tap();
  const atlas = new ExcelJS.Workbook();
  await atlas.xlsx.load(await fileFrom(page, () => xlsx.tap(), 'flow-sydney-atlas.xlsx'));
  assert.deepEqual(atlas.worksheets.map(sheet => sheet.name), ['Population', 'Density', 'Climate', 'Sources']);
  assert.equal(atlas.getWorksheet('Population').getCell('C10').value, 'Estimate');
  assert.equal(atlas.getWorksheet('Population').getCell('C11').value, 'Projection');
  for (const name of ['Demand', 'Spending', 'Competition']) await tiles.getByRole('button', {name, exact:true}).tap();
  const charts = new ExcelJS.Workbook();
  await charts.xlsx.load(await fileFrom(page, () => xlsx.tap(), 'flow-sydney-demand-spending-competition-atlas.xlsx'));
  assert.deepEqual(charts.worksheets.map(sheet => sheet.name), ['Demand', 'Spending', 'Household budget', 'Benchmark', 'Family breakfast', 'Competitors', 'Population', 'Density', 'Climate', 'Sources']);
  await dialog.getByRole('button', { name: 'Select all' }).tap();
  const fullBook = new ExcelJS.Workbook();
  await fullBook.xlsx.load(await fileFrom(page, () => xlsx.tap(), xlsxName));
  for (const name of ['Opportunity', 'Local evidence', 'Industries', '90-day plan']) assert.ok(fullBook.getWorksheet(name));
  assert.ok(fullBook.getWorksheet('Opportunity').getCell('E6').formula.includes('D6/C6'));
  assert.equal(fullBook.getWorksheet('Opportunity').getCell('F5').text, 'Occupied nights');
  assert.match(fullBook.getWorksheet('Opportunity').getCell('E14').formula, /D14\/C14/);
  assert.equal(await directSave.count(), 0);
  assert.deepEqual(await fileFrom(page, () => pdf.tap(), fullName), full);
  await dialog.getByRole('button', { name: 'Close download options' }).tap();
  assert.ok(await open.evaluate(el => document.activeElement === el));
  const budgets = page.getByRole('button', { name: 'Export spending & budgets', exact: true });
  await budgets.tap();
  assert.deepEqual(await tiles.getByRole('button', { pressed: true }).allInnerTexts(), ['Spending']);
  await dialog.getByRole('button', { name: 'Close download options' }).tap();
  await page.waitForFunction(el => document.activeElement === el, await budgets.elementHandle());
  const shortcuts = ['demand', 'spending', 'competition', 'opportunity', 'city atlas', 'local evidence', '90-day plan'];
  for (const section of shortcuts) {
    const button = page.getByRole('button', { name: 'Export ' + section, exact: true });
    await button.tap();
    const checked = tiles.getByRole('button', { pressed: true });
    assert.equal(await checked.count(), 1);
    assert.equal((await checked.innerText()).toLowerCase(), section);
    assert.ok(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth));
    if (section === 'spending') {
      const singleBook = new ExcelJS.Workbook();
      await singleBook.xlsx.load(await fileFrom(page, () => xlsx.tap(), 'flow-sydney-spending.xlsx'));
      assert.deepEqual(singleBook.worksheets.map(s => s.name), ['Spending', 'Household budget', 'Sources']);
    }
    await dialog.getByRole('button', { name: 'Close download options' }).tap();
    await page.waitForFunction(el => document.activeElement === el, await button.elementHandle());
    assert.ok(await button.evaluate(el => document.activeElement === el));
  }
  await open.tap();
  assert.equal(await tiles.getByRole('button', { pressed: true }).count(), cityReportSections.length);
  await dialog.getByRole('button', { name: 'Close download options' }).tap();
  await touch.close();

  const desktop = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
  desktop.setDefaultTimeout(timeout);
  const keyboard = await desktop.newPage();
  await keyboard.goto(base + '/cities/new-york', { waitUntil: 'domcontentloaded' });
  const trigger = keyboard.getByRole('button', { name: 'Customize PDF or Excel' });
  await trigger.focus();
  await keyboard.keyboard.press('Enter');
  const keyboardDialog = keyboard.getByRole('dialog');
  const fees = keyboardDialog.getByRole('link', { name: 'Compare Shariah investing fees in Excel' });
  assert.equal(await fees.getAttribute('href'), '/nyc/investing#fi-costs');
  const guide = keyboardDialog.getByRole('link', { name: 'Halal investing guide (PDF)' });
  const research = await fileFrom(keyboard, () => guide.click(), 'flow-nyc-halal-investing-research.pdf');
  assert.ok(checkPdf(research) > 1);
  for (let index = 0; index < 14; index++) {
    await keyboard.keyboard.press('Tab');
    // Chromium may transiently cycle focus to its own chrome between the last and first controls.
    assert.ok(await keyboard.evaluate(() => document.activeElement === document.body || !!document.activeElement?.closest('dialog')));
  }
  const demand = keyboardDialog.getByRole('button', { name: 'Demand', exact: true });
  await demand.focus();
  await keyboard.keyboard.press('Space');
  assert.equal(await demand.getAttribute('aria-pressed'), 'false');
  await keyboard.keyboard.press('Escape');
  assert.ok(await trigger.evaluate(el => document.activeElement === el));
  await keyboard.locator('.mb-specialty summary').click();
  const chart = keyboard.locator('.mb-screening-files');
  const prices = await fileFrom(keyboard, () => chart.getByRole('link', { name: 'Monthly prices (PDF)' }).click(), 'flow-nyc-monthly-screening-prices.pdf');
  assert.equal(checkPdf(prices), 1);
  const calculator = new ExcelJS.Workbook();
  await calculator.xlsx.load(await fileFrom(keyboard, () => chart.getByRole('link', { name: 'Test a price (Excel)' }).click(), 'flow-nyc-monthly-screening-prices.xlsx'));
  assert.deepEqual(calculator.worksheets.map(s => s.name), ['Investing subscriptions', 'Screening prices', 'Sources']);
  assert.equal(calculator.getWorksheet('Screening prices').getCell('A6').value, 5);
  assert.equal(calculator.worksheets[0].getCell('E13').result, 180);
  const specialty = keyboard.getByRole('button', { name: 'Export screening and competition' });
  await specialty.focus();
  await keyboard.keyboard.press('Enter');
  await keyboardDialog.getByText(/Local competitors and Shariah screening subscriptions/).waitFor();
  assert.equal(await keyboardDialog.getByRole('button', { pressed: true }).innerText(), 'Competition');
  const competition = new ExcelJS.Workbook();
  await competition.xlsx.load(await fileFrom(keyboard, () => keyboardDialog.getByRole('button', { name: 'Download Excel' }).click(), 'flow-new-york-competition.xlsx'));
  assert.deepEqual(competition.worksheets.map(s => s.name), ['Benchmark', 'Investing subscriptions', 'Screening prices', 'Competitors', 'Sources']);
  assert.equal(competition.getWorksheet('Screening prices').getCell('G7').result, -40.01);
  const investing = competition.getWorksheet('Investing subscriptions');
  assert.equal(investing.getCell('A8').text, 'halal.sh Plus');
  assert.equal(investing.getCell('B8').value, 7);
  assert.equal(investing.getCell('D9').result, 119.88);
  assert.equal(investing.getCell('E6').result, -0.12);
  assert.deepEqual(investing.getColumn('B').values.slice(9), [9.99, 14.99, 14.99, 18, 20]);
  assert.equal(investing.getCell('E13').result, 180);
  assert.ok(competition.getWorksheet('Sources').getColumn('B').values.some(value => value?.hyperlink === 'https://halal.sh/plans'));
  await keyboard.keyboard.press('Escape');
  assert.ok(await specialty.evaluate(el => document.activeElement === el));
  await desktop.close();
  console.log(`City report exports passed at 320px and 1280px; full ${pages} pages, selected ${selectedPages} pages, selected workbook and sources verified.`);
} finally {
  await browser.close();
}
