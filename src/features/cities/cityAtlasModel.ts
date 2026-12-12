import type { ReleasedCityId } from '../../data/cityReleases.ts';
import { atlasPopulationByCity, atlasPopulationSource, atlasDensitySource, populationYears } from './atlasPopulation.ts';
import { atlasClimate, atlasClimateInfo, atlasClimateMonths } from './atlasClimate.ts';

export const cityAtlasSection = { id: 'city-data', title: 'City in numbers', nav: 'City data' } as const;
export const numericText = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
export const compactText = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });
const unLicense = 'https://creativecommons.org/licenses/by/3.0/igo/';
const unCredit = 'United Nations, Department of Economic and Social Affairs, Population Division (2025). World Urbanization Prospects 2025, Online Data.';

export type AtlasMeasure = 'population' | 'density' | 'climate';
export type AtlasTable = { caption: string; headers: string[]; rows: string[][] };
export const atlasMeasures = [
  { key: 'population', label: 'Population' },
  { key: 'density', label: 'Density' },
  { key: 'climate', label: 'Climate' },
] as const;

export function atlasTable(cityId: ReleasedCityId, measure: AtlasMeasure): AtlasTable {
  if (measure === 'climate') {
    const series = atlasClimate[cityId];
    return {
      caption: 'Average conditions by month · ' + atlasClimateInfo.period,
      headers: ['Month', 'Rain (mm/day)', 'Air temp. (°C)'],
      rows: atlasClimateMonths.map((month, index) => [
        month, numericText.format(series.precipitationMmPerDay[index]), numericText.format(series.temperatureC[index]),
      ]),
    };
  }
  const record = atlasPopulationByCity[cityId];
  return {
    caption: (measure === 'population' ? 'Population' : 'Population density') + ' · ' + record.sourceCity + ' urban centre',
    headers: ['Year', measure === 'population' ? 'Residents' : 'People/km²', 'Series'],
    rows: populationYears.map((year, i) => [String(year), numericText.format(record[measure][i]),
      year > atlasPopulationSource.estimateThrough ? 'Projection' : 'Estimate']),
  };
}

export function atlasSources(cityId: ReleasedCityId, measure: AtlasMeasure) {
  if (measure === 'climate') {
    return { credit: atlasClimateInfo.credit, links: [
      { label: 'City grid data', url: atlasClimate[cityId].sourceUrl },
      { label: 'Method', url: atlasClimateInfo.methodologyUrl },
      { label: 'Data policy', url: atlasClimateInfo.licenseUrl },
    ] };
  }
  const source = measure === 'population' ? atlasPopulationSource : atlasDensitySource;
  return { credit: unCredit + ' Flow selected years and calculated changes.', links: [
    { label: 'UN data tables', url: source.url }, { label: 'Source workbook', url: source.dataUrl },
    { label: 'Method', url: source.methodologyUrl }, { label: 'CC BY 3.0 IGO', url: unLicense },
  ] };
}

export function atlasGuideText(cityId: ReleasedCityId) {
  return [cityAtlasSection.title.toUpperCase(), '', ...atlasMeasures.flatMap(({ key }) => {
    const table = atlasTable(cityId, key);
    const { credit, links } = atlasSources(cityId, key);
    return [table.caption, key === 'climate' ? atlasClimateInfo.scope : atlasPopulationSource.boundary,
      table.headers.join(' | '), ...table.rows.map(row => row.join(' | ')), credit,
      ...links.map(link => link.label + ' — ' + link.url), ''];
  })];
}
