import type { AtlasBoroughId } from '../nyc/boroughAtlasRoute.ts';
import { freeAlertFollowUp } from '../nyc/halalSh.ts';
import { screeningArabic } from './screeningArabic.ts';
import { screeningBengali } from './screeningBengali.ts';
import { collectionLocation } from './screeningPilotRoute.ts';
import { screeningOfferExample } from './screeningOfferExample.ts';
import { paidPilotRoute } from './paidPilotGuide.ts';

export type ScreeningChoice = 'free' | 'monthly' | 'neither';
export const screeningLanguages = ['en', 'bn', 'ar'] as const;
export type ScreeningLanguage = typeof screeningLanguages[number];
const languageNames: Record<ScreeningLanguage, string> = { en: 'English', bn: 'Bengali', ar: 'Arabic' };
const translations = { bn: screeningBengali, ar: screeningArabic } as const;

export const screeningQuestion = 'Which stock screening option would you choose?';
export const screeningScenario = 'Imagine you want to check whether a stock meets your Shariah criteria.';
export const screeningFieldCard = {
  path: '/nyc/investing/pilot/field-card.html',
  filename: 'flow-nyc-screening-field-card.html',
} as const;

type ChoiceCounts = Record<ScreeningChoice, number>;
type LanguageCounts = Partial<Record<ScreeningLanguage, ChoiceCounts>>;

