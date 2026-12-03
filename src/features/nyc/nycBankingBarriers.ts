export const nycBankingBarriers = {
  title: 'Bank fees and minimum balances in New York City',
  period: 'Citywide · 2023 FDIC household survey · Published February 11, 2025',
  finding: 'High fees (25.6%) and difficulty meeting a minimum balance (28.3%) accounted for 53.9% of the main reasons reported by unbanked NYC households for lacking a checking or savings account. The same reasons accounted for 37.7% in the principal cities of 145 U.S. metro areas, excluding NYC (10.7% fees and 27.0% minimum balances). The full NYC survey sample was 440 households. The chart covers the smaller group that reported a main reason.',
  question: 'Can prospects distinguish the monthly screening subscription price from brokerage fees and account minimums before they sign up? Measure actual first payments separately.',
  sources: [
    { title: 'NYC Comptroller · Main reasons for lacking a bank account, Chart S3', url: 'https://comptroller.nyc.gov/wp-content/uploads/documents/Access-to-Banking-Credit-in-New-York-City.pdf#page=8' },
    { title: 'NYC Comptroller · Survey sample and comparison cities, notes 1–2', url: 'https://comptroller.nyc.gov/wp-content/uploads/documents/Access-to-Banking-Credit-in-New-York-City.pdf#page=19' },
  ],
} as const;
