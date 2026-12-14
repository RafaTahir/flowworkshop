import type { CityHubPriority } from '../cityHubTypes.ts';

const quarter = {
  publisher: 'Heart of the City', title: 'City centre results · September 2026 quarter',
  url: 'https://www.hotcity.co.nz/latest-updates/september-2026-quarterly-report',
};
const payment = {
  publisher: 'Stripe New Zealand', title: 'Domestic online card fees',
  url: 'https://stripe.com/nz/payments/pricing',
};
const listed = 'Checked December 2026';
const quarterly = 'July–September 2026';

export const aucklandPriorities = [
  {
    id: 'digital-services', title: 'Preorder pages for independent shops', scope: 'Auckland city centre',
    demand: {
      title: 'More people passed through, but spending fell',
      reading: 'Foot traffic rose 7.6% year over year while consumer spending fell 9.1%. Ask shops how often a visit ends without a purchase because an item is unavailable.',
      scope: 'City centre · Pedestrian counts and Marketview spending', period: quarterly,
      limit: 'The two series track different activity. They cannot measure sales lost to stockouts.', sources: [quarter],
    },
    competition: {
      title: 'Check the shop’s existing checkout',
      reading: 'Shopify lists in-store pickup. Ask the owner to show how staff reserve stock and prepare an order today.',
      scope: 'New Zealand online store features', period: listed,
      limit: 'Setup and availability depend on the merchant’s plan and store.', sources: [{
        publisher: 'Shopify', title: 'New Zealand plan features', url: 'https://www.shopify.com/nz/pricing',
      }],
    },
    cost: {
      title: 'A NZ$20 card order costs NZ$0.83 to process',
      reading: 'Stripe lists 2.65% plus NZ$0.30 for domestic online cards. Include staff time for picking, handover and unclaimed orders.',
      scope: 'Illustrative transaction · New Zealand', period: listed,
      limit: 'This example excludes platform fees, refunds and negotiated rates.', sources: [payment],
    },
    rules: {
      title: 'Separate promotions from order updates',
      reading: 'For promotional texts, get consent, identify the sender and include a working way to unsubscribe. Keep a record of the customer’s choice.',
      scope: 'New Zealand · Electronic marketing', period: listed,
      limit: 'Check the content of each message before treating it as a service notice.', sources: [{
        publisher: 'Business.govt.nz', title: 'Marketing message consent',
        url: 'https://www.business.govt.nz/browse-our-resource-library/rules-and-regulations/consent-to-send-marketing-messages',
      }],
    },
    test: 'Try a reserve button for ten frequently requested items in one shop. Compare paid pickups per 100 product views and staff minutes per order with the current process.',
  },
  {
    id: 'retail', title: 'Gift bags near an arts event', scope: 'Viaduct and central Auckland shops',
    demand: {
      title: 'An event can change the passing crowd',
      reading: 'Viaduct foot traffic during the Auckland Art Show was 25% higher than during the previous year’s event. Check the route from the venue to the shop.',
      scope: 'Viaduct during the Auckland Art Show', period: '2026 event compared with 2025',
      limit: 'The count covers passersby. Event attendance and bag sales require separate measures.', sources: [quarter],
    },
    competition: {
      title: 'Compare the design and price shoppers see',
      reading: 'Auckland Art Gallery Shop listed a reusable Brillo tote at NZ$25. Compare its dimensions and finish with a locally designed alternative.',
      scope: 'Gallery shop online listing', period: listed,
      limit: 'A listed price gives no stock or sales volume.', sources: [{
        publisher: 'Auckland Art Gallery Shop', title: 'Reusable tote listing',
        url: 'https://shop.aucklandartgallery.com/products/andy-warhol-brillo-reusable-tote-bag',
      }],
    },
    cost: {
      title: 'Allow for payment fees before ordering stock',
      reading: 'A NZ$25 online preorder leaves about NZ$24.04 after the standard domestic card fee. Deduct the printing quote, artist fee, packaging and applicable taxes.',
      scope: 'Illustrative New Zealand online sale', period: listed,
      limit: 'An in-store terminal can charge a different fee.', sources: [payment],
    },
    rules: {
      title: 'Show the price before checkout',
      reading: 'Make GST treatment clear and disclose any applicable charges before purchase. Match the shelf label to the checkout.',
      scope: 'New Zealand · Consumer pricing', period: listed,
      limit: 'Check any fee restrictions and secure permission to use artwork separately.', sources: [{
        publisher: 'Commerce Commission', title: 'Retail price disclosures',
        url: 'https://www.comcom.govt.nz/consumers/dealing-with-typical-situations/buying-goods-and-services/pricing/',
      }],
    },
    test: 'With a shop partner, display one original tote at the same price on an event day and an ordinary weekday. Compare paid units per 100 entrants and stock left over.',
  },
  {
    id: 'food-service', title: 'Preordered lunches for small teams', scope: 'Queen Street offices',
    demand: {
      title: 'Cafés and restaurants lead local card spending',
      reading: 'They accounted for 32% of domestic card spending and 26% of international card spending in the city centre.',
      scope: 'City centre · Share within each cardholder group', period: quarterly,
      limit: 'The category includes meals beyond office lunches.', sources: [quarter],
    },
    competition: {
      title: 'About 28 sandwich pieces for NZ$60',
      reading: 'New World Metro Queen Street lists a club sandwich platter with 24 hours’ notice. Check whether offices need shorter lead times or smaller orders.',
      scope: 'Made2Order · 125 Queen Street', period: listed,
      limit: 'Pieces vary in size. Confirm portions and dietary requirements with the buyer.', sources: [{
        publisher: 'New World Metro Queen Street', title: 'Club sandwich platter',
        url: 'https://made2order.newworld.co.nz/queenstreet/club-sandwiches-4.html',
      }],
    },
    cost: {
      title: 'Delivery adds NZ$15 to the listed order',
      reading: 'The store offers collection or NZ$15 CBD delivery. That adds 25% to a single NZ$60 platter. Compare this with the time a buyer spends collecting it.',
      scope: 'Auckland CBD · One order', period: listed,
      limit: 'The fee belongs to this store and can vary outside its catchment.', sources: [{
        publisher: 'New World Metro Queen Street', title: 'Delivery and pickup terms',
        url: 'https://made2order.newworld.co.nz/queenstreet/delivery-terms-and-conditions',
      }],
    },
    rules: {
      title: 'Check which food plan covers the kitchen',
      reading: 'Food service operators on a template food control plan in one council area register locally. Check pickup arrangements and verification with Auckland Council.',
      scope: 'New Zealand · Food service in a single council area', period: listed,
      limit: 'The registration route depends on activities, sites and the plan used.', sources: [{
        publisher: 'Ministry for Primary Industries', title: 'Register a food business under the Food Act',
        url: 'https://www.mpi.govt.nz/food-business/starting-a-food-business/register-food-business',
      }],
    },
    test: 'Ask an existing registered caterer to quote pickup and delivery for the same lunch. Track paid orders, on-time handoffs and repeat bookings from three nearby offices.',
  },
] satisfies readonly CityHubPriority[];
