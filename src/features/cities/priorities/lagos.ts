import type { CityHubPriority } from '../cityHubTypes.ts';

const checked = 'Checked December 2026';

export const lagosPriorities = [
  {
    id: 'digital-services', title: 'A daily sales summary for produce traders', scope: 'Mushin food hub, Lagos',
    demand: {
      title: '850 vendors at one food hub',
      reading: 'Lagos State reported more than NGN 4 billion in transactions over 228 market days at Mushin, with 850 registered vendors. Ask traders how they check the day’s receipts against sales.',
      scope: 'Mushin food hub · Cumulative activity', period: 'Reported August 14, 2026',
      limit: 'Hub turnover cannot tell us how many traders would pay for software.',
      sources: [{
        publisher: 'Lagos State Ministry of Agriculture and Food Systems', title: 'Mushin trading figures in the Agege hub update',
        url: 'https://lagosagric.com/lagos-strengthens-food-supply-chain/',
      }],
    },
    competition: {
      title: 'Check what Bumpa already tracks',
      reading: 'Bumpa Starter includes unlimited invoices and receipts plus basic business analytics. Ask a trader to show how long it takes to spot a missing sale with their current method.',
      scope: 'Nigeria · Bumpa Starter features', period: checked,
      limit: 'Check which tools traders actually use at Mushin.',
      sources: [{
        publisher: 'Bumpa', title: 'Subscription features by plan',
        url: 'https://support.getbumpa.com/support/solutions/articles/150000031628-bumpa-subscription-plans',
      }],
    },
    cost: {
      title: 'Check the upfront software bill',
      reading: 'Bumpa lists Starter at NGN 15,000 per quarter. Quote your service for the same period and itemize setup and training separately.',
      scope: 'Nigeria · Single Starter subscription', period: checked,
      limit: 'The list price excludes the time a vendor spends entering sales.',
      sources: [{ publisher: 'Bumpa', title: 'Starter pricing', url: 'https://www.getbumpa.com/pricing' }],
    },
    rules: {
      title: 'Test with fictional receipts',
      reading: 'Nigeria requires a lawful basis for processing personal data and limits collection to what is needed. Start with item codes, quantities and amounts on mock receipts.',
      scope: 'Nigeria · Personal data in sales records', period: 'Nigeria Data Protection Act 2023',
      limit: 'Review roles and lawful grounds before importing any real customer records.',
      sources: [{
        publisher: 'Nigeria Data Protection Commission', title: 'Data Protection Act, sections 24 and 25',
        url: 'https://ndpc.gov.ng/wp-content/uploads/2024/03/Nigeria_Data_Protection_Act_2023.pdf#page=17',
      }],
    },
    test: 'Give five traders two matched sets of mock sales. Compare closing time and missed discrepancies with and without the summary, then count paid trial commitments.',
  },
  {
    id: 'retail', title: 'Same-day grocery top-ups', scope: 'Oniru, Victoria Island, Lagos',
    demand: {
      title: 'Shopping as needs arise',
      reading: 'Of 1,110 households surveyed across ten Lagos State local government areas, 57% bought food as needed and 25% shopped once a week. Test short-notice orders for missing ingredients.',
      scope: 'Lagos State · Household survey', period: 'February 2023',
      limit: 'The survey did not measure demand for paid pickup in Oniru.',
      sources: [{
        publisher: 'World Bank', title: 'Lagos State household survey, box 1.3',
        url: 'https://documents1.worldbank.org/curated/en/099101824172020522/pdf/P1761781eb744507f184b01f525451f4014.pdf#page=58',
      }],
    },
    competition: {
      title: 'Shoppers already have an evening option',
      reading: 'Feebees on Chief Yesufu Abiodun Oniru Road lists opening hours from 8 am to 9 pm Monday through Saturday. Time a walk-in purchase during the proposed pickup window.',
      scope: 'Oniru · Feebees Supermarket', period: checked,
      limit: 'Opening hours reveal little about queues or shelf availability.',
      sources: [{ publisher: 'Feebees Supermarket', title: 'Oniru shop and hours', url: 'https://feebees.ng/visit-us/' }],
    },
    cost: {
      title: 'Compare pickup with delivery',
      reading: 'Karis estimates NGN 1,500 for delivery to Victoria Island or Ikoyi and lists a noon cutoff for same-day orders. Compare the same basket with the shop’s packing fee included.',
      scope: 'Lekki store to Victoria Island or Ikoyi', period: checked,
      limit: 'Karis confirms the actual fee at checkout. Obtain a separate quote for pickup.',
      sources: [{ publisher: 'Karis Supermarket', title: 'Delivery zones, estimates and cutoffs', url: 'https://www.karismart.com/help/delivery' }],
    },
    rules: {
      title: 'Check both totals before taking orders',
      reading: 'Nigeria’s consumer commission says the price displayed must match the price charged. Show the full pickup total including any packing fee before the buyer confirms.',
      scope: 'Nigeria · Retail pricing in Oniru', period: checked,
      limit: 'Test the total again whenever a pack size or fee changes.',
      sources: [{
        publisher: 'Federal Competition and Consumer Protection Commission', title: 'Price disclosure under section 115',
        url: 'https://fccpc.gov.ng/consumers/consumer-rights-responsibilities/rights-responsibilities/',
      }],
    },
    test: 'With one licensed shop, compare advance reservation and walk-in purchase for the same three staples on four similar evenings. Track paid orders per offer, waiting time and uncollected bags.',
  },
  {
    id: 'food-service', title: 'Coffee ready for the morning commute', scope: 'One licensed café in Marina, Lagos Island',
    demand: {
      title: 'A busy rail corridor to test',
      reading: 'Lagos transport authorities reported more than nine million passenger journeys in the Blue Line’s first three years. Count morning passersby at the café before committing staff.',
      scope: 'Mile 2–Marina Blue Line · All stations', period: 'September 2023 to September 2026',
      limit: 'Repeat journeys are included. The figure cannot measure Marina foot traffic or coffee sales.',
      sources: [{
        publisher: 'Lagos Metropolitan Area Transport Authority', title: 'Three years of Blue Line passenger service',
        url: 'https://www.lamata-ng.com/2026/09/05/three-years-on-blue-line-moves-9m-passengers-in-70000-trips/',
      }],
    },
    competition: {
      title: 'Delivery is a local alternative',
      reading: 'Café One lists a coffee delivery hub at 20 Marina. Compare a delivery quote to a nearby office with the wait and total price for collection at your café.',
      scope: 'Marina, Lagos Island · One café operator', period: checked,
      limit: 'Confirm availability at the office address during the morning rush.',
      sources: [{ publisher: 'Café One', title: 'Marina hub and delivery', url: 'https://www.cafeone.ng/hubs/marina' }],
    },
    cost: {
      title: 'Small orders face a fee threshold',
      reading: 'Paystack lists 1.5% plus NGN 100 for local transactions, capped at NGN 2,000. It waives the NGN 100 component below NGN 2,500.',
      scope: 'Nigeria · Paystack local transaction pricing', period: checked,
      limit: 'Add coffee, cups, staff time and discarded drinks to the processing fee.',
      sources: [{ publisher: 'Paystack', title: 'Nigeria transaction pricing', url: 'https://support.paystack.com/en/articles/2130306' }],
    },
    rules: {
      title: 'Check water supply and storage',
      reading: 'Nigeria’s food hygiene guidance calls for adequate potable water and suitable storage. Walk through the café’s brewing and cleaning setup before the first shift.',
      scope: 'Nigeria · Food hygiene guidance for the café', period: 'Effective October 13, 2025',
      limit: 'Confirm local approvals for the café and collection point separately.',
      sources: [{
        publisher: 'NAFDAC', title: 'Food hygienic practices, section 4.4.1',
        url: 'https://nafdac.gov.ng/wp-content/uploads/Files/Resources/Guidelines/FSAN/2025-2030/NAFDAC-Guidelines-for-Food-Hygienic-Practices.pdf#page=15',
      }],
    },
    test: 'At one café, alternate timed coffee pickups and regular counter orders across four comparable mornings. Record paid cups per hour, median wait and margin after waste.',
  },
] as const satisfies readonly CityHubPriority[];
