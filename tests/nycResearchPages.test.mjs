import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, rmdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build, createServer, preview } from 'vite';
import { unzipSync } from 'fflate';
import { guideMember, investingKitEntries } from '../src/features/entry/investingKit.ts';
import { nycResearchHtml, nycResearchPages, renderNycResearchPage, renderScreeningFieldCard } from '../scripts/nyc-research-pages.ts';
import { GLOBE_CITIES } from '../src/data/globeCities.ts';
import { buildActionPlan, formatActionPlan } from '../src/features/entry/actionPlan.ts';
import { buildBoroughInvestingPlan } from '../src/features/entry/boroughInvestingPlan.ts';
import { boroughPlanPreviews } from '../src/features/entry/boroughPlanPreviews.ts';
import { boroughMarketEvidence, cellularSource } from '../src/features/entry/boroughMarketEvidence.ts';
import { bankAccessReport, bankAccessSummary } from '../src/features/nyc/bankAccess.ts';
import { boroughInvestingPlanPath, readBoroughInvestingPath } from '../src/features/entry/boroughInvestingRoute.ts';
import { cityHubBriefPath, cityHubPath, releasedCities } from '../src/data/cityReleases.ts';
import { annualBalances } from '../src/features/entry/investingFilters.ts';
import { cashSettings, formatCashSettings } from '../src/features/entry/cashSettings.ts';
import { dividendPurification, formatDividendPurification } from '../src/features/entry/dividendPurification.ts';
import { annualComparisonFor, annualCostNote, annualFeeHeading, brokerIdentityCheck, investingEvidence, investingProducts, investingResearchDownloadPath, investingResearchFilename, investingResearchText, nycInvestingTakeaway } from '../src/features/entry/investingResearchData.ts';
import {
  formatScreeningExample, getScreeningExample, screeningExampleDownloadPath,
  screeningExampleOptions, screeningExampleViews,
} from '../src/features/entry/screeningExample.ts';
import { screeningFieldCard, screeningLimit, screeningOptions, screeningQuestion, screeningScenario, screeningSource } from '../src/features/pilot/screeningTally.ts';
import { arabicBoroughNames, screeningArabic } from '../src/features/pilot/screeningArabic.ts';
import { bengaliBoroughNames, screeningBengali } from '../src/features/pilot/screeningBengali.ts';
import { screeningFieldCardFor } from '../src/features/pilot/screeningFieldCards.ts';
import { screeningOfferExample } from '../src/features/pilot/screeningOfferExample.ts';
import { paidPilotPath, paidPilotPaymentSource, paidPilotResultFilename, paidPilotRoute, paidPilotWorksheetFilename, paidPilotWorksheetPath, readPaidPilotBorough } from '../src/features/pilot/paidPilotGuide.ts';
import { formatPaidPilotWorksheet } from '../src/features/pilot/paidPilotResults.ts';
import { paidPilotRehearsal, paidPilotTerms } from '../src/features/pilot/paidPilotRenewal.ts';
import { NYC_SECTORS } from '../src/features/nyc/sectors.ts';
import { formatNYCAtlasBrief, formatNYCSectorBrief } from '../src/features/nyc/index.ts';
import { atlasLayerLabels } from '../src/features/nyc/atlasDownloads.ts';
import { atlasLayers, boroughGeography } from '../src/features/nyc/boroughAtlasRoute.ts';
import { investingKitFile, marketBriefFile, marketEvidenceFile, monthlyScreeningFiles } from '../src/features/entry/investingBenchmarks.ts';
import { investingGuideFile } from '../src/features/entry/investingFiles.ts';
import { baruchScreeningPractice } from '../src/features/nyc/baruchScreeningPractice.ts';
import { brooklynFinancialEducation } from '../src/features/nyc/brooklynFinancialEducation.ts';
import { formatBoroughBrief } from '../src/features/nyc/boroughBrief.ts';
import { businessDynamicsReading } from '../src/features/nyc/businessDynamicsReading.ts';
import { jobsTrendReading } from '../src/features/nyc/jobsTrend.ts';
import { queensLanguageAccess } from '../src/features/nyc/queensLanguageAccess.ts';
import { schoolFoodExample, schoolMealRequests } from '../src/features/nyc/schoolFoodPurchase.ts';
import { summerHalalMeals } from '../src/features/nyc/summerHalalMeals.ts';
import { NYC_SOURCES } from '../src/features/nyc/sources.ts';
import { buyerBriefDownloadPath, buyerBriefFilename, buyerBriefPath, goodsBuyerExample, procurementNotes, procurementReport } from '../src/features/resources/procurement.ts';
import { FLOW_DEFAULT_DESCRIPTION, getNycResearchHeadTags, getNycResearchMetadata } from '../src/lib/nycResearchMetadata.ts';
import { updateNycResearchHead } from '../src/lib/nycResearchHead.ts';

const origin = 'https://flowworkshop.vercel.app';
const checklistTextPath = '/nyc/flow-new-york-all-plan.txt';
const checklistFilename = 'flow-new-york-all-plan.pdf';
const checklistPath = '/nyc/' + checklistFilename;
const defaultPlan = buildActionPlan(GLOBE_CITIES.find(city => city.id === 'new-york'), 'all', 'All industries');
const defaultChecklist = formatActionPlan(defaultPlan, []);

const sectorBriefs = NYC_SECTORS.map(({ code }) => {
  const directory = '/nyc/industries/' + code;
  const filename = `flow-nyc-industry-${code}.txt`;
  return { directory, filename, path: directory + '/' + filename, content: formatNYCSectorBrief(code) };
});
const boroughPlanDirectory = '/nyc/investing/launch-plans';
const boroughChooserHeading = 'Choose a borough for your investing launch';
const boroughChooserDescription = 'Get a downloadable six-task, 90-day halal investing plan with local evidence and a volunteer screening test.';
const atlasBriefFilename = 'flow-nyc-muslim-markets.txt';
const atlasBriefPath = '/nyc/muslim-markets/' + atlasBriefFilename;
const boroughNoteDirectory = '/nyc/muslim-markets/field-notes';
const boroughNotes = boroughGeography.flatMap(({ id, name }) => atlasLayers.map(layer => {
  const filename = `flow-nyc-${id}-${layer}.txt`;
  return { borough: name, layer, filename, path: boroughNoteDirectory + '/' + filename, content: formatBoroughBrief(id, layer) };
}));
const boroughPlans = [
  ['bronx', 'Bronx'],
  ['brooklyn', 'Brooklyn'],
  ['manhattan', 'Manhattan'],
  ['queens', 'Queens'],
  ['staten-island', 'Staten Island'],
].map(([borough, name]) => {
  const filename = `flow-nyc-${borough}-halal-investing-plan.txt`;
  const plan = buildBoroughInvestingPlan(borough);
  return { borough, name, filename, path: boroughPlanDirectory + '/' + filename,
    documentPath: boroughPlanDirectory + '/' + borough, plan, content: formatActionPlan(plan, []) };
});
const scopedPilots = boroughPlans.map(({ borough, name, documentPath }) => ({
  borough, name, launchPlanPath: documentPath, path: '/nyc/investing/pilot/' + borough,
  cardPath: `/nyc/investing/pilot/field-card-${borough}.html`,
  cardFilename: `flow-nyc-screening-field-card-${borough}.html`,
}));
const scopedPaidPilots = scopedPilots.map(({ borough, name, path: screeningPath, launchPlanPath }) => {
  const path = '/nyc/investing/paid-pilots/' + borough;
  const resultFilename = `flow-nyc-${borough}-paid-pilot-comparison.txt`;
  const worksheetFilename = `flow-nyc-${borough}-paid-pilot-worksheet.txt`;
  return { borough, name, path, screeningPath, launchPlanPath, resultFilename, worksheetFilename, worksheetPath: path + '/' + worksheetFilename };
});
const localizedFieldCards = [
  { language: 'bn', copy: screeningBengali, boroughNames: bengaliBoroughNames },
  { language: 'ar', copy: screeningArabic, boroughNames: arabicBoroughNames },
].flatMap(locale => [{ path: '/nyc/investing/pilot' }, ...scopedPilots].map(({ borough, path: pilotPath }) => {
  const suffix = (borough ? '-' + borough : '') + '-' + locale.language + '.html';
  return {
    ...locale, borough, pilotPath, path: '/nyc/investing/pilot/field-card' + suffix,
    filename: 'flow-nyc-screening-field-card' + suffix, content: renderScreeningFieldCard(borough, locale.language),
  };
}));
const fieldCards = [
  { ...screeningFieldCard, content: renderScreeningFieldCard() },
  ...scopedPilots.map(({ borough, cardPath, cardFilename }) => ({ path: cardPath, filename: cardFilename, content: renderScreeningFieldCard(borough) })),
  ...localizedFieldCards,
];
const targets = ['/nyc/investing', '/nyc/muslim-markets', '/nyc/industries', '/nyc/investing/pilot', paidPilotPath, buyerBriefPath,
  ...NYC_SECTORS.map(sector => '/nyc/industries/' + sector.code), ...boroughPlans.map(({ documentPath }) => documentPath),
  ...scopedPilots.map(({ path }) => path), ...scopedPaidPilots.map(({ path }) => path), boroughPlanDirectory];
const textDownloads = [
  [checklistTextPath, defaultChecklist],
  ...screeningExampleViews.map(view => [screeningExampleDownloadPath(view), formatScreeningExample(view)]),
  [paidPilotWorksheetPath, formatPaidPilotWorksheet()],
  ...scopedPaidPilots.map(({ borough, worksheetPath }) => [worksheetPath, formatPaidPilotWorksheet(borough)]),
  [investingResearchDownloadPath, investingResearchText()],
  [cashSettings.downloadPath, formatCashSettings()],
  [buyerBriefDownloadPath, procurementNotes().join('\n')],
  [atlasBriefPath, formatNYCAtlasBrief()],
  ...boroughNotes.map(({ path, content }) => [path, content]),
  ...boroughPlans.map(({ path, content }) => [path, content]),
  ...sectorBriefs.map(({ path, content }) => [path, content]),
];
const missingBriefPaths = [
  '/nyc/industries/31/flow-nyc-industry-31.txt',
  '/nyc/industries/31-33/flow-nyc-industry-52.txt',
  '/nyc/industries/flow-nyc-industry-52.txt',
  '/nyc/investing/flow-nyc-industry-52.txt',
  '/nyc/flow-nyc-city-buyers.txt',
  buyerBriefPath + '/unknown.txt',
  boroughPlanDirectory + '/flow-nyc-unknown-halal-investing-plan.txt',
  '/nyc/investing/flow-nyc-queens-halal-investing-plan.txt',
  boroughNoteDirectory + '/flow-nyc-queens-unknown.txt',
  boroughNoteDirectory + '/flow-nyc-unknown-households.txt',
  '/nyc/muslim-markets/flow-nyc-queens-households.txt',
  '/nyc/investing/pilot/field-card-unknown.html',
  '/nyc/investing/pilot/field-card-unknown-bn.html',
  '/nyc/investing/pilot/field-card-bn-queens.html',
  '/nyc/investing/pilot/field-card-unknown-ar.html',
  '/nyc/investing/pilot/field-card-ar-queens.html',
  '/nyc/investing/pilot/queens/field-card-queens.html',
  '/nyc/investing/paid-pilots/unknown/flow-nyc-unknown-paid-pilot-worksheet.txt',
  '/nyc/investing/paid-pilots/queens/flow-paid-pilot-worksheet.txt',
  '/nyc/investing/paid-pilots/flow-nyc-queens-paid-pilot-worksheet.txt',
];

