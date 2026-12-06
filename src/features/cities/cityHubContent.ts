import { bangkokCityHub } from './bangkokCityHub.ts';
import { hoChiMinhCityHub } from './hoChiMinhCityHub.ts';
import { jakartaCityHub } from './jakartaCityHub.ts';
import { kualaLumpurCityHub } from './kualaLumpurCityHub.ts';
import { londonCityHub } from './londonCityHub.ts';
import { manilaCityHub } from './manilaCityHub.ts';
import { mexicoCityHub } from './mexicoCityHub.ts';
import { newYorkCityHub } from './newYorkCityHub.ts';
import { sanFranciscoCityHub } from './sanFranciscoCityHub.ts';
import { saoPauloCityHub } from './saoPauloCityHub.ts';
import { singaporeCityHub } from './singaporeCityHub.ts';
import { sydneyCityHub } from './sydneyCityHub.ts';
import { torontoCityHub } from './torontoCityHub.ts';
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
  'san-francisco': sanFranciscoCityHub,
  toronto: torontoCityHub,
  'mexico-city': mexicoCityHub,
  'sao-paulo': saoPauloCityHub,
};
