const profileDirectory = 'https://data.nass.usda.gov/sites/default/files/publications/agcensus/2022/Online_Resources/County_Profiles/New_York/';

function countyProfile(fips: string, county: string, borough: string, farms: number, note = '') {
  return {
    id: 'nass-farms-2022-' + fips,
    title: county + ' County · 2022 Census of Agriculture (PDF)',
    publisher: 'USDA National Agricultural Statistics Service',
    url: profileDirectory + 'cp' + fips + '.pdf#page=1',
    use: 'Data' as const,
    scope: 'Page 1, “Number of farms” in 2022. ' + borough + ' had ' + farms + (farms === 1 ? ' farm.' : ' farms.') + note,
    borough,
    farms,
  };
}

export const farmProfiles = {
  farmBronx: countyProfile('36005', 'Bronx', 'Bronx', 1, ' USDA withheld the market value of products sold, marked (D).'),
  farmBrooklyn: countyProfile('36047', 'Kings', 'Brooklyn', 15),
  farmManhattan: countyProfile('36061', 'New York', 'Manhattan', 12),
  farmQueens: countyProfile('36081', 'Queens', 'Queens', 19),
  farmStatenIsland: countyProfile('36085', 'Richmond', 'Staten Island', 5),
};

export const farmProfileKeys = Object.keys(farmProfiles) as (keyof typeof farmProfiles)[];
const counties = Object.values(farmProfiles);
const total = counties.reduce((sum, county) => sum + county.farms, 0);
const breakdown = counties.map(county => county.borough + ' ' + county.farms).join(', ');
export const farmMarketReading = `USDA’s 2022 Census of Agriculture counted ${total} farms across New York City (${breakdown}). The count covers all farm types. Before promising local greens, ask growers how many cases of each variety they can deliver each week.`;
