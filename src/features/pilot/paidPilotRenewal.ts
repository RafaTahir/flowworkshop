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

const sampleRenewalDate = 'July 1, 2027';
const samplePaidThrough = 'June 30, 2027';
const sampleNextCharge = `$5.00 on ${sampleRenewalDate}`;

export const paidPilotRehearsal = {
  title: 'Rehearse a $5 renewal',
  notice: 'Fictional receipt in English. No payment or pilot result is recorded.',
  receipt: {
    seller: { label: 'Billed by', value: 'Example Screening (fictional seller)' },
    plan: { label: 'Monthly plan', value: 'Screening reports and change alerts' },
    paid: { label: 'Sample payment', value: '$5.00 on June 1, 2027' },
    next: { label: 'Next charge', value: sampleNextCharge },
    deadline: { label: 'Cancel before', value: sampleRenewalDate },
    access: { label: 'Paid access through', value: samplePaidThrough },
  },
  task: 'Ask the tester to find who billed them, when to stop renewal, and when paid access would end. Then have them try stopping the sample renewal and explain what changed.',
  stopLabel: 'Stop sample renewal',
  resetLabel: 'Reset sample',
  stoppedNextCharge: 'None scheduled in this sample',
  stopped: `Sample renewal stopped. The next charge is canceled. Paid access continues through ${samplePaidThrough}.`,
  reset: `Sample reset. The next example charge is ${sampleNextCharge}.`,
};

export function paidPilotSampleReceipt(renewalStopped: boolean) {
  const { receipt, stoppedNextCharge } = paidPilotRehearsal;
  if (!renewalStopped) return receipt;
  return {
    ...receipt,
    next: { ...receipt.next, value: stoppedNextCharge },
    deadline: { label: 'Renewal', value: 'Stopped' },
  };
}

export function formatPaidPilotTerms(): string {
  const { title, notice, receipt, task, stopped } = paidPilotRehearsal;
  return [
    paidPilotTerms.title, paidPilotTerms.period, paidPilotTerms.scope,
    ...paidPilotTerms.steps.map((step, index) => `${index + 1}. ${step}`),
    paidPilotTerms.exemptions,
    ...paidPilotTerms.sources.map(({ title, url }) => `${title} · ${url}`),
    '', title, notice,
    ...Object.values(receipt).map(({ label, value }) => `${label} · ${value}`),
    task, stopped,
  ].join('\n');
}
