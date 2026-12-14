import type { CityHubPriority } from '../cityHubTypes.ts';

const checked = 'Checked December 15, 2026';
const airport = 'https://csmia-mumbai.adaniairports.com';
const operator = 'Mumbai International Airport Limited';
const mallReport = 'https://nsearchives.nseindia.com/corporate/PHOENIXLTD_27042026202829_PML_investorpresentation_27042026.pdf';
const mallPeriod = 'Year to March 2026 vs year to March 2025';
const cubes = {
  publisher: 'Mokobara', title: 'Packing cube sets and online prices',
  url: 'https://mokobara.com/collections/packing-cubes',
};

export const mumbaiPriorities = [
  {
    id: 'digital-services', title: 'Mobile airport pickup directions for hotels', scope: 'Mumbai airport · Prearranged hotel transfers',
    demand: {
      title: 'Start with one hotel’s arrival log',
      reading: 'Mumbai airport handled 55.12 million passengers. Ask a hotel how often guests call to find their driver.',
      scope: 'Mumbai airport · All passenger traffic', period: 'FY 2024–25',
      limit: 'The total includes departures and gives no count of hotel pickups.',
      sources: [{ publisher: operator, title: 'Airport traffic overview', url: airport + '/About-Us' }],
    },
    competition: {
      title: 'The airport already gives directions',
      reading: 'The airport’s arrival guide points guests to the multi-level car park for prearranged rides. Add the hotel’s exact meeting point and what to do if the driver is late.',
      scope: 'Mumbai airport · Arrival guide', period: checked,
      limit: 'Verify the route at the guest’s terminal with the driver.',
      sources: [{ publisher: operator, title: 'Arrival guide', url: airport + '/en/passenger-guide/arrival-guide' }],
    },
    cost: {
      title: 'What does a longer wait cost?',
      reading: 'One posted commercial vehicle tariff charges INR 250 for 20 minutes and INR 400 for 45 minutes. Compare the hotel’s actual receipts with the cost of maintaining the guide.',
      scope: 'Mumbai airport · Example parking charges', period: checked,
      limit: 'Rates vary by parking area. A shorter wait may stay in the same price band.',
      sources: [{ publisher: operator, title: 'Parking charges by duration', url: airport + '/en/airport-services/parking' }],
    },
    rules: {
      title: 'Use the hotel’s own directions',
      reading: 'The airport’s website terms prohibit republishing its content and require prior written permission to use displayed trademarks. Write original instructions with the driver.',
      scope: 'Mumbai airport · Website terms', period: checked,
      limit: 'Confirm pickup permissions separately with the transport operator.',
      sources: [{ publisher: operator, title: 'Website terms of use', url: airport + '/en/terms-and-conditions' }],
    },
    test: 'Alternate the hotel’s usual message and the mobile guide for comparable arrivals at one terminal. Track calls and parking fees per pickup, then ask the hotel to buy a second month.',
  },
  {
    id: 'retail', title: 'Live packing demonstrations for travel shoppers', scope: 'Phoenix Palladium · Lower Parel',
    demand: {
      title: 'Mall spending rose 16%',
      reading: 'The Phoenix Mills reported INR 2,599 crore in annual spending at Phoenix Palladium, up from INR 2,233 crore.',
      scope: 'Phoenix Palladium Mumbai · Mall consumption', period: mallPeriod,
      limit: 'The total covers all categories. Ask a store for its travel accessory sales.',
      sources: [{ publisher: 'The Phoenix Mills', title: 'Phoenix Palladium Mumbai results', url: mallReport + '#page=51' }],
    },
    competition: {
      title: 'Check the sets already on offer',
      reading: 'Mokobara lists a ground-floor store at Phoenix Palladium. Its online range includes sets of four and six packing cubes.',
      scope: 'Lower Parel store and Indian online catalogue', period: checked,
      limit: 'Check which sets the store actually stocks and demonstrates.',
      sources: [{ publisher: 'Mokobara', title: 'Mumbai store locations', url: 'https://mokobara.com/pages/store-near-you' }, cubes],
    },
    cost: {
      title: 'Budget INR 3,098 for two sample sets',
      reading: 'Mokobara lists four cubes at INR 1,399 and six at INR 1,699 online. Buying one of each would let staff compare how the sets fit a carry-on.',
      scope: 'India · Online retail sample prices', period: checked,
      limit: 'Recheck prices at checkout and quote delivery, display space and staff separately.',
      sources: [cubes],
    },
    rules: {
      title: 'Check the printed price before the demo',
      reading: 'Maharashtra’s legal metrology office says the printed maximum retail price includes taxes. Keep the selling price of each covered pack at or below that amount.',
      scope: 'Maharashtra · Packaged goods', period: checked,
      limit: 'Have the retailer confirm the packaging rules for the exact set.',
      sources: [{
        publisher: 'Maharashtra Legal Metrology Organization', title: 'Packaged goods and overpricing',
        url: 'https://legalmetrology.maharashtra.gov.in/en/grievance-redressal/',
      }],
    },
    test: 'With one retailer, alternate shelf display and live packing for the same set at the same price. Compare sets sold per 100 passers-by and margin after staffing each session.',
  },
  {
    id: 'food-service', title: 'A prepaid pastry and coffee pickup', scope: 'Phoenix Marketcity · Kurla West',
    demand: {
      title: 'Mall spending rose 11%',
      reading: 'Annual spending at Phoenix Marketcity Mumbai reached INR 1,350 crore, up from INR 1,215 crore. Ask one café for its lunchtime order counts.',
      scope: 'Phoenix Marketcity Mumbai · Mall consumption', period: mallPeriod,
      limit: 'The mall total cannot isolate café visits or pickup orders.',
      sources: [{ publisher: 'The Phoenix Mills', title: 'Phoenix Marketcity Mumbai results', url: mallReport + '#page=55' }],
    },
    competition: {
      title: 'Compare a local café’s bundle',
      reading: 'Theobroma lists a Kurla outlet in the mall. Its online menu pairs one pain au chocolat with 200 ml of cold coffee for INR 230.',
      scope: 'Kurla West outlet and brand menu', period: checked,
      limit: 'Verify that outlet’s price and pickup availability before matching the offer.',
      sources: [
        { publisher: 'Theobroma', title: 'Kurla outlet', url: 'https://theobroma.in/order/kurla-mumbai' },
        { publisher: 'Theobroma', title: 'Pastry and cold coffee', url: 'https://theobroma.in/products/pain-au-chocolat-1-pc-cold-coffee' },
      ],
    },
    cost: {
      title: 'Allow for the online payment fee',
      reading: 'Razorpay’s standard domestic rate is 2% plus GST per successful payment. On an illustrative INR 230 pickup, the fee would be INR 4.60 before GST.',
      scope: 'India · Standard payment gateway pricing', period: checked,
      limit: 'Check the café’s actual provider, payment method and contract.',
      sources: [{ publisher: 'Razorpay', title: 'Payment gateway pricing', url: 'https://razorpay.com/pricing/' }],
    },
    rules: {
      title: 'Check the café’s certificate',
      reading: 'FSSAI asks cafés to display their licence or registration with the Food Safety Connect QR code prominently. Check the counter and add the code or app link to online ordering where applicable.',
      scope: 'India · Food business premises', period: 'August 1, 2025',
      limit: 'Confirm that the café’s authorisation covers the proposed service.',
      sources: [{
        publisher: 'Food Safety and Standards Authority of India', title: 'Certificate and QR code display',
        url: 'https://fssai.gov.in/upload/uploadfiles/files/Press%20Release_Food%20Safety%20Connect%20App%20QR%20Code.pdf',
      }],
    },
    test: 'Alternate one prepaid bundle and separate menu items at the same combined price across four lunches. Track paid orders per offer and margin after ingredients, packaging and fees.',
  },
] satisfies readonly CityHubPriority[];
