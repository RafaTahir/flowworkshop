// Both the price description and the purchase list appear on the same U.S. store page.
// Preserve the two published quotes without inferring which is offered at checkout.
export const pennyPro = {
  name: 'Penny Pro',
  checkedOn: '2026-12-14',
  purchases: { monthly: 4.99, yearly: 19.99 },
  advertised: { monthly: 6.99, yearly: 29.99 },
  apple: { title: 'Penny · US App Store description and purchases', url: 'https://apps.apple.com/us/app/penny-halal-portfolio-tracker/id6758650986' },
  website: { title: 'Penny · Pricing and free web tools', url: 'https://www.getpenny.org/' },
  method: { title: 'Penny · Screening rules and limitations', url: 'https://www.getpenny.org/methodology' },
} as const;

const { purchases, advertised } = pennyPro;
export const pennyPriceNote = `Apple’s US purchase list shows $${purchases.monthly}/month or $${purchases.yearly}/year. Penny’s website and app description show $${advertised.monthly}/month or $${advertised.yearly}/year. Check the renewal price before subscribing.`;
