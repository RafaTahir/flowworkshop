/** Check real research kit downloads in Chromium. Use pdftotext or FLOW_PDF_PYTHON with pypdf. */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import ExcelJS from 'exceljs';
import { unzipSync } from 'fflate';
import { boroughInvestingPlanPath, boroughInvestingPlansPath } from '../src/features/entry/boroughInvestingRoute.ts';
import { paidPilotRoute } from '../src/features/pilot/paidPilotGuide.ts';
import { screeningPilotPath } from '../src/features/pilot/screeningPilotRoute.ts';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const guide = '/nyc/investing';
const selected = origin + guide + '?filter=screening&balance=25000';
const citywide = 'flow-nyc-citywide-investing-kit.zip';
const research = '04 Competitors and launch checks.pdf';
const costs = '07 Annual costs.xlsx';
const comparison = '10 Screening comparison.pdf';
const boroughs = ['Bronx', 'Brooklyn', 'Manhattan', 'Queens', 'Staten Island'];
const screening = [
  ['Proposed $5 screening plan', 60, null], ['Zoya Pro', 59.99, 119.99],
  ['Musaffa Premium', 200, 240], ['Penny Pro', 19.99, 29.99], ['halal.sh Plus', 70, 84],
];

function pdfText(bytes) {
  const extract = 'import io,sys; from pypdf import PdfReader; ' +
    'sys.stdout.buffer.write(" ".join(p.extract_text() for p in PdfReader(io.BytesIO(sys.stdin.buffer.read())).pages).encode("utf-8"))';
  const result = process.env.FLOW_PDF_PYTHON
    ? spawnSync(process.env.FLOW_PDF_PYTHON, ['-c', extract], { input: bytes })
    : spawnSync('pdftotext', ['-raw', '-', '-'], { input: bytes });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr.toString());
  return result.stdout.toString().replace(/\s+/g, ' ');
}

export function checkKitIndex(kit, { borough, custom, shares = 100 }) {
  const bytes = kit['00 Your research kit.pdf'];
  assert.ok(bytes, 'Missing kit index');
  const pdf = Buffer.from(bytes).toString('latin1');
  assert.equal((pdf.match(/\/Type\s*\/Page\b/g) ?? []).length, 1);
  const links = new Set([...pdf.matchAll(/\/URI \(([^)]+)\)/g)].map(match => match[1]));
  const query = (custom ? '?filter=screening&balance=25000' : '?balance=10000') + '&borough=' + (borough ?? 'citywide');
  const paths = [guide + query + '#fi-demand', guide + query + '#fi-costs', paidPilotRoute(borough).path,
    screeningPilotPath(borough), borough ? boroughInvestingPlanPath(borough) : boroughInvestingPlansPath];
  assert.deepEqual(links, new Set(paths.map(path => 'https://flowworkshop.vercel.app' + path)));
  const text = pdfText(bytes);
  assert.ok(text.includes(custom ? '$25,000' : '$10,000'));
  assert.ok(text.includes(shares + ' shares'));
  assert.ok(text.includes(custom ? comparison : research));
}

async function checkCosts(bytes, custom) {
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(Buffer.from(bytes));
  const fees = book.getWorksheet('Annual costs');
  assert.ok(fees);
  if (!custom) {
    assert.match(book.title, /All products · Annual fees at \$10,000/);
    assert.equal(fees.getCell('E6').result, 60 / 10000);
    assert.ok(fees.rowCount > 10);
    return;
  }
  assert.match(book.title, /Screening · Annual fees at \$25,000/);
  assert.equal(fees.rowCount, 5 + screening.length);
  for (const [index, [name, first, second]] of screening.entries()) {
    const row = 6 + index;
    assert.equal(fees.getCell('A' + row).value, name);
    for (const [amount, share, price] of [['D', 'E', first], ['F', 'G', second]]) {
      assert.equal(fees.getCell(amount + row).value, price, name);
      if (price === null) continue;
      assert.equal(fees.getCell(share + row).result, price / 25000, name);
      assert.ok(fees.getCell(share + row).formula.includes(amount + row + '/25000'), name);
    }
  }
}

