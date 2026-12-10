import { bangkokCityHub } from './bangkokCityHub.ts';
import { berlinCityHub } from './berlinCityHub.ts';
import { dubaiCityHub } from './dubaiCityHub.ts';
import { parisCityHub } from './parisCityHub.ts';
import { GLOBE_CITIES } from '../../data/globeCities.ts';
import { directoryCityHub } from './directoryCityHub.ts';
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
import { cityLaunchPilots } from './cityLaunchPilots.ts';
import type { CityHubContent, CityHubId, CityLaunchPilot } from './cityHubTypes.ts';

export type { CityHubContent, CityHubEvidence, CityHubId, CityHubLink, CityHubPriority, CityHubSource } from './cityHubTypes.ts';

const guides: Record<CityHubId, CityHubContent | CityLaunchPilot> = {
  ...cityLaunchPilots,
  berlin: berlinCityHub,
  dubai: dubaiCityHub,
  paris: parisCityHub,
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

export const cityHubContent = Object.fromEntries(GLOBE_CITIES.map(city => {
  const content = guides[city.id];
  return [city.id, 'phases' in content ? content : directoryCityHub(city, content)];
})) as Readonly<Record<CityHubId, CityHubContent>>;
