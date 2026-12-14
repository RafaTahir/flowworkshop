/** Run against the static preview. Use pdftotext or set FLOW_PDF_PYTHON to Python with pypdf. */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.FLOW_PLAYWRIGHT || 'playwright');
const base = process.env.FLOW_TEST_URL || 'http://127.0.0.1:5173';
const browser = await chromium.launch({ headless: true, ...(process.env.FLOW_BROWSER_CHANNEL && { channel: process.env.FLOW_BROWSER_CHANNEL }) });
const errors = [];

async function downloadPdf(page, control, filename) {
  const [file] = await Promise.all([page.waitForEvent('download'), control.click()]);
  assert.equal(file.suggestedFilename(), filename);
  assert.equal(await file.failure(), null);
  const bytes = await readFile(await file.path());
  assert.equal(bytes.subarray(0, 5).toString(), '%PDF-');
  return bytes;
}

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

try {
  for (const width of [1440, 390, 320]) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, acceptDownloads: true });
    const page = await context.newPage();
    page.setDefaultTimeout(30000);
    page.setDefaultNavigationTimeout(90000);
    page.on('pageerror', error => errors.push(error.message));
    const noOverflow = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Overflow at ' + width + ' px on ' + page.url());
    await page.goto(base + '/#/nyc', {waitUntil:'domcontentloaded'});
    const open = page.getByRole('link',{name:'Open the New York market-entry plan',exact:true});
    await open.waitFor();
    assert.equal(await page.locator('input:visible,select:visible,textarea:visible').count(), 0);
    await noOverflow();
    await page.getByRole('navigation', {name:'Preview the New York plan'}).getByRole('link', {name:/By day 60/}).click();
    await page.waitForFunction(() => document.activeElement?.textContent === 'Run one small pilot');
    assert.match(await page.title(), /New York City action plan/);
    await page.goBack();
    await open.waitFor();
    await open.click();
    await page.getByRole('heading',{name:'New York City',exact:true}).waitFor();
    const download = page.waitForEvent('download');
    await page.getByRole('button',{name:'Download plan',exact:true}).click();
    const file = await download;
    const text = await readFile(await file.path(), 'utf8');
    assert.match(text, /New York City \/ All industries/);
    assert.ok(text.includes('Your download includes a 6-task checklist for the first 90 days, market evidence and source links.'));
    assert.ok(text.includes('What you’ll create\nA customer profile and a dated comparison of three alternatives.'));
    assert.match(text, /DAY 90/);
    assert.match(text, /https:/);
    if (width === 320) {
      await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', {
        configurable: true, value: { writeText: () => Promise.reject(new Error('Clipboard denied')) },
      }));
      await page.getByRole('button', {name:'Copy public link'}).click();
      await page.getByRole('link', {name:'https://flowworkshop.vercel.app/#/entry/new-york', exact:true}).waitFor();
      const createObjectURL = await page.evaluateHandle(() => URL.createObjectURL);
      await page.evaluate(() => { URL.createObjectURL = () => { throw new Error('Downloads unavailable'); }; });
      await page.getByRole('button', {name:'Download plan', exact:true}).click();
      assert.match(await page.getByRole('textbox', { name: 'Plan text for copying' }).inputValue(), /DAY 90/);
      await page.evaluate(original => { URL.createObjectURL = original; }, createObjectURL);
      await createObjectURL.dispose();
      await noOverflow();
    }
    await page.getByRole('button',{name:'Save plan',exact:true}).click();
    await page.getByRole('navigation',{name:'Main navigation'}).getByRole('link',{name:'Saved work'}).click();
    await page.getByRole('link',{name:/New York City All industries/}).waitFor();
    await page.reload();
    await page.getByRole('link',{name:/New York City All industries/}).click();
    await page.getByRole('link',{name:'Change industry'}).click();
    await page.getByRole('link',{name:'Finance and Insurance',exact:true}).click();
    await page.getByText('Finance and Insurance · Your download includes a 6-task checklist for the first 90 days, market evidence and source links.').waitFor();
    await page.getByText(/30,466 nonemployer establishments across five boroughs in 2024/).waitFor();
    await noOverflow();
    await page.getByRole('link',{name:'Open the industry evidence'}).click();
    await page.getByRole('heading',{name:'Finance and Insurance',exact:true}).waitFor();
    const nonemployerButton = page.getByRole('button',{name:'Businesses without paid employees',exact:true});
    await nonemployerButton.press('Enter');
    assert.equal(await nonemployerButton.getAttribute('aria-pressed'), 'true');
    const nonemployerTable = page.getByRole('region',{name:'Borough nonemployer table'});
    assert.match(await nonemployerTable.getByRole('row',{name:/^Manhattan/}).innerText(), /19,358\s+\$3,175,511,000\s+Low noise/);
    await page.getByRole('button',{name:'Payroll employers',exact:true}).press('Space');
    await page.getByRole('region',{name:'Borough industry table'}).waitFor();
    await page.getByText('Choose an industry',{exact:true}).press('Enter');
    const industryTiles = page.getByRole('group',{name:'Industry sector'});
    assert.equal(await industryTiles.getByRole('button').count(), 20);
    assert.equal(await industryTiles.getByRole('button',{name:/^NAICS 52 /}).getAttribute('aria-pressed'), 'true');
    const restaurantTile = industryTiles.getByRole('button',{name:/^NAICS 72 /});
    await restaurantTile.press('Enter');
    await page.waitForURL(url => url.pathname === '/nyc/industries/72' && !url.hash);
    await page.getByRole('heading',{name:'Accommodation and Food Services',exact:true}).waitFor();
    assert.equal(await restaurantTile.getAttribute('aria-pressed'), 'true');
    assert.equal(await restaurantTile.evaluate(element => element === document.activeElement), true);
    assert.equal(await page.locator('.nyc-sector-picker select').count(), 0);
    await page.getByText('Household income and broadband by borough',{exact:true}).press('Enter');
    const sectorHouseholds = page.getByRole('region',{name:'Borough household estimates'});
    assert.equal(await sectorHouseholds.getByRole('row').count(), 6);
    assert.match(await sectorHouseholds.getByRole('row',{name:/^Bronx/}).innerText(), /\$48,029\s+±\$2,373/);
    await noOverflow();
    await page.goto(base + '/#/nyc/muslim-markets');
    await page.getByRole('heading',{name:'Muslim markets in New York',exact:true}).waitFor();
    assert.equal(await page.locator('svg[role="img"]').count() > 0, true);
    const boroughMap = page.getByRole('region',{name:'Borough map'});
    const boroughProfile = page.getByRole('region',{name:'Selected borough details'});
    const boroughTable = page.getByRole('region',{name:'Compare the NYC boroughs'});
    assert.equal(await boroughMap.getByRole('button',{name:'Islamic finance programs',exact:true}).getAttribute('aria-pressed'), 'true');
    assert.match(await boroughTable.getByRole('row',{name:/Manhattan/}).innerText(), /Manhattan\s+2/);
    assert.match(await boroughProfile.innerText(), /Baruch Islamic Finance Conference/);
    assert.equal(await boroughProfile.getByText('Establishments',{exact:true}).isVisible(), false);
    await boroughProfile.getByText('Local finance employers',{exact:true}).press('Enter');
    assert.equal(await boroughProfile.getByText('Establishments',{exact:true}).isVisible(), true);
    await boroughTable.getByRole('button',{name:'Queens',exact:true}).press('Space');
    assert.match(await boroughProfile.innerText(), /home financ|homebuy|homeownership/i);
    await boroughTable.getByRole('button',{name:'Staten Island',exact:true}).press('Enter');
    assert.match(await boroughProfile.innerText(), /still looking for a published program/);
    assert.match(await boroughTable.getByRole('row',{name:/Staten Island/}).innerText(), /Awaiting evidence/);
    await boroughMap.getByRole('button',{name:'Financial counseling',exact:true}).press('Enter');
    await boroughMap.getByRole('button',{name:'Queens',exact:true}).press('Enter');
    assert.match(await boroughProfile.innerText(), /13-11 40th Avenue/);
    assert.match(await boroughProfile.innerText(), /general community services/);
    assert.equal(await boroughTable.getByRole('button',{name:'Queens',exact:true}).getAttribute('aria-pressed'), 'true');
    await boroughTable.getByRole('button',{name:'Staten Island',exact:true}).press('Space');
    assert.match(await boroughProfile.innerText(), /60 Bay Street/);
    assert.equal(await boroughMap.getByRole('button',{name:'Staten Island',exact:true}).getAttribute('aria-pressed'), 'true');
    assert.match(await page.getByRole('link',{name:/See PRRI’s borough estimates/}).getAttribute('href'), /^https:\/\/prri\.org\//);
    const citywide = page.getByRole('link', { name: 'Download citywide brief (PDF)', exact: true });
    const filename = 'flow-nyc-muslim-markets.pdf';
    const citywidePdf = await downloadPdf(page, citywide, filename);
    assert.match(pdfText(citywidePdf), /60 Bay Street, Suite 900/);
    const url = new URL(await citywide.getAttribute('href'), page.url());
    assert.equal(url.pathname, '/nyc/muslim-markets/' + filename);
    const companion = await page.request.get(url.href.replace(/\.pdf$/, '.txt'));
    assert.equal(companion.status(), 200);
    const counselingText = (await companion.text()).replaceAll('\r\n', '\n');
    assert.match(counselingText, /FREE FINANCIAL COUNSELING · GENERAL COMMUNITY SERVICES/);
    assert.match(counselingText, /DOCUMENTED ISLAMIC FINANCE PROGRAMS/);
    assert.match(counselingText, /60 Bay Street, Suite 900/);
    const restoreBlob = await page.evaluateHandle(() => URL.createObjectURL);
    await page.evaluate(() => { URL.createObjectURL = () => { throw new Error('No download'); }; });
    const nativePdf = await downloadPdf(page, citywide, filename);
    assert.ok(nativePdf.equals(citywidePdf), 'The native link must serve the same citywide PDF when blob downloads are unavailable');
    await page.locator('summary').filter({hasText: 'Read or copy text · Citywide brief text'}).click();
    const citywideText = page.getByRole('textbox',{name:'Citywide brief text',exact:true});
    await citywideText.focus();
    assert.equal(await citywideText.inputValue(), counselingText);
    assert.ok(await citywideText.evaluate(el => el.readOnly && el.selectionStart === 0 && el.selectionEnd === el.value.length));
    await noOverflow();
    await page.evaluate(original => { URL.createObjectURL = original; }, restoreBlob);
    await restoreBlob.dispose();
    await boroughMap.getByRole('button',{name:'Household context',exact:true}).press('Enter');
    await boroughMap.getByRole('button',{name:/^Brooklyn/}).press('Enter');
    assert.equal(await boroughTable.getByRole('button',{name:'Brooklyn',exact:true}).getAttribute('aria-pressed'), 'true');
    assert.match(await boroughProfile.innerText(), /\$84,688\s+±\$2,398/);
    assert.match(await boroughProfile.innerText(), /92\.4%\s+±0\.7 percentage points/);
    await boroughTable.getByRole('button',{name:'Queens',exact:true}).press('Space');
    assert.match(await boroughProfile.innerText(), /815,778\s+±8,616/);
    assert.match(await boroughProfile.innerText(), /864,508\s+±6,241/);
    assert.equal(await boroughMap.getByRole('button',{name:/^Queens/}).getAttribute('aria-pressed'), 'true');
    assert.match(counselingText, /HOUSEHOLD CONTEXT · U\.S\. Census Bureau · 2025 ACS 1-year estimates/);
    await noOverflow();
    await page.goto(base + '/#/nyc/investing');
    await page.getByRole('heading',{name:'Halal investing in New York',exact:true}).waitFor();
    await page.getByRole('heading',{name:/Robinhood Gold/}).waitFor();
    await page.goto(base + '/#/markets');
    await page.getByRole('link',{name:/London United Kingdom/}).click();
    await page.getByRole('link',{name:'All industries',exact:true}).click();
    await page.getByRole('heading',{name:'London',exact:true}).waitFor();
    await page.getByRole('navigation', {name:'Main navigation'}).getByRole('link', {name:'Sources'}).click();
    const topics = page.getByRole('navigation', {name:'Research topics'});
    const households = topics.getByRole('link', {name:'Households', exact:true});
    await households.press('Enter');
    await page.getByRole('button', {name:'Household count'}).click();
    assert.match(await page.getByRole('row', {name:/Bronx/}).innerText(), /72,500/);
    const sourceNotes = page.getByRole('button', { name: 'Download source notes (PDF)', exact: true });
    const sourcePdf = await downloadPdf(page, sourceNotes, 'flow-nyc-sources-households.pdf');
    assert.match(pdfText(sourcePdf), /238,900 households/);
    await noOverflow();
    const permits = topics.getByRole('link', {name:'Rules & licensing'});
    await permits.press('Enter');
    await page.getByRole('link', {name:'Step by Step business requirements'}).waitFor();
    assert.equal(await permits.evaluate(el => el === document.activeElement), true);
    await page.goBack();
    await page.getByRole('button', {name:'Share of households'}).waitFor();
    await page.goto(base + '/#/client');
    await page.getByRole('heading',{name:'Private client workspace',exact:true}).waitFor();
    assert.equal(await page.locator('textarea:visible,input:visible').count(),0);
    assert.equal(await page.evaluate(() => Object.keys(localStorage).some(key => key.includes('token_hash'))),false);
    await context.close();
    console.log('Passed public entry, industry, borough, private access boundary and existing-market routes at ' + width + ' px.');
  }
  assert.deepEqual(errors, []);
} finally { await browser.close(); }