test('Vercel preserves the investing workbook and all six market brief filenames', async () => {
  const config = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url), 'utf8'));
  for (const file of [marketEvidenceFile, marketBriefFile(), ...boroughGeography.map(row => marketBriefFile(row.id))]) {
    const rule = config.headers.find(item => item.source === file.url) ??
      config.headers.find(item => item.source === '/nyc/investing/market-brief-:borough([a-z-]+).pdf');
    const borough = file.url.match(/market-brief-([a-z-]+)\.pdf$/)?.[1];
    assert.equal(rule.source.replace(':borough([a-z-]+)', borough), file.url);
    const header = rule.headers.find(item => item.key === 'Content-Disposition');
    assert.equal(header.value.replace(':borough', borough), `attachment; filename="${file.download}"`);
  }
});

test('Vercel serves all eighteen field cards inline with their exact offline filenames', async () => {
  const config = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url), 'utf8'));
  assert.deepEqual(screeningFieldCardFor(), screeningFieldCard);
  assert.deepEqual(config.headers.filter(rule => rule.source.startsWith('/nyc/investing/pilot/field-card'))
    .map(rule => rule.source).sort(), fieldCards.map(card => card.path).sort());
  for (const { path, filename } of fieldCards) {
    const route = config.headers.find(rule => rule.source === path);
    const disposition = route?.headers.find(header => header.key.toLowerCase() === 'content-disposition');
    assert.equal(disposition?.value, `inline; filename="${filename}"`, path);
  }
});

test('scoped pilot documents pair the same question with their own blank offline field card', async () => {
  const template = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const render = path => renderNycResearchPage(template, nycResearchPages.find(page => page.path === path));
  const citywide = render('/nyc/investing/pilot');
  assert.doesNotMatch(citywide, /Collection location|field-card-(bronx|brooklyn|manhattan|queens|staten-island)/);
  assert.ok(citywide.includes(`href="${screeningFieldCard.path}" download="${screeningFieldCard.filename}"`));
  for (const { borough, name, path, launchPlanPath, cardPath, cardFilename } of scopedPilots) {
    assert.deepEqual(screeningFieldCardFor(borough), { path: cardPath, filename: cardFilename });
    const pilot = render(path);
    assert.ok(pilot.includes('<h1 id="flow-research-heading">Test a $5 screening subscription</h1>'));
    assert.ok(pilot.includes(`<title>${name} screening pilot · Flow</title>`));
    assert.ok(pilot.includes(`<strong>Collection location · ${name}</strong>`));
    assert.match(pilot, /Count only interviews held in this borough\. Participants may live anywhere/);
    assert.ok(pilot.includes(`<h2 id="flow-screening-question">${screeningQuestion}</h2>`));
    for (const { label, detail } of screeningOptions) assert.ok(pilot.includes(label) && pilot.includes(detail));
    assert.ok(pilot.includes(`<a href="${cardPath}">Open the field card</a>`));
    assert.ok(pilot.includes(`<a href="${cardPath}" download="${cardFilename}">Save for offline use</a>`));
    assert.ok(pilot.includes(`href="${launchPlanPath}">Back to `));
    assert.ok(render(launchPlanPath).includes(`href="${path}">Run the one-question screening test</a>`));

    const card = renderScreeningFieldCard(borough);
    const scope = `\n  <p><strong>Collection location · ${name}</strong><br>Count only interviews held in this borough. Participants may live anywhere.</p>`;
    assert.ok(card.includes(scope));
    assert.equal(card.replace(scope, '').replace(`<title>${name} stock screening field card · Flow</title>`,
      '<title>NYC stock screening field card · Flow</title>'), renderScreeningFieldCard(), borough);
    assert.deepEqual(getNycResearchMetadata('#' + path + '/?test=ignored'), getNycResearchMetadata(path));
  }
  assert.equal(getNycResearchMetadata('/nyc/investing/pilot/unknown'), null);
});

