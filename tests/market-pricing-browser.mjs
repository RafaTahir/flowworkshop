import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import ExcelJS from 'exceljs';
import {cityMarketEvidence} from '../src/features/cities/evidence/index.ts';
import {releasedCities} from '../src/data/cityReleases.ts';
import {marketSignals} from '../src/features/cities/marketSignals/index.ts';

const {chromium} = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173';
const browser = await chromium.launch({channel:process.env.FLOW_BROWSER_CHANNEL || 'chrome'});
const endpoint = '**/api/market-workbook?**';
const json = (route, value) => route.fulfill({contentType:'application/json',body:JSON.stringify(value)});
async function checkSample(page, trigger, ids) {
  const [file] = await Promise.all([page.waitForEvent('download'), trigger.click()]);
  assert.equal(file.suggestedFilename(), ['flow',...ids,'evidence-sample.xlsx'].join('-'));
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(await readFile(await file.path()));
  assert.deepEqual(book.worksheets.map(sheet => sheet.name), ['Sample evidence']);
  const sheet = book.worksheets[0];
  let row = 5;
  for (const id of ids) {
    for (const key of ['demand','competitors']) {
      const finding = cityMarketEvidence[id][key][0];
      for (const source of finding.sources) {
        assert.equal(sheet.getCell('A' + row).value, releasedCities.find(city => city.id === id).name);
        assert.equal(sheet.getCell('C' + row).value, finding.title);
        assert.equal(sheet.getCell('G' + row).hyperlink, source.url);
        row++;
      }
    }
  }
  assert.equal(sheet.rowCount, row - 1);
}
try {
  for (const width of [320,1280]) {
    const context = await browser.newContext({viewport:{width,height:850}, isMobile: width === 320, hasTouch: width === 320, acceptDownloads:true});
    const page = await context.newPage();
    let checkoutAttempts = 0;
    await page.route(endpoint, route => {
      if (route.request().method() === 'POST') checkoutAttempts++;
      return json(route,{available:false,mode:null});
    });
    const fromGuide = width === 320;
    await page.goto(origin + '/pricing?city=nairobi' + (fromGuide ? '#plans' : ''));
    await page.getByRole('button',{name:'Change Nairobi'}).waitFor();
    await page.getByText(/Sales haven’t opened yet/).waitFor();
    const pair = page.getByRole('group', { name:'Edit city pair' });
    const second = pair.getByRole('button', { name:'Edit second city, London' });
    const historyLength = await page.evaluate(() => history.length);
    if (fromGuide) {
      await page.locator('#plans:focus').waitFor();
      await pair.getByRole('button', { name:'Edit first city, Nairobi' }).waitFor();
      await second.click();
      await page.getByRole('dialog').waitFor();
      await page.keyboard.press('Escape');
      await page.locator('.plan-pair button:last-child:focus').waitFor();
      assert.equal(new URL(page.url()).search, '?city=nairobi');
      await second.click();
    } else {
      await page.getByRole('button',{name:'Change London'}).click();
    }
    const picker = page.getByRole('dialog');
    assert.equal(await picker.getByRole('button',{name:'Nairobi',exact:true}).isEnabled(),false);
    await picker.getByRole('button',{name:'Tokyo',exact:true}).click();
    await page.getByRole('button',{name:'Change Tokyo'}).waitFor();
    assert.equal(new URL(page.url()).searchParams.get('compare'),'tokyo');
    assert.equal(await page.evaluate(() => history.length), historyLength);
    assert.equal(new URL(page.url()).hash, fromGuide ? '#plans' : '');
    if (fromGuide) {
      await page.locator('.plan-pair button:last-child:focus').waitFor();
      await pair.getByRole('button', {name:'Edit second city, Tokyo'}).waitFor();
      await page.getByRole('link', {name:'Get free research'}).click();
      await page.locator('#comparison-downloads:focus').waitFor();
      assert.equal(new URL(page.url()).hash, '#comparison-downloads');
      await page.goBack();
      await page.locator('#plans:focus').waitFor();
      assert.equal(new URL(page.url()).search, '?city=nairobi&compare=tokyo');
      assert.equal(await page.locator('#plans, #comparison-downloads').count(), 2);
    }
    await page.getByRole('button',{name:'Competitors',exact:true}).click();
    assert.ok(await page.getByRole('heading',{name:/Naivas Westlands/i}).isVisible());
    await page.getByRole('button', { name: 'Spending', exact: true }).click();
    assert.equal(new URL(page.url()).searchParams.get('topic'), 'spending');
    await page.reload();
    await page.getByRole('button',{name:'Change Tokyo'}).waitFor();
    await page.getByRole('button', { name: 'Spending', pressed: true }).waitFor();
    for (const id of ['nairobi', 'tokyo']) {
      const measure = marketSignals[id].spending;
      const chart = page.getByRole('table', { name: measure.title, exact: true });
      assert.equal(await chart.locator('tbody tr').count(), measure.points.length);
    }
    const [excel] = await Promise.all([
      page.waitForEvent('download'), page.getByRole('button', { name: 'Download Excel' }).click(),
    ]);
    assert.equal(excel.suggestedFilename(), 'flow-nairobi-tokyo-spending.xlsx');
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(await readFile(await excel.path()));
    assert.deepEqual(workbook.worksheets.map(sheet => sheet.name), ['Comparison', 'Nairobi', 'Tokyo', 'Sources']);
    assert.equal(workbook.getWorksheet('Tokyo').getCell('B6').value, marketSignals.tokyo.spending.points[0].value);
    await page.getByRole('button', { name: 'Pilot ideas', exact: true }).click();
    await page.getByText(/Excel includes a results tab for each city/).waitFor();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    const [pilot] = await Promise.all([
      page.waitForEvent('download'), page.getByRole('button', { name: 'Download Excel' }).click(),
    ]);
    assert.equal(pilot.suggestedFilename(), 'flow-nairobi-tokyo-opportunity.xlsx');
    const pilotBook = new ExcelJS.Workbook();
    await pilotBook.xlsx.load(await readFile(await pilot.path()));
    assert.deepEqual(pilotBook.worksheets.map(sheet => sheet.name), ['Pilot ideas', 'Nairobi', 'Tokyo', 'Sources']);
    assert.match(pilotBook.getWorksheet('Nairobi').getCell('A2').value, /KES$/);
    assert.match(pilotBook.getWorksheet('Tokyo').getCell('A2').value, /JPY$/);
    assert.match(pilotBook.getWorksheet('Tokyo').getCell('E15').formula, /D15\/C15/);
    await page.getByRole('button', { name: 'Demographics', exact: true }).click();
    const [pdf] = await Promise.all([
      page.waitForEvent('download'), page.getByRole('button', { name: 'Download PDF' }).click(),
    ]);
    assert.equal(pdf.suggestedFilename(), 'flow-nairobi-tokyo-demographics.pdf');
    assert.equal((await readFile(await pdf.path())).subarray(0, 5).toString(), '%PDF-');
    assert.equal(await page.getByRole('table', { name: 'Urban population' }).count(), 2);
    await checkSample(page,page.getByRole('button',{name:'Sample evidence sheet · Nairobi and Tokyo'}),['nairobi','tokyo']);
    await page.getByText('Nairobi and Tokyo sample sent to downloads.').waitFor();
    await page.getByRole('button', { name: 'Change Nairobi' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'London', exact: true }).click();
    await page.getByRole('button', { name: 'Demographics', pressed: true }).waitFor();
    assert.equal(new URL(page.url()).searchParams.get('topic'), 'demographics');
    assert.equal(await page.getByText(/PDF sent to downloads/).count(), 0);
    assert.equal(await page.getByText('Nairobi and Tokyo sample sent to downloads.').count(),0);
    await page.getByText('One Excel sheet with demand and competitor findings for London and Tokyo.').waitFor();
    await checkSample(page,page.getByRole('button',{name:'Download free evidence sheet',exact:true}),['london','tokyo']);
    await page.getByText('London and Tokyo sample sent to downloads.').waitFor();
    assert.equal(checkoutAttempts, 0);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth));
    await page.evaluate(()=>window.scrollTo(0,0));
    await page.screenshot({path:join(tmpdir(),'flow-market-studio-pricing-'+width+'.png')});
    await context.close();
  }
  const page = await browser.newPage();
  await page.route(endpoint,route=>route.fulfill({status:503,body:'{}'}));
  await page.goto(origin + '/pricing');
  await page.getByText(/Purchase availability could not be checked/).waitFor();
  await page.evaluate(() => {
    const create = URL.createObjectURL;
    URL.createObjectURL = (...args) => {
      URL.createObjectURL = create;
      if (args[0] instanceof Blob) throw new Error('Simulated download error');
      return create(...args);
    };
  });
  const sample = page.getByRole('button',{name:'Download free evidence sheet',exact:true});
  await sample.click();
  const fallback = page.getByRole('link',{name:'download the New York and London example'});
  assert.equal(await fallback.getAttribute('href'),'/pricing/flow-workbook-sample.xlsx');
  await checkSample(page,sample,['new-york','london']);
  assert.equal(await fallback.count(),0);
  await page.unroute(endpoint);
  let chargeAttempts = 0;
  await page.route(endpoint,route=>{
    if(route.request().method()==='POST'){
      chargeAttempts++;
      assert.deepEqual(route.request().postDataJSON(),{first:'tokyo',second:'london'});
      return route.fulfill({status:503,contentType:'application/json',body:'{}'});
    }
    return json(route,{available:true,mode:'test'});
  });
  await page.goto(origin+'/pricing?city=tokyo&compare=london');
  await page.getByRole('button',{name:'Try test checkout'}).click();
  await page.getByText(/Checkout could not open/).waitFor();
  assert.equal(chargeAttempts,1);
  await page.unroute(endpoint);
  await page.route(endpoint,route=>json(route,{available:true,mode:'test',order:{first:'tokyo',second:'london',state:'paid',sessionId:'cs_test_example'}}));
  await page.goto(origin+'/pricing');
  await page.getByRole('link',{name:'Download your workbook'}).waitFor();
  assert.equal(new URL(page.url()).searchParams.get('city'),'tokyo');
  assert.equal(await page.getByRole('button',{name:'Change Tokyo'}).count(),1);
  await page.goto(origin+'/pricing?city=tokyo&compare=london&topic=competitors&session_id=cs_test_example');
  await page.getByRole('link',{name:'Download your workbook'}).waitFor();
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true }));
  await page.getByRole('button', { name: 'Copy link' }).click();
  const publicUrl = new URL(await page.locator('.comparison-actions a').getAttribute('href'));
  assert.equal(publicUrl.search, '?city=tokyo&compare=london&topic=competitors');
  await page.goto(origin+'/#/plans');
  await page.waitForURL(url=>url.pathname.replace(/\/$/,'')==='/pricing');
  console.log('Pricing passed on 320px and desktop, including pair selection, sample download, unavailable checkout, test payment failure and recovery.');
} finally { await browser.close(); }
