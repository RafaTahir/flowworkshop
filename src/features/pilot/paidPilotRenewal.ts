export const paidPilotTerms = {
  title: 'Before taking payment in New York',
  period: 'New York State · Renewal rules amended in 2025',
  scope: 'These rules apply to covered offers for recurring subscriptions to New York consumers.',
  steps: [
    'Before requesting consent or billing details, disclose what the plan includes, the charge and billing frequency, and when and how to stop future charges. Show the terms beside the consent control. For a spoken offer, state them clearly close to the consent request.',
    'Get affirmative consent before the first charge. After consent, promptly send terms the subscriber can keep, including the charge, billing frequency, cancellation deadline, and how to cancel.',
    'Make cancellation available at any time and as easy as signup in each channel that accepts consent. For in-person signup, offer online or phone cancellation and a similar in-person option where practical. Rehearse signup and cancellation before charging.',
  ],
  exemptions: 'Identify the entity selling the subscription. New York exempts specified banks and other licensed financial institutions, as well as NYDFS-regulated entities and their subsidiaries or affiliates.',
  sources: [
    { title: 'NY General Business Law §527-a · Renewal, cancellation, and exemptions', url: 'https://www.nysenate.gov/legislation/laws/GBS/527-A' },
    { title: 'NY General Business Law §527 · Consumer and audio disclosure definitions', url: 'https://www.nysenate.gov/legislation/laws/GBS/527' },
  ],
};

export function formatPaidPilotTerms(): string {
  return [
    paidPilotTerms.title, paidPilotTerms.period, paidPilotTerms.scope,
    ...paidPilotTerms.steps.map((step, index) => `${index + 1}. ${step}`),
    paidPilotTerms.exemptions,
    ...paidPilotTerms.sources.map(({ title, url }) => `${title} · ${url}`),
  ].join('\n');
}
