import { NYC_SECTOR_CODES, NYC_SECTOR_NAMES } from '../nyc/sectorNames.ts';
import type { CityHubContent, CityHubSource } from './cityHubTypes.ts';

const employmentSurvey: CityHubSource = {
  title: '2025 Toronto Employment Survey and methodology', publisher: 'City of Toronto Planning',
  url: 'https://www.toronto.ca/city-government/data-research-maps/research-reports/planning-development/toronto-employment-survey/',
};
const shopify: CityHubSource = {
  title: 'Canada Shopify plans and pricing', publisher: 'Shopify',
  url: 'https://www.shopify.com/ca/pricing',
};
const foodLicence: CityHubSource = {
  title: 'Take-out or Retail Food Establishment licence and fee schedule', publisher: 'City of Toronto',
  url: 'https://www.toronto.ca/services-payments/permits-licences-bylaws/restaurants-cafes-grocery-variety-and-retail-stores-selling-food/take-out-or-retail-food-establishment/',
};
const foodHealth: CityHubSource = {
  title: 'Starting a food business, notification and inspections', publisher: 'Toronto Public Health',
  url: 'https://www.toronto.ca/community-people/health-wellness-care/health-programs-advice/food-safety/food-safety-for-businesses/starting-a-food-business/',
};
const cityRules: CityHubSource = {
  title: 'Business regulations, licences and permits', publisher: 'City of Toronto',
  url: 'https://www.toronto.ca/business-economy/business-regulations/',
};

const canadianCodes: Readonly<Record<string, string>> = { '42': '41', '92': '91' };
const canadianNames: Readonly<Record<string, string>> = {
  '51': 'Information and cultural industries',
  '56': 'Administrative and support, waste management and remediation services',
};

