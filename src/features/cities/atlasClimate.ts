import type { ReleasedCityId } from '../../data/cityReleases.ts';
import climateData from './atlasClimateData.json' with { type: 'json' };

/** Coordinates identify the requested city-centre point. The data represent a surrounding model grid cell. */
export interface AtlasClimateSeries {
  readonly latitude: number;
  readonly longitude: number;
  readonly temperatureC: readonly number[];
  readonly precipitationMmPerDay: readonly number[];
  readonly sourceUrl: string;
}

export const atlasClimateMonths = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

export const atlasClimateInfo = {
  period: '1991–2020',
  scope: 'Long-term monthly averages for the model grid cell at the city-centre coordinates. The grid spacing is 0.5° latitude by 0.625° longitude, so conditions at individual venues can differ.',
  temperatureLabel: 'Mean air temperature at 2 m (°C)',
  precipitationLabel: 'Mean daily precipitation (mm/day)',
  sourceTitle: 'NASA POWER · MERRA-2 climatology',
  methodologyUrl: 'https://power.larc.nasa.gov/docs/methodology/data/sources_meteorology/',
  gridUrl: 'https://gmao.gsfc.nasa.gov/gmao-products/merra-2/system-characteristics_merra-2/',
  datasetUrl: 'https://data.nasa.gov/dataset/prediction-of-worldwide-energy-resources-power',
  licenseTitle: 'Creative Commons Attribution 4.0',
  licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
  licenseRecordUrl: 'https://registry.opendata.aws/nasa-power/',
  credit: 'Source: NASA Langley Research Center POWER Project, funded through the NASA Earth Science/Applied Science Program. Data from the MERRA-2 reanalysis.',
} as const;

/** January–December in source units. No weather-service requests run in the visitor's browser. */
export const atlasClimate: Readonly<Record<ReleasedCityId, AtlasClimateSeries>> = climateData;
