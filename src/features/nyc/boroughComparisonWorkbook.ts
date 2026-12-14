import type { SelectionSheet, SelectionWorkbook } from '../../lib/selectionWorkbook.ts';
import { boroughInvestingPlanPath } from '../entry/boroughInvestingRoute.ts';
import { atlasLayerLabels } from './atlasDownloads.ts';
import { affiliationComparison, affiliationLimit } from './boroughAffiliation.ts';
import { atlasLayers, atlasPath, type AtlasLayer } from './boroughAtlasRoute.ts';
import { boroughLayerNote } from './boroughBrief.ts';
import { summerHalalMeals } from './summerHalalMeals.ts';
import {
  getNYCAtlasBrief, NYC_CHECKED_ON, NYC_COUNSELING_SCOPE, NYC_HOUSEHOLD_NOTE, NYC_HOUSEHOLD_PERIOD,
  NYC_POPULATION_PERIOD, NYC_QCEW_PERIOD, NYC_SOURCES, type NYCAtlasBrief,
} from './index.ts';

const origin = 'https://flowworkshop.vercel.app';
const count = '#,##0';
const dollars = '"$"#,##0';
const percentage = '0.0%';
const margin = '"±"0.0" pp"';

function topicSheets({ activity, financeEvents, religion }: NYCAtlasBrief, layer: AtlasLayer): SelectionSheet[] {
  const common = { name: 'Boroughs', title: atlasLayerLabels[layer] };
  switch (layer) {
    case 'finance':
      return [{
        ...common,
        description: 'Select a borough for its investing plan. Program counts cover the examples documented here. Employer figures cover private finance and insurance employers in NAICS 52, ' + NYC_QCEW_PERIOD + '. Test paid demand separately.',
        columns: ['Borough', 'Programs on file', 'Establishments', 'Jobs', 'Annual wages (USD)', 'Your notes'],
        widths: [22, 24, 23, 19, 29, 40], numberFormats: [undefined, count, count, count, dollars],
        editableColumns: [5], barColumn: 1,
        rows: activity.map(({ borough, finance }) => [
          { text: borough.name, hyperlink: origin + boroughInvestingPlanPath(borough.id) },
          financeEvents.filter(event => event.boroughFips === borough.fips).length || 'Awaiting evidence',
          finance.establishments, finance.jobs, finance.annualWages, null,
        ]),
      }, {
        name: 'Programs', title: 'Islamic finance program examples',
        description: 'Select a program for the original account. The location alone cannot establish participant residence or willingness to pay.',
        columns: ['Borough', 'Program', 'Date', 'Venue', 'Evidence', 'Your notes'],
        widths: [19, 33, 22, 37, 52, 32], editableColumns: [5],
        rows: financeEvents.map(event => [
          activity.find(row => row.borough.fips === event.boroughFips)!.borough.name,
          { text: event.title, hyperlink: event.source.url }, event.date, event.venue,
          event.evidenceType + ' · ' + event.scope, null,
        ]),
      }];
    case 'affiliation':
      return [{
        ...common, title: 'Adult Muslim affiliation relative to NYC',
        description: 'PRRI’s 2023 model uses surveys from 2014 to 2023. ' + affiliationLimit + ' ' + religion.reuse,
        columns: ['Borough', 'County', 'Compared with 3% citywide', 'Source', 'What to verify locally'],
        widths: [22, 23, 31, 28, 49], editableColumns: [4],
        rows: activity.map(({ borough }) => [
          borough.name, borough.county, affiliationComparison[borough.id],
          { text: 'View PRRI map', hyperlink: NYC_SOURCES.prriMap.url }, null,
        ]),
      }];
    case 'households':
      return [{
        ...common, title: 'Household income and internet access',
        description: 'U.S. Census Bureau · ' + NYC_HOUSEHOLD_PERIOD + '. Income is in inflation-adjusted 2025 USD. Approximate 90% margins for shares use percentage points. ' + NYC_HOUSEHOLD_NOTE,
        columns: ['Borough', 'Median income', '90% margin', 'Broadband', '90% margin', 'Cellular only', '90% margin', 'Your notes'],
        widths: [22, 20, 18, 18, 18, 19, 18, 29], editableColumns: [7], barColumn: 5, barMax: 1,
        numberFormats: [undefined, dollars, dollars, percentage, margin, percentage, margin],
        rows: activity.map(({ borough, households: h }) => [
          borough.name, h.medianIncome.estimate, h.medianIncome.marginOfError,
          h.broadbandPercent.estimate / 100, h.broadbandPercent.marginOfError,
          h.cellularOnlyPercent.estimate / 100, h.cellularOnlyPercent.marginOfError, null,
        ]),
      }, {
        name: 'Household counts', title: 'Household estimates behind each share',
        description: 'U.S. Census Bureau · ' + NYC_HOUSEHOLD_PERIOD + '. Both shares use all households. A cellular-only subscription is a subset of broadband. Avoid adding these counts together.',
        columns: ['Borough', 'All households', '90% margin', 'Broadband', '90% margin', 'Cellular only', '90% margin', 'Census geography'],
        widths: [21, 20, 17, 20, 17, 19, 17, 25], barColumn: 1,
        numberFormats: [undefined, count, count, count, count, count, count],
        rows: activity.map(({ borough, households: h }) => [
          borough.name, h.totalHouseholds.estimate, h.totalHouseholds.marginOfError,
          h.broadbandHouseholds.estimate, h.broadbandHouseholds.marginOfError,
          h.cellularOnlyHouseholds.estimate, h.cellularOnlyHouseholds.marginOfError, h.geoid,
        ]),
      }];
    case 'counseling':
      return [{
        ...common, description: 'One public listing per borough, checked ' + NYC_CHECKED_ON + '. ' + NYC_COUNSELING_SCOPE,
        columns: ['Borough', 'Provider or host', 'Listed address', 'Service', 'What to confirm'],
        widths: [22, 36, 33, 45, 32], editableColumns: [4],
        rows: activity.map(({ borough, counseling }) => [
          borough.name, { text: counseling.venue, hyperlink: counseling.sources[0].url }, counseling.address, counseling.offering, null,
        ]),
      }];
    case 'schools':
      return [{
        ...common, description: ['NYC Public Schools · ' + summerHalalMeals.period + '. Menu examples checked ' + NYC_CHECKED_ON + '.', summerHalalMeals.method, summerHalalMeals.queensNote, summerHalalMeals.limit].join(' '),
        columns: ['Borough', 'Summer locations', 'School-year menu example', 'School address', 'Purchasing questions'],
        widths: [21, 22, 40, 35, 45], editableColumns: [4], barColumn: 1, numberFormats: [undefined, count],
        rows: activity.map(({ borough, school }) => [
          borough.name, summerHalalMeals.counts[borough.id], { text: school.name, hyperlink: school.url }, school.address, null,
        ]),
      }];
    case 'restaurants':
      return [{
        ...common, description: 'Private establishments in three NAICS groups · BLS QCEW · ' + NYC_QCEW_PERIOD +
          '. Counts include all covered businesses. Check menus, certification and recent orders with individual providers.',
        columns: ['Borough', 'Restaurants (7225)', 'Special food services (7223)', 'Grocery and convenience (4451)', 'Your notes'],
        widths: [21, 24, 31, 33, 44], barColumn: 1, editableColumns: [4],
        numberFormats: [undefined, count, count, count],
        rows: activity.map(row => [row.borough.name, row.restaurants, row.cateringGroup, row.grocery, null]),
      }];
    case 'population':
      return [{
        ...common, description: 'NYC Department of City Planning and U.S. Census Bureau · Population estimates for ' + NYC_POPULATION_PERIOD +
          '. These numbers cover all ages. Measure customer interest with a separate test.',
        columns: ['Borough', 'County', 'County FIPS', 'All residents', 'Your notes'],
        widths: [23, 24, 18, 25, 48], editableColumns: [4], barColumn: 3, numberFormats: [undefined, undefined, undefined, count],
        rows: activity.map(({ borough }) => [borough.name, borough.county, borough.fips, borough.population, null]),
      }];
  }
}

