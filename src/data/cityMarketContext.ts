import { CITY_MARKET_CONTEXT_ASIA } from './cityMarketContextAsia';
import { CITY_MARKET_CONTEXT_GLOBAL } from './cityMarketContextGlobal';
export const CITY_MARKET_CONTEXT = { ...CITY_MARKET_CONTEXT_ASIA, ...CITY_MARKET_CONTEXT_GLOBAL };
export const MARKET_CONTEXT_CREDITS: Record<string,{label:string;url:string;notice:string;links?:Array<{label:string;url:string}>}> = {
 singapore:{label:'Singapore Open Data Licence v1.0',url:'https://data.gov.sg/open-data-licence',notice:'Contains selected information from Singapore DOS, MOM and URA datasets accessed 6 Nov 2026 via data.gov.sg. Values reformatted and descriptions summarised. No agency endorsement; supplied without warranties.'},
 'kuala-lumpur':{label:'CC BY 4.0',url:'https://creativecommons.org/licenses/by/4.0/',notice:'Source: Department of Statistics Malaysia, OpenDOSM. Accessed 6 Nov 2026. Selected rows reformatted; population converted from thousands to people. No endorsement. Preserve attribution and licensed data rights.'},
 london:{label:'Open Government Licence · Nomis',url:'https://www.nomisweb.co.uk/home/copyright.asp',notice:'Source: Office for National Statistics, via Nomis. Selected values and summaries accessed 6 Nov 2026. ONS does not endorse this product. Preserve source attribution and licence conditions.'},
 'new-york':{label:'U.S. Census citation guidance',url:'https://www.census.gov/about/policies/citation.html',notice:'Sources: U.S. Census Bureau QuickFacts and U.S. Bureau of Labor Statistics OEWS. Accessed 6 Nov 2026. Preserve each geography, observation period and statistic. Census retail sales were converted from published thousands and rounded. BLS numerical data are public domain; no agency emblem or endorsement is used.',links:[{label:'BLS public-domain reuse statement',url:'https://www.bls.gov/bls/linksite.htm'},{label:'OEWS wage definitions and exclusions',url:'https://www.bls.gov/oes/oes_ques.htm'},{label:'May 2023 survey technical notes',url:'https://www.bls.gov/oes/2023/may/oes_tec.htm'},{label:'May 2023 metropolitan boundaries',url:'https://www.bls.gov/oes/2023/may/msa_def.htm'}]},
};

/** Carry the same attribution and methodology links into plain-text exports. */
export function marketContextCreditLines(cityId:string):string[]{
 const credit=MARKET_CONTEXT_CREDITS[cityId];
 return credit?[credit.notice,`${credit.label}: ${credit.url}`,...(credit.links||[]).map(link=>`${link.label}: ${link.url}`)]:[];
}
