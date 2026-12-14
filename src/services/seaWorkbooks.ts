import type { SelectionWorkbook, WorkbookValue } from '../lib/selectionWorkbook.ts';
import { MARKETS } from '../data/marketCatalog.ts';
import { MARKET_FUNDAMENTALS, MARKET_SNAPSHOT_META } from '../data/marketSnapshot.ts';
import { buildMarketPlanExport, type MarketPlansState } from './marketPlans.ts';
import { FACTORS, METHODOLOGY, evaluateCity, type PlannerState } from './entryPlanner.ts';
import { entryGeography, entryResearchCities, type EntryResearchScope } from './entryResearchScope.ts';

export function marketPlanWorkbook(plans: MarketPlansState, selected: readonly string[]): SelectionWorkbook {
  const plan = buildMarketPlanExport(plans, selected);
  return {
    title: 'Your market plan', subtitle: 'Selected markets and saved next steps', sheets: [{
      name: 'Next steps', description: plan.limitation, columns: ['Country', 'City starting point', 'Your next step', 'Last edited (UTC)'],
      widths: [22, 32, 72, 30], editableColumns: [2],
      rows: plan.markets.map(m => [m.country, m.cityResearchStartingPoint, m.userNextStep, m.noteEditedAt]),
    }, {
      name: 'Source directory', description: 'Official starting points. Check publication dates and applicability for your activity.',
      columns: ['Country', 'Business setup', 'Country statistics', 'City and location'], widths: [22, 48, 48, 48],
      rows: plan.markets.map(m => [m.country, ...[m.sources.businessSetup, m.sources.countryStatistics, m.sources.cityAndLocation].map(s => ({ text: s.name, hyperlink: s.url }))]),
    }],
  };
}

export function marketShortlistWorkbook(selected: readonly string[]): SelectionWorkbook {
  const markets = MARKETS.filter(m => selected.includes(m.id));
  const { observationYear, retrievedAt, gdp, population } = MARKET_SNAPSHOT_META;
  return {
    title: 'Your market shortlist', subtitle: 'Historical national indicators and research starting points', sheets: [{
      name: 'Market comparison', description: `World Bank series via DataHub, ${observationYear}. National figures use current US dollars and residents.`,
      columns: ['Country', 'City to explore', `Population (${observationYear})`, `GDP in current US$ (${observationYear})`, 'Your notes'],
      widths: [24, 28, 26, 36, 58], editableColumns: [4], numberFormats: [undefined, undefined, '#,##0', '#,##0.00'],
      rows: markets.map(m => [m.name, m.city, MARKET_FUNDAMENTALS[m.countryCode]?.population ?? null, MARKET_FUNDAMENTALS[m.countryCode]?.gdpUsd ?? null, null]),
    }, {
      name: 'GDP history', description: 'Annual national GDP at current prices in US dollars.', columns: ['Country', 'Year', 'GDP (current US$)'],
      widths: [24, 16, 36], numberFormats: [undefined, '0', '#,##0.00'], rows: markets.flatMap(m =>
        (MARKET_FUNDAMENTALS[m.countryCode]?.gdpSeries ?? []).map(p => [m.name, p.year, p.value])),
    }, {
      name: 'Sources', description: `Source snapshots retrieved ${retrievedAt}. Publication dates and current applicability of directory links are unverified.`,
      columns: ['Coverage', 'Source'], widths: [32, 65], rows: [
        ['GDP', { text: gdp.indicator + ' · pinned DataHub series', hyperlink: gdp.downloadUrl }],
        ['Population', { text: population.indicator + ' · pinned DataHub series', hyperlink: population.downloadUrl }],
        ...markets.flatMap(m => [m.setup, m.statistics, m.cityPortal].map(s => [m.name, { text: s.name, hyperlink: s.url }])),
      ],
    }],
  };
}

export function entryPlannerWorkbook(state: PlannerState, today: string, scope: EntryResearchScope = 'both'): SelectionWorkbook {
  const cities = entryResearchCities(scope);
  const assessments = cities.map(city => ({ city, assessment: evaluateCity(state, city.id, today) }));
  const geography = scope === 'both'
    ? 'Jakarta covers the province. Manila covers the City of Manila.'
    : entryGeography[scope] + '.';
  const profile = state.profile;
  return {
    title: scope === 'both' ? 'City research notebook' : cities[0].name + ' research notebook',
    subtitle: 'Saved research as of ' + today, sheets: [{
      name: 'Profile', columns: ['Business profile', 'Your answer'], widths: [30, 66], editableColumns: [1], rows: [
        ['Segment', profile.segment], ['Phase', profile.phase], ['Industry', profile.industry],
        ['Business description', profile.businessDescription], ['Cash runway (months)', profile.runwayMonths],
      ],
    }, {
      name: 'Assessment summary', description: geography + ' Scores reflect your documented preparation. ' + METHODOLOGY,
      columns: ['City', 'Documented factors (of 5)', 'Recorded score (of 100)', 'Assessment date'],
      widths: [24, 31, 31, 25], rows: assessments.map(({ city, assessment }) => [city.name, assessment.qualifiedCount, assessment.score, today]),
    }, {
      name: 'Evidence', description: 'Saved user assessments. A blank rating is unknown. Review date, link and business scope before relying on a rating.',
      columns: ['City', 'Factor', 'Weight (%)', 'Your rating (1–5)', 'Your notes', 'Source', 'Observation date', 'Documentation check'],
      widths: [22, 36, 16, 22, 66, 48, 24, 60], editableColumns: [3, 4, 5, 6],
      rows: assessments.flatMap(({ city, assessment }) => FACTORS.map((factor, i) => {
        const item = state.evidence[city.id][factor.id];
        return [city.name, factor.label, factor.weight, item.rating, item.note, item.sourceUrl, item.observedOn, assessment.factors[i].reason];
      })),
    }],
  };
}

function queryCell(value: unknown): WorkbookValue {
  if (value == null) return null;
  if (typeof value === 'number' || typeof value === 'string') return value;
  return JSON.stringify(value) ?? null;
}

export function queryResultsWorkbook(columns: readonly string[], records: readonly Record<string, unknown>[]): SelectionWorkbook {
  return { title: 'Query results', subtitle: `${records.length} returned rows`, sheets: [{
    name: 'Results', columns: [...columns], widths: columns.map(c => Math.max(20, Math.min(52, c.length + 6))),
    rows: records.map(row => columns.map(c => queryCell(row[c]))),
  }] };
}
