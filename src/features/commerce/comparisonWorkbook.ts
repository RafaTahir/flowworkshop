import type { SelectionSheet, SelectionWorkbook } from '../../lib/selectionWorkbook.ts';
import { addMarketCalculation } from '../cities/spendingWorkbook.ts';
import { pilotResultSheet } from '../cities/pilotResultSheet.ts';
import { groceryBasketSheet } from '../cities/groceryBasketSheet.ts';
import { sydneyBreakfastSheet } from '../cities/sydneyBreakfastSheet.ts';
import type { ResearchComparison } from './comparisonResearch.ts';

export function comparisonWorkbook({ topic, cities, label, note }: ResearchComparison): SelectionWorkbook {
  const sheets: SelectionSheet[] = [];

  if (topic === 'opportunity') {
    sheets.push({
      name: 'Pilot ideas',
      title: 'What to test',
      description: 'Open each city tab to record results. Compare offers within a city. Each tab uses local units and currency.',
      columns: ['City', 'Featured market', 'Hypothesis', 'First test', 'Your results'],
      widths: [21, 27, 41, 52, 30],
      editableColumns: [4],
      rows: cities.map(({ name, focus, pilot }) => [name, focus!, pilot!.hypothesis, pilot!.test, null]),
    });
    for (const city of cities) sheets.push(pilotResultSheet(city.id, city.name));
  } else if (topic === 'demographics') {
    const population = cities[0].series!;
    sheets.push({
      name: 'Population',
      title: population.title,
      description: population.period + '. ' + population.note,
      columns: ['City', 'Coverage', 'Year', population.unit, 'Your notes'],
      widths: [23, 37, 14, 35, 35],
      barColumn: 3,
      barMax: population.scaleMax,
      editableColumns: [4],
      numberFormats: [undefined, undefined, '0', '#,##0'],
      rows: cities.flatMap(({ name, series }) => series!.points.map(point =>
        [name, series!.scope, Number(point.label), point.value, null])),
    });
  } else if (topic !== 'regulations') {
    sheets.push({
      name: 'Comparison',
      title: 'Measures and coverage',
      columns: ['City', 'Featured market', 'Measure', 'Coverage', 'Period', 'Your notes'],
      widths: [21, 28, 33, 34, 26, 28],
      editableColumns: [5],
      rows: cities.map(({ name, focus, series }) => [
        name, focus!, series!.title + ' (' + series!.unit + ')', series!.scope, series!.period, null,
      ]),
    });

    // Local measures can have different currencies, reporting periods and scales.
    for (const city of cities) {
      const series = city.series!;
      const decimals = Math.max(...series.points.map(({ value }) => String(value).split('.')[1]?.length ?? 0));
      const sheet: SelectionSheet = {
        name: city.name,
        title: city.name + ' · ' + series.title,
        description: series.scope + ', ' + series.period + '. ' + series.note,
        columns: ['Observation', series.unit, 'Your notes'],
        widths: [43, 44, 46],
        editableColumns: [2],
        barColumn: 1,
        barMax: series.scaleMax,
        numberFormats: [undefined, decimals ? '#,##0.' + '0'.repeat(decimals) : '#,##0'],
        rows: series.points.map(point => [point.label, point.value, null]),
      };
      if (topic === 'demand' || topic === 'spending') addMarketCalculation(sheet, series);
      sheets.push(sheet);
    }
  }

  if (topic === 'competitors') {
    for (const city of cities) {
      const basket = groceryBasketSheet(city.id);
      if (basket) sheets.push(basket);
    }
    sheets.push({
      name: 'Offers',
      title: 'Competing offers',
      columns: ['City', 'Business', 'Offer', 'Sales channel', 'Coverage', 'Your notes'],
      widths: [20, 29, 42, 27, 30, 25],
      editableColumns: [5],
      rows: cities.flatMap(city => city.rivals!.map(rival => [
        city.name, { text: rival.name, hyperlink: rival.source.url }, rival.offer, rival.channel, rival.scope, null,
      ])),
    });
  }

  if (topic === 'competitors' || topic === 'demographics' || topic === 'regulations') {
    sheets.push({
      name: topic === 'regulations' ? 'Regulations' : 'Local context',
      title: topic === 'regulations' ? 'Pilot requirements and venue terms' : 'Local context',
      description: {
        competitors: 'These examples come from the wider city guides. See Offers for competitors in the featured markets.',
        demographics: 'The local figures below can cover a different area from the UN urban centre used on the Population sheet.',
        regulations: note,
      }[topic],
      columns: ['City', 'Finding', 'Details', 'Coverage', 'Period', 'Your notes'],
      widths: [20, 32, 52, 25, 21, 24],
      editableColumns: [5],
      rows: cities.flatMap(({ name, focus, finding }) => finding
        ? [[name, finding.title, finding.detail, topic === 'regulations' ? focus + '\n' + finding.scope : finding.scope, finding.period, null]]
        : []),
    });
  }

  sheets.push({
    name: 'Sources',
    description: 'Open a source to check its coverage, dates and definitions.',
    columns: ['City', 'Original source', 'Your notes'],
    widths: [23, 82, 36],
    editableColumns: [2],
    rows: cities.flatMap(city => city.sources.map(source =>
      [city.name, { text: source.title, hyperlink: source.url }, null])),
  });
  return {
    title: cities.map(city => city.name).join(' and ') + ' · ' + label,
    subtitle: note,
    sheets,
  };
}

