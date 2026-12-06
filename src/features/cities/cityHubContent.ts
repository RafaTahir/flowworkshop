import { kualaLumpurCityHub } from './kualaLumpurCityHub.ts';
import { newYorkCityHub } from './newYorkCityHub.ts';
import { singaporeCityHub } from './singaporeCityHub.ts';
import type { CityHubContent, CityHubId } from './cityHubTypes.ts';

export type { CityHubContent, CityHubEvidence, CityHubId, CityHubLink, CityHubPriority, CityHubSource } from './cityHubTypes.ts';

export const cityHubContent: Readonly<Record<CityHubId, CityHubContent>> = {
  'new-york': newYorkCityHub,
  singapore: singaporeCityHub,
  'kuala-lumpur': kualaLumpurCityHub,
};