export function boroughComparisonWorkbook(layer: AtlasLayer): SelectionWorkbook {
  if (!atlasLayers.includes(layer)) throw new RangeError('Choose a map topic.');
  const atlas = getNYCAtlasBrief();
  const evidence: SelectionSheet = {
    name: 'Local evidence', title: 'What local sources report',
    description: (layer === 'finance'
      ? 'Program counts come from the Programs sheet. An invitation alone cannot confirm an event took place or show paid demand. '
      : 'The language survey describes its participants. It cannot establish borough-wide affiliation or willingness to pay. ') +
      'Open a title for the original source. See Sources for supporting links. Record only anonymous group findings in gold.',
    columns: ['Borough', 'Open source', 'Timeframe', 'Finding and limits', 'Optional follow-up', 'Group notes'],
    widths: [17, 23, 19, 55, 30, 20], headerHeight: 38, editableColumns: [5], rows: [],
  };
  const checks: SelectionSheet = {
    name: 'Local checks', title: 'What to verify in each borough',
    description: 'Select a borough to reopen this map topic. Record only aggregate findings in the gold cells. Leave out personal details.',
    columns: ['Borough map', 'County FIPS', 'Question to ask', 'Evidence limits', 'Your findings', 'Next step'],
    widths: [20, 16, 40, 50, 29, 24], editableColumns: [4, 5], rows: [],
  };
  const sources = new Map<string, { title: string; url: string }>();
  const extraSources = {
    affiliation: [NYC_SOURCES.prriMethod], finance: [NYC_SOURCES.blsRights],
    households: [NYC_SOURCES.acsGeo, NYC_SOURCES.acsLicense], schools: [], counseling: [],
    restaurants: [NYC_SOURCES.blsRights], population: [NYC_SOURCES.censusRights],
  };
  for (const row of atlas.activity) {
    const note = boroughLayerNote(row, layer, atlas);
    const link = origin + atlasPath({ borough: row.borough.id, layer });
    checks.rows.push([{ text: row.borough.name, hyperlink: link }, row.borough.fips, note.question, note.limit, null, null]);
    for (const source of note.sources) sources.set(source.url, source);
    for (const item of note.localEvidence) {
      evidence.rows.push([
        row.borough.name, { text: item.title, hyperlink: item.sources[0].url },
        item.period, item.finding, item.question || null, null,
      ]);
      for (const source of item.sources) sources.set(source.url, source);
    }
  }
  for (const source of extraSources[layer]) sources.set(source.url, source);
  return {
    title: 'New York City · ' + atlasLayerLabels[layer],
    subtitle: 'Compare the five boroughs and record local checks',
    sheets: [...topicSheets(atlas, layer), ...(evidence.rows.length ? [evidence] : []), checks, {
      name: 'Sources', description: 'Select a source to check its dates, scope and definitions.',
      columns: ['Original source', 'Your notes'], widths: [85, 49], editableColumns: [1],
      rows: [...sources.values()].map(s => [{ text: s.title, hyperlink: s.url }, null]),
    }],
  };
}