// ExcelJS serializes ordinary hyperlinks as external relationships. A local formula keeps navigation in the file.
function sheetLink(name: string) {
  const label = name.replace(/"/g, '""');
  return { formula: `HYPERLINK("#'${label.replace(/'/g, "''")}'!A1","${label}")`, result: name };
}

const cityTab = {
  demand: 'Demand', spending: 'Spending', competitors: 'Benchmark',
  demographics: 'Population', regulations: 'Regulations', opportunity: 'Pilot',
};

export function selectedComparisonWorkbook(comparisons: readonly ResearchComparison[]): SelectionWorkbook {
  if (!comparisons.length) throw new RangeError('Choose a topic to compare.');
  if (comparisons.length === 1) return comparisonWorkbook(comparisons[0]);
  const index: SelectionSheet = {
    name: 'Topics', title: 'Your selected research',
    description: 'Select a worksheet name to open it. Check the units, dates and coverage before comparing cities. Use the gold cells for your own work.',
    columns: ['Topic', 'Open worksheet', 'What’s inside', 'Coverage and guidance', 'Your notes'],
    widths: [19, 33, 37, 44, 24], editableColumns: [4],
    rows: [],
  };
  const sources: SelectionSheet = {
    name: 'Sources', title: 'Original sources by city and topic',
    description: 'Filter by topic and city. A source can support more than one topic. Select its title to review the original evidence.',
    columns: ['Topic', 'City', 'Original source', 'Your notes'],
    widths: [20, 22, 71, 36], editableColumns: [3], rows: [],
  };
  const sheets = [index];
  for (const comparison of comparisons) {
    const { topic, label, cities, note } = comparison;
    // Each calculation stays on its original sheet. The Topics index replaces the repeated coverage tabs.
    const sections = comparisonWorkbook(comparison).sheets;
    if (topic === 'competitors' && cities.some(city => city.id === 'sydney')) {
      sections.push({ ...sydneyBreakfastSheet(), name: 'Sydney breakfast' });
    }
    for (const sheet of sections) {
      if (sheet.name === 'Sources') {
        for (const row of sheet.rows) sources.rows.push([label, ...row]);
        continue;
      }
      if (sheet.name === 'Comparison') continue;
      const city = cities.find(item => item.name === sheet.name);
      if (city) {
        sheet.name = cityTab[topic] + ' · ' + city.name;
        if (city.pilot) sheet.title = city.name + ' · ' + sheet.title;
      } else if (sheet.name === 'Local context') {
        sheet.name = topic === 'competitors' ? 'Local competitors' : 'Local demographics';
        sheet.title = sheet.name;
      }
      sheet.description ??= note;
      const series = city?.series;
      const subject = series ? [city?.focus, series.title + ' (' + series.unit + ')'].filter(Boolean).join('\n') : sheet.title ?? sheet.name;
      const context = series ? series.scope + '\n' + series.period : city?.pilot?.test ?? sheet.description;
      index.rows.push([label, sheetLink(sheet.name), subject, context, null]);
      sheets.push(sheet);
    }
  }
  index.rows.push(['References', sheetLink(sources.name), sources.title!, sources.description!, null]);
  sheets.push(sources);
  return {
    title: comparisons[0].cities.map(city => city.name).join(' and ') + ' · Market research',
    subtitle: comparisons.map(item => item.label).join(' · '),
    sheets,
  };
}
