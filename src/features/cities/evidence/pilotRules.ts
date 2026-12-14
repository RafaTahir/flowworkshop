import type { ReleasedCityId } from '../../../data/cityReleases.ts'
import { pacificPilotRules } from './pilotRulesPacific.ts'
import { retailPilotRules } from './pilotRulesRetail.ts'
import { westernPilotRules } from './pilotRulesWest.ts'
import type { MarketFinding } from './types.ts'

const checked = 'Checked December 15, 2026'

// Start with a check specific to each featured activity. Some venues also
// impose their own conditions, identified by name in the finding and scope.
export const pilotRules: Readonly<Record<ReleasedCityId, MarketFinding>> = {
  ...pacificPilotRules,
  ...retailPilotRules,
  ...westernPilotRules,
  'new-york': {
    title: 'Verify the sightseeing guide’s license',
    detail: 'For a paid walk explaining Chinatown and Little Italy landmarks, verify the guide’s NYC Sightseeing Guide license. Ask the city how the rule applies if the route only includes food tastings.',
    scope: 'New York City · Paid sightseeing guides',
    period: checked,
    sources: [
      { title: 'NYC Consumer and Worker Protection · Guide license checklist', url: 'https://www.nyc.gov/site/dca/businesses/license-checklist-sightseeing-guide.page' },
      { title: 'NYC 311 · Paid sightseeing guides', url: 'https://portal.311.nyc.gov/article/?kanumber=KA-01872' },
    ],
  },
  'san-francisco': {
    title: 'Check each restaurant’s food permit',
    detail: 'Ask each Mission District restaurant to confirm its permit covers the operator, location and type of food service planned for the tasting. Verify any off-site service separately with the health department.',
    scope: 'California · Permits for food facilities in San Francisco',
    period: checked,
    sources: [
      { title: 'California Public Health · Retail Food Code, section 114381', url: 'https://www.cdph.ca.gov/Programs/CEH/DFDCS/CDPH%20Document%20Library/FDB/FoodSafetyProgram/MEHKO/CALIFORNIA%20RETAIL%20FOOD%20CODE%202019.pdf#page=129' },
    ],
  },
  toronto: {
    title: 'Review inspection notices at each stop',
    detail: 'Look up each Kensington Market restaurant by name or address on DineSafe. Toronto requires the most recent inspection notice near the main entrance. Match it to the listing before booking the tasting.',
    scope: 'Toronto · Restaurants on the tasting route',
    period: checked,
    sources: [
      { title: 'Toronto Public Health · Inspection notice rules', url: 'https://www.toronto.ca/community-people/health-wellness-care/health-programs-advice/food-safety/dinesafe/about-dinesafe/' },
      { title: 'Toronto Public Health · DineSafe inspection search', url: 'https://www.toronto.ca/community-people/health-wellness-care/health-programs-advice/food-safety/dinesafe/' },
    ],
  },
}
