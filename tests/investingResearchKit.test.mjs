import assert from 'node:assert/strict';
import test from 'node:test';
import { unzipSync, zipSync } from 'fflate';
import { personalizeKit } from '../src/features/entry/personalizedKit.ts';
import { buildInvestingKit, investingKitEntries } from '../src/features/entry/investingKit.ts';
import { investingKitIndexPdf } from '../src/features/entry/investingKitIndexPdf.ts';
import { investingFilters } from '../src/features/entry/investingFilters.ts';
import { investingGuideFile } from '../src/features/entry/investingFiles.ts';
import { investingDocument } from '../src/features/entry/investingCostReport.ts';
import { localInvestingFindings } from '../src/features/entry/investingResearchData.ts';
import { bankAccessSummary } from '../src/features/nyc/bankAccess.ts';
import { boroughInvestingDownloadPath, boroughInvestingPlansPath } from '../src/features/entry/boroughInvestingRoute.ts';
import { explanationTallyFile, investingKitFile, marketBriefFile, preferencesFile } from '../src/features/entry/investingBenchmarks.ts';
import { boroughGeography } from '../src/features/nyc/boroughAtlasRoute.ts';
import { dividendFile, dividendSummary } from '../src/features/nyc/dividendReturns.ts';
import { screeningCardLanguages, screeningFieldCardFor } from '../src/features/pilot/screeningFieldCards.ts';
import { screeningTallyFile } from '../src/features/pilot/screeningPilotRoute.ts';
import { paidPilotExcel, paidPilotPaymentSource, paidPilotRoute, paidPilotSheetPdf } from '../src/features/pilot/paidPilotGuide.ts';
import { paidPilotTerms } from '../src/features/pilot/paidPilotRenewal.ts';
import { paidPilotWorksheetPdf } from '../src/features/pilot/paidPilotWorksheetPdf.ts';

const boroughs = boroughGeography.map(({ id }) => id);
const scopes = [undefined, ...boroughs];
const annualCosts = '/nyc/investing/flow-nyc-investing-all-10000-annual-costs.xlsx';

