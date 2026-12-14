import type { CityHubPriority } from '../cityHubTypes.ts';

const visitors = {
  publisher: 'Cape Town Tourism', title: 'Visitor spending and stays in 2025',
  url: 'https://www.capetown.travel/cape-towns-visitor-economy-holds-its-ground-in-2025-growing-international-strength-and-a-clear-plan-for-what-comes-next/',
};
const fees = { publisher: 'Yoco', title: 'Core card rates by monthly sales', url: 'https://www.yoco.com/za/pricing/' };
const market = { publisher: 'V&A Waterfront', title: 'Market applications', url: 'https://www.waterfront.co.za/markets-and-vendors' };
const checked = 'Checked December 2026';
const results = '2025 results published in June 2026';

export const capeTownPriorities = [
  {
    id: 'digital-services', title: 'Hotel referrals for guided walks', scope: 'City Centre · Independent guides',
    demand: {
      title: 'Visitors have different booking windows',
      reading: 'Cape Town Tourism reports an average stay of 9.5 nights for overseas visitors and 4.4 nights on domestic overnight trips. Try a same-day slot alongside a later departure.',
      scope: 'Cape Town · Overnight stays', period: results,
      limit: 'Length of stay gives no count of people interested in a guided walk.', sources: [visitors],
    },
    competition: {
      title: 'Start with a single payment link',
      reading: 'Yoco lets a seller request a fixed amount through a link for one payment. Compare that process with a live list of available walks and times.',
      scope: 'South Africa · Online checkout', period: checked,
      limit: 'Ask the guide how they already track places, refunds and missed departures.', sources: [{
        publisher: 'Yoco', title: 'Payment link features', url: 'https://www.yoco.com/za/online-payments/payment-link/',
      }],
    },
    cost: {
      title: 'A ZAR 200 online payment can cost ZAR 7.90',
      reading: 'At up to ZAR 50,000 in monthly card sales, Yoco Core lists 2.95% plus ZAR 2 for a local online card. Its international card rate is 3.5% plus ZAR 2.',
      scope: 'Illustrative local payment · Rates exclude VAT', period: checked,
      limit: 'Confirm the seller’s plan, signup costs and referral fee before setting prices.', sources: [fees],
    },
    rules: {
      title: 'Check the guide and the booking information',
      reading: 'Western Cape requires tourist guides to register. Under POPIA section 10, keep personal data proportionate to the booking purpose. Use referral codes instead of sharing hotel guest lists.',
      scope: 'Western Cape guiding and South African privacy law', period: checked,
      limit: 'Check registration coverage, the lawful basis and privacy notices before taking bookings.', sources: [
        { publisher: 'Western Cape Government', title: 'Tourist guide registration', url: 'https://www.westerncape.gov.za/service/registration-tourist-guide' },
        { publisher: 'Information Regulator', title: 'Protection of Personal Information Act · Section 10', url: 'https://inforegulator.org.za/wp-content/uploads/2020/07/InfoRegSA-act-2013-004.pdf#page=14' },
      ],
    },
    test: 'With one hotel and a registered guide, compare their usual referral process with a timed booking link. Count paid seats per 100 referrals and staff minutes per booking.',
  },
  {
    id: 'retail', title: 'Gifts from local makers', scope: 'V&A Waterfront · Watershed',
    demand: {
      title: 'The wider precinct drew 26 million visits',
      reading: 'The Waterfront reports 26 million visits in 2025. Count shoppers who enter a participating stall before using that traffic to plan stock.',
      scope: 'Entire V&A Waterfront precinct', period: '2025',
      limit: 'Visits include repeat trips and people who never enter the market.', sources: [market],
    },
    competition: {
      title: 'The Watershed promotes 150 local makers',
      reading: 'The market includes jewellery, fashion and ceramics. Compare three similarly sized items that can travel in hand luggage.',
      scope: 'Watershed design market', period: checked,
      limit: 'Check actual stock and price tags on the trading day.', sources: [{
        publisher: 'V&A Waterfront', title: 'Watershed directory', url: 'https://www.waterfront.co.za/shop-watershed',
      }],
    },
    cost: {
      title: 'Allow for fees on small purchases',
      reading: 'Yoco Core lists 2.30% on in-person local debit payments at up to ZAR 50,000 in monthly card sales. A ZAR 100 sale costs ZAR 2.30 before VAT.',
      scope: 'South Africa · One local debit payment', period: checked,
      limit: 'Add the maker’s share, display space, packaging and terminal costs. Other card types have different rates.', sources: [fees],
    },
    rules: {
      title: 'Confirm the trading space',
      reading: 'The Watershed has a leasing application. For informal trade in public spaces the City requires a permit application. Check which process covers the exact display.',
      scope: 'V&A Waterfront and Cape Town public trading spaces', period: checked,
      limit: 'A market enquiry does not reserve a stall or authorize street sales.', sources: [market, {
        publisher: 'City of Cape Town', title: 'Informal trading permit',
        url: 'https://www.capetown.gov.za/city-connect/apply/licences-and-permits/business-and-trade/apply-for-an-informal-trading-permit/',
      }],
    },
    test: 'With written venue approval, let one maker test the same item loose and gift-wrapped on comparable shifts. Record sales per 100 visitors and earnings after packaging.',
  },
  {
    id: 'food-service', title: 'Pastry pickup before a morning tour', scope: 'City Centre hotels and bakeries',
    demand: {
      title: 'Check how much of the day’s budget is available',
      reading: 'Domestic overnight visitors spent ZAR 882 per day on average and foreign overnight visitors ZAR 1,390. Ask about early departures and breakfast already included in the room.',
      scope: 'Cape Town · Spending per day', period: results,
      limit: 'These are total travel expenses across categories. Measure snack purchases directly.', sources: [visitors],
    },
    competition: {
      title: 'Some guests have already paid for breakfast',
      reading: 'Holiday Inn Express at 101 St George’s Mall includes a buffet breakfast. Ask whether guests on early departures can use it before their tour.',
      scope: 'One City Centre hotel', period: checked,
      limit: 'Verify current serving hours at each participating property.', sources: [{
        publisher: 'IHG', title: 'Holiday Inn Express Cape Town City Centre',
        url: 'https://www.ihg.com/holidayinnexpress/hotels/us/en/cape-town/cptst/hoteldetail',
      }],
    },
    cost: {
      title: 'Compare the pastry before adding delivery',
      reading: 'Jason Bakery lists a classic croissant at ZAR 40 and a pain au chocolat at ZAR 55 under pastries. Ask a bakery to quote a small order for early collection.',
      scope: 'Cape Town · Listed retail prices per pastry', period: checked,
      limit: 'Obtain separate quotes for wholesale supply, packaging and hotel drop-off.', sources: [{
        publisher: 'Jason Bakery', title: 'Pastries and sweets menu', url: 'https://jasonbakery.com/pages/menu',
      }],
    },
    rules: {
      title: 'Verify food handling at both locations',
      reading: 'The City requires a business licence for businesses handling and preparing food for public sale and a Certificate of Acceptability for food premises.',
      scope: 'City of Cape Town · Prepared food', period: checked,
      limit: 'Ask environmental health staff which approvals cover the kitchen, transport and proposed handoff.', sources: [{
        publisher: 'City of Cape Town', title: 'Food business requirements',
        url: 'https://www.capetown.gov.za/work-and-business/commercial-health-and-safety/environmental-health/regulations-for-food-businesses/',
      }],
    },
    test: 'Ask a licensed bakery and a hotel to offer one prepaid pastry pack on two early departure dates. Record orders per guest offered, missed pickups, waste and contribution after delivery.',
  },
] satisfies readonly CityHubPriority[];
