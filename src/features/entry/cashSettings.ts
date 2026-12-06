const filename = 'flow-uninvested-cash-checklist.txt';
const robinhoodAgreement = 'https://cdn.robinhood.com/assets/robinhood/legal/IntraFi%20Network%20Deposit%20Sweep%20Program%20Agreement.pdf';
const cashBalance = 12_000;
const brokerageThreshold = 10_000;
const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });

export const cashSettings = {
  id: 'fi-cash-settings',
  heading: 'Where does uninvested cash go?',
  intro: 'Before funding a brokerage account, check where cash is held, which protection may apply and whether it earns interest.',
  period: 'Robinhood High-Yield Cash Program Agreement · November 2, 2026',
  example: `Suppose one person has ${usd.format(cashBalance)} in settled, eligible cash awaiting investment across enrolled taxable self-directed individual accounts. Both balances below earn the same base interest rate under the program.`,
  records: [
    {
      label: 'Brokerage-held cash',
      amount: usd.format(brokerageThreshold),
      detail: 'The first portion stays at the brokerage as cash available for future trades.',
    },
    {
      label: 'Bank sweep',
      amount: usd.format(cashBalance - brokerageThreshold),
      detail: 'The excess goes to program banks. FDIC insurance can apply after placement at an insured bank if pass-through requirements are met.',
    },
  ],
  checks: [
    {
      title: 'Match the carrying broker',
      text: 'Find the carrying broker’s legal name on your statement and check the SIPC member directory. If a member fails, SIPC can help replace missing eligible securities and cash held to buy securities, up to $500,000 per customer in each separate capacity, including up to $250,000 for cash. SIPC excludes market losses.',
      sources: [
        { title: 'Robinhood agreement · Cash split, p. 2', url: robinhoodAgreement + '#page=2' },
        { title: 'SEC and SIPC investor bulletin · SIPC basics', url: 'https://www.investor.gov/introduction-investing/general-resources/news-alerts/alerts-bulletins/investor-bulletins/investor-bulletin-sipc-protection-part-1-sipc-basics' },
        { title: 'SIPC member directory', url: 'https://www.sipc.org/list-of-members' },
      ],
    },
    {
      title: 'Check each sweep bank',
      text: 'Find each program bank’s balances, interest rate and interest earned on the statement. Look up the bank in FDIC BankFind and include any other deposits you hold there in the same ownership category. For insured bank failures, the standard limit is $250,000 per depositor, per insured bank, per ownership category.',
      sources: [
        { title: 'Robinhood agreement · Statement details, p. 10', url: robinhoodAgreement + '#page=10' },
        { title: 'FDIC deposit insurance limits', url: 'https://www.fdic.gov/resources/deposit-insurance/faq' },
        { title: 'FDIC BankFind', url: 'https://banks.data.fdic.gov/bankfind-suite/bankfind' },
      ],
    },
    {
      title: 'Find the interest setting',
      text: 'To turn it off for an enrolled self-directed account, go to Account → Menu → Investing → High-Yield Cash program in the Robinhood app and select Disable High-Yield Cash. Manzil says its U.S. self-directed Trading product offers no interest-bearing accounts and names Alpaca Securities LLC as custodian.',
      sources: [
        { title: 'Robinhood help · High-Yield Cash settings', url: 'https://robinhood.com/us/en/support/articles/high-yield-cash-program/#Howtoenableit' },
        { title: 'Manzil · U.S. self-directed Trading', url: 'https://www.manzil.co/halal-invest/trading' },
      ],
    },
  ],
  filename,
  downloadPath: '/nyc/investing/examples/' + filename,
  downloadLabel: 'Download the cash checklist',
} as const;

export function formatCashSettings(): string {
  const { heading, intro, period, example, records, checks } = cashSettings;
  return [
    heading, intro, '', period, example,
    ...records.map(({ label, amount, detail }) => `${label} · ${amount} · ${detail}`),
    ...checks.flatMap(({ title, text, sources }) => ['', title, text, ...sources.map(source => `${source.title} — ${source.url}`)]),
  ].join('\n');
}
