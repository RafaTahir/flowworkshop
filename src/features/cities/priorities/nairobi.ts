import type { CityHubPriority } from '../cityHubTypes.ts';

const checked = 'Checked December 2026';
const deliveryStudy = 'https://cak.go.ke/arch/sites/default/files/Online-Food-and-Groceries-Delivery-Platforms-Market-Study.pdf';

export const nairobiPriorities = [
  {
    id: 'digital-services', title: 'Match online orders to mobile payments', scope: 'Independent food shops in Westlands, Nairobi',
    demand: {
      title: 'Weekly online orders are worth investigating',
      reading: 'About 58% of Nairobi respondents in a delivery study ordered food or groceries online once a week. Ask a shop how often staff have to trace an unmatched payment.',
      scope: 'Nairobi respondents using delivery platforms', period: '2024 market study',
      limit: 'Participants were deliberately selected. The study did not measure shop errors or software demand.',
      sources: [
        { publisher: 'Competition Authority of Kenya', title: 'Ordering frequency, figure 6.2', url: deliveryStudy + '#page=48' },
        { publisher: 'Competition Authority of Kenya', title: 'Selection of respondents', url: deliveryStudy + '#page=20' },
      ],
    },
    competition: {
      title: 'Start with the shop’s existing statement',
      reading: 'Safaricom’s M-PESA Buy Goods portal supports viewing and downloading statements. Compare the shop’s current matching process with a list that flags missing and duplicate payments.',
      scope: 'Kenya · M-PESA Buy Goods merchants', period: checked,
      limit: 'Confirm the shop receives payments directly and can access its own records.',
      sources: [{
        publisher: 'Safaricom', title: 'Buy Goods guide, viewing and downloading statements',
        url: 'https://www.safaricom.co.ke/images/Downloads/Buy-goods-guides.pdf#page=16',
      }],
    },
    cost: {
      title: 'One till for KSh 800 a month',
      reading: 'Nairobi-based TechFusion lists its Starter point-of-sale software at KSh 800 monthly for one shop and one till. Compare the cost of a matching service with upgrading the shop’s existing software.',
      scope: 'Kenya · TechFusion Starter on monthly billing', period: checked,
      limit: 'Price any custom connection to a delivery platform separately.',
      sources: [{ publisher: 'TechFusion', title: 'Point-of-sale plans and billing periods', url: 'https://www.techfusion.africa/pricing' }],
    },
    rules: {
      title: 'Leave customer names out of the trial',
      reading: 'Kenya’s data commissioner calls for a specific lawful purpose and only the personal data needed for it. Test with fictional order numbers, amounts and payment references.',
      scope: 'Kenya · Personal data in transaction records', period: checked,
      limit: 'Review lawful access and retention before connecting live accounts.',
      sources: [{
        publisher: 'Office of the Data Protection Commissioner', title: 'Rights and data protection principles',
        url: 'https://odpc.go.ke/rights-of-a-data-subject/index.html',
      }],
    },
    test: 'Give three shop managers matched batches of 30 fictional orders with known errors. Compare time and missed errors with each method, then count paid one-month trials.',
  },
  {
    id: 'retail', title: 'Reserve fruit for a quick stop', scope: 'Westlands, Nairobi',
    demand: {
      title: 'Convenience mattered in Westlands interviews',
      reading: 'Researchers interviewed nine Westlands residents. Participants described using nearby supermarkets and prepared items to save time shopping and cooking.',
      scope: 'Westlands participants in a three-neighbourhood Nairobi study', period: 'August 2023 to January 2024',
      limit: 'The interviews suggest a reason to try pickup but cannot predict how many people will use it.',
      sources: [{
        publisher: 'Journal of Urban Health', title: 'Beyond Proximity, food sourcing and convenience',
        url: 'https://link.springer.com/article/10.1007/s11524-026-01149-0',
      }],
    },
    competition: {
      title: 'A food market and café in one stop',
      reading: 'Naivas lists a food market, food court and café at its Westlands branch on Waiyaki Way. Check the time and price of buying fruit there on a weekday.',
      scope: 'Naivas Westlands · Delta, Waiyaki Way', period: checked,
      limit: 'The branch listing cannot establish availability at a particular hour.',
      sources: [{ publisher: 'Naivas', title: 'Westlands Foodmarket', url: 'https://naivas.info/naivas-westlands/' }],
    },
    cost: {
      title: 'Compare fruit by the kilo',
      reading: 'Cilantro Sprouts lists long bananas at KSh 99 per kg and Cripps Red apples at KSh 489 per kg. Use a supplier quote for the actual weight in each pack.',
      scope: 'Nairobi · Cilantro Sprouts online retail listings', period: checked,
      limit: 'These are retail quotes. Budget separately for packing, handling and spoilage.',
      sources: [
        { publisher: 'Cilantro Sprouts', title: 'Long bananas per kg', url: 'https://cilantrosprouts.ke/banana-long-p-kg.html' },
        { publisher: 'Cilantro Sprouts', title: 'Cripps Red apples per kg', url: 'https://cilantrosprouts.ke/apples-cripps-red-p-kg.html' },
      ],
    },
    rules: {
      title: 'Check the shop’s permit for pickup',
      reading: 'Nairobi’s permit checklist calls for a health certificate and a food hygiene licence for businesses handling consumables. Ask the county to confirm coverage before packing fruit for pickup.',
      scope: 'Nairobi City County · Retail premises', period: checked,
      limit: 'Check separate preparation or collection sites with the county.',
      sources: [{
        publisher: 'Invest Kenya', title: 'Nairobi Unified Business Permit · Step 4',
        url: 'https://eprocedures.investkenya.go.ke/procedure/print/167/step/0?includeSearch=false&l=en&showCertification=false&showRecourses=true',
      }],
    },
    test: 'With one shop, offer the same fruit pack by reservation or walk-in on matched weekdays. Compare paid packs per offer, collection time and unsold weight at closing.',
  },
  {
    id: 'food-service', title: 'A quick breakfast before work', scope: 'One licensed café on Tom Mboya Street in central Nairobi',
    demand: {
      title: 'Check morning foot traffic at the café',
      reading: 'Kenya Railways recorded 77,645 passenger journeys on the Nairobi–Embakasi line in September, up from 67,242 in August. Count passersby at the proposed breakfast hour.',
      scope: 'Nairobi–Embakasi rail corridor · All times of day', period: 'August and September 2026, provisional',
      limit: 'The line totals cannot tell us how many travellers pass this street or buy breakfast.',
      sources: [{
        publisher: 'Kenya National Bureau of Statistics', title: 'September economic indicators, table 19(e)',
        url: 'https://www.knbs.or.ke/wp-content/uploads/2026/11/Kenya-Leading-Economic-Indicators-September-2026.pdf#page=50',
      }],
    },
    competition: {
      title: 'Breakfast service starts early',
      reading: 'Picasso lists three Tom Mboya Street branches, a breakfast menu and daily opening from 5 am. Check the wait and takeaway total for a comparable order.',
      scope: 'Tom Mboya Street · Nairobi central business district', period: checked,
      limit: 'Confirm the breakfast items and serving times at the closest branch.',
      sources: [{ publisher: 'Picasso Steakhouse', title: 'Breakfast menu and branch details', url: 'https://picassosteakhouse.com/menu/' }],
    },
    cost: {
      title: 'Include the online payment fee',
      reading: 'Paystack Kenya lists 1.5% for M-PESA transactions through its service. Deduct the café’s actual processing fee alongside ingredients, labour and packaging.',
      scope: 'Kenya · Online payments through Paystack', period: checked,
      limit: 'Direct till payments and delivery platforms can have different terms.',
      sources: [{ publisher: 'Paystack', title: 'Kenya payment pricing', url: 'https://paystack.com/ke/pricing' }],
    },
    rules: {
      title: 'Verify the breakfast team’s certificates',
      reading: 'Kenya’s food hygiene licensing checklist calls for valid medical examination certificates and basic hygiene training for food handlers. Ask the café to verify the staff on the early shift.',
      scope: 'Kenya · Food handlers at the partner café', period: 'April 2023 licensing checklist',
      limit: 'Confirm the café’s current premises approvals separately with Nairobi County.',
      sources: [{
        publisher: 'Kenya Ministry of Health', title: 'Food hygiene licensing checklist, section 11.5',
        url: 'https://www.health.go.ke/sites/default/files/2023-05/Checklist%20for%20Food%20Hygiene%20Licensing%20April%202023.pdf#page=3',
      }],
    },
    test: 'On four matched mornings, alternate an egg-and-tea set with the same items priced separately. Compare paid breakfasts per 100 offers, service time and margin after waste.',
  },
] as const satisfies readonly CityHubPriority[];
