import { bangkokCityHub } from './bangkokCityHub.ts';
import { hoChiMinhCityHub } from './hoChiMinhCityHub.ts';
import { jakartaCityHub } from './jakartaCityHub.ts';
import { kualaLumpurCityHub } from './kualaLumpurCityHub.ts';
import { londonCityHub } from './londonCityHub.ts';
import { manilaCityHub } from './manilaCityHub.ts';
import { newYorkCityHub } from './newYorkCityHub.ts';
import { singaporeCityHub } from './singaporeCityHub.ts';
import { sydneyCityHub } from './sydneyCityHub.ts';
import type { CityHubContent, CityHubId } from './cityHubTypes.ts';

export type { CityHubContent, CityHubEvidence, CityHubId, CityHubLink, CityHubPriority, CityHubSource } from './cityHubTypes.ts';

export const cityHubContent: Readonly<Record<CityHubId, CityHubContent>> = {
  'new-york': newYorkCityHub,
  singapore: singaporeCityHub,
  'kuala-lumpur': kualaLumpurCityHub,
  london: londonCityHub,
  bangkok: bangkokCityHub,
  manila: manilaCityHub,
  jakarta: jakartaCityHub,
  'ho-chi-minh-city': hoChiMinhCityHub,
  sydney: sydneyCityHub,
};
