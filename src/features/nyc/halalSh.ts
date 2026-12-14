// Published website terms. Account access and uptake in New York are unverified.
export const halalSh = {
  name: 'halal.sh Plus',
  checkedOn: '2026-12-14',
  monthly: 7,
  annual: 70,
  freeLimit: 3,
  home: { title: 'halal.sh · Free alerts and Plus features', url: 'https://halal.sh/' },
  plans: { title: 'halal.sh · Website plans and prices', url: 'https://halal.sh/plans' },
  terms: { title: 'halal.sh · Trial, renewal and refunds (§15)', url: 'https://halal.sh/terms' },
  method: { title: 'halal.sh · How the screening ratios work', url: 'https://halal.sh/compliance-methodology' },
  brokers: { title: 'halal.sh · Supported broker connections', url: 'https://halal.sh/supported-brokers' },
} as const;

export const freeAlertQuestion = 'If you already got free alerts for three stocks, what, if anything, would make you pay $5 a month?';
export const freeAlertFollowUp = {
  title: 'Would free alerts change the answer?',
  context: 'halal.sh offers free email alerts on three stocks after signup. Ask a separate group and keep its answers out of this tally.',
  question: freeAlertQuestion,
  source: halalSh.home,
};
