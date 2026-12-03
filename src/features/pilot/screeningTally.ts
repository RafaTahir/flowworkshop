import type { AtlasBoroughId } from '../nyc/boroughAtlasRoute.ts';
import { collectionLocation } from './screeningPilotRoute.ts';
import { paidPilotRoute } from './paidPilotGuide.ts';

export type ScreeningChoice = 'free' | 'monthly' | 'neither';

export const screeningQuestion = 'Which stock screening option would you choose?';
export const screeningScenario = 'Imagine you want to check whether a stock meets your Shariah criteria.';
export const screeningFieldCard = {
  path: '/nyc/investing/pilot/field-card.html',
  filename: 'flow-nyc-screening-field-card.html',
} as const;

export type ScreeningTally = {
  counts: Record<ScreeningChoice, number>;
  last: ScreeningChoice | null;
};

export const screeningOptions: readonly { id: ScreeningChoice; label: string; detail: string }[] = [
  { id: 'free', label: 'Free stock status', detail: 'See whether a stock passes the Shariah screen, at no cost.' },
  { id: 'monthly', label: '$5 monthly plan', detail: 'See why a stock received its rating and get alerts when its status changes. The proposed price is $5 a month.' },
  { id: 'neither', label: 'Neither option', detail: 'I would choose neither service.' },
];

export const screeningSource = {
  title: 'Zoya free and Pro feature comparison',
  url: 'https://help.zoya.finance/en/articles/8455907-what-is-included-in-a-zoya-pro-subscription',
};
export const screeningLimit = 10;
export const screeningScope = 'No payment was collected. These are stated preferences in a small convenience sample. Paid conversion and citywide demand require separate evidence.';
export const screeningPaidTest = 'In a separate opt-in pilot, offer the $5 monthly plan alongside the free option. Count first payments among eligible people who saw the offer. Count month-two renewals among subscribers due to renew.';

export function freshTally(): ScreeningTally {
  return { counts: { free: 0, monthly: 0, neither: 0 }, last: null };
}

export function tallyTotal({ counts }: ScreeningTally): number {
  return counts.free + counts.monthly + counts.neither;
}

export function screeningFinding(tally: ScreeningTally): string {
  const total = tallyTotal(tally);
  if (!total) return 'No answers have been counted.';
  const complete = total === screeningLimit;
  const progress = complete ? 'in this group' : 'so far';
  const unit = total === 1 ? 'answer' : 'answers';
  const paid = `The proposed $5 monthly plan received ${tally.counts.monthly} of ${total} ${unit} ${progress}.`;
  if (!complete) return paid;

  const highest = Math.max(...Object.values(tally.counts));
  const leaders = screeningOptions.filter(option => tally.counts[option.id] === highest);
  if (leaders.length > 1) {
    const names = leaders.map(option => '“' + option.label + '”').join(' and ');
    return `${paid} ${names} tied for the most choices at ${highest} each.`;
  }
  if (leaders[0].id === 'monthly') return paid + ' It was the most frequently chosen option.';
  return `${paid} “${leaders[0].label}” received the most choices (${highest} of ${total}).`;
}

export function countAnswer(tally: ScreeningTally, choice: ScreeningChoice): ScreeningTally {
  if (tallyTotal(tally) >= screeningLimit) return tally;
  return { counts: { ...tally.counts, [choice]: tally.counts[choice] + 1 }, last: choice };
}

export function undoAnswer(tally: ScreeningTally): ScreeningTally {
  const choice = tally.last;
  if (choice === null) return tally;
  return { counts: { ...tally.counts, [choice]: tally.counts[choice] - 1 }, last: null };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isChoice(value: unknown): value is ScreeningChoice {
  return value === 'free' || value === 'monthly' || value === 'neither';
}

export function parseScreeningTally(value: string | null): ScreeningTally {
  if (value === null) return freshTally();
  const saved: unknown = JSON.parse(value);
  if (!isRecord(saved) || Object.keys(saved).length !== 2 || !isRecord(saved.counts) ||
      Object.keys(saved.counts).length !== screeningOptions.length) {
    throw new Error('Invalid screening tally.');
  }
  const tally = freshTally();
  for (const { id } of screeningOptions) {
    const count = saved.counts[id];
    if (typeof count !== 'number' || !Number.isSafeInteger(count) || count < 0) throw new Error('Invalid answer count.');
    tally.counts[id] = count;
  }
  if (tallyTotal(tally) > screeningLimit) throw new Error('Screening tally exceeds the volunteer limit.');
  if (saved.last !== null) {
    if (!isChoice(saved.last) || tally.counts[saved.last] === 0) throw new Error('Invalid last answer.');
    tally.last = saved.last;
  }
  return tally;
}

export function spokenScreeningChoice(text: string): ScreeningChoice | null {
  // Match the whole answer so alternatives, uncertainty and negation require confirmation.
  const answer = text.normalize('NFKC').toLowerCase().replace(/[’‘]/g, "'")
    .replace(/\$5(?:\.00)?(?![\d.])/g, '5 dollars').replace(/\bfive\b/g, '5')
    .replace(/\//g, ' per ').replace(/[,.!\-‐‑–]/g, ' ').replace(/\s+/g, ' ').trim()
    .replace(/^please /, '').replace(/ (?:please|thanks|thank you)$/, '')
    .replace(/^i(?: would|'d| will|'ll)? /, '').replace(/^(?:like|want) to /, '')
    .replace(/^(?:choose|prefer|pick|select|take|want|like|pay|go with|vote for|opt for) /, '')
    .replace(/^(?:the|a) /, '');

  if (answer === 'status only' || /^free(?: (?:stock status|stock screening|screening|status|option|plan|one|version))?(?: only)?$/.test(answer)) return 'free';
  if (/^(?:monthly|paid(?: monthly)?)(?: (?:plan|option|subscription|one))?$/.test(answer)) return 'monthly';
  if (/^5 (?:a|per) month(?: plan)?$/.test(answer)) return 'monthly';
  if (/^5 (?:dollars?|bucks)(?: (?:monthly|a month|per month|each month))?(?: (?:plan|option|subscription|one))?$/.test(answer)) return 'monthly';
  if (/^(?:neither(?: option| one| of (?:them|those|these|the two|the above))?|none of (?:them|those|these|the above))$/.test(answer)) return 'neither';
  return null;
}

export function screeningTallyText(tally: ScreeningTally, borough?: AtlasBoroughId): string {
  const total = tallyTotal(tally);
  return [
    'NYC stock screening preference test',
    collectionLocation(borough),
    ...(borough ? ['The location identifies where the interviews were held. Participants may live elsewhere.'] : []),
    total + ' of ' + screeningLimit + (borough ? ' volunteer answers counted' : ' NYC volunteers counted'),
    screeningFinding(tally),
    '',
    ...screeningOptions.map(option => option.label + ' · ' + tally.counts[option.id] + '\n' + option.detail),
    '',
    screeningScope,
    ...(total === screeningLimit ? ['', 'Next paid test', screeningPaidTest,
      'Sample screening report · https://flowworkshop.vercel.app/nyc/investing#fi-example-report',
      'Compare paid pilots · https://flowworkshop.vercel.app' + paidPilotRoute(borough).path, ''] : []),
    'The free option is based on Zoya’s published screening tier. The $5 price is a proposal for this pilot.',
    screeningSource.title, screeningSource.url,
  ].join('\n');
}
