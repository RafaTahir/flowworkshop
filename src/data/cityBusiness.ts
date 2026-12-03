import { CITY_BUSINESS_ASIA } from './cityBusinessAsia.ts';
import { CITY_BUSINESS_GLOBAL } from './cityBusinessGlobal.ts';
export const CITY_BUSINESS = { ...CITY_BUSINESS_ASIA, ...CITY_BUSINESS_GLOBAL };
export type CityBusiness = (typeof CITY_BUSINESS)[string];
export type BusinessFact = CityBusiness['facts'][number];