export type ScreeningTally = {
  counts: ChoiceCounts;
  last: ScreeningChoice | null;
  // The optional example was available for these answers. Opening it is not tracked.
  sampleCounts?: ChoiceCounts;
  languageCounts?: LanguageCounts;
  lastLanguage?: ScreeningLanguage;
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
export const screeningReportingSource = {
  title: 'AAPOR guidance on reporting survey results',
  url: 'https://aapor.org/standards-and-ethics/disclosure-standards/',
};
export const screeningLimit = 10;
export const screeningScope = 'No payment was collected. These are stated preferences in a small convenience sample. Paid conversion and citywide demand require separate evidence.';
export const screeningPaidTest = 'In a separate opt-in pilot, offer the $5 monthly plan alongside the free option. Count first payments among eligible people who saw the offer. Count month-two renewals among subscribers due to renew.';

function emptyCounts(): ChoiceCounts {
  return { free: 0, monthly: 0, neither: 0 };
}

function countTotal(counts: ChoiceCounts): number {
  return counts.free + counts.monthly + counts.neither;
}

export function freshTally(): ScreeningTally {
  return { counts: emptyCounts(), last: null };
}

export function tallyTotal({ counts }: ScreeningTally): number {
  return countTotal(counts);
}

export function screeningMethodNote(tally: ScreeningTally): string {
  const total = tallyTotal(tally);
  const sampleTotal = tally.sampleCounts ? countTotal(tally.sampleCounts) : 0;
  if (!total) return 'An optional example is available before each answer.';
  if (!sampleTotal) return 'All counted answers came from the earlier version, before the optional example was available.';
  if (sampleTotal === total) return 'The optional example was available for every counted answer.';
  return `The optional example was available for ${sampleTotal} of ${total} counted answers. The remaining answers came from the earlier version.`;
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

export function countAnswer(tally: ScreeningTally, choice: ScreeningChoice, language: ScreeningLanguage = 'en'): ScreeningTally {
  if (tallyTotal(tally) >= screeningLimit) return tally;
  const sampleCounts = tally.sampleCounts ?? emptyCounts();
  const instrumentCounts = tally.languageCounts?.[language] ?? emptyCounts();
  return {
    counts: { ...tally.counts, [choice]: tally.counts[choice] + 1 },
    last: choice,
    sampleCounts: { ...sampleCounts, [choice]: sampleCounts[choice] + 1 },
    languageCounts: { ...tally.languageCounts, [language]: { ...instrumentCounts, [choice]: instrumentCounts[choice] + 1 } },
    lastLanguage: language,
  };
}

export function undoAnswer(tally: ScreeningTally): ScreeningTally {
  const choice = tally.last;
  if (choice === null) return tally;
  const result: ScreeningTally = { counts: { ...tally.counts, [choice]: tally.counts[choice] - 1 }, last: null };
  if (tally.sampleCounts) {
    // Once the tally includes the example, any undoable answer is from the current version.
    const sampleCounts = { ...tally.sampleCounts, [choice]: tally.sampleCounts[choice] - 1 };
    if (countTotal(sampleCounts)) result.sampleCounts = sampleCounts;
  }
  const language = tally.lastLanguage;
  const languageCounts = { ...tally.languageCounts };
  const mostRecentGroup = language && languageCounts[language];
  if (language && mostRecentGroup) {
    const remaining = { ...mostRecentGroup, [choice]: mostRecentGroup[choice] - 1 };
    if (countTotal(remaining)) languageCounts[language] = remaining;
    else delete languageCounts[language];
  }
  if (Object.keys(languageCounts).length) result.languageCounts = languageCounts;
  return result;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isChoice(value: unknown): value is ScreeningChoice {
  return value === 'free' || value === 'monthly' || value === 'neither';
}

function isLanguage(value: unknown): value is ScreeningLanguage {
  return screeningLanguages.some(language => language === value);
}

function parseCounts(value: unknown): ChoiceCounts {
  if (!isRecord(value) || Object.keys(value).length !== screeningOptions.length) throw new Error('Invalid screening tally.');
  const counts = emptyCounts();
  for (const { id } of screeningOptions) {
    const count = value[id];
    if (typeof count !== 'number' || !Number.isSafeInteger(count) || count < 0) throw new Error('Invalid answer count.');
    counts[id] = count;
  }
  return counts;
}

function recordedLanguageCount(languageCounts: LanguageCounts, choice: ScreeningChoice): number {
  return screeningLanguages.reduce((total, language) => total + (languageCounts[language]?.[choice] ?? 0), 0);
}

function parseLanguageCounts(value: unknown, sampleCounts?: ChoiceCounts): LanguageCounts {
  if (!sampleCounts || !isRecord(value) || Object.keys(value).some(key => !isLanguage(key))) {
    throw new Error('Invalid screening language counts.');
  }
  const languages: LanguageCounts = {};
  for (const language of screeningLanguages) {
    if (value[language] === undefined) continue;
    const counts = parseCounts(value[language]);
    if (!countTotal(counts)) throw new Error('Invalid screening language counts.');
    languages[language] = counts;
  }
  if (!Object.keys(languages).length || screeningOptions.some(({ id }) => recordedLanguageCount(languages, id) > sampleCounts[id])) {
    throw new Error('Invalid screening language counts.');
  }
  return languages;
}

const tallyFields = ['counts', 'last', 'sampleCounts', 'languageCounts', 'lastLanguage'];

export function parseScreeningTally(value: string | null): ScreeningTally {
  if (value === null) return freshTally();
  const saved: unknown = JSON.parse(value);
  if (!isRecord(saved) || Object.keys(saved).some(key => !tallyFields.includes(key))) {
    throw new Error('Invalid screening tally.');
  }
  const tally: ScreeningTally = { counts: parseCounts(saved.counts), last: null };
  if (tallyTotal(tally) > screeningLimit) throw new Error('Screening tally exceeds the volunteer limit.');
  if (saved.sampleCounts !== undefined) {
    tally.sampleCounts = parseCounts(saved.sampleCounts);
    const { counts, sampleCounts } = tally;
    if (screeningOptions.some(({ id }) => sampleCounts[id] > counts[id])) throw new Error('Invalid example answer count.');
  }
  if (saved.languageCounts !== undefined) tally.languageCounts = parseLanguageCounts(saved.languageCounts, tally.sampleCounts);
  if (saved.last !== null) {
    if (!isChoice(saved.last) || !(tally.sampleCounts ?? tally.counts)[saved.last]) throw new Error('Invalid last answer.');
    tally.last = saved.last;
  }
  if (saved.lastLanguage !== undefined) {
    const { lastLanguage } = saved;
    if (!isLanguage(lastLanguage) || tally.last === null || !tally.languageCounts?.[lastLanguage]?.[tally.last]) {
      throw new Error('Invalid last answer language.');
    }
    tally.lastLanguage = lastLanguage;
  } else if (tally.last !== null && tally.languageCounts) {
    throw new Error('Missing last answer language.');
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

function instrumentLanguageLines(tally: ScreeningTally): string[] {
  if (tallyTotal(tally) === 0) return [];
  const languages = tally.languageCounts ?? {};
  const unknown = emptyCounts();
  for (const { id } of screeningOptions) unknown[id] = tally.counts[id] - recordedLanguageCount(languages, id);
  const groups = [
    ...screeningLanguages.map(language => ({ title: languageNames[language], counts: languages[language] })),
    { title: 'Language unrecorded', counts: unknown },
  ];
  return [
    '', 'Interview language', 'Counts describe the language of the question and choices when each answer was counted. Volunteers could switch languages before confirming.',
    ...groups.flatMap(({ title, counts }) => {
      if (!counts) return [];
      const total = countTotal(counts);
      return total ? [
        `${title} · ${total} ${total === 1 ? 'answer' : 'answers'}`,
        screeningOptions.map(({ id, label }) => label + ' ' + counts[id]).join(' · '),
      ] : [];
    }),
  ];
}

function exampleLines(example: {
  summary: string; context: string; free: { label: string; text: string };
  monthly: { label: string; text: string }; alert: string; limit: string;
}) {
  return [
    example.summary, example.context,
    example.free.label + ' · ' + example.free.text,
    example.monthly.label + ' · ' + example.monthly.text,
    example.alert, example.limit,
  ];
}

export function screeningTallyText(tally: ScreeningTally, borough?: AtlasBoroughId, { inlineTranslations = true } = {}): string {
  const total = tallyTotal(tally);
  const { counts, sampleCounts } = tally;
  const sampleTotal = sampleCounts ? countTotal(sampleCounts) : 0;
  const interviewTranslations = screeningLanguages
    .filter((language): language is keyof typeof translations => language !== 'en' && Boolean(tally.languageCounts?.[language]));
  return [
    'NYC stock screening preference test',
    collectionLocation(borough),
    borough ? 'The location identifies where the interviews were held. Participants may live elsewhere.'
      : 'The collection borough and participants’ places of residence are unknown.',
    total + ' of ' + screeningLimit + ' volunteer answers counted',
    screeningFinding(tally),
    '',
    ...(interviewTranslations.length ? ['English reference wording'] : []),
    screeningScenario,
    screeningQuestion,
    'The free and monthly options alternate first place after each counted answer. Neither stays last.',
    '',
    ...screeningOptions.map(option => option.label + ' · ' + tally.counts[option.id] + '\n' + option.detail),
    '',
    screeningMethodNote(tally),
    ...(sampleCounts && sampleTotal > 0 && sampleTotal < total ? [
      '', 'Optional example available',
      ...screeningOptions.map(({ id, label }) => label + ' · ' + sampleCounts[id]),
      '', 'Earlier version',
      ...screeningOptions.map(({ id, label }) => label + ' · ' + (counts[id] - sampleCounts[id])),
    ] : []),
    ...(sampleTotal ? [
      '', ...(interviewTranslations.length ? ['Optional example · English reference wording'] : []),
      ...exampleLines(screeningOfferExample),
    ] : []),
    ...instrumentLanguageLines(tally),
    ...(inlineTranslations ? interviewTranslations : []).flatMap(language => {
      const { scenario, question, options, example } = translations[language];
      return [
        '', languageNames[language] + ' interview wording', scenario, question,
        ...options.map(option => option.label + '\n' + option.detail),
        '', ...exampleLines(example),
      ];
    }),
    '',
    screeningScope,
    ...(total === screeningLimit ? ['', freeAlertFollowUp.title, freeAlertFollowUp.context, freeAlertFollowUp.question,
      freeAlertFollowUp.source.title, freeAlertFollowUp.source.url,
      '', 'Next paid test', screeningPaidTest,
      'Sample screening report · https://flowworkshop.vercel.app/nyc/investing#fi-example-report',
      'Compare paid pilots · https://flowworkshop.vercel.app' + paidPilotRoute(borough).path, ''] : []),
    'The free option is based on Zoya’s published screening tier. The $5 price is a proposal for this pilot.',
    screeningSource.title, screeningSource.url,
    '', 'When sharing results, add when and how the volunteers were recruited.',
    screeningReportingSource.title, screeningReportingSource.url,
  ].join('\n');
}
