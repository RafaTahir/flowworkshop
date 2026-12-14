import type { ReleasedCityId } from '../../data/cityReleases.ts';

export type PilotMeasures = {
  reached: string;
  converted: string;
  quantity: string;
  currency: string;
  unit: string;
  setup: [string, string];
};

// Count each eligible visit, group or offer once in conversion. Volume can be higher.
function measure(
  reached: string, converted: string, quantity: string, currency: string, unit: string,
  setup: PilotMeasures['setup'],
): PilotMeasures {
  return { reached, converted, quantity, currency, unit, setup };
}

function visits(currency: string, quantity: string, setup: PilotMeasures['setup']) {
  return measure('Qualified visits', 'Visits with paid bookings', quantity, currency, 'qualified visit', setup);
}

export const cityPilotMeasures = {
  'new-york': measure('Qualified page visits', 'Visits with paid bookings', 'Paid seats', 'USD', 'qualified page visit',
    ['First departure', 'Second departure']),
  'san-francisco': visits('USD', 'Paid seats', ['First weekday', 'Second weekday']),
  toronto: visits('CAD', 'Paid bookings', ['Short route', 'Longer route']),
  'mexico-city': measure('Qualified referrals', 'Referrals with paid bookings', 'Paid seats', 'MXN', 'qualified referral',
    ['First departure', 'Second departure']),
  'sao-paulo': visits('BRL', 'Attendees', ['Event weekend', 'Ordinary weekend']),
  london: visits('GBP', 'Paid seats', ['First departure', 'Second departure']),
  paris: visits('EUR', 'Paid bookings', ['Earlier meeting', 'Later meeting']),
  berlin: visits('EUR', 'Paid bookings', ['90-minute walk', '3-hour walk']),

  lagos: measure('Offers made', 'Offers with paid orders', 'Paid orders', 'NGN', 'offer',
    ['Meal kit', 'Separate ingredients']),
  nairobi: measure('People given an offer', 'People who paid', 'Paid baskets', 'KES', 'person reached',
    ['Prepaid basket', 'Separate items']),
  'cape-town': measure('Hotel referrals', 'Referrals with paid bookings', 'Attendees', 'ZAR', 'hotel referral',
    ['Hotel lobby', 'City meeting point']),
  dubai: measure('Offers made', 'Offers with paid orders', 'Paid orders', 'AED', 'offer',
    ['Fixed bundle', 'Separate items']),
  mumbai: measure('Shoppers given an offer', 'Paying shoppers', 'Paid orders', 'INR', 'shopper reached',
    ['Two-item bundle', 'À la carte']),

  bangkok: measure('Offers made', 'Offers with a sale', 'Paid covers', 'THB', 'offer',
    ['6 pm tasting', '8 pm tasting']),
  'kuala-lumpur': measure('Invitations sent', 'Invitations with a sale', 'Attendees', 'MYR', 'invitation',
    ['10 am departure', '3 pm departure']),
  singapore: measure('Referred visitors', 'Visitors with paid bookings', 'Completed visits', 'SGD', 'referred visitor',
    ['First session', 'Second session']),
  jakarta: measure('Inquiries', 'Inquiries with paid bookings', 'Paid room nights', 'IDR', 'inquiry',
    ['Room only', 'With breakfast']),
  manila: measure('Groups invited', 'Paying groups', 'Attendees', 'PHP', 'group invited',
    ['Earlier walk', 'Later walk']),
  'ho-chi-minh-city': measure('Qualified inquiries', 'Inquiries with paid deposits', 'Covers', 'VND', 'qualified inquiry',
    ['Tuesday lunch', 'Thursday lunch']),
  shanghai: measure('Visitors approached', 'Paying visitors', 'Paid baskets', 'CNY', 'visitor approached',
    ['Bilingual cards', 'Standard cards']),
  seoul: measure('Shoppers given an offer', 'Paying shoppers', 'Paid purchases', 'KRW', 'shopper reached',
    ['Travel-size set', 'Full-size item']),
  tokyo: measure('Shoppers approached', 'Paying shoppers', 'Paid purchases', 'JPY', 'shopper approached',
    ['Standard information', 'Translated cards']),
  sydney: measure('Quotes given', 'Quotes with paid bookings', 'Occupied nights', 'AUD', 'quote',
    ['Family package', 'Room only']),
  auckland: measure('Offers made', 'Offers with paid pickups', 'Paid pickups', 'NZD', 'offer',
    ['45 Queen Street', '210 Queen Street']),
} satisfies Record<ReleasedCityId, PilotMeasures>;