test('citywide and borough kits have distinct URLs and include only the requested local material', () => {
  const urls = new Set();
  for (const scope of scopes) {
    const file = investingKitFile(scope);
    assert.equal(file.download, 'flow-nyc-' + (scope ?? 'citywide') + '-investing-kit.zip');
    assert.match(file.url, /^\/(?!\/)[^?#\\]+\.zip$/);
    urls.add(file.url);
    const paths = investingKitEntries(scope).map(entry => entry.path);
    assert.equal(new Set(paths).size, paths.length);
    assert.ok(paths.includes(annualCosts), file.download);
    for (const resource of [investingGuideFile, marketBriefFile, dividendFile, preferencesFile, explanationTallyFile, screeningTallyFile, paidPilotExcel, paidPilotSheetPdf]) {
      const variants = scopes.map(id => resource(id).url);
      assert.deepEqual(paths.filter(path => variants.includes(path)), [resource(scope).url]);
    }
  }
  assert.equal(urls.size, 6);
});

test('the full report scopes local findings and pilot links while retaining city and wider evidence', () => {
  for (const scope of scopes) {
    const area = boroughGeography.find(item => item.id === scope);
    const { lines, contents, subtitle } = investingDocument(undefined, 25000, 500, scope);
    const local = localInvestingFindings(scope);
    if (area) {
      assert.ok(subtitle.includes(area.name));
      assert.ok(contents.some(entry => entry.label === area.name + ' findings'));
      assert.ok(lines.includes('/nyc/investing/launch-plans/' + scope));
      assert.ok(lines.includes('broader benchmarks below cannot establish local demand'));
      assert.doesNotMatch(lines, /\/nyc\/investing\/(?:pilot|paid-pilots)$/m);
    }
    for (const finding of localInvestingFindings()) {
      assert.equal(lines.split('\n').includes(finding.title), local.includes(finding), finding.title);
    }
    for (const id of scopes) {
      const show = !scope || !id || id === scope;
      assert.equal(lines.includes(dividendSummary(id)), show);
      assert.equal(lines.includes(bankAccessSummary(id)), show);
    }
    assert.ok(contents.every(entry => entry.title === contents[0].title || lines.includes(entry.title)));
    assert.ok(lines.includes('/nyc/investing/pilot' + (scope ? '/' + scope : '') + '\n'));
    assert.ok(lines.includes(paidPilotRoute(scope).path + '\n'));
    assert.ok(lines.includes('What New York State respondents reported'));
    assert.ok(lines.includes('Annual fees at $25,000'));
    assert.ok(lines.includes('500 shares'));
  }
});

test('paid worksheets keep both groups together and put renewal guidance on the second page', () => {
  for (const scope of scopes) {
    const members = investingKitEntries(scope).filter(file => file.name.startsWith('Paid pilot/'));
    assert.deepEqual(members.map(file => file.path), [paidPilotSheetPdf(scope).url, paidPilotExcel(scope).url]);
    const pdf = Buffer.from(paidPilotWorksheetPdf(scope)).toString('latin1');
    const pages = [...pdf.matchAll(/\/Type \/Page\b([\s\S]+?)endobj/g)].map(match => match[1]);
    assert.equal(pages.length, 2);
    assert.ok(pages[0].includes('/URI (' + paidPilotPaymentSource.url + ')'));
    assert.ok(pages[0].includes('/URI (https://flowworkshop.vercel.app' + paidPilotRoute(scope).path + ')'));
    for (const { url } of paidPilotTerms.sources) assert.ok(pages[1].includes('/URI (' + url + ')'));
  }
});

test('each launch plan has a matching editable tracker in the same ZIP folder', () => {
  for (const scope of scopes) {
    const areas = boroughGeography.filter(area => !scope || area.id === scope);
    const plans = investingKitEntries(scope).filter(entry =>
      entry.name.startsWith('Launch plans/') || entry.path.startsWith(boroughInvestingPlansPath + '/'));
    assert.equal(plans.length, areas.length * 2);
    for (const extension of ['.pdf', '.xlsx']) {
      const files = plans.filter(entry => entry.name.endsWith(extension));
      assert.deepEqual(new Map(files.map(({ name, path }) => [name, path])), new Map(areas.map(({ name, id }) => [
        'Launch plans/' + name + extension, boroughInvestingDownloadPath(id).replace(/\.txt$/, extension),
      ])));
    }
  }
});

test('each exercise has its own cards and matching tally, including all three price-test languages', () => {
  for (const scope of scopes) {
    const entries = investingKitEntries(scope);
    const inFolder = folder => entries.filter(item => item.name.startsWith(folder + '/')).map(item => item.path);
    assert.deepEqual(inFolder('Price choice').sort(), [
      '/nyc/investing/monthly-prices.pdf',
      '/nyc/investing/monthly-prices.xlsx',
      ...screeningCardLanguages.map(language => screeningFieldCardFor(scope, language).path.replace(/\.html$/, '.pdf')),
      screeningTallyFile(scope).url,
    ].sort());
    assert.deepEqual(inFolder('Explanation comparison'), [
      '/nyc/investing/examples/flow-screening-explanations-summary-first.pdf',
      '/nyc/investing/examples/flow-screening-explanations-calculation-first.pdf',
      explanationTallyFile(scope).url,
    ]);
  }
});

test('each kit starts with a one-page index linking to the selected area, service, tests and launch plan', () => {
  for (const scope of scopes) {
    const [index] = investingKitEntries(scope);
    assert.equal(index.name, '00 Your research kit.pdf');
    for (const filter of Object.keys(investingFilters)) {
      const bytes = investingKitIndexPdf(scope, filter, 25000, 500);
      const pdf = Buffer.from(bytes).toString('latin1');
      assert.equal(pdf.match(/\/Type\s*\/Page\b/g)?.length, 1);
      const links = [...pdf.matchAll(/\/URI \((https:[^)]+)\)/g)].map(match => new URL(match[1]));
      assert.equal(links.length, 5);
      assert.ok(links.every(link => link.origin === 'https://flowworkshop.vercel.app'));
      for (const [i, hash] of ['#fi-demand', '#fi-costs'].entries()) {
        assert.equal(links[i].pathname, '/nyc/investing');
        assert.equal(links[i].hash, hash);
        assert.equal(links[i].searchParams.get('borough'), scope ?? 'citywide');
        assert.equal(links[i].searchParams.get('balance'), '25000');
        assert.equal(links[i].searchParams.get('filter') ?? 'all', filter);
      }
      assert.deepEqual(links.slice(2).map(link => link.pathname),
        ['pilot', 'launch-plans', 'paid-pilots'].map(page => '/nyc/investing/' + page + (scope ? '/' + scope : '')));
    }
  }
});

test('every kit keeps readable, safe ZIP paths and the original PDF and Excel bytes', async () => {
  for (const scope of scopes) {
    const entries = investingKitEntries(scope);
    const names = entries.map(entry => entry.name);
    assert.equal(new Set(names.map(name => name.toLowerCase())).size, names.length);
    const files = new Map(entries.map(({ name, path }, index) => {
      assert.match(path, /^\/(?!\/)[^?#\\]+\.(pdf|xlsx)$/);
      assert.doesNotMatch(path, /\/\.{1,2}\//);
      assert.doesNotMatch(name, /[\\:*?"<>|\p{Cc}]/u);
      for (const part of name.split('/')) assert.match(part, /^[^.\s](?:.*[^.\s])?$/);
      const filename = name.split('/').at(-1);
      assert.match(filename, /\p{L}{3,}[^/]*\.(pdf|xlsx)$/u);
      assert.equal(filename.split('.').at(-1), path.split('.').at(-1), name);
      const header = path.endsWith('.pdf') ? [37, 80, 68, 70, 45] : [80, 75, 3, 4];
      return [path, Uint8Array.of(...header, index, 0, 255, 128, 13, 10)];
    }));
    const archive = unzipSync(await buildInvestingKit(scope, async path => files.get(path)?.slice()));
    assert.deepEqual(Object.keys(archive).sort(), names.sort());
    for (const { name, path } of entries) assert.deepEqual(archive[name], files.get(path), name);
  }
});

test('a failed source read rejects the kit instead of returning a partial ZIP', async () => {
  await assert.rejects(buildInvestingKit(undefined, async () => new Uint8Array()), /Empty research file/);
  const missing = explanationTallyFile('queens').url;
  await assert.rejects(buildInvestingKit('queens', async path => {
    if (path === missing) throw new Error('Source unavailable');
    return path.endsWith('.pdf') ? Uint8Array.of(37, 80, 68, 70, 45) : Uint8Array.of(80, 75, 3, 4);
  }));
});

test('personalizing a kit rejects incomplete files, wrong boroughs and HTML error pages', async () => {
  const emptyPdf = Uint8Array.from([37, 80, 68, 70, 45]);
  const archive = await buildInvestingKit('queens', async path =>
    path.endsWith('.pdf') ? emptyPdf : Uint8Array.of(80, 75, 3, 4));
  await assert.rejects(personalizeKit(archive, 'brooklyn', 'screening', 1000), /Invalid kit member/);
  const files = unzipSync(archive);
  files['Launch plans/Queens.xlsx'] = new TextEncoder().encode('<html>error</html>');
  await assert.rejects(personalizeKit(zipSync(files), 'queens', 'fund', 25000), /Invalid kit member/);
  delete files['Launch plans/Queens.xlsx'];
  await assert.rejects(personalizeKit(zipSync(files), 'queens', 'all', 100), /Invalid kit member/);
});
