import type { MetricSeries } from './types.ts';

export const sydneyBuffets = [
  {
    name: 'Furama Darling Harbour', adult: 37, child12to16: 20,
    source: { title: 'Furama · Buffet and child rates', url: 'https://www.furama.com/darlingharbour/FAQ' },
  },
  {
    name: 'Mercure Sydney', adult: 38, child12to16: 19,
    source: { title: 'Mercure Sydney · Platform 818 buffet', url: 'https://www.mercuresydney.com.au/dining/breakfast-buffet/' },
  },
] as const;

export function breakfastForFour(hotel: typeof sydneyBuffets[number], olderChildren: 0 | 1 | 2) {
  return 2 * hotel.adult + olderChildren * hotel.child12to16;
}

export function buffetRates(hotel: typeof sydneyBuffets[number]) {
  return `Breakfast AUD ${hotel.adult} per adult, AUD ${hotel.child12to16} for ages 12–16.`;
}

export const sydneyBreakfast: MetricSeries = {
  title: 'Buffet breakfast for a family of four',
  unit: 'AUD per family',
  period: 'List prices checked December 14, 2026',
  scope: 'Two parents, one child under 12 and one aged 12–16 in central Sydney',
  note: 'Under-12s eat free with parents. Both totals exclude the room and barista coffee. Furama may discount breakfast at booking. With two children aged 12–16, both buffets cost AUD 114.',
  points: sydneyBuffets.map(hotel => ({ label: hotel.name, value: breakfastForFour(hotel, 1) })),
  sources: sydneyBuffets.map(hotel => hotel.source),
};
