// PUBAT 2569 survey PDFs, Q4.5 (all respondents), Q4.5.1 and methods on pp. 2–3.
// General reports pp. 4–5, 2565–2569 converted to Gregorian years. Sales are
// millions of nominal baht. Keep the publisher's rounding and do not calculate
// spend per buyer from either visits or survey answers.
export const source = 'https://pubat.or.th/statistics2569/';
export const file = (id: string) => 'https://drive.google.com/file/d/' + id + '/view';
export const bands = [
  'Under 500', '500–1,000', '1,001–1,500', '1,501–2,000', '2,001–2,500', '2,501–3,000', 'Over 3,000',
];
export const years = ['2022', '2023', '2024', '2025', '2026'];
export const fairs = [
  {
    label: 'Book Fair', name: 'National Book Week & Bangkok International Book Fair',
    period: '26 Mar – 6 Apr 2026', participants: 4734, none: 7,
    shares: [22, 33, 14, 11, 5, 3, 11],
    sales: [200, 351, 403, 423, 444],
    visits: [716_000, 1_150_000, 1_260_000, 1_300_000, 1_370_000],
    report: '1yH8QbVBbDnuIOeTexQvJIorjJbdFBi35', survey: '1gRQFQwGS2kezoL6AZvgwXt-57CngmWm2', pdfPage: 48,
  },
  {
    label: 'Book Expo', name: 'Book Expo Thailand',
    period: '23 Oct – 1 Nov 2026', participants: 3355, none: 9,
    shares: [24, 30, 14, 11, 6, 4, 11],
    sales: [347.33, 381.53, 438.75, 474.73, 499.81],
    visits: [1_360_000, 1_320_000, 1_400_000, 1_510_000, 1_360_000],
    report: '1itMmEyGOOe3TPyisauRxRgTZOe9hJip6', survey: '1Ckhtk5A65KC7cz3SlRFZsTHwRWP25wbD', pdfPage: 49,
  },
];
