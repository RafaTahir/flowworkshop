import type { CityMarketEvidence, MarketFinding } from './types.ts'
import { aucklandLunch } from '../marketSignals/aucklandLunch.ts'
import { kurlaFullYears } from '../marketSignals/mumbaiRetail.ts'

const finding = (title: string, detail: string, scope: string, period: string, ...sources: MarketFinding['sources']): MarketFinding =>
  ({ title, detail, scope, period, sources })

const mumbaiPopulation = {
  title: 'BMC 2025–26 Environment Status Report, table 4.2 (Marathi)',
  url: 'https://www.mcgm.gov.in/irj/go/km/docs/documents/MCGM%20Department%20List/Environment/Docs/BMC%20MARATHI%20ESR%202025-2026.pdf#page=18',
}

const aucklandCensus = {
  title: 'Stats NZ Auckland Region population and census profile',
  url: 'https://tools.summaries.stats.govt.nz/places/RC/auckland-region',
}

const aucklandHospo = {
  title: 'Auckland Council Hospo Hub guidance',
  url: 'https://ourauckland.aucklandcouncil.govt.nz/media-centre/2026/june/hospo-hub/',
}

export const otherMarketEvidence = {
  mumbai: {
    demand: [
      kurlaFullYears,
      finding('200 million journeys on western suburban Metro lines',
        'Maha Mumbai Metro logged 200 million passenger journeys on lines 2A and 7 over their first 39 months. Use this as a corridor-level footfall signal and count weekday passers-by at the specific sales or pickup point.',
        'Mumbai Metro lines 2A and 7, cumulative passenger journeys', 'Through 4 August 2025',
        { title: 'MMRDA press release for the 200 million milestone', url: 'https://mmrda.maharashtra.gov.in/en/news-and-announcements/mumbai-metro-lines-2a-7-crosses-200-million-rides' }),
      finding('Mumbai airport processed 55.12 million passengers',
        'The operator recorded 55.12 million passenger movements. Airport traffic is a separate travel market, and a terminal pilot would need traffic for its own location, time and access conditions.',
        'Chhatrapati Shivaji Maharaj International Airport, passenger movements', 'Financial year 2024–25',
        { title: 'Mumbai International Airport operator fact sheet', url: 'https://csmia-mumbai.adaniairports.com/About-Us' }),
    ],
    competitors: [
      finding('Reliance SMART Superstore, Mahim',
        'Reliance lists a grocery superstore on Mogul Lane in Mahim. Use its shelf prices and pack sizes to benchmark a small everyday-essentials basket.',
        'Mahim, western Mumbai', 'Store listing checked December 2026',
        { title: 'Reliance SMART Superstore Mahim location', url: 'https://stores.reliancesmartbazaar.com/reliance-smart-superstore-hypermarket-mahim-matunga-west-mumbai-280356/Home' }),
      finding('Foodstories, Bandra West and Andheri West',
        'The grocer lists stores on Hill Road in Bandra West and in Lokhandwala. Compare its prepared and specialty options with the same items and portions in your test offer.',
        'Bandra West and Andheri West, Mumbai', 'Store listing checked December 2026',
        { title: 'Foodstories Mumbai store locator', url: 'https://www.foodstories.shop/store-locator/' }),
    ],
    regulations: [
      finding('Check the municipal trade licence for the premises',
        'BMC lists the section 394 trade licence and its activity requirements. Confirm applicability and the relevant health or fire approvals with the ward licensing office before committing to storage, production or retail premises.',
        'Brihanmumbai Municipal Corporation, specified trades and premises', 'BMC guidance checked December 2026',
        { title: 'BMC section 394 trade licensing instructions', url: 'https://www.mcgm.gov.in/irj/portal/anonymous/qltradelicES?guest_user=english' }),
      finding('Use the April 2026 food-licence thresholds',
        'Where turnover determines the category, the revised FSSAI levels are registration up to ₹1.5 crore, state licence above ₹1.5 crore through ₹50 crore, and central licence above ₹50 crore. Confirm the category for the activity before preparing or selling food.',
        'India requirements, including Mumbai food businesses', 'Effective 1 April 2026',
        { title: 'FSSAI revised food business thresholds, 13 March 2026 order', url: 'https://www.fssai.gov.in/docs/food-law/advisory/69b4054bb6cd6Order%20dated%2013thMarch2026_Revised%20Turnover%20threshold.pdf#page=1' }),
    ],
    demographics: [
      finding('Greater Mumbai has an estimated 13.15 million residents',
        'BMC gives a midyear estimate of 13,153,567 people, based on electoral lists. Use this as the municipal baseline and size the intended ward or catchment separately.',
        'Brihanmumbai Municipal Corporation boundary', 'Midyear 2026 municipal estimate', mumbaiPopulation),
      finding('Western suburbs account for about 44% of the municipal total',
        'BMC estimates 5,842,945 people in the western suburbs, 4,048,852 in the eastern suburbs and 3,261,771 in city wards. These are large municipal divisions, so use ward-level counts for a local pilot.',
        'Three municipal divisions within the same BMC estimate', 'Midyear 2026 municipal estimate', mumbaiPopulation),
    ],
  },
  auckland: {
    demand: [
      finding('NZ$26.08 billion in annual Auckland consumer spending',
        'The Economic Monitor reports NZ$26.08 billion in consumer spending in Auckland, with annual spending growth of 0.3%. Use the regional total as context, then measure the actual basket and timing at a city-centre site.',
        'Auckland region, reported consumer spending', 'Year ended 30 June 2026',
        { title: 'Auckland Council Economic Monitor 2026, consumer spending', url: 'https://www.aucklandeconomicmonitor.com/s/auckland-economic-monitor-2026-report.pdf#page=20' }),
      finding('Two lunch locations to compare on Queen Street',
        'Flow calculated weekday averages of 3,967 crossings at 45 Queen Street and 3,330 at 210 Queen Street from Heart of the City counts. A person can pass both counters. Count how many people see the offer and how many pay at each location.',
        aucklandLunch.scope, aucklandLunch.period, ...aucklandLunch.sources),
    ],
    competitors: [
      finding('Woolworths Metro, Albert Street',
        'Woolworths lists an Albert Street Metro in central Auckland. Compare grab-and-go range, a small essentials basket and queues during the same weekday lunch window.',
        'Albert Street, Auckland city centre', 'Store listing checked December 2026',
        { title: 'Woolworths NZ Metro stores', url: 'https://www.woolworths.co.nz/stores/metro' }),
      finding('New World Metro, Queen Street',
        'New World lists its Metro at 125 Queen Street. Use this nearby grocery benchmark to compare fresh lunch options and the price of a basket with matched portions and pack sizes.',
        '125 Queen Street, Auckland city centre', 'Store listing checked December 2026',
        { title: 'New World Metro Queen Street branch', url: 'https://www.newworld.co.nz/upper-north-island/auckland/metro-queen-street' }),
    ],
    regulations: [
      finding('Work out the Food Act plan and register it',
        'Use MPI’s My Food Rules to determine the applicable plan or programme. A qualifying food service or retail business using the template Food Control Plan in one council area registers with that council. Check included activities and verification before opening.',
        'New Zealand Food Act, with Auckland Council registration where applicable', 'MPI and Auckland Council guidance checked December 2026',
        { title: 'MPI register a food business', url: 'https://www.mpi.govt.nz/food-business/starting-a-food-business/register-food-business' }, aucklandHospo),
      finding('Check outdoor seating approval before relying on footpath space',
        'Auckland Council’s Hospo Hub covers outdoor dining approvals. If a food outlet needs tables on public space, check the location and approval with the council before treating that seating as capacity.',
        'Auckland Council, hospitality use of public outdoor space', 'Hospo Hub launched June 2026', aucklandHospo),
    ],
    demographics: [
      finding('Auckland Region reached about 1.84 million residents',
        'Auckland Council reported a provisional Stats NZ estimate of 1.841 million residents, up 22,700 in a year. Use the regional total as a baseline and measure the pickup or delivery catchment separately.',
        'Auckland Region, estimated resident population', '30 June 2026, provisional',
        { title: 'Stats NZ June 2026 subnational population estimates', url: 'https://www.stats.govt.nz/information-releases/subnational-population-estimates-at-30-june-2026/' }, { title: 'Auckland Council Q3 2026 Economic Quarterly, population', url: 'https://knowledgeauckland.org.nz/media/2pmn2rv3/auckland-economic-quarterly-chief-economist-q3-2026.pdf#page=3' }),
      finding('Auckland’s median age was 35.9 years',
        'Auckland’s median age was 35.9 compared with 38.1 across New Zealand. Recruit across relevant age and household groups for the pilot, then compare repeat visits by segment.',
        'Auckland regional census population versus all New Zealand', '2023 Census', aucklandCensus),
    ],
  },
  dubai: {
    demand: [
      finding('Dubai counted 9.68 million international overnight visits',
        'DET reported 9.68 million international overnight visitors in ten months, including 1.15 million in October. Use the visitor series for tourism seasonality, then measure whether visitors actually enter the location’s catchment.',
        'Dubai, international overnight visitation', 'January–October 2026',
        { title: 'Dubai DET City Briefing tourism figures', url: 'https://www.dubaidet.gov.ae/en/newsroom/press-releases/det-city-briefing-2026' }),
      finding('Real wholesale and retail value added fell 6%',
        'Wholesale and retail trade contributed AED 96.9 billion in constant-price value added, down 6% year over year. The broader sector measure covers wholesale and retail together. Test a specific product margin and local demand separately.',
        'Emirate of Dubai, wholesale and retail GDP value added at constant prices', 'January–June 2026 versus January–June 2025',
        { title: 'Dubai Department of Finance H1 2026 GDP release', url: 'https://dmo.dof.gov.ae/en/news-and-publications/latest-press-releases/dubais-gdp-reaches-aed473-billion-129-billion-in-h1-2026/' }),
    ],
    competitors: [
      finding('Spinneys, Bay Avenue',
        'The Bay Avenue property operator lists Spinneys as an on-site supermarket. Check a matched chilled-lunch basket and prices during the proposed pickup window.',
        'Bay Avenue, Business Bay, Dubai', 'Property listing checked December 2026',
        { title: 'Bay Avenue visitor FAQ and supermarket tenants', url: 'https://www.bayavenue.ae/en/faqs' }),
      finding('Choithrams, Bay Avenue',
        'Choithrams lists its Bay Avenue branch and the centre shows it among its food retailers. Compare the same items, portions and pickup time at both sites to test whether convenience could distinguish your offer.',
        'Bay Avenue, Business Bay, Dubai', 'Store and property listings checked December 2026',
        { title: 'Choithrams branch locator', url: 'https://choithramsgcc.com/en/storelocator' },
        { title: 'Bay Avenue Choithrams outlet', url: 'https://www.bayavenue.ae/en/outlets/choithrams-supermarket' }),
    ],
    regulations: [
      finding('Check mainland licensing for the specific retail activity',
        'Look up the exact activity in Invest in Dubai and follow DET’s mainland licensing requirements. Confirm permitted activities if the operation combines grocery sales, preparation and delivery.',
        'Dubai mainland businesses', 'Licensing guidance checked December 2026',
        { title: 'Dubai DET mainland business licensing', url: 'https://www.dubaidet.gov.ae/en/licences-and-permits/business-licensing' },
        { title: 'Invest in Dubai activity search', url: 'https://app.invest.dubai.ae/search-business-activities' }),
      finding('Check premises and delivery against Dubai Food Safety requirements',
        'Dubai Municipality publishes separate establishment guidance and requirements for vehicles transporting food. Review both if a proposed offer includes preparation or chilled delivery.',
        'Dubai Municipality food businesses and food transport', 'Municipal guidance checked December 2026',
        { title: 'Dubai Municipality food traders and establishments', url: 'https://www.dm.gov.ae/municipality-business/food-traders-establishments/' }),
    ],
    demographics: [
      finding('Dubai emirate reached 4.58 million residents',
        'Digital Dubai reports 4.58 million residents, around 332,000 more than a year earlier. The emirate count is a starting point. Sample office workers and residents separately in the chosen district.',
        'Emirate of Dubai resident population', 'End of 2025 estimate',
        { title: 'Digital Dubai 2025 population update', url: 'https://www.digitaldubai.ae/newsroom/news/dubai-digital-dubai%27s-population-tops-4.580-million-by-the-end-of-2025-recording-7.5-growth' }),
      finding('Residents aged 25 to 44 formed 56.72% of the population',
        'Dubai’s 2024 population bulletin places 56.72% of usual residents in the 25–44 age band. This older demographic measure can guide recruitment for an office lunch or after-work retail test alongside actual local response.',
        'Emirate of Dubai usual residents by age', 'End of 2024 bulletin, table 3',
        { title: 'Digital Dubai population bulletin and age distribution', url: 'https://www.dsc.gov.ae/Publication/Population%20Bulletin%20Emirate%20of%20Dubai%20-%202024.pdf#page=4' }),
    ],
  },
} satisfies Record<'mumbai' | 'auckland' | 'dubai', CityMarketEvidence>
