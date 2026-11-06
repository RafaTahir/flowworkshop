import { CITY_MARKET_CONTEXT_ASIA } from './cityMarketContextAsia';
import { CITY_MARKET_CONTEXT_GLOBAL } from './cityMarketContextGlobal';
export const CITY_MARKET_CONTEXT = { ...CITY_MARKET_CONTEXT_ASIA, ...CITY_MARKET_CONTEXT_GLOBAL };
export const MARKET_CONTEXT_CREDITS: Record<string,{label:string;url:string;notice:string}> = {
 singapore:{label:'Singapore Open Data Licence v1.0',url:'https://data.gov.sg/open-data-licence',notice:'Contains selected information from Singapore DOS, MOM and URA datasets accessed 6 Nov 2026 via data.gov.sg. Values reformatted and descriptions summarised. No agency endorsement; supplied without warranties.'},
 'kuala-lumpur':{label:'CC BY 4.0',url:'https://creativecommons.org/licenses/by/4.0/',notice:'Source: Department of Statistics Malaysia, OpenDOSM. Accessed 6 Nov 2026. Selected rows reformatted; population converted from thousands to people. No endorsement. Preserve attribution and licensed data rights.'},
 london:{label:'Open Government Licence · Nomis',url:'https://www.nomisweb.co.uk/home/copyright.asp',notice:'Source: Office for National Statistics, via Nomis. Selected values and summaries accessed 6 Nov 2026. ONS does not endorse this product. Preserve source attribution and licence conditions.'},
 'new-york':{label:'U.S. Census citation guidance',url:'https://www.census.gov/about/policies/citation.html',notice:'Source: U.S. Census Bureau, QuickFacts. Accessed 6 Nov 2026. Preserve the stated observation periods and vintage. Retail sales converted from published thousands and rounded. No Census endorsement is implied.'},
};