export const torontoCityHub: CityHubContent = {
  id: 'toronto',
  name: 'Toronto',
  heading: 'Toronto market-entry guide',
  description: 'Compare online pickup for independent shops, groceries near a transit stop, and workday lunches. Choose one Toronto launch test.',
  boundary: 'City figures cover the City of Toronto municipality. The Toronto census metropolitan area and Greater Toronto Area extend into other municipalities with their own local licensing.',
  overview: [
    {
      title: 'Municipal population',
      reading: 'Toronto’s 2026 budget summary lists a 2025 population estimate of 3,271,830 for the City of Toronto.',
      scope: 'City of Toronto, estimated residents', period: '2025, published in the 2026 budget summary',
      limit: 'The city estimate spans many neighborhoods. Choose the actual pickup area or delivery address for your test.',
      sources: [{
        title: '2026 City of Toronto budget summary, city profile, p. 27', publisher: 'City of Toronto',
        url: 'https://www.toronto.ca/wp-content/uploads/2026/05/8f04-2026-City-of-Toronto-Budget-Summary.pdf#page=27',
      }],
    },
    {
      title: 'Jobs and business locations',
      reading: 'The City Planning survey reports 1,623,720 jobs and 74,560 establishments across the city in 2025.',
      scope: 'City of Toronto, workplace jobs and surveyed establishment locations', period: '2025 Employment Survey, revised December 2025',
      limit: 'The bulletin reports 59,540 responding establishments. The job figure counts work locations, including jobs held by people who commute into the city.',
      sources: [employmentSurvey],
    },
  ],
  industries: {
    heading: 'Canadian industry directory', classification: 'NAICS Canada 2022, Version 1.0 · 20 top-level sectors',
    scope: 'These are Canadian industry definitions, including 41 for wholesale trade and 91 for public administration. Use the Toronto Employment Survey’s own categories when comparing its results.',
    categories: NYC_SECTOR_CODES.map(code => ({ code: canadianCodes[code] ?? code, name: canadianNames[code] ?? NYC_SECTOR_NAMES[code] })),
    source: {
      title: 'NAICS Canada 2022 Version 1.0 structure and sector codes', publisher: 'Statistics Canada',
      url: 'https://www.statcan.gc.ca/en/subjects/standard/naics/2022/v1/introduction',
    },
    directory: {
      title: 'Browse detailed Canadian NAICS definitions',
      url: 'https://www23.statcan.gc.ca/imdb/p3VD.pl?Function=getVD&TVD=1369825',
    },
  },
  priorities: [
    {
      id: 'digital-services',
      title: 'Online pickup setup for local shops',
      scope: 'Help an independent retailer publish a small catalogue and prepare orders for pickup.',
      demand: {
        title: 'Look for stores still setting up their online sales',
        reading: 'Toronto’s 2025 survey identified 5,160 establishments new to the city that year. The City’s Digital Transformation page also points small businesses to website and e-commerce support.',
        scope: 'City of Toronto establishment survey and local support resources', period: '2025 Employment Survey; resource page checked December 2026',
        limit: 'New establishments span many industries. Qualify a shop by its actual ordering problems and budget.',
        sources: [employmentSurvey, {
          title: 'Digital transformation resources for Toronto businesses', publisher: 'City of Toronto',
          url: 'https://www.toronto.ca/business-economy/grow-invest-trade/business-resources/digital-transformation-resources-for-businesses/',
        }],
      },
      competition: {
        title: 'Compare self-service with assisted setup',
        reading: 'Shopify already offers an online store on its Basic plan. Compare a merchant’s self-service setup or local support options with a fixed-price service for catalogue, pickup and staff training.',
        scope: 'A named Canadian platform and local implementation alternatives', period: 'Provider and City pages checked December 2026',
        limit: 'Platform features are one alternative. Ask which tasks the shop finished, which still take time and what it would pay to resolve.',
        sources: [shopify, {
          title: 'Digital Main Street program information', publisher: 'City of Toronto',
          url: 'https://www.toronto.ca/business-economy/grow-invest-trade/business-resources/digital-transformation-resources-for-businesses/',
        }],
      },
      cost: {
        title: 'Use a clearly labeled software benchmark',
        reading: 'Shopify lists Basic at C$37 per month when billed yearly in Canada. Quote product entry, pickup setup and staff handover separately.',
        scope: 'Canadian provider list price in CAD per month on annual billing', period: 'Provider page checked December 2026',
        limit: 'Check the billing commitment and applicable transaction, app and equipment costs on the merchant’s actual quote.',
        sources: [shopify],
      },
      rules: {
        title: 'Check registration and privacy before live access',
        reading: 'Toronto points businesses to the Ontario registration route and activity-specific requirements. Use synthetic products and orders in the demo. Before live setup, check the Canadian privacy obligations that apply to identifiable customer data.',
        scope: 'Toronto and Ontario business setup; Canadian commercial privacy', period: 'Guidance checked December 2026',
        limit: 'Agree what the service needs to access, how long it needs the data and which staff are authorized. Confirm rules before handling real records.',
        sources: [cityRules, {
          title: 'PIPEDA privacy guide for businesses', publisher: 'Office of the Privacy Commissioner of Canada',
          url: 'https://www.priv.gc.ca/en/privacy-topics/privacy-laws-in-canada/the-personal-information-protection-and-electronic-documents-act-pipeda/pipeda-compliance-help/guide_org/',
        }],
      },
      test: 'Prepare ten sample products and three simulated pickups with a shop owner. Track catalogue setup minutes, missed pickups and stock conflicts. Ask the owner to accept or decline a fixed-price first setup.',
    },
    {
      id: 'retail',
      title: 'Packaged groceries near Gerrard and Carlaw',
      scope: 'Try one small pantry basket for residents and shoppers using a permitted neighborhood pickup site.',
      demand: {
        title: 'Check whether the corridor supports pickup',
        reading: 'The TTC counted 23,700 average weekday boardings on the 506 Carlton route in November 2025. The route serves Gerrard Street East at Carlaw Avenue.',
        scope: 'TTC 506 Carlton route, average weekday boardings across the whole route', period: 'November 2025 boardings; published stop list checked December 2026',
        limit: 'A boarding counts each time someone gets on. Measure pedestrians, pickup accessibility and paid demand at the actual site and hour.',
        sources: [{
          title: '2025 average weekday boardings by TTC route', publisher: 'Toronto Transit Commission',
          url: 'https://www.ttc.ca/transparency-and-accountability/Operating-Statistics/Operating-Statistics---2025/2025-Boardings',
        }, {
          title: '506 Carlton route stop list', publisher: 'Toronto Transit Commission',
          url: 'https://www.ttc.ca/routes-and-schedules/506/1/7349',
        }],
      },
      competition: {
        title: 'Compare an existing grocery option',
        reading: 'Food Basics lists a supermarket at 1000 Gerrard Street East. Check your exact proposed pack sizes and prices against that location and two nearby competitors.',
        scope: 'Named grocery location in the City of Toronto', period: 'Store listing checked December 2026',
        limit: 'Current prices and stock vary. Record comparable items at the times your pickup offer would operate.',
        sources: [{
          title: 'Food Basics at 1000 Gerrard Street East', publisher: 'Food Basics',
          url: 'https://www.foodbasics.ca/en/find-a-grocery/100875',
        }],
      },
      cost: {
        title: 'Budget the licence and the actual basket',
        reading: 'Toronto lists C$395.20 in combined initial application and licence fees for a Take-out or Retail Food Establishment.',
        scope: 'City of Toronto, CAD per initial application and licence for the stated category', period: 'City fee schedule checked December 2026',
        limit: 'Confirm the current category and charges. Add stock, premises, inspection preparation, packaging, returns and shrinkage to the operating budget.',
        sources: [foodLicence],
      },
      rules: {
        title: 'Check packaged-food retail requirements',
        reading: 'The City’s take-out and retail food category covers premises offering prepackaged food for consumption off-site. Check the licence, zoning and any applicable public health steps for the chosen address.',
        scope: 'Toronto retail-food premises with off-site consumption', period: 'City framework from January 1, 2025; guidance checked December 2026',
        limit: 'Confirm the exact layout and activity. Preparation, seating or a different sales model can change the approved route.',
        sources: [foodLicence, foodHealth],
      },
      test: 'Price one basket of identical staples at three nearby stores. When the setup is permitted, run two short pickup windows with limited stock. Track paid baskets, repeat buyers, spoilage and margin.',
    },
    {
      id: 'food-service',
      title: 'Workday lunch near the waterfront',
      scope: 'Test one prepared lunch for workers within walking distance of a compliant kitchen or pickup point.',
      demand: {
        title: 'Start with a defined daytime market',
        reading: 'Toronto’s 2025 Employment Survey counts about 665,000 workplace jobs in its Downtown area.',
        scope: 'City Planning’s Downtown survey area, workplaces and jobs', period: '2025 Employment Survey',
        limit: 'A workplace job does not measure daily office attendance or meal purchases. Count foot traffic and paid orders in the same lunchtime window.',
        sources: [employmentSurvey, {
          title: 'Toronto Employment Survey Bulletin, Downtown and Centres, Table 7', publisher: 'City of Toronto Planning',
          url: 'https://www.toronto.ca/wp-content/uploads/2025/11/89a7-CityPlanning-Toronto-Employment-Survey-Bulletin-2025.pdf#page=17',
        }],
      },
      competition: {
        title: 'Compare a real weekday pickup menu',
        reading: 'Freshii lists pickup at its Jarvis and Queens Quay location on Richardson Street. Compare its bowl or wrap selection with two nearby lunch sellers.',
        scope: 'One downtown Toronto meal alternative and the proposed walkable catchment', period: 'Provider listing checked December 2026',
        limit: 'Check the actual lunch period, availability and all-in customer price for a comparable meal.',
        sources: [{
          title: 'Freshii Jarvis and Queens Quay pickup menu', publisher: 'Freshii',
          url: 'https://orders.freshii.com/6291/flow/pickup',
        }],
      },
      cost: {
        title: 'Budget labor before setting a menu price',
        reading: 'Ontario’s general minimum wage is C$17.95 per hour effective October 1, 2026. Get actual quotes for kitchen time, ingredients, packaging and any delivery charges.',
        scope: 'Ontario general minimum, CAD per hour', period: 'Effective October 1, 2026',
        limit: 'Confirm the applicable wage category and add payroll costs, preparation time and unsold portions to the budget.',
        sources: [{
          title: 'Ontario minimum wage guide', publisher: 'Government of Ontario',
          url: 'https://www.ontario.ca/document/your-guide-employment-standards-act-0/minimum-wage',
        }],
      },
      rules: {
        title: 'Notify Public Health and confirm the licence',
        reading: 'Toronto requires new food businesses to notify Toronto Public Health. Check inspection and DineSafe requirements and confirm the licence for takeout or on-site eating.',
        scope: 'Toronto Public Health and City licensing for the proposed food premises', period: 'Guidance checked December 2026',
        limit: 'Confirm which operator, kitchen and activity are covered before taking paid orders from a host or shared kitchen.',
        sources: [foodHealth, cityRules],
      },
      test: 'At a compliant kitchen, offer one menu and capped prepaid portions for two lunch windows. Track preparation minutes, on-time pickup, return customers and contribution after labor and food waste.',
    },
  ],
  phases: [
    { day: 30, title: 'Choose one Toronto customer and location', action: 'Define one neighborhood, selling window or retail buyer. Record three comparable offers, their price and what the customer gets.', outcome: 'A city-specific test area, one customer type and a comparison baseline.' },
    { day: 60, title: 'Check the actual cost and permissions', action: 'Confirm licences and zoning for the address, get written operating quotes and run a tightly bounded pilot once the format is cleared.', outcome: 'A budget, approval record and dated tally of paid orders or written commitments.' },
    { day: 90, title: 'Review paid demand and repeat use', action: 'Compare purchases, repeat use and contribution with the starting thresholds. Decide whether to repeat, change the offer or stop before adding fixed costs.', outcome: 'A documented decision backed by measured results and a cost ceiling.' },
  ],
  links: [
    { title: 'Open Toronto’s globe guide', url: '/#/city/toronto' },
    { title: 'Explore Toronto business regulations', url: cityRules.url },
    { title: 'Download Toronto Employment Survey summary tables', url: 'https://open.toronto.ca/dataset/toronto-employment-survey-summary-tables/' },
  ],
};
