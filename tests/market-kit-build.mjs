/** Run against the production output with node --experimental-strip-types tests/market-kit-build.mjs. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { unzipSync } from 'fflate';
import ExcelJS from 'exceljs';
import { cityHubPath, releasedCities } from '../src/data/cityReleases.ts';
import { marketRegionPath, marketRegions } from '../src/data/marketRegions.ts';
import { marketSignals, pilotSources } from '../src/features/cities/marketSignals/index.ts';
import { cityPilotMeasures } from '../src/features/cities/cityPilotMeasures.ts';
import { cityHubContent } from '../src/features/cities/cityHubContent.ts';
import { businessKitName } from '../src/features/cities/businessCatalog.ts';
import { cityHubPriorityEvidence } from '../src/features/cities/cityHubPresentation.ts';
import { businessDownload, cityReportDownloads, cityDataSections, cityReportOrigin, cityReportShareLink } from '../src/features/cities/cityReportSections.ts';

const read = path => readFile(new URL('../dist' + path, import.meta.url));
const text = bytes => Buffer.from(bytes).toString('latin1');
const equal = (a, b, context) => assert.ok(a && b && Buffer.from(a).equals(b), context);
async function workbook(bytes) {
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(bytes);
  return book;
}
function pages(bytes) {
  const pdf = text(bytes);
  assert.ok(pdf.startsWith('%PDF-') && pdf.trimEnd().endsWith('%%EOF'));
  const pages = [...pdf.matchAll(/\/Type \/Page\b[\s\S]*?endobj/g)].map(match => match[0]);
  assert.ok(pages.length);
  return pages;
}
const [world, ...regions] = marketRegions;
const complete = unzipSync(await read(marketRegionPath(world, 'zip')));
const names = ['01 City guide.pdf', '02 City data.xlsx', '03 Test an offer.pdf', '04 Test results.xlsx', '05 Launch plan.pdf', '06 Launch tracker.xlsx'];
const cityFiles = id => [...names, ...cityHubContent[id].priorities.flatMap(item =>
  ['pdf', 'xlsx'].map(format => businessKitName(item.id, format)))];
const sections = [cityDataSections, ['competition', 'opportunity'], ['plan']];
const regionalIds = new Set();
let totalSheets = 0, totalPages = 0;
for (const region of [world, ...regions]) {
  const archive = region === world ? complete : unzipSync(await read(marketRegionPath(region, 'zip')));
  const cities = releasedCities.filter(city => region.ids.includes(city.id));
  const expected = ['00 Start here.pdf', '01 Market brief.pdf', '02 Market tracker.xlsx',
    ...cities.flatMap(({ name, id }) => cityFiles(id).map(file => name + '/' + file))];
  assert.deepEqual(Object.keys(archive).sort(), expected.sort(), region.name);
  equal(archive['01 Market brief.pdf'], await read(marketRegionPath(region, 'pdf')), region.name);
  equal(archive['02 Market tracker.xlsx'], await read(marketRegionPath(region, 'xlsx')), region.name);
  const index = pages(archive['00 Start here.pdf']);
  assert.equal(index.length, 1, region.name);
  const links = cities.map(({ id }) => cityReportOrigin + cityHubPath(id));
  assert.deepEqual([...index[0].matchAll(/\/URI \(([^)]+)\)/g)].map(r => r[1]), links);
  const brief = pages(archive['01 Market brief.pdf']);
  assert.equal(brief.length, cities.length + Number(cities.length > 1));
  const tracker = await workbook(archive['02 Market tracker.xlsx']);
  assert.equal(tracker.worksheets.length, 6);
  const options = tracker.getWorksheet('Opportunities');
  assert.equal(options.rowCount, 5 + cities.length * 3);
  for (const [i, { id }] of cities.entries()) {
    for (const [j, priority] of cityHubContent[id].priorities.entries()) {
      const row = options.getRow(6 + i * 3 + j);
      assert.equal(row.getCell('C').hyperlink, links[i] + '#business-' + priority.id);
      assert.equal(row.getCell('E').hyperlink, cityReportOrigin + businessDownload(id, priority.id, 'pdf').path);
      assert.equal(row.getCell('F').hyperlink, cityReportOrigin + businessDownload(id, priority.id, 'xlsx').path);
    }
  }
  assert.equal(tracker.getWorksheet('Progress').getCell('B6').result, cities.length);
  const sheet = tracker.getWorksheet('Tracker');
  for (const [i, link] of links.entries()) {
    assert.equal(sheet.getCell('A' + (i + 6)).hyperlink, link);
    assert.equal(sheet.getCell('D' + (i + 6)).text, 'Not started');
    assert.ok(brief[i + Number(cities.length > 1)].includes('/URI (' + link + ')'), link);
  }
  if (region !== world) {
    for (const { name, id } of cities) {
      assert.ok(!regionalIds.has(id), id);
      regionalIds.add(id);
      for (const file of cityFiles(id)) {
        const path = name + '/' + file;
        equal(archive[path], complete[path], path);
      }
    }
  } else {
    totalSheets += tracker.worksheets.length;
    totalPages += brief.length + index.length;
  }
  console.log(region.name, expected.length, 'files, directory and tracker verified');
}
assert.deepEqual(regionalIds, new Set(world.ids));
for (const { name, id } of releasedCities) {
  const files = names.map(file => complete[name + '/' + file]);
  const { paths } = cityReportDownloads(id);
  equal(files[0], await read(paths.pdf), name + ' guide');
  equal(files[1], await read(paths.xlsx), name + ' data');
  for (const [pair, selection] of sections.entries()) {
    const report = pages(files[pair * 2]);
    const book = await workbook(files[pair * 2 + 1]);
    totalSheets += book.worksheets.length;
    totalPages += report.length;
    const url = cityReportShareLink(cityReportOrigin, id, selection);
    for (const page of report) assert.ok(page.includes('/URI (' + url + ')'), url);
    for (const tab of book.worksheets) {
      assert.equal(tab.getRow(1).getCell(tab.getRow(5).cellCount).hyperlink, url);
    }
    if (pair === 2) {
      assert.equal(report.length, 1);
      assert.equal(book.worksheets[0].getCell('F13').result, 0);
    } else {
      const pilot = book.getWorksheet('Opportunity');
      assert.deepEqual(['B6','B7'].map(c => pilot.getCell(c).text), cityPilotMeasures[id].setup);
      const sources = new Set(book.getWorksheet('Sources').getColumn('B').values.map(v => v?.hyperlink));
      for (const source of pilotSources(id)) {
        assert.ok(sources.has(source.url), source.url);
        assert.ok(report.some(page => page.includes('/URI (' + source.url + ')')), source.url);
      }
      if (pair === 0) {
        const sheet = book.getWorksheet('Industry priorities');
        const priorities = cityHubContent[id].priorities;
        assert.equal(priorities.length, 3, name);
        for (const [i, priority] of priorities.entries()) {
          const page = report.at(i - priorities.length - 1);
          const part = async format => {
            const path = name + '/' + businessKitName(priority.id, format);
            equal(complete[path], await read(businessDownload(id, priority.id, format).path), path);
            return complete[path];
          };
          const brief = pages(await part('pdf'));
          const tracker = await workbook(await part('xlsx'));
          totalPages += brief.length;
          totalSheets += tracker.worksheets.length;
          const returnUrl = cityReportOrigin + cityHubPath(id) + '#business-' + priority.id;
          assert.equal(brief.length, 1, name + ' ' + priority.id);
          assert.ok(brief[0].includes('/URI (' + returnUrl + ')'), returnUrl);
          assert.ok(tracker.getWorksheet('Field test').getCell('A3').text.startsWith(priority.test));
          const trackerLinks = tracker.getWorksheet('Sources').getColumn('C').values.map(v => v?.hyperlink);
          assert.ok(trackerLinks.includes(returnUrl));
          const start = i * 5 + 6;
          for (const [row, { label, evidence }] of cityHubPriorityEvidence(priority).entries()) {
            assert.equal(sheet.getCell('A' + (start + row)).text, priority.title);
            assert.equal(sheet.getCell('B' + (start + row)).text, label);
            assert.equal(sheet.getCell('C' + (start + row)).text, evidence.title);
            assert.equal(tracker.getWorksheet('Local evidence').getCell('B' + (6 + row)).text, evidence.reading);
            for (const { url } of evidence.sources) {
              assert.ok(sources.has(url), name + ' workbook ' + url);
              const escaped = url.replace(/[()]/g, char => '\\' + char);
              assert.ok(page.includes('/URI (' + escaped + ')'), name + ' ' + priority.id + ' ' + url);
              assert.ok(brief[0].includes('/URI (' + escaped + ')'), name + ' brief ' + url);
              assert.ok(trackerLinks.includes(url), name + ' tracker ' + url);
            }
          }
          assert.equal(sheet.getCell('D' + (start + 4)).text, priority.test);
        }
        for (const [key, series] of [['Demand', 'demand'], ['Spending', 'spending'], ['Benchmark', 'competition']]) {
          const data = book.getWorksheet(key);
          for (const [i, point] of marketSignals[id][series].points.entries())
            assert.equal(data.getCell('B' + (6 + i)).value, point.value, name + ' ' + series);
        }
      }
    }
  }
}
console.log('World kit verified', totalPages, 'PDF pages and', totalSheets, 'worksheets.');
console.log('Verified individual PDF briefs and Excel trackers for', releasedCities.length * 3, 'business opportunities.');
