// Monthly purchase listings can coexist with an issuer's published US terms.
// One observation per product/price, even if the same price is listed more than once.
export const screeningPriceCheck = '2026-12-15';

export const zoyaPro = {
  storeMonthly: [9.99, 14.99],
  standardMonthly: 14.99,
  standardAnnual: 119.99,
  storeSource: { title: 'Zoya U.S. App Store purchases', url: 'https://apps.apple.com/us/app/zoya-halal-investing-app/id1447547610' },
  standardSource: { title: 'Zoya’s published U.S. Pro prices', url: 'https://help.zoya.finance/en/articles/8307704-how-much-does-zoya-pro-cost' },
} as const;

const premiumOffers = [14.99, 18] as const;
export const musaffaPremium = {
  monthly: 20,
  prepaidAnnual: 200,
  storeMonthly: premiumOffers,
  storePrices: `The U.S. App Store lists Premium offers at $${premiumOffers[0]} or $${premiumOffers[1]} per month and $89.99 or $144.99 per year. Check which offer appears at checkout.`,
  storeSource: { title: 'Musaffa U.S. App Store purchases', url: 'https://apps.apple.com/us/app/musaffa-halal-investing-app/id1614624968' },
  feeSource: { title: 'Musaffa U.S. Premium fee in Form ADV, Item 5C', url: 'https://musaffa.com/assets/Form-ADV-Part-2A.pdf#page=13' },
  featureSource: { title: 'Musaffa app features and Premium FAQ', url: 'https://musaffa.com/halal-investing-app/#faq' },
} as const;