test('every static screening pilot and printable field card use the same optional offer example', async () => {
  const template = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const paths = ['/nyc/investing/pilot', ...scopedPilots.map(({ path }) => path)];
  const offer = /<details class="flow-screening-offer"><summary>([^<]+)<\/summary>([\s\S]+?)<\/details>/g;
  const { context, free, monthly, alert, limit } = screeningOfferExample;
  for (const [index, path] of paths.entries()) {
    const pilot = renderNycResearchPage(template, nycResearchPages.find(page => page.path === path));
    const card = fieldCards[index].content;
    const [pilotOffer, ...extraPilotOffers] = pilot.matchAll(offer);
    const [cardOffer, ...extraCardOffers] = card.matchAll(offer);
    assert.ok(pilotOffer && cardOffer, path);
    assert.equal(extraPilotOffers.length + extraCardOffers.length, 0, path);
    assert.equal(pilotOffer[1], 'See what each option includes', path);
    assert.equal(cardOffer[0], pilotOffer[0], path);
    for (const text of [context, free.label, free.text, monthly.label, monthly.text, alert, limit]) {
      assert.ok(pilotOffer[2].includes(text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')), text);
    }
    assert.doesNotMatch(pilotOffer[2], /<(?:a|form|input|button|script)\b|\?/i);
    for (const [document, example] of [[pilot, pilotOffer], [card, cardOffer]]) {
      const scenarioIndex = document.indexOf(screeningScenario);
      assert.ok(scenarioIndex >= 0 && scenarioIndex < example.index, path);
      const remaining = document.slice(example.index + example[0].length);
      assert.ok(remaining.includes('<li><strong>' + screeningOptions[0].label + '</strong>'), path);
      assert.equal(document.split(screeningQuestion).length - 1, 1, path);
    }
    const saveCard = `<a href="${fieldCards[index].path}" download="${fieldCards[index].filename}">Save for offline use</a>`;
    const saveCardIndex = pilot.indexOf(saveCard);
    assert.ok(saveCardIndex >= 0 && saveCardIndex < pilot.indexOf(screeningQuestion), path);
    const printExample = card.match(/<section class="flow-screening-offer-print"[^>]*>\s*<h2[^>]*>([^<]+)<\/h2>([\s\S]+?)\s*<\/section>/);
    assert.ok(printExample, path);
    assert.deepEqual(printExample.slice(1), pilotOffer.slice(1), path);
    assert.match(card, /@media print\s*\{[\s\S]*?\.flow-screening-offer \{ display: none; \}[\s\S]*?\.flow-screening-offer-print \{ display: block;/);
    assert.ok(card.indexOf('class="tally"') > printExample.index, path);
    assert.equal([...card.matchAll(/<i><\/i>/g)].length, screeningLimit * screeningOptions.length, path);
    assert.ok(card.includes(`href="${screeningSource.url}"`), path);
  }
});

test('Bengali and Arabic field cards preserve language, directions, choices and anonymous tallies without JavaScript', async () => {
  const template = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  for (const { language, copy, boroughNames, borough, pilotPath, path, filename, content } of localizedFieldCards) {
    const { question, scenario, options, example, card } = copy;
    assert.deepEqual(screeningFieldCardFor(borough, language), { path, filename });
    const pilot = renderNycResearchPage(template, nycResearchPages.find(page => page.path === pilotPath));
    const direction = language === 'ar' ? ' dir="rtl"' : '';
    const languageAttributes = `lang="${language}" hreflang="${language}"${direction}`;
    assert.ok(pilot.includes(`<a href="${path}" ${languageAttributes}>${card.openLabel}</a>`), path);
    assert.ok(pilot.includes(`<a href="${path}" download="${filename}" ${languageAttributes}>${card.saveLabel}</a>`), path);
    assert.ok(content.includes(`<html lang="${language}"${direction}><head><meta charset="utf-8">`), path);
    const location = borough ? `${card.location} · ${boroughNames[borough]}` : null;
    const pageTitle = borough ? `${boroughNames[borough]} · ${card.title}` : card.title;
    assert.ok(content.includes(`<title>${pageTitle}</title>`), path);
    if (location) assert.ok(content.includes(`<p><strong>${location}</strong><br>${card.locationScope}</p>`), path);
    else assert.ok(!content.includes(card.locationScope), path);
    assert.ok(content.includes(`<h1>${question}</h1>`), path);
    assert.ok(content.includes(`<p>${scenario} ${card.instructions}</p>`), path);
    assert.ok(content.includes(`<summary>${example.summary}</summary>`), path);
    assert.ok(content.includes(`<h2 id="flow-screening-offer-heading">${example.summary}</h2>`), path);
    for (const text of [example.context, example.free.text, example.monthly.text, example.alert, example.limit]) {
      assert.equal(content.split(text).length - 1, 2, text);
    }
    for (const { label, detail } of options) {
      assert.ok(content.includes(`<li><strong>${label}</strong><p>${detail}</p></li>`), path);
      assert.ok(content.includes(`<th scope="row">${label}</th><td aria-label="${card.blankTally}">`), path);
    }
    assert.ok(content.includes(`<p>${card.tallyInstructions}</p>`), path);
    assert.ok(content.includes(`<p>${card.scope}</p>`), path);
    assert.ok(content.includes(`href="${screeningSource.url}">${card.sourceTitle}</a>`), path);
    assert.equal([...content.matchAll(/<i><\/i>/g)].length, screeningLimit * options.length, path);
    assert.doesNotMatch(content, /<(?:script|form|input|textarea|iframe|img)\b|<link rel="stylesheet"/i);
    if (language === 'ar') {
      assert.ok(pilot.includes('aria-label="Arabic field card" dir="rtl"'), path);
      assert.match(options[1].detail, /٥\s+دولارات أمريكية شهريًا/);
      assert.match(example.monthly.text, /٢٠٪/);
      assert.match(example.monthly.text, /١٢٠/);
      assert.match(example.monthly.text, /٢٤/);
      assert.match(example.alert, /١٥٪.*٢٠٪/);
    }
  }
});

test('paid pilot documents keep worksheets, next steps and collection scope with their borough', async () => {
  const template = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const render = path => renderNycResearchPage(template, nycResearchPages.find(page => page.path === path));
  assert.deepEqual(paidPilotRoute(), {
    path: paidPilotPath,
    resultFilename: paidPilotResultFilename,
    worksheetFilename: paidPilotWorksheetFilename,
    worksheetPath: paidPilotWorksheetPath,
  });
  assert.equal(readPaidPilotBorough(paidPilotPath), undefined);
  const generic = render(paidPilotPath);
  assert.ok(generic.includes('Collection location · Borough unspecified'));
  assert.ok(generic.includes(`href="${paidPilotWorksheetPath}" download="${paidPilotWorksheetFilename}"`));
  assert.ok(generic.includes('href="/nyc/investing/pilot">Back to the screening test</a>'));
  assert.ok(render('/nyc/investing/pilot').includes(`href="${paidPilotPath}">Compare paid pilots</a>`));
  assert.doesNotMatch(generic, /flow-nyc-[a-z-]+-paid-pilot-worksheet\.txt/);

  for (const { borough, name, path, resultFilename, worksheetFilename, worksheetPath, screeningPath, launchPlanPath } of scopedPaidPilots) {
    assert.deepEqual(paidPilotRoute(borough), { path, resultFilename, worksheetFilename, worksheetPath });
    assert.equal(readPaidPilotBorough(path), borough);
    assert.equal(readPaidPilotBorough(worksheetPath), undefined);
    assert.equal(getNycResearchMetadata(worksheetPath), null);
    assert.deepEqual(getNycResearchMetadata('#' + path + '/?marker=ignored'), getNycResearchMetadata(path));
    const html = render(path);
    const worksheet = formatPaidPilotWorksheet(borough);
    assert.ok(html.includes(`<title>${name} paid pilot comparison · Flow</title>`));
    assert.ok(html.includes(`<link rel="canonical" href="${origin}${path}" />`));
    assert.ok(html.includes('<h1 id="flow-research-heading">Compare paid pilots</h1>'));
    assert.ok(html.includes(`Collection location · ${name}. Use results collected in this borough. Participants may live anywhere.`));
    assert.ok(worksheet.includes(`Collection location · ${name}`));
    assert.match(worksheet, /Participants may live anywhere/);
    assert.notEqual(worksheet, formatPaidPilotWorksheet());
    assert.ok(html.includes(`href="${worksheetPath}" download="${worksheetFilename}">Download blank worksheet</a>`));
    assert.ok(html.includes(`href="${worksheetPath.slice(0, -4)}.xlsx" download="${worksheetFilename.slice(0, -4)}.xlsx">Download blank Excel workbook</a>`));
    assert.ok(html.includes(`href="${screeningPath}">Back to the screening test</a>`));
    assert.ok(html.includes(`href="${launchPlanPath}">Back to the launch plan</a>`));
    assert.ok(render(screeningPath).includes(`href="${path}">Compare paid pilots</a>`));
    assert.ok(render(launchPlanPath).includes(`href="${path}">Compare paid pilot results</a>`));
    assert.ok(html.includes(`<summary>${paidPilotTerms.title}</summary>`));
    for (const source of [...paidPilotTerms.sources, paidPilotPaymentSource]) {
      assert.ok(html.includes(`href="${source.url}"`), source.title);
      assert.ok(worksheet.includes(source.url), source.title);
    }
  }

  for (const invalid of ['hempstead', 'Queens', 'queens//', 'queens/extra']) {
    const path = paidPilotPath + '/' + invalid;
    assert.equal(readPaidPilotBorough(path), undefined);
    assert.equal(getNycResearchMetadata(path), null);
  }
  assert.equal(readPaidPilotBorough(paidPilotPath + '/queens?borough=bronx'), undefined);
  assert.deepEqual(getNycResearchMetadata(paidPilotPath + '/queens?borough=bronx'), getNycResearchMetadata(paidPilotPath + '/queens'));
});

test('all six native paid pilot pages show the fictional receipt and paper rehearsal', async () => {
  const template = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const { title, notice, receipt, task, stopped } = paidPilotRehearsal;
  for (const path of [paidPilotPath, ...scopedPaidPilots.map(pilot => pilot.path)]) {
    const html = renderNycResearchPage(template, nycResearchPages.find(page => page.path === path));
    const rehearsal = html.match(new RegExp(`<details><summary>${paidPilotTerms.title}</summary>[\\s\\S]*?<details class="flow-paid-pilot-locations">`))?.[0];
    assert.ok(rehearsal, path);
    assert.ok(rehearsal.includes(`<details><summary>${title}</summary>`), path);
    for (const { label, value } of Object.values(receipt)) {
      assert.ok(rehearsal.includes(`<dt>${label}</dt><dd>${value}</dd>`), path);
    }
    for (const line of [notice, task, stopped]) assert.ok(rehearsal.includes(`<p>${line}</p>`), path);
    assert.match(rehearsal, /<details><summary>Read the sample confirmation<\/summary>/);
    assert.doesNotMatch(rehearsal, /<(?:button|form|input)\b/);
  }
});

test('static paid pilots link to every collection location without obscuring the worksheet or payment terms', async () => {
  const template = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const render = path => renderNycResearchPage(template, nycResearchPages.find(page => page.path === path));
  const locations = [{ name: 'Borough unspecified', path: paidPilotPath }, ...scopedPaidPilots];
  for (const { path } of locations) {
    const html = render(path);
    const locationPicker = /<details class="flow-paid-pilot-locations"><summary>Change collection location<\/summary>([\s\S]*?)<\/details>/.exec(html);
    assert.ok(locationPicker, path);
    assert.ok(locationPicker[1].includes('aria-label="Collection locations"'));
    const links = [...locationPicker[1].matchAll(/<a href="([^"]+)"( aria-current="page")?>([^<]+)<\/a>/g)];
    assert.deepEqual(links.map(([, href, current, name]) => [name, href, Boolean(current)]),
      locations.map(location => [location.name, location.path, location.path === path]));
    const worksheet = html.indexOf('>Download blank worksheet</a>');
    const terms = html.indexOf(`<summary>${paidPilotTerms.title}</summary>`);
    assert.ok(worksheet > 0 && worksheet < terms && terms < locationPicker.index);
    assert.ok(locationPicker.index < html.indexOf('After making the offer to two groups'));
  }
  assert.doesNotMatch(render('/nyc/investing/pilot/queens'), /Change collection location/);
});

function pdfAndTextLinks(path, filename, title) {
  return [
    [path.replace(/\.txt$/, '.pdf'), filename.replace(/\.txt$/, '.pdf'), `${title} (PDF)`],
    [path, filename, title],
  ];
}

test('the static atlas offers a citywide brief and all 35 field notes through native download links', async () => {
  const template = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const atlas = renderNycResearchPage(template, nycResearchPages.find(page => page.path === '/nyc/muslim-markets'));
  assert.ok(atlas.includes(`${brooklynFinancialEducation.title} · ${brooklynFinancialEducation.period}`));
  assert.match(atlas, /saving and budgeting/i);
  for (const { url } of brooklynFinancialEducation.sources) assert.ok(atlas.includes(`href="${url}"`));
  const citywideLink = `<a href="${atlasBriefPath}" download="${atlasBriefFilename}">Download citywide brief</a>`;
  const citywideIndex = atlas.indexOf(citywideLink);
  const notesStart = atlas.indexOf('<details class="flow-atlas-notes" id="borough-field-notes">');
  const launchPlansStart = atlas.indexOf('<details class="flow-borough-plans"');
  assert.ok(citywideIndex > atlas.indexOf('<h1') && citywideIndex < notesStart && notesStart < launchPlansStart);
  const notes = atlas.slice(notesStart, launchPlansStart);
  assert.match(notes, /<summary>Download borough field notes<\/summary>/);
  const boroughGroups = [...notes.matchAll(/<details><summary>([^<]+)<\/summary><ul>([\s\S]*?)<\/ul><\/details>/g)];
  assert.deepEqual(boroughGroups.map(group => group[1]), boroughGeography.map(({ name }) => name));
  assert.equal(boroughNotes.length, 35);
  assert.equal((notes.match(/ download="/g) || []).length, 70);
  for (const [, borough, group] of boroughGroups) {
    const links = [...group.matchAll(/<a href="([^"]+)" download="([^"]+)">([^<]+)<\/a>/g)].map(match => match.slice(1));
    assert.deepEqual(links, boroughNotes.filter(note => note.borough === borough)
      .flatMap(({ path, filename, layer }) => pdfAndTextLinks(path, filename, atlasLayerLabels[layer])));
  }
});

test('the static atlas offers exactly five unfilled borough launch plans in a native disclosure', async () => {
  const template = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const render = path => renderNycResearchPage(template, nycResearchPages.find(page => page.path === path));
  const atlas = render('/nyc/muslim-markets');
  const downloadPanel = atlas.match(/<details class="flow-borough-plans" id="borough-investing-plans">\s*<summary>Download borough investing launch plans<\/summary>([\s\S]*?)<\/details>/)?.[1];
  assert.ok(downloadPanel);
  const links = [...downloadPanel.matchAll(/<a href="([^"]+)" download="([^"]+)">([^<]+)<\/a>/g)].map(match => match.slice(1));
  assert.deepEqual(links, boroughPlans.flatMap(({ name, path, filename }) => pdfAndTextLinks(path, filename, 'Download ' + name + ' plan')));
  assert.equal(new Set(boroughPlans.map(({ content }) => content)).size, 5);
  for (const { name, content } of boroughPlans) {
    assert.ok(content.includes(name));
    assert.match(content, /^0 of [1-9]\d* tasks complete$/m);
    assert.doesNotMatch(content, /^\[x\]/mi);
  }
  assert.ok(render('/nyc/investing').includes(`<a href="${boroughPlanDirectory}">Choose a borough investing plan</a>`));
});

test('the borough chooser serves five native plan links in geographic order and links to the evidence, products and atlas', async () => {
  const template = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const page = nycResearchPages.find(item => item.path === boroughPlanDirectory);
  assert.ok(page);
  const html = renderNycResearchPage(template, page);
  assert.ok(html.includes(`<h1 id="flow-research-heading">${boroughChooserHeading}</h1>`));
  assert.ok(html.includes(`<p>${boroughChooserDescription}</p>`));
  assert.doesNotMatch(html, /<h2>Primary sources<\/h2>/);
  const navContents = label => {
    const contents = html.split(`aria-label="${label}">`)[1]?.split('</nav>')[0];
    assert.ok(contents, label);
    return contents;
  };
  assert.deepEqual(boroughPlanPreviews, {
    bronx: 'Saving and debt workshop',
    brooklyn: 'Housing finance at the Habibi Tech Summit',
    manhattan: 'Stock screening at Baruch College',
    queens: 'Investing workshop at the Queens Museum',
    'staten-island': 'Adviser-led halal investing in 2019',
  });
  const evidenceSources = {
    bronx: NYC_SOURCES.mcn.url,
    brooklyn: NYC_SOURCES.habibiTech.url,
    manhattan: baruchScreeningPractice.sources[0].url,
    queens: NYC_SOURCES.queensMuseumRecap.url,
    'staten-island': 'https://thehajdarigroup.com/the-hajdari-group-opens-new-branch-on-staten-island/',
  };
  const options = [...navContents('Borough plans').matchAll(/<a href="([^"]+)" aria-labelledby="([^"]+)" aria-describedby="([^"]+)">([\s\S]*?)<\/a>/g)];
  assert.equal(options.length, boroughPlans.length);
  for (const [index, { borough, name, documentPath }] of boroughPlans.entries()) {
    const [, href, labelId, evidenceId, tile] = options[index];
    assert.equal(href, documentPath);
    assert.ok(tile.includes(`<strong id="${labelId}">${name}</strong>`));
    assert.ok(tile.includes(`<small id="${evidenceId}">${boroughPlanPreviews[borough]}</small>`));
    const planPage = renderNycResearchPage(template, nycResearchPages.find(item => item.path === documentPath));
    assert.ok(planPage.includes(`href="${evidenceSources[borough]}"`), borough);
  }
  const comparison = [...navContents('Compare investing options').matchAll(/<a href="([^"]+)">([^<]+)<\/a>/g)].map(match => match.slice(1));
  assert.deepEqual(comparison, [
    ['/nyc/investing#fi-demand', 'See NYC investing evidence'],
    ['/nyc/investing#fi-products', 'Compare investing products'],
    ['/nyc/muslim-markets', 'Compare boroughs on the atlas'],
  ]);

  const title = boroughChooserHeading + ' · Flow';
  const metadata = { path: boroughPlanDirectory, heading: boroughChooserHeading, title, description: boroughChooserDescription };
  for (const route of [boroughPlanDirectory, boroughPlanDirectory + '/', boroughPlanDirectory + '?source=fixture', '#' + boroughPlanDirectory]) {
    assert.deepEqual(getNycResearchMetadata(route), metadata);
  }
  assert.ok(html.includes(`<link rel="canonical" href="${origin}${boroughPlanDirectory}" />`));
  assert.ok(html.includes(`<meta property="og:title" content="${title}" />`));
  assert.ok(html.includes(`<meta property="og:url" content="${origin}${boroughPlanDirectory}" />`));
  assert.ok(html.includes(`<meta property="og:description" content="${boroughChooserDescription}" />`));
});

test('each borough page offers its own two-page brief and the five-borough workbook without scripts', async () => {
  const template = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const render = path => renderNycResearchPage(template, nycResearchPages.find(item => item.path === path));
  const chooser = render(boroughPlanDirectory);
  const workbook = `href="${marketEvidenceFile.url}" download="${marketEvidenceFile.download}"`;
  assert.ok(chooser.includes(workbook));
  assert.ok(chooser.includes(cellularSource.url));
  for (const row of boroughMarketEvidence) {
    assert.ok(chooser.includes(`<td>${row.share.toFixed(1)}%</td><td>±${row.margin.toFixed(1)}</td>`));
    const html = render(boroughInvestingPlanPath(row.id));
    const file = marketBriefFile(row.id);
    assert.ok(html.includes(`href="${file.url}" download="${file.download}"`));
    assert.ok(html.includes(workbook));
    assert.ok(html.includes(row.check) && html.includes(row.finding));
    assert.ok(html.includes(bankAccessSummary(row.id)) && html.includes(bankAccessReport.url));
    assert.ok(html.includes(row.source.url));
    assert.equal((html.match(/href="\/nyc\/investing\/market-brief[^"]*\.pdf"/g) || []).length, 1);
  }
});

test('each borough document shows all six tasks, local evidence and native next actions', async () => {
  const template = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  for (const { borough, name, filename, path, documentPath, plan } of boroughPlans) {
    const page = nycResearchPages.find(item => item.path === documentPath);
    assert.ok(page, documentPath);
    const html = renderNycResearchPage(template, page);
    const checklist = html.split('<section aria-labelledby="flow-borough-checklist">')[1].split('</section>')[0];
    const localEvidence = html.split('<section aria-labelledby="flow-borough-evidence">')[1].split('</section>')[0];
    assert.equal((checklist.match(/<h4>/g) || []).length, 6);
    for (const phase of plan.phases) {
      assert.ok(checklist.includes(`Day ${phase.day} · ${phase.title}`), documentPath);
      for (const step of phase.steps) {
        const ruleLink = step.id === 'requirements'
          ? '<a href="/nyc/investing#fi-example-rule-change">See a screening rule change</a>' : '';
        assert.ok(checklist.includes(`<li><h4>${step.title}</h4><p>${step.detail}</p>${ruleLink}</li>`), step.title);
      }
    }
    for (const finding of plan.findings) {
      assert.ok(localEvidence.includes(finding.url.replaceAll('&', '&amp;')), finding.title);
      assert.ok(localEvidence.includes(finding.gap.replaceAll('&', '&amp;').replaceAll("'", '&#39;')), finding.title);
    }
    assert.ok(html.includes(`<a href="${path}" download="${filename}">Download the unfilled ${name} plan</a>`));
    assert.ok(html.includes(`href="/nyc/investing/pilot/${borough}"`));
    assert.ok(html.includes(`href="${paidPilotPath}/${borough}"`));
    const atlasQuery = borough === 'manhattan' ? '' : '?borough=' + borough;
    assert.ok(html.includes(`href="/nyc/muslim-markets${atlasQuery}">View ${name} on the borough atlas</a>`));
    assert.ok(html.includes(`<a href="${boroughPlanDirectory}">Choose another borough</a>`));
  }
});

test('borough share metadata matches its clean document and scoped legacy entry links', () => {
  for (const { borough, name, path, documentPath } of boroughPlans) {
    assert.equal(boroughInvestingPlanPath(borough), documentPath);
    assert.equal(readBoroughInvestingPath(documentPath + '/'), borough);
    assert.equal(readBoroughInvestingPath(path), null);
    const metadata = getNycResearchMetadata(documentPath);
    assert.equal(metadata?.heading, name + ' halal investing launch plan');
    assert.equal(metadata?.path, documentPath);
    assert.deepEqual(getNycResearchMetadata(documentPath + '/?day=60'), metadata);
    assert.deepEqual(getNycResearchMetadata('#/entry/new-york?industry=52&borough=' + borough), metadata);
    assert.deepEqual(getNycResearchMetadata('#/entry/new-york?industry=52&borough=' + borough + '&day=90'), metadata);
  }
  assert.equal(readBoroughInvestingPath(boroughPlanDirectory + '/unknown'), null);
  for (const route of ['#/entry/new-york', '#/entry/new-york?industry=52', '#/entry/new-york?industry=52&borough=unknown',
    '#/entry/new-york?industry=72&borough=queens', '#/entry/boston?industry=52&borough=queens',
    '#/entry/new-york#industry=52&borough=queens', boroughPlanDirectory + '/unknown', boroughPlanDirectory + '/queens//']) {
    assert.equal(getNycResearchMetadata(route), null, route);
  }
});

test('static city buyers presents dated, sourced procurement evidence and a native download', async () => {
  assert.equal(buyerBriefPath, '/nyc/city-buyers');
  assert.equal(buyerBriefFilename, 'flow-nyc-city-buyers.txt');
  assert.equal(buyerBriefDownloadPath, '/nyc/city-buyers/flow-nyc-city-buyers.txt');
  const page = nycResearchPages.find(entry => entry.path === buyerBriefPath);
  const { path, title, heading, description } = page;
  assert.equal(heading, 'New York City buyers');
  assert.equal(title, 'New York City buyers · Flow');
  assert.deepEqual(getNycResearchMetadata(path + '/?view=other'), { path, title, heading, description });
  assert.equal(getNycResearchMetadata(buyerBriefDownloadPath), null);
  assert.equal(getNycResearchMetadata('#/nyc/sources?topic=buyers'), null);

  const template = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const html = renderNycResearchPage(template, page);
  const main = html.match(/<main class="flow-research-document"[^>]*>([\s\S]*?)<\/main>/)[1];
  assert.ok(main.includes('<h1 id="flow-research-heading">New York City buyers</h1>'));
  assert.ok(main.includes(`<a href="${buyerBriefDownloadPath}" download="${buyerBriefFilename}">Download city buyer notes</a>`));
  assert.ok(main.includes('NYC mayoral agencies · July 1, 2025–June 30, 2026'));
  assert.ok(main.includes('209,352 procurement transactions · $35.9B in awarded procurement value (USD).'));
  assert.ok(main.includes(procurementReport.source.limit));
  assert.equal((main.match(/<th scope="row">/g) ?? []).length, 6);
  assert.match(main, /<th scope="row">Goods<\/th>\s*<td>119,174<\/td><td>\$3\.6B<br><small>10%<\/small><\/td>/);
  assert.ok(main.includes(goodsBuyerExample.reading));
  assert.ok(main.includes(goodsBuyerExample.action));
  assert.match(main, /href="[^"]+\/AppendixC_2026\.xlsx"/);
  for (const source of [...goodsBuyerExample.sources, ...procurementReport.references]) assert.ok(main.includes(`href="${source.url}"`));

  const school = main.split(`<details><summary>${schoolFoodExample.title}</summary>`)[1]?.split('</details>')[0];
  assert.ok(school?.includes(`href="${schoolFoodExample.source.url}"`));
  assert.ok(school.includes(schoolFoodExample.period));
  assert.ok(school.includes(summerHalalMeals.supplierCheck));
  assert.ok(school.includes(summerHalalMeals.limit));
  assert.ok(school.includes(`${summerHalalMeals.total} listed summer halal meal locations citywide`));
  assert.ok(school.includes('href="/nyc/muslim-markets?layer=schools#summer-halal-meal-locations"'));
  assert.ok(school.includes(schoolMealRequests.reading));
  assert.ok(school.includes(`href="${schoolMealRequests.report.url}"`));
  assert.ok(school.includes(`href="${schoolMealRequests.source.url}"`));
  assert.doesNotMatch(school, /<table/);
  const notes = procurementNotes().join('\n');
  for (const passage of [procurementReport.source.limit, goodsBuyerExample.reading, schoolFoodExample.reading, schoolFoodExample.source.url,
    summerHalalMeals.supplierCheck, schoolMealRequests.reading, schoolMealRequests.report.url, schoolMealRequests.source.url]) {
    assert.ok(notes.includes(passage), passage);
  }
});

test('the static atlas lists historical summer halal meal locations by borough with original sources', async () => {
  const template = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const html = renderNycResearchPage(template, nycResearchPages.find(page => page.path === '/nyc/muslim-markets'));
  const mealPanel = html.match(/<details class="flow-summer-halal-meals">([\s\S]+?)<\/details>/)?.[1];
  assert.ok(mealPanel);
  assert.ok(mealPanel.includes(`<summary id="summer-halal-meal-locations">${summerHalalMeals.title}</summary>`));
  assert.ok(mealPanel.includes(`<caption>${summerHalalMeals.period}</caption>`));
  assert.match(mealPanel, /<th scope="col">Listed locations<\/th>/);
  const rows = [...mealPanel.matchAll(/<tr><th scope="row">([^<]+)<\/th><td>(\d+)<\/td><\/tr>/g)];
  assert.deepEqual(rows.map(([, borough, count]) => [borough, Number(count)]),
    [...boroughGeography.map(({ id, name }) => [name, summerHalalMeals.counts[id]]), ['Citywide', summerHalalMeals.total]]);
  for (const evidence of [summerHalalMeals.method, summerHalalMeals.limit, summerHalalMeals.queensNote]) assert.ok(mealPanel.includes(evidence));
  for (const source of summerHalalMeals.sources) assert.ok(mealPanel.includes(`href="${source.url}"`));
  assert.ok(mealPanel.includes(`<a href="${buyerBriefPath}">Explore City buyers</a>`));
});

test('the static industry directory asks visitors to choose among 20 described sector links', async () => {
  const template = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const directory = nycResearchPages.find(page => page.path === '/nyc/industries');
  const html = renderNycResearchPage(template, directory);
  assert.ok(html.includes('<title>New York City industry research · Flow</title>'));
  assert.ok(html.includes(`<link rel="canonical" href="${origin}/nyc/industries" />`));
  const main = html.match(/<main class="flow-research-document"[^>]*>([\s\S]*?)<\/main>/)[1];
  assert.ok(main.includes('<h1 id="flow-research-heading">New York City industry research</h1>'));
  assert.ok(main.includes(`<a href="${buyerBriefPath}">Explore City buyers</a>`));
  assert.ok(main.includes('<h2 id="flow-industry-choices-heading">Choose an industry</h2>'));
  const choices = main.match(/<nav class="flow-industry-choices" aria-labelledby="flow-industry-choices-heading">([\s\S]*?)<\/nav>/)[1];
  const links = [...choices.matchAll(/<a href="([^"]+)" aria-labelledby="([^"]+)" aria-describedby="([^"]+)">\s*<strong id="\2">([^<]+)<\/strong><small id="\3">([^<]+)<\/small>/g)];
  assert.equal(links.length, 20);
  assert.equal((choices.match(/<a href=/g) ?? []).length, 20);
  assert.deepEqual(links.map(([, url, , , title, example]) => [url, title, example]), NYC_SECTORS.map(sector =>
    ['/nyc/industries/' + sector.code, sector.title, sector.example]));
  assert.equal(new Set(links.flatMap(([, , titleId, exampleId]) => [titleId, exampleId])).size, 40);
  assert.doesNotMatch(main, /<table\b|download=|flow-nyc-industry-72\.txt|Business activity measures|Change in payroll jobs|Employer openings and closings|Build an entry plan/);
});

test('build-time research pages use the fixed public paths and original sector and source metadata', () => {
  assert.equal(targets.length, new Set(targets).size);
  assert.deepEqual(nycResearchPages.map(page => page.path), targets);
  assert.equal(new Set(nycResearchPages.map(page => page.description)).size, targets.length);
  assert.ok(nycResearchPages.filter(page => page.path !== boroughPlanDirectory)
    .every(page => page.sources.length > 0 && page.sources.every(source => new URL(source.url).protocol === 'https:')));

  const [investing, atlas, industries, pilot, paid] = nycResearchPages;
  const sectors = nycResearchPages.filter(page => page.path.startsWith('/nyc/industries/'));
  assert.equal(paid.heading, 'Compare paid pilots');
  assert.ok(paid.sources.some(source => source.url === paidPilotPaymentSource.url));
  assert.ok(pilot.links.some(link => link.url === paid.path));
  assert.ok(investing.links.some(link => link.url === paid.path));
  assert.equal(pilot.heading, 'Test a $5 screening subscription');
  assert.ok(investing.links.some(link => link.url === pilot.path));
  assert.ok(investing.sources.some(source => source.url === 'https://ag.ny.gov/investment-advisers-faq'));
  assert.ok(atlas.sources.some(source => source.url === NYC_SOURCES.usbcci.url));
  assert.ok(atlas.sources.includes(NYC_SOURCES.queensMuseumProgram));
  assert.ok(atlas.sources.includes(NYC_SOURCES.queensMuseumRecap));
  assert.ok(atlas.details.some(detail => /September 23, 2023.*Queens Museum.*Black Muslim heritage/.test(detail)));
  assert.ok(atlas.sources.some(source => source.url === NYC_SOURCES.prri.url));
  assert.ok(atlas.sources.some(source => source.url === NYC_SOURCES.prriMap.url));
  assert.ok(atlas.details.some(detail => detail.includes('3%') && detail.includes('6%')));
  assert.ok(atlas.details.some(detail => detail.includes('Brooklyn and Queens were above') && detail.includes('Staten Island were below')));
  assert.equal(atlas.sources.filter(source => source.url.includes('thearda.com')).length, 5);
  assert.deepEqual(atlas.links, [
    { title: 'Open the investing guide', url: investing.path },
    { title: 'Run the one-question screening test', url: pilot.path },
  ]);
  assert.ok(atlas.details.some(detail => detail.includes('free screening, a proposed $5 monthly plan and neither')
    && detail.includes('printable tally')));
  assert.equal(industries.path, '/nyc/industries');
  const farmPage = sectors.find(page => page.path === '/nyc/industries/11');
  assert.ok(farmPage.details.some(detail => detail.includes('52 farms across New York City')));
  const countyProfiles = farmPage.sources.filter(source => source.id?.startsWith('nass-farms-2022-'));
  assert.equal(countyProfiles.length, 5);
  assert.ok(sectors.filter(page => page !== farmPage).every(page => page.sources.every(source => !countyProfiles.includes(source))));
  for (const page of nycResearchPages) {
    const metadata = getNycResearchMetadata('#' + page.path + '?test=hidden');
    assert.deepEqual(metadata, { path: page.path, heading: page.heading, title: page.title, description: page.description });
  }
  for (const [index, sector] of NYC_SECTORS.entries()) {
    assert.equal(sectors[index].heading, sector.title + ' in New York City');
    assert.ok(sectors[index].details.includes(sector.marketReading));
    assert.ok(sectors[index].sources.some(source => new URL(source.url).searchParams.has('naics')));
    assert.ok(sectors[index].sources.some(source => source.url === NYC_SOURCES.sbsSuppliers.url));
    assert.ok(sectors[index].sources.some(source => source.url === NYC_SOURCES[sector.regulation.sources[0]].url));
  }
});

test('investing fragments target sourced, focusable headings in the initial HTML', async () => {
  const template = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const [investing, ...otherPages] = nycResearchPages;
  const html = renderNycResearchPage(template, investing);
  const nav = html.match(/<nav[^>]*aria-label="In this guide"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
  assert.ok(nav);
  for (const [id, label, heading, finding, source] of [
    ['fi-products', 'Products', 'Compare US products', '<summary>Zoya Pro</summary>', 'https://apps.apple.com/us/app/zoya-halal-investing-app/id1447547610'],
    ['fi-demand', 'NYC demand', 'What the evidence says about NYC demand', '12.7% of a 2014 US Muslim consumer spending estimate', NYC_SOURCES.mcn.url],
    ['fi-checks', 'Launch checks', 'What to check before launch', 'Which firm would execute trades and hold customer assets?', 'https://www.sec.gov/resources-small-businesses/capital-raising-building-blocks/broker-dealers'],
  ]) {
    assert.ok(nav.includes(`<a href="#${id}">${label}</a>`));
    const section = html.split(`<section aria-labelledby="${id}">`)[1]?.split('</section>')[0];
    assert.ok(section?.includes(`<h2 id="${id}" tabindex="-1">${heading}</h2>`));
    assert.ok(section.includes(finding));
    assert.ok(section.includes(`href="${source}"`));
    assert.equal(html.split(`id="${id}"`).length, 2);
  }
  assert.match(html, /nearly \$17 billion in total consumer spending by NYC Muslim households in 2016/);
  assert.match(html, /Current spending on investing tools requires separate local evidence/);
  assert.match(html, /United States · 2,861 adults.*46% reported sometimes or frequently placing buy or sell orders/s);
  assert.match(html, /NFCS_Investor_Survey_Report_White_Paper\.pdf#page=14/);
  assert.match(html, /Among 39 responses labeled New York.*23% selected halal investing/);
  assert.match(html, /href="\/nyc\/investing\/pilot">Run a customer test</);
  const channelSection = html.split('<section aria-labelledby="fi-checks">')[1].split('</section>')[0];
  assert.match(channelSection, /500 NYC residents aged 21–75.*32% cited a professional adviser, 31% YouTube and 29% family/);
  assert.match(channelSection, /charles-schwab-mws-2024-fact-sheet_new-york\.pdf#page=2/);
  assert.match(html, /<h2>Primary sources<\/h2>/);
  for (const page of otherPages) {
    assert.doesNotMatch(renderNycResearchPage(template, page), /aria-label="In this guide"|href="#fi-|id="fi-/);
  }
});

test('the Saudi IPO study appears only as historical launch-method evidence in the guide and download', async () => {
  const template = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const guide = renderNycResearchPage(template, nycResearchPages[0]);
  const demand = guide.split('<section aria-labelledby="fi-demand">')[1].split('</section>')[0];
  const checks = guide.split('<section aria-labelledby="fi-checks">')[1].split('</section>')[0];
  const text = investingResearchText();
  for (const launchChecks of [checks, text.split('What to check before launch')[1]]) {
    assert.match(launchChecks, /Saudi study of IPOs from 2005 to 2017.*16 of the 76 IPOs with both opinions available.*27 of 103 IPOs with at least one opinion missing/);
    assert.match(launchChecks, /identify the reviewer and rulebook and find the source of a rating/);
    assert.match(launchChecks, /U\.S\. screening use and report purchases require separate evidence/);
    assert.ok(launchChecks.includes('https://cma.gov.sa/en/Market/Documents/The_Impact_of_Shari%27a_Compliance_Advices.pdf#page=14'));
    assert.ok(launchChecks.includes('https://doi.org/10.1016/j.pacfin.2019.101211'));
  }
  for (const demandEvidence of [demand, text.split('What the evidence says about NYC demand')[1].split('What to check before launch')[0]]) {
    assert.doesNotMatch(demandEvidence, /16 of the 76 IPOs|101211/);
  }
});

test('initial HTML supplies a separate optional recruiting disclosure and excludes it from demand evidence', async () => {
  const template = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const pilot = nycResearchPages.find(page => page.path === '/nyc/investing/pilot');
  const pilotHtml = renderNycResearchPage(template, pilot);
  const disclosure = pilotHtml.match(/<details><summary>Recruit at New York Fintech Week<\/summary>([\s\S]*?)<\/details>/)?.[1];
  assert.ok(disclosure);
  assert.match(disclosure, /April 12–17, 2027.*Prospective recruiting channel/);
  assert.match(disclosure, /Optional priority placement costs \$1,000 per event per calendar date/);
  const guideHtml = renderNycResearchPage(template, nycResearchPages[0]);
  const demand = guideHtml.split('<section aria-labelledby="fi-demand">')[1].split('</section>')[0];
  const checks = guideHtml.split('<section aria-labelledby="fi-checks">')[1].split('</section>')[0];
  assert.doesNotMatch(demand, /New York Fintech Week/);
  for (const path of ['submit-event', 'priority-listing-terms']) {
    const href = `href="https://www.newyorkfintechweek.org/${path}"`;
    assert.ok(disclosure.includes(href) && checks.includes(href));
  }
});

test('static NYC demand uses the shared Southeast Queens language access evidence and caveats', async () => {
  const template = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const guide = renderNycResearchPage(template, nycResearchPages[0]);
  const demand = guide.split('<section aria-labelledby="fi-demand">')[1].split('</section>')[0];
  const { title, period, finding, question, sources } = queensLanguageAccess;
  for (const text of [title, period, finding, question]) assert.ok(demand.includes(text));
  for (const source of sources) assert.ok(demand.includes(`href="${source.url}">${source.title}</a>`));
  const pilot = renderNycResearchPage(template, nycResearchPages.find(page => page.path === '/nyc/investing/pilot'));
  assert.ok(!pilot.includes(title));
});

test('the non-interactive guide opens with the local takeaway and preserves each source in its evidence group', async () => {
  const template = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const html = renderNycResearchPage(template, nycResearchPages[0]);
  const intro = html.indexOf('<p>' + nycInvestingTakeaway + '</p>');
  const nav = html.indexOf('aria-label="In this guide"');
  assert.ok(intro >= 0 && intro < nav && nav < html.indexOf('<details class="flow-screening-example">'));
  const notes = investingResearchText();
  assert.ok(notes.includes(nycInvestingTakeaway));
  assert.ok(html.includes(`href="${investingResearchDownloadPath}" download="${investingResearchFilename}"`));
  const groups = [...html.matchAll(/<details class="flow-demand-group">([\s\S]*?)<\/details>/g)];
  assert.equal(groups.length, investingEvidence.length);
  assert.equal(investingEvidence[0].title, 'Activity in New York City');
  const statePanel = groups.find(match => match[1].includes('What New York State respondents reported'))?.[1];
  assert.match(statePanel, /38% reported.*outside retirement accounts.*separate question.*45% correctly answered false, 44% answered “don’t know,” and 10% answered true/);
  assert.ok(statePanel.includes('NFCS-2024-State-by-State-Questionnaire.pdf#page=33'));
  assert.ok(statePanel.includes('NFCS-2024-State-by-State-Methodology.pdf#page=2'));
  for (const [index, group] of investingEvidence.entries()) {
    const section = groups[index][1];
    assert.ok(section.includes('<summary><h3>' + group.title));
    assert.ok(section.includes('<small>' + group.findings.length + ' findings</small>'));
    assert.equal((section.match(/<h4>/g) ?? []).length, group.findings.length);
    for (const finding of group.findings) {
      for (const source of finding.sources) {
        assert.ok(section.includes('href="' + source.url.replaceAll('&', '&amp;') + '"'));
        assert.ok(notes.includes(source.url));
      }
    }
  }
  assert.ok(html.includes(brokerIdentityCheck.action) && notes.includes(brokerIdentityCheck.action));
  for (const source of brokerIdentityCheck.sources) assert.ok(html.includes(source.url) && notes.includes(source.url));
});

test('each sector download and static page show the same Census counts, flags, period and scope', async () => {
  const template = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  for (const { code } of NYC_SECTORS) {
    const page = nycResearchPages.find(item => item.path === '/nyc/industries/' + code);
    const data = page.businessDynamics;
    const html = renderNycResearchPage(template, page);
    const panel = html.match(/<details class="flow-business-dynamics">([\s\S]*?)<\/details>/)[1];
    const download = formatNYCSectorBrief(code);
    const reading = businessDynamicsReading(data);
    assert.ok(panel.includes('Employer openings and closings'));
    assert.ok(panel.includes(reading.summary) && download.includes(reading.summary));
    assert.ok(download.includes('Employer openings and closings · March 2022 to March 2023'));
    for (const source of data.sources) assert.ok(panel.includes(source.url) && download.includes(source.url));
    for (const { borough, openings, closings } of reading.rows) {
      assert.ok(panel.includes('<th scope="row">' + borough + '</th><td>' + openings + '</td><td>' + closings + '</td>'));
      assert.ok(download.includes([borough, openings, closings].join(' · ')));
    }
    if (code === '92') assert.doesNotMatch(panel, /<table>/);
    else assert.ok(download.includes(['Five-borough sum', reading.totals.openings, reading.totals.closings].join(' · ')));
  }
});

test('all industry pages link their full brief before the June counts, comparisons and sources', async () => {
  const template = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  for (const page of nycResearchPages) {
    const html = renderNycResearchPage(template, page);
    const panel = html.match(/<details class="flow-jobs-trend">([\s\S]*?)<\/details><\/details>/)?.[1];
    if (!page.jobsTrend) {
      assert.equal(panel, undefined);
      assert.doesNotMatch(html, /download="flow-nyc-industry-/);
      continue;
    }
    const { path, filename } = sectorBriefs.find(item => item.directory === page.path);
    const [pdf] = pdfAndTextLinks(path, filename, 'Download brief');
    const downloadLink = `<a href="${pdf[0]}" download="${pdf[1]}">${pdf[2]}</a>`;
    assert.ok(html.indexOf(downloadLink) > html.indexOf('</h1>'));
    assert.ok(html.indexOf(downloadLink) < html.indexOf('<details class="flow-jobs-trend">'));
    const downloads = [...html.matchAll(/<a href="([^"]+)" download="(flow-nyc-industry-[^"]+)">([^<]+)<\/a>/g)];
    assert.deepEqual(downloads.map(match => match.slice(1)), [
      pdf, ...page.industrySheets.map(file => [file.url, file.download, file.title]),
    ]);
    assert.ok(html.includes('<summary>Download borough tables in Excel</summary>'));
    const brief = formatNYCSectorBrief(page.jobsTrend.sector);
    const reading = jobsTrendReading(page.jobsTrend);
    assert.ok(panel?.startsWith('<summary>Change in payroll jobs</summary>'));
    for (const line of [reading.scope, reading.summary, reading.note]) assert.ok(panel.includes(line) && brief.includes(line));
    assert.ok(panel.includes('<summary>Employment sources</summary>'));
    for (const source of page.jobsTrend.sources) assert.ok(panel.includes(source.url) && brief.includes(source.url));
    const rows = [...reading.rows, { borough: 'Five-borough sum', ...reading.totals }];
    assert.equal(rows.length, 6);
    for (const { borough, prior, current, change } of rows) {
      assert.ok(panel.includes(`<th scope="row">${borough}</th><td>${prior}</td><td>${current}</td><td>${change}</td>`));
      assert.ok(brief.includes([borough, prior, current, change].join(' · ')));
    }
  }
  assert.equal(nycResearchPages.filter(page => page.jobsTrend).length, 20);
});

test('the initial guide links to both dated dividend examples and includes them in its download', async () => {
  const template = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const guide = nycResearchPages.find(page => page.path === '/nyc/investing');
  const html = renderNycResearchPage(template, guide);
  assert.match(html, /href="#fi-purification">See two dividend purification examples</);
  const panel = html.split('<details><summary>' + dividendPurification.heading + '</summary>')[1]?.split('</details>')[0];
  assert.ok(panel?.includes('id="fi-purification"'));
  for (const example of dividendPurification.examples) {
    for (const value of [example.title, example.period, example.calculation, example.responsibility]) {
      assert.ok(panel.includes(value.replaceAll('&', '&amp;')));
    }
    for (const source of example.sources) assert.ok(panel.includes('href="' + source.url + '"'));
  }
  assert.ok(investingResearchText().includes(formatDividendPurification()));
});

test('static investing guide offers direct borough PDFs and ZIPs in one closed disclosure', async () => {
  const template = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const render = path => renderNycResearchPage(template, nycResearchPages.find(page => page.path === path));
  const html = render('/nyc/investing');
  const summary = '<summary>Download by borough</summary>';
  assert.equal(html.split(summary).length, 2);
  const panel = html.match(/<details class="flow-borough-downloads">([\s\S]*?)<\/details>/)?.[1];
  assert.ok(panel?.trimStart().startsWith(summary));
  assert.ok(html.indexOf('<h2>Use this guide</h2>') < html.indexOf(summary));
  assert.ok(html.indexOf(summary) < html.indexOf('aria-label="In this guide"'));
  assert.match(panel, /all products.*\$10,000 balance.*100 shares.*editable Excel/);
  const rows = [...panel.matchAll(/<li>(.*?)<\/li>/g)].map(match => match[1]);
  assert.equal(rows.length, 5);
  assert.equal((panel.match(/<a /g) ?? []).length, 10);
  for (const [index, { id, name }] of boroughGeography.entries()) {
    assert.ok(rows[index].includes(`<strong>${name}</strong>`));
    for (const [label, file] of [['Guide PDF', investingGuideFile(id)], ['Kit ZIP', investingKitFile(id)]]) {
      assert.ok(rows[index].includes(`<a href="${file.url}" download="${file.download}" aria-label="${label} for ${name}">${label}</a>`));
      assert.equal(html.split(`href="${file.url}"`).length, 2);
    }
  }
  for (const path of ['/nyc/investing/pilot', paidPilotPath, boroughPlanDirectory, ...scopedPilots.map(row => row.path), ...scopedPaidPilots.map(row => row.path)]) {
    assert.ok(!render(path).includes(summary), path);
  }
});

test('static cash settings have a closed native disclosure, a Gold-only link and a matching checklist', async () => {
  const template = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const guide = nycResearchPages.find(page => page.path === '/nyc/investing');
  const html = renderNycResearchPage(template, guide);
  const anchor = 'href="#fi-cash-settings">Check uninvested cash</a>';
  const cards = [...html.matchAll(/<details class="flow-investing-product"><summary>([^<]+)<\/summary>([\s\S]*?)<\/details>/g)];
  assert.deepEqual(cards.filter(([, , markup]) => markup.includes(anchor)).map(([, name]) => name), ['Robinhood Gold']);
  assert.equal(html.split(anchor).length, 2);
  const checksSection = html.split('<section aria-labelledby="fi-checks">')[1].split('</section>')[0];
  const panel = checksSection.match(/<details class="flow-cash-settings"><summary>Where does uninvested cash go\?<\/summary>([\s\S]*?)<\/details>/)?.[1];
  assert.ok(panel);
  const { intro, period, example, records, checks, downloadPath, downloadLabel, filename } = cashSettings;
  const escape = text => text.replace(/[&<>"']/g, character =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
  assert.ok(panel.includes(`<p id="fi-cash-settings" tabindex="-1">${escape(intro)}</p>`));
  assert.equal(html.split('id="fi-cash-settings"').length, 2);
  assert.equal(downloadLabel, 'Download the cash checklist');
  assert.ok(downloadPath.endsWith('/' + filename));
  assert.ok(panel.includes(`<a href="${downloadPath}" download="${filename}">${downloadLabel}</a>`));
  const checklist = formatCashSettings();
  assert.ok(investingResearchText().includes(checklist));
  for (const text of [intro, period, example]) {
    assert.ok(panel.includes(escape(text)));
    assert.ok(checklist.includes(text));
  }
  assert.equal((panel.match(/<dt>/g) || []).length, records.length);
  for (const { label, amount, detail } of records) {
    assert.ok(panel.includes(`<dt>${escape(label)}</dt><dd><strong>${escape(amount)}</strong> · ${escape(detail)}</dd>`));
    for (const text of [label, amount, detail]) assert.ok(checklist.includes(text));
  }
  for (const { title, text, sources } of checks) {
    assert.ok(panel.includes(`<h3>${escape(title)}</h3><p>${escape(text)}</p>`));
    for (const line of [title, text]) assert.ok(checklist.includes(line));
    for (const source of sources) {
      assert.ok(panel.includes(`<a href="${escape(source.url)}">${escape(source.title)}</a>`));
      assert.ok(checklist.includes(source.url));
    }
  }
});

test('the initial investing HTML has closed annual-cost examples with every fee and source at each balance', async () => {
  const template = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const guide = nycResearchPages.find(page => page.path === '/nyc/investing');
  const html = renderNycResearchPage(template, guide);
  const products = html.split('<section aria-labelledby="fi-products">')[1].split('</section>')[0];
  assert.match(products, /<details class="flow-annual-costs"><summary id="fi-costs">Compare annual costs<\/summary>/);
  assert.ok(products.includes(annualCostNote));
  const disclosures = [...products.matchAll(/<details class="flow-annual-balance"><summary>([^<]+)<\/summary>([\s\S]*?)<\/details>/g)];
  assert.deepEqual(disclosures.map(match => match[1]), annualBalances.map(annualFeeHeading));
  assert.doesNotMatch(products, /<details[^>]*\sopen(?:[\s=>]|$)/);
  for (const [index, balance] of annualBalances.entries()) {
    const block = disclosures[index][2];
    for (const row of annualComparisonFor('all', balance)) {
      assert.ok(block.includes(`${row.name} · ${row.amount}`), `${row.name} at ${balance}`);
      for (const source of [row.source, ...(row.references ?? [])]) {
        assert.ok(block.includes(`href="${source.url.replaceAll('&', '&amp;')}"`));
      }
    }
  }
});

test('before JavaScript loads every provider has a readable service, fee and primary sources', async () => {
  const template = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const html = renderNycResearchPage(template, nycResearchPages[0]);
  const panels = [...html.matchAll(/<details class="flow-investing-product">([\s\S]*?)<\/details>/g)];
  assert.equal(panels.length, investingProducts.length);
  const escape = text => text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll("'", '&#39;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  investingProducts.forEach((product, index) => {
    const panel = panels[index][1];
    assert.ok(panel.startsWith('<summary>' + escape(product.name) + '</summary>'));
    for (const detail of [product.price, product.service, product.cost, product.question]) assert.ok(panel.includes(escape(detail)));
    if (product.renewal) {
      assert.ok(panel.includes('<strong>How to stop renewal</strong>'));
      assert.ok(panel.includes(escape(product.renewal)));
    }
    for (const item of product.sources) assert.ok(panel.includes(`href="${escape(item.url)}"`));
  });
  const zoya = panels.find(([, panel]) => panel.startsWith('<summary>Zoya Pro</summary>'))?.[1];
  assert.match(zoya, /read-only AI assistant connector launched November 12, 2026.*With paid Pro.*filing dates.*Free trials exclude the connector.*In the Zoya app.*broker executes the trades/);
  assert.ok(zoya.includes('href="https://help.zoya.finance/en/articles/18355499-what-is-the-zoya-mcp"'));
});

test('static screening examples use closed disclosures and direct links to the enclosed views and downloads', async () => {
  const template = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const html = renderNycResearchPage(template, nycResearchPages[0]);
  const panel = html.match(/<details class="flow-screening-example"><summary>Preview the \$5 screening plan<\/summary>\s*<div id="fi-example" tabindex="-1">([\s\S]*?)<\/div><\/details>/)?.[1];
  assert.ok(panel);
  assert.match(panel, /Proposed \$5 monthly plan · Fictional company and financial figures/);

  const views = [...panel.matchAll(/<details class="flow-screening-view"><summary>([^<]+)<\/summary>\s*<h2 id="([^"]+)" tabindex="-1">([^<]+)<\/h2>([\s\S]*?)<\/details>/g)];
  assert.deepEqual(screeningExampleViews, ['report', 'alert', 'rule-change']);
  assert.equal(screeningExampleDownloadPath('rule-change'), '/nyc/investing/examples/flow-sample-rule-change.txt');
  assert.equal(views.length, screeningExampleViews.length);
  for (const [index, view] of screeningExampleViews.entries()) {
    const [, label, id, heading, markup] = views[index];
    const content = markup.replaceAll('&amp;', '&').replaceAll('&#39;', "'");
    const option = screeningExampleOptions[view];
    const example = getScreeningExample(view);
    assert.equal(label, option.label);
    assert.equal(id, 'fi-example-' + view);
    assert.equal(heading, example.heading);
    assert.ok(content.includes(`href="${screeningExampleDownloadPath(view)}" download="${option.filename}">${option.downloadLabel}</a>`));
    for (const text of [example.company, example.summary, example.period, example.status, example.scope, example.sourceNote]) {
      assert.ok(content.includes(text), text);
    }
    for (const { label, value, detail } of example.measures) {
      assert.ok(content.includes(`<dt>${label}</dt><dd><strong>${value}</strong> · ${detail}</dd>`));
    }
    for (const source of example.sources) assert.ok(content.includes(`href="${source.url}">${source.title}</a> · ${source.detail}`));
    if (view === 'alert') assert.ok(content.includes(example.delivery));
    if (view === 'rule-change') {
      assert.match(content, /Published rule change · Effective after market close September 18, 2026/);
      assert.match(content, /November 2026/);
      assert.match(content, /fictional inputs/i);
      assert.match(content, /32\.5%[\s\S]*Below 33%[\s\S]*Below 30%[\s\S]*32% upper buffer/);
      assert.match(content, /after market close on September 18, 2026/);
      assert.match(content, /methodology-sp-shariah-indices\.pdf#page=33/);
      assert.doesNotMatch(content, /Fictional reporting dates?|SEC guide to financial statements/);
    } else {
      assert.equal(content.match(/A stock can pass a Shariah screen and still lose value\./g)?.length, 1);
      assert.equal(content.match(/Fictional reporting dates?/g)?.length, 1);
      assert.doesNotMatch(content, /S&P DJI screening update|September 18, 2026/);
    }
  }
});

test('in-app research navigation replaces previous tags and restores default metadata for private routes', () => {
  const elements = new Set();
  const doc = {
    head: {
      querySelector(selector) {
        const [, tag, keyAttribute, key] = /^(\w+)\[(\w+)="([^"]+)"\]$/.exec(selector);
        return [...elements].find(element => element.tag === tag && element.getAttribute(keyAttribute) === key);
      },
      append(element) { elements.add(element); },
    },
    createElement(tag) {
      const attributes = new Map();
      return {
        tag,
        getAttribute: key => attributes.get(key),
        setAttribute: (key, value) => attributes.set(key, value),
        remove() { elements.delete(this); },
      };
    },
  };
  const viewport = doc.createElement('meta');
  viewport.setAttribute('name', 'viewport');
  doc.head.append(viewport);

  for (const route of ['/nyc/investing', '#/nyc/industries/31-33/?marker=hidden', '#/nyc/industries/48-49?marker=hidden']) {
    const metadata = getNycResearchMetadata(route);
    updateNycResearchHead(route, doc);
    updateNycResearchHead(route, doc);
    const expected = getNycResearchHeadTags(metadata);
    assert.equal(elements.size, expected.length + 1);
    for (const { tag, keyAttribute, key, valueAttribute, value } of expected) {
      assert.equal(doc.head.querySelector(`${tag}[${keyAttribute}="${key}"]`).getAttribute(valueAttribute), value);
      assert.doesNotMatch(value, /hidden|\?/);
    }
  }

  for (const other of ['#/client?code=hidden', '#/nyc/industries/31', '/nyc/industries/31-33/extra', '#/nyc/sources?topic=buyers']) {
    assert.equal(getNycResearchMetadata(other), null);
    updateNycResearchHead(other, doc);
    assert.equal(elements.size, 2);
    assert.equal(doc.head.querySelector('meta[name="viewport"]'), viewport);
    assert.equal(doc.head.querySelector('meta[name="description"]').getAttribute('content'), FLOW_DEFAULT_DESCRIPTION);
  }
  updateNycResearchHead('#/nyc/muslim-markets', doc);
  assert.equal(doc.head.querySelector('link[rel="canonical"]').getAttribute('href'), origin + '/nyc/muslim-markets');
});

test('Vite emits public research documents, full notes and the built SPA entry assets', async () => {
  const root = await mkdtemp(join(tmpdir(), 'flow-research-html-'));
  try {
    const template = await readFile(new URL('../index.html', import.meta.url), 'utf8');
    await Promise.all([
      writeFile(join(root, 'index.html'), template.replace('/src/main.tsx', '/main.js')),
      writeFile(join(root, 'main.js'), "import './main.css'; document.querySelector('#root').textContent = 'Interactive Flow';"),
      writeFile(join(root, 'main.css'), 'body { color: navy; }'),
    ]);
    const { output } = await build({ root, configFile: false, logLevel: 'silent', plugins: [nycResearchHtml()], build: { write: false } });
    const documents = new Map(output.filter(file => file.type === 'asset' && file.fileName.endsWith('.html')).map(file => [file.fileName, file.source]));
    const investingHtml = documents.get('nyc/investing/index.html');
    const workbooks = new Map(output.filter(file => file.fileName.startsWith('nyc/industries/') && file.fileName.endsWith('.xlsx'))
      .map(file => ['/' + file.fileName, file.source]));
    assert.equal(workbooks.size, 77);
    for (const { path, content } of sectorBriefs) {
      const filename = path.slice(1).replace(/\.txt$/, '.pdf');
      const pdf = Buffer.from(output.find(file => file.fileName === filename).source).toString('latin1');
      const pages = [...pdf.matchAll(/(\d+) 0 obj\s*<<\s*\/Type \/Page\b([\s\S]+?)endobj/g)];
      const destinations = [...pages[0][2].matchAll(/\/Dest \[(\d+) 0 R \/XYZ /g)];
      const chapters = filename.includes('/92/') ? 6 : filename.includes('/55/') ? 7 : 8;
      assert.equal(destinations.length, chapters, filename);
      // Each chapter before the source directory fits on one page, including the longest NAICS name.
      assert.deepEqual(destinations.map(d => d[1]), pages.slice(0, chapters).map(p => p[1]), filename);
      for (const url of new Set(content.match(/https?:\/\/\S+/g))) {
        const escaped = url.replace(/[()\\]/g, char => '\\' + char);
        assert.ok(pdf.includes('/URI (' + escaped + ')'), filename + ' missing ' + url);
      }
    }
    for (const page of nycResearchPages) for (const file of page.industrySheets ?? []) {
      assert.equal(Buffer.from(workbooks.get(file.url)).subarray(0, 2).toString(), 'PK');
      assert.ok(documents.get(page.path.slice(1) + '/index.html').includes(`href="${file.url}" download="${file.download}"`));
    }
    for (const file of [investingKitFile(), marketBriefFile(), marketEvidenceFile, ...monthlyScreeningFiles]) {
      assert.ok(investingHtml.includes(`href="${file.url}" download="${file.download}"`));
    }
    const book = output.find(file => file.fileName === marketEvidenceFile.url.slice(1));
    assert.equal(Buffer.from(book.source).subarray(0, 2).toString(), 'PK');
    for (const id of [undefined, ...boroughGeography.map(row => row.id)]) {
      const kit = output.find(file => file.fileName === investingKitFile(id).url.slice(1));
      const members = unzipSync(kit.source);
      const report = Buffer.from(members[guideMember]).toString('latin1');
      assert.ok(report.includes('/URI (https://flowworkshop.vercel.app' + paidPilotRoute(id).path + ')'));
      assert.ok(report.includes('/URI (https://flowworkshop.vercel.app/nyc/investing/pilot' + (id ? '/' + id : '') + ')'));
      if (id) assert.ok(report.includes('/URI (https://flowworkshop.vercel.app/nyc/investing/launch-plans/' + id + ')'));
      for (const { path, name } of investingKitEntries(id)) {
        const original = path.startsWith('/nyc/investing/pilot/field-card')
          ? await readFile(new URL('../public' + path, import.meta.url))
          : output.find(file => file.fileName === path.slice(1)).source;
        assert.equal(Buffer.compare(members[name], original), 0, path);
      }
      const entry = output.find(file => file.fileName === marketBriefFile(id).url.slice(1));
      const brief = Buffer.from(entry.source).toString('latin1');
      assert.equal((brief.match(/\/Type\s*\/Page\b/g) ?? []).length, 2);
      assert.ok(brief.includes('https://flowworkshop.vercel.app/nyc/investing/pilot' + (id ? '/' + id : '') + ')'));
      assert.ok(brief.includes('https://flowworkshop.vercel.app' + paidPilotRoute(id).path + ')'));
      const worksheet = Buffer.from(members['Paid pilot/01 Compare two groups.pdf']).toString('latin1');
      assert.equal((worksheet.match(/\/Type\s*\/Page\b/g) ?? []).length, 2);
      assert.ok(worksheet.includes('/URI (' + paidPilotPaymentSource.url + ')'));
      assert.ok(worksheet.includes('https://flowworkshop.vercel.app' + paidPilotRoute(id).path + ')'));
    }
    const downloads = new Map(output.filter(file => file.type === 'asset' && file.fileName.endsWith('.txt')).map(file => ['/' + file.fileName, file.source]));
    assert.deepEqual([...downloads.keys()].sort(), [
      ...textDownloads.map(([path]) => path),
      ...releasedCities.map(({ id }) => cityHubBriefPath(id)),
    ].sort());
    for (const [path, expected] of textDownloads) assert.equal(downloads.get(path), expected, path);
    assert.ok(documents.get(paidPilotPath.slice(1) + '/index.html').includes(`href="${paidPilotWorksheetPath}" download="${paidPilotWorksheetFilename}"`));
    assert.deepEqual([...documents.keys()].sort(), ['index.html', ...fieldCards.map(({ path }) => path.slice(1)),
      ...[...targets, ...releasedCities.map(city => cityHubPath(city.id))].map(path => path.slice(1) + '/index.html')].sort());
    for (const { path, content } of fieldCards) assert.equal(documents.get(path.slice(1)), content, path);
    const card = documents.get(screeningFieldCard.path.slice(1));
    assert.ok(card.includes(screeningQuestion) && card.includes(screeningScenario));
    for (const { label, detail } of screeningOptions) assert.ok(card.includes(label) && card.includes(detail));
    assert.equal((card.match(/<i><\/i>/g) || []).length, screeningOptions.length * screeningLimit);
    assert.doesNotMatch(card, /<script\b|<input\b|<iframe\b|<form\b|<link rel="stylesheet"/i);
    const pilot = documents.get('nyc/investing/pilot/index.html');
    assert.ok(pilot.includes(`href="${screeningFieldCard.path}" download="${screeningFieldCard.filename}"`));

    const assets = html => [...html.matchAll(/(?:href|src)="(\/assets\/[^"]+)"/g)].map(match => match[1]);
    const shared = assets(documents.get('index.html'));
    assert.ok(shared.some(asset => asset.endsWith('.js')));
    assert.ok(shared.some(asset => asset.endsWith('.css')));
    const home = documents.get('index.html');
    assert.doesNotMatch(home, /flow-research-heading|rel="canonical"|client workspace|accessToken/i);
    assert.ok(home.includes(FLOW_DEFAULT_DESCRIPTION));
    assert.match(home, /<div id="root"><main[^>]+aria-labelledby="flow-globe-heading"/i);
    assert.match(home, /<h1 id="flow-globe-heading">Choose a city<\/h1>/i);
    assert.match(home, /src="\/globe\/world-poster.webp"/);
    assert.match(home, /<a href="\/pricing">Compare cities<\/a>/);
    assert.match(home, /<a href="\/pricing#plans">Pricing<\/a>/);
    const picker = home.match(/<nav aria-label="Browse cities">([\s\S]*?)<\/nav>/)?.[1];
    assert.ok(picker);
    assert.deepEqual(Array.from(picker.matchAll(/href="([^"]+)"/g), match => match[1]), releasedCities.map(city => cityHubPath(city.id)));
    for (const { id, name } of releasedCities) {
      const path = cityHubPath(id);
      const city = documents.get(path.slice(1) + '/index.html');
      assert.ok(city?.includes(`rel="canonical" href="https://flowworkshop.vercel.app${path}"`));
      assert.ok(city?.includes(`href="${cityHubBriefPath(id)}"`));
      assert.ok(downloads.get(cityHubBriefPath(id))?.includes(name));
    }
    const newYork = documents.get('cities/new-york/index.html');
    for (const path of ['/nyc/investing/launch-plans', '/nyc/muslim-markets', '/nyc/industries', buyerBriefPath]) {
      assert.ok(newYork.includes(`href="${path}"`), path);
    }
    assert.ok(newYork.includes(`href="${checklistPath}" download="${checklistFilename}">Download the unfilled citywide NYC checklist (PDF)</a>`));
    assert.ok(!newYork.includes(`href="${checklistTextPath}"`));
    const pdf = output.find(file => file.type === 'asset' && file.fileName === checklistPath.slice(1));
    assert.ok(pdf, 'The linked NYC starter checklist must be published');
    assert.equal(Buffer.from(pdf.source).subarray(0, 5).toString(), '%PDF-');
    assert.deepEqual(releasedCities.map(city => city.id), GLOBE_CITIES.map(city => city.id));
    const checklist = downloads.get(checklistTextPath);
    assert.match(checklist, /New York City \/ All industries[\s\S]*\n0 of 6 tasks complete\n/);
    assert.equal((checklist.match(/^\[ \]/gm) || []).length, 6);
    assert.doesNotMatch(checklist, /^\[x\]/m);
    for (const page of nycResearchPages) {
      const html = documents.get(page.path.slice(1) + '/index.html');
      const url = origin + page.path;
      const heading = page.heading.replaceAll('&', '&amp;');
      const pilot = scopedPilots.find(candidate => candidate.path === page.path);
      const comparison = scopedPaidPilots.find(candidate => candidate.path === page.path);
      const title = pilot ? `${pilot.name} screening pilot · Flow`
        : comparison ? `${comparison.name} paid pilot comparison · Flow` : heading + ' · Flow';
      assert.ok(html.includes(`<title>${title}</title>`));
      assert.ok(html.includes(`<h1 id="flow-research-heading">${heading}</h1>`));
      assert.ok(html.includes(`<link rel="canonical" href="${url}" />`));
      assert.ok(html.includes(`<meta property="og:url" content="${url}" />`));
      assert.ok(html.includes(`<meta property="og:title" content="${title}" />`));
      assert.match(html, /<meta property="og:description" content="[^"]+"/);
      assert.match(html, /<meta name="twitter:card" content="summary_large_image"/);
      assert.equal((html.match(/name="description"/g) ?? []).length, 1);
      if (page.path !== boroughPlanDirectory) assert.match(html, /<h2>Primary sources<\/h2>\s*<ul><li><a href="https:\/\//);
      assert.doesNotMatch(html, /\/src\/main\.tsx|\/main\.js|\/client|accessToken|flow-public-entry/);
      assert.deepEqual(assets(html), shared);
    }
    const sectorDirectory = documents.get('nyc/industries/index.html');
    for (const path of [buyerBriefPath, ...NYC_SECTORS.map(sector => '/nyc/industries/' + sector.code)]) {
      assert.ok(sectorDirectory.includes(`href="${path}"`));
    }
  } finally {
    await Promise.all(['index.html', 'main.js', 'main.css'].map(file => rm(join(root, file), { force: true })));
    await rmdir(root);
  }
});

async function assertTextDownloads(base) {
  for (const [path, expected] of textDownloads) {
    const url = base + path + '?source=fixture';
    const headers = { 'Accept-Encoding': 'identity' };
    const [get, head] = await Promise.all([
      fetch(url, { headers, redirect: 'manual' }), fetch(url, { headers, method: 'HEAD', redirect: 'manual' }),
    ]);
    for (const response of [get, head]) {
      assert.equal(response.status, 200, path);
      assert.match(response.headers.get('content-type'), /^text\/plain(?:;|$)/);
      assert.equal(Number(response.headers.get('content-length')), Buffer.byteLength(expected));
    }
    assert.deepEqual(Buffer.from(await get.arrayBuffer()), Buffer.from(expected), path);
    assert.equal(await head.text(), '');
  }
}

async function assertFieldCardResponses(base) {
  for (const { path, content } of fieldCards) {
    const url = base + path + '?source=fixture';
    const headers = { 'Accept-Encoding': 'identity' };
    const [get, head] = await Promise.all([
      fetch(url, { headers, redirect: 'manual' }), fetch(url, { headers, method: 'HEAD', redirect: 'manual' }),
    ]);
    for (const response of [get, head]) {
      assert.equal(response.status, 200, path);
      assert.match(response.headers.get('content-type'), /^text\/html(?:;|$)/);
      assert.equal(Number(response.headers.get('content-length')), Buffer.byteLength(content));
    }
    assert.deepEqual(Buffer.from(await get.arrayBuffer()), Buffer.from(content), path);
    assert.equal(await head.text(), '');
  }
}

test('Vite development serves exact research downloads and keeps the printable field card', async () => {
  const root = await mkdtemp(join(tmpdir(), 'flow-research-dev-'));
  let server;
  try {
    server = await createServer({
      root, configFile: false, logLevel: 'silent', appType: 'custom',
      plugins: [nycResearchHtml()], optimizeDeps: { noDiscovery: true, include: [] },
      server: { host: '127.0.0.1', port: 0, hmr: false },
    });
    await server.listen();
    const base = 'http://127.0.0.1:' + server.httpServer.address().port;
    await assertTextDownloads(base);
    await assertFieldCardResponses(base);
    const kitUrl = base + investingKitFile('queens').url;
    const kit = await fetch(kitUrl);
    assert.equal(kit.status, 200);
    assert.match(kit.headers.get('content-type'), /^application\/zip/);
    const bytes = new Uint8Array(await kit.arrayBuffer());
    assert.equal(bytes.length, Number(kit.headers.get('content-length')));
    assert.deepEqual(Object.keys(unzipSync(bytes)).sort(), investingKitEntries('queens').map(entry => entry.name).sort());
    assert.equal((await fetch(kitUrl.replace('queens', 'unknown'))).status, 404);
    for (const path of [checklistTextPath, cashSettings.downloadPath, ...screeningExampleViews.map(screeningExampleDownloadPath), sectorBriefs[0].path, boroughPlans[0].path,
      atlasBriefPath, boroughNotes[0].path, scopedPilots[0].cardPath, scopedPaidPilots[0].worksheetPath]) {
      const post = await fetch(base + path, { method: 'POST' });
      assert.equal(post.status, 404);
    }
    for (const path of missingBriefPaths) assert.equal((await fetch(base + path)).status, 404, path);
  } finally {
    await server?.close();
    await rmdir(root);
  }
});

test('Vite preview serves the published NYC documents on both slash variants and leaves ordinary assets alone', async () => {
  const root = await mkdtemp(join(tmpdir(), 'flow-research-preview-'));
  const outDir = join(root, 'published');
  const folders = [...new Set(['assets', 'nyc', 'nyc/investing', 'nyc/investing/examples', boroughPlanDirectory.slice(1), 'nyc/industries',
    ...targets.map(path => path.slice(1)), boroughNoteDirectory.slice(1)])];
  const template = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const files = {
    'index.html': '<h1>Root SPA</h1>',
    ...Object.fromEntries(nycResearchPages.map(page => [page.path.slice(1) + '/index.html', renderNycResearchPage(template, page)])),
    'assets/entry.js': 'void "Existing JavaScript asset";',
    ...Object.fromEntries(textDownloads.map(([path, content]) => [path.slice(1), content])),
    ...Object.fromEntries(fieldCards.map(({ path, content }) => [path.slice(1), content])),
  };
  let server;
  try {
    await mkdir(outDir);
    for (const folder of folders) await mkdir(join(outDir, folder));
    await Promise.all(Object.entries(files).map(([file, content]) => writeFile(join(outDir, file), content)));
    server = await preview({
      root,
      configFile: false,
      logLevel: 'silent',
      build: { outDir },
      plugins: [nycResearchHtml()],
      preview: { host: '127.0.0.1', port: 0, strictPort: true },
    });
    const base = 'http://127.0.0.1:' + server.httpServer.address().port;
    await assertTextDownloads(base);
    await assertFieldCardResponses(base);
    for (const route of targets) {
      const html = files[route.slice(1) + '/index.html'];
      for (const variant of ['', '/', '?test=hidden', '/?test=hidden']) {
        const response = await fetch(base + route + variant, { redirect: 'manual' });
        assert.equal(response.status, 200);
        assert.match(response.headers.get('content-type'), /^text\/html/);
        assert.equal(response.headers.get('content-disposition'), null);
        assert.equal(await response.text(), html);
      }
      const head = await fetch(base + route + '/?test=hidden', { method: 'HEAD', redirect: 'manual' });
      assert.equal(head.status, 200);
      assert.equal(Number(head.headers.get('content-length')), Buffer.byteLength(html));
      assert.equal(await head.text(), '');
    }
    const asset = await fetch(base + '/assets/entry.js?test=hidden');
    assert.equal(await asset.text(), files['assets/entry.js']);
    for (const route of ['/nyc/industries/31', boroughPlanDirectory + '/unknown', '/nyc/investing/pilot/unknown', paidPilotPath + '/unknown', ...missingBriefPaths]) {
      const unknown = await fetch(base + route, { headers: { Accept: 'text/html' }, redirect: 'manual' });
      assert.equal(unknown.status, 200, route);
      assert.match(unknown.headers.get('content-type'), /^text\/html/);
      assert.equal(unknown.headers.get('content-disposition'), null);
      assert.equal(await unknown.text(), files['index.html'], route);
    }
    const post = await fetch(base + '/nyc/investing', { method: 'POST' });
    assert.notEqual(await post.text(), files['nyc/investing/index.html']);
  } finally {
    await server?.close();
    await Promise.all(Object.keys(files).map(file => rm(join(outDir, file), { force: true })));
    for (const folder of folders.reverse()) await rmdir(join(outDir, folder));
    await rmdir(outDir);
    await rmdir(root);
  }
});