async function checkKit(page, control, activate, scope) {
  const custom = scope === 'screening';
  const queens = scope === 'queens';
  const [file] = await Promise.all([page.waitForEvent('download'), activate(control)]);
  if (custom) assert.match(file.suggestedFilename(), /-screening-25000\.zip$/);
  else assert.equal(file.suggestedFilename(), queens ? 'flow-nyc-queens-investing-kit.zip' : citywide);
  assert.equal(await file.failure(), null);
  const kit = unzipSync(await readFile(await file.path()));
  const names = Object.keys(kit);
  assert.equal(names.length, queens ? 25 : custom ? 34 : 33);
  checkKitIndex(kit, { borough: queens ? 'queens' : undefined, custom });
  assert.match(pdfText(kit['09 Fund check.pdf']), /SPUS[\s\S]*HLAL/);
  assert.ok(pdfText(kit['Dividend examples/Dividend calculations.pdf']).includes('100 shares'));
  const payments = new ExcelJS.Workbook();
  await payments.xlsx.load(Buffer.from(kit['Dividend examples/Change share counts.xlsx']));
  assert.equal(payments.getWorksheet('Examples').getCell('I7').result, 0.13);
  const dividends = kit['08 Dividend returns - ' + (queens ? 'Queens' : 'New York City') + '.pdf'];
  assert.match(pdfText(dividends), queens ? /In Queens, 188,780 of 1,193,520/ : /In New York City, 855,450 of 4,211,700/);
  const prices = kit['Price choice/Monthly screening prices.pdf'];
  assert.equal(Buffer.from(prices).toString('latin1').match(/\/Type\s*\/Page\b/g).length, 1);
  assert.match(pdfText(prices), /Zoya Pro.*Musaffa.*Gap vs \$60/);
  const quotes = new ExcelJS.Workbook();
  await quotes.xlsx.load(Buffer.from(kit['Price choice/Monthly screening prices.xlsx']));
  assert.equal(quotes.getWorksheet('Investing subscriptions').getCell('E6').result, -0.12);
  assert.equal(quotes.getWorksheet('Screening prices').getCell('G7').result, -40.01);
  const start = kit['01 Start here - ' + (queens ? 'Queens' : 'New York City') + '.pdf'];
  const paidPath = '/nyc/investing/paid-pilots' + (queens ? '/queens' : '');
  assert.ok(Buffer.from(start).includes('/URI (https://flowworkshop.vercel.app' + paidPath + ')'));
  const paper = pdfText(kit['Paid pilot/01 Compare two groups.pdf']);
  const location = 'Collection location · ' + (queens ? 'Queens' : 'Borough unspecified');
  assert.ok(paper.includes(location));
  assert.match(paper, /Cohort A.*Cohort B.*Paid conversion.*Month-two renewal.*Before taking payment in New York/);
  const paid = new ExcelJS.Workbook();
  await paid.xlsx.load(Buffer.from(kit['Paid pilot/02 Compare paid results.xlsx']));
  assert.ok(paid.getWorksheet('Cohort inputs').getCell('A3').text.includes(location));
  for (const column of ['B', 'C']) {
    for (let i = 6; i <= 13; i++) assert.equal(paid.getWorksheet('Cohort inputs').getCell(column + i).value, null);
    for (let i = 6; i <= 11; i++) assert.equal(paid.getWorksheet('Calculated measures').getCell(column + i).result, 'Unknown');
  }
  for (const name of [research, costs]) assert.ok(kit[name], name);
  for (const name of names) {
    const bytes = Buffer.from(kit[name]);
    assert.equal(bytes.subarray(0, 4).toString(), name.endsWith('.pdf') ? '%PDF' : 'PK\x03\x04', name);
  }
  const plans = (queens ? ['Queens'] : boroughs).flatMap(area => ['.pdf', '.xlsx'].map(ext => 'Launch plans/' + area + ext));
  assert.deepEqual(names.filter(name => name.startsWith('Launch plans/')).sort(), plans.sort());
  assert.equal(names.includes(comparison), custom);
  await checkCosts(kit[costs], custom);
  const full = pdfText(kit[research]);
  assert.match(full, /What to check before launch/);
  assert.match(full, /Robinhood Gold/);
  if (!custom) {
    assert.match(full, /Annual fees at \$10,000/);
    assert.ok(full.includes('SPUS · $45 '));
    return;
  }
  assert.ok(full.includes('SPUS · $112.50 '));
  const filtered = pdfText(kit[comparison]);
  for (const text of [full, filtered]) {
    assert.match(text, /Annual fees at \$25,000/);
    assert.doesNotMatch(text, /Annual fees at \$10,000/);
    assert.ok(text.includes('0.24% of this example balance'));
    assert.ok(text.includes('Penny Pro · $19.99 or $29.99 yearly'));
    assert.ok(text.includes('halal.sh Plus · $70 or $84'));
  }
  assert.match(filtered, /Compare US products [-—] Screening/);
  assert.doesNotMatch(filtered, /Manzil Trading|Wahed Invest|Robinhood Gold|SPUS/);
}

