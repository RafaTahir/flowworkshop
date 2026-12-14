import type { MarketSignals } from './types.ts';

const report = 'https://pdf.savills.asia/asia-pacific-research/indonesia-research/id-ppty-market-spotlight-q3-2026.pdf#page=12';

// Savills table 10 covers Jakarta. The adjacent table covers Bodetabek separately.
const quarters = [
  { label: 'Q3 2025', occupancy: 61.6, rate: 795000 },
  { label: 'Q2 2026', occupancy: 59.8, rate: 755240 },
  { label: 'Q3 2026', occupancy: 62.9, rate: 756370 },
];
const period = 'Q3 2025, Q2 and Q3 2026';
const scope = 'Jakarta hotels tracked by Savills, all days of the week';

export const jakartaHotels: MarketSignals = {
  focus: 'Central Jakarta hotel stays',
  demand: {
    title: 'Hotel occupancy', unit: '% of available room nights', scaleMax: 100, period, scope,
    note: 'Occupancy rose 1.3 percentage points year over year. Four-star hotels gained 4.3 points while five-star hotels lost 2.7. Ask a partner for weekend figures in its own category.',
    points: quarters.map(({ label, occupancy }) => ({ label, value: occupancy })),
    sources: [{ title: 'Savills · Jakarta occupancy, table 10', url: report }],
  },
  spending: {
    title: 'Median daily room rate', unit: 'IDR per sold room night', period, scope,
    note: 'The median of hotels’ average daily rates fell by IDR 38,630 year over year. This covers room revenue only. A weekend quote in Central Jakarta can differ.',
    points: quarters.map(({ label, rate }) => ({ label, value: rate })),
    sources: [{ title: 'Savills · Jakarta room rates, table 10', url: report }],
  },
  competition: {
    title: 'Room rates by hotel class', unit: 'IDR per sold room night', period: 'Q3 2026',
    scope: 'Jakarta hotel class medians, across all days',
    note: 'Compare your partner with hotels in its class. These medians cannot tell you the price of a specific hotel or what extras the rate includes.',
    points: [{ label: 'Three-star', value: 478225 }, { label: 'Four-star', value: 980592 }, { label: 'Five-star', value: 2643688 }],
    sources: [{ title: 'Savills · Rates by hotel class, table 10', url: report }],
  },
  rivals: [
    {
      name: 'Hotel Indonesia Kempinski', scope: 'Bundaran HI · Central Jakarta',
      offer: 'Weekend Break offered up to 10% off with breakfast for two adults and a minibar. Friday to Monday check-in, stays through December 30, 2026. Nonrefundable, with blackout dates.',
      channel: 'Hotel website · Check dates and eligibility',
      source: { title: 'Hotel Indonesia Kempinski · Weekend Break', url: 'https://www.kempinski.com/en/hotel-indonesia/overview/offers/weekend-break' },
    },
    {
      name: 'Mandarin Oriental, Jakarta', scope: 'Jalan M.H. Thamrin · Central Jakarta',
      offer: 'Weekend Escape includes breakfast for two adults and two children under 13, plus IDR 350,000 in hotel credit per room per night. The credit applies to dining and spa services.',
      channel: 'Hotel website · Subject to availability',
      source: { title: 'Mandarin Oriental · Weekend Escape', url: 'https://www.mandarinoriental.com/en/jakarta/jalan-mh-thamrin/offers/weekend-escape' },
    },
    {
      name: 'Grand Hyatt Jakarta', scope: 'Jalan M.H. Thamrin · Central Jakarta',
      offer: 'The hotel lists 415 rooms and suites. Selected rooms include club access. Compare what guests get at the same room price.',
      channel: 'Hotel website and room reservations',
      source: { title: 'Grand Hyatt Jakarta · Rooms and suites', url: 'https://www.hyatt.com/grand-hyatt/en-US/jakgh-grand-hyatt-jakarta/rooms' },
    },
  ],
  opportunity: {
    hypothesis: 'Occupancy rose while the median room rate fell. A weekend bundle with breakfast may win bookings without cutting the room price.',
    test: 'At one hotel, alternate room-only and breakfast offers for the same room, weekend and price. Include breakfast in direct costs. Compare paid bookings and contribution per inquiry.',
  },
};