async function runChecks(browser) {
  for (const mobile of [true, false]) {
    const context = await browser.newContext({
      viewport: { width: mobile ? 320 : 1280, height: 844 }, isMobile: mobile, hasTouch: mobile,
      acceptDownloads: true, serviceWorkers: 'block', reducedMotion: 'reduce',
    });
    try {
      context.setDefaultTimeout(Number(process.env.FLOW_BROWSER_TIMEOUT) || 45_000);
      await context.route('**/*', route => {
        const request = route.request();
        return new URL(request.url()).origin === origin && ['GET', 'HEAD'].includes(request.method()) ? route.continue() : route.abort();
      });
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      const activate = control => mobile ? control.tap() : control.press('Enter');
      const downloads = page.locator('.fi-downloads');
      const label = mobile ? 'NYC' : 'Queens';
      const name = 'Download ' + label + ' research kit (ZIP)';
      if (mobile) await page.goto(origin + guide);
      else {
        await page.goto(origin + '/nyc/muslim-markets?borough=queens&layer=affiliation');
        await activate(page.locator('#fe-content').getByRole('link', { name: 'Open the investing guide', exact: true }));
        await page.waitForURL(origin + guide);
      }
      const link = downloads.getByRole('link', { name, exact: true });
      const filename = mobile ? citywide : 'flow-nyc-queens-investing-kit.zip';
      assert.equal(await link.getAttribute('href'), guide + '/' + filename);
      await checkKit(page, link, activate, mobile ? 'citywide' : 'queens');
      if (mobile) {
        await page.goto(selected);
        await page.getByRole('button', { name: 'Screening', exact: true, pressed: true }).waitFor();
        const custom = downloads.getByRole('button', { name, exact: true });
        const fallback = page.getByRole('link', { name: 'Download standard kit (ZIP)', exact: true });
        const attempts = [], saved = [];
        page.on('download', file => saved.push(file.suggestedFilename()));
        await page.route(origin + guide + '/' + citywide, route => {
          attempts.push(route.request().method());
          return route.fulfill({ status: 503, body: 'Kit unavailable' });
        }, { times: 1 });
        await activate(custom);
        await fallback.waitFor();
        assert.equal(await fallback.getAttribute('href'), guide + '/' + citywide);
        assert.deepEqual(attempts, ['GET']);
        assert.deepEqual(saved, [], 'A failed custom download must never silently substitute the standard kit');
        assert.equal(page.url(), selected);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
        await page.reload();
        await checkKit(page, custom, activate, 'screening');
        assert.equal(saved.length, 1);
      }
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      assert.deepEqual(errors, []);
    } finally { await context.close(); }
  }
  console.log('NYC and Queens standard kits, $25,000 screening PDFs and Excel, and explicit download fallback passed.');
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const browser = await chromium.launch({ headless: true, channel: process.env.FLOW_BROWSER_CHANNEL });
  try { await runChecks(browser); } finally { await browser.close(); }
}
