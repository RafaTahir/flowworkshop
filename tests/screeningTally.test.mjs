import test from 'node:test';
import assert from 'node:assert/strict';
import { screeningArabic } from '../src/features/pilot/screeningArabic.ts';
import { screeningBengali } from '../src/features/pilot/screeningBengali.ts';
import { screeningOfferExample } from '../src/features/pilot/screeningOfferExample.ts';
import {
  countAnswer, freshTally, parseScreeningTally, screeningFinding, screeningLimit, screeningMethodNote, screeningOptions, screeningPaidTest,
  screeningQuestion, screeningReportingSource, screeningScenario, screeningScope, screeningSource, screeningTallyText, spokenScreeningChoice, tallyTotal, undoAnswer,
} from '../src/features/pilot/screeningTally.ts';

test('independent tallies count at most ten and can undo only the last accepted answer', () => {
  const start = freshTally();
  assert.notEqual(start.counts, freshTally().counts);
  assert.equal(undoAnswer(start), start);
  let tally = start;
  for (const choice of ['free', 'monthly', 'neither', 'monthly', 'free', 'monthly', 'neither', 'neither', 'free', 'neither']) {
    const previous = tally;
    tally = countAnswer(previous, choice);
    assert.equal(tallyTotal(tally), tallyTotal(previous) + 1);
    assert.equal(tally.last, choice);
  }
  assert.deepEqual(start, { counts: { free: 0, monthly: 0, neither: 0 }, last: null });
  assert.deepEqual(tally.counts, { free: 3, monthly: 3, neither: 4 });
  assert.deepEqual(tally.sampleCounts, tally.counts);
  assert.deepEqual(tally.languageCounts, { en: tally.counts });
  assert.equal(tally.lastLanguage, 'en');
  assert.equal(tallyTotal(tally), screeningLimit);
  assert.equal(countAnswer(tally, 'free'), tally);
  const restored = parseScreeningTally(JSON.stringify(tally));
  assert.deepEqual(restored, tally);
  const undone = undoAnswer(restored);
  assert.deepEqual(undone, {
    counts: { free: 3, monthly: 3, neither: 3 }, last: null, sampleCounts: { free: 3, monthly: 3, neither: 3 },
    languageCounts: { en: { free: 3, monthly: 3, neither: 3 } },
  });
  assert.equal(undoAnswer(undone), undone);
  assert.deepEqual(parseScreeningTally(JSON.stringify(undone)), undone);
  assert.deepEqual(countAnswer(undone, 'free').counts, { free: 4, monthly: 3, neither: 3 });
});

test('legacy votes remain in their group when a newer answer is saved and undone', () => {
  const legacy = { counts: { free: 2, monthly: 1, neither: 0 }, last: 'free' };
  const original = parseScreeningTally(JSON.stringify(legacy));
  assert.deepEqual(original, legacy);
  assert.deepEqual(undoAnswer(original), { counts: { free: 1, monthly: 1, neither: 0 }, last: null });

  const mixed = countAnswer(original, 'free');
  assert.deepEqual(mixed, {
    counts: { free: 3, monthly: 1, neither: 0 }, last: 'free', sampleCounts: { free: 1, monthly: 0, neither: 0 },
    languageCounts: { en: { free: 1, monthly: 0, neither: 0 } }, lastLanguage: 'en',
  });
  const reopened = parseScreeningTally(JSON.stringify(mixed));
  const undone = undoAnswer(reopened);
  assert.deepEqual(undone, { counts: legacy.counts, last: null });
  assert.equal(undoAnswer(undone), undone);
});

test('undo after reopening targets the current language while earlier example answers keep unknown language', () => {
  const earlier = { counts: { free: 2, monthly: 1, neither: 0 }, last: 'free', sampleCounts: { free: 1, monthly: 0, neither: 0 } };
  assert.deepEqual(parseScreeningTally(JSON.stringify(earlier)), earlier);
  assert.match(screeningTallyText(earlier), /Language unrecorded · 3 answers/);
  assert.deepEqual(undoAnswer(earlier), { counts: { free: 1, monthly: 1, neither: 0 }, last: null });

  const english = countAnswer(earlier, 'monthly', 'en');
  const mixed = countAnswer(english, 'monthly', 'bn');
  assert.deepEqual(mixed.languageCounts, {
    en: { free: 0, monthly: 1, neither: 0 }, bn: { free: 0, monthly: 1, neither: 0 },
  });
  assert.equal(mixed.lastLanguage, 'bn');
  const undone = undoAnswer(parseScreeningTally(JSON.stringify(mixed)));
  const { lastLanguage, ...previous } = english;
  assert.equal(lastLanguage, 'en');
  assert.deepEqual(undone, { ...previous, last: null });
  assert.deepEqual(parseScreeningTally(JSON.stringify(undone)), undone);
  assert.equal(undoAnswer(undone), undone);
});

test('missing state starts fresh and corrupt or foreign state cannot be counted', () => {
  assert.deepEqual(parseScreeningTally(null), freshTally());
  const ok = { free: 1, monthly: 0, neither: 0 };
  for (const value of ['', 'undefined', 'null', 'false', '[]', '{}', '{"counts":null,"last":null}', '{"counts":{},"last":null}']) {
    assert.throws(() => parseScreeningTally(value));
  }
  for (const state of [
    { counts: ok }, { counts: ok, last: 'monthly' }, { counts: ok, last: 'other' }, { counts: ok, last: [] },
    { counts: ok, last: 'free', history: [] }, { counts: { ...ok, text: 'sample' }, last: 'free' },
    { counts: { monthly: 0, neither: 0 }, last: null },
    ...[-1, 0.5, '1', null, 11, 2 ** 53].map(free => ({ counts: { ...ok, free }, last: null })),
    { counts: { free: 5, monthly: 3, neither: 3 }, last: 'free' },
  ]) assert.throws(() => parseScreeningTally(JSON.stringify(state)));
});

test('saved example counts must fit their option totals and undo must point to the current group', () => {
  const counts = { free: 2, monthly: 1, neither: 0 };
  const sampleCounts = { free: 0, monthly: 1, neither: 0 };
  const valid = { counts, last: 'monthly', sampleCounts };
  assert.deepEqual(parseScreeningTally(JSON.stringify(valid)), valid);
  for (const invalid of [
    { ...valid, last: 'free' }, { ...valid, opens: 1 }, { ...valid, sampleCounts: null },
    { ...valid, sampleCounts: [] }, { ...valid, sampleCounts: { free: 0, monthly: 1 } },
    { ...valid, sampleCounts: { ...sampleCounts, open: 1 } },
    ...[-1, 0.5, '1', 2, 2 ** 53].map(monthly => ({ ...valid, sampleCounts: { ...sampleCounts, monthly } })),
  ]) assert.throws(() => parseScreeningTally(JSON.stringify(invalid)));
});

test('only supported bounded language groups and a valid undo group can be loaded', () => {
  const valid = countAnswer(countAnswer(freshTally(), 'free', 'bn'), 'monthly', 'en');
  const { en, bn } = valid.languageCounts;
  assert.deepEqual(parseScreeningTally(JSON.stringify(valid)), valid);
  for (const invalid of [
    { ...valid, lastLanguage: 'de' }, { ...valid, lastLanguage: 'bn' },
    { ...valid, lastLanguage: undefined }, { ...valid, last: null },
    { ...valid, languageCounts: { en, bn, hi: bn } }, { ...valid, languageCounts: {} },
    { ...valid, languageCounts: { en, bn: { ...bn, free: 0 } } },
    { ...valid, languageCounts: { en: { ...en, free: 1 }, bn } },
    { ...valid, languageCounts: { en, bn: { ...bn, transcript: 'free' } } },
    { ...valid, languageCounts: { en, bn: { ...bn, free: '1' } } },
    { ...valid, sampleCounts: undefined }, { ...valid, languageCounts: undefined },
    { ...valid, participantLanguage: 'en' },
  ]) assert.throws(() => parseScreeningTally(JSON.stringify(invalid)));
});

test('voice accepts the displayed labels and short affirmative choices, and leaves ambiguous replies for confirmation', () => {
  const cases = {
    free: ['Free stock status', 'free', 'I’d like the free one, please.', 'I would go with the free status', 'Status only'],
    monthly: ['$5 monthly plan', '$5', 'five dollars', 'I would pay five dollars a month.', '$5/month', 'The paid monthly option', 'Please pick the five-dollar plan'],
    neither: ['Neither option', 'Neither', 'I prefer neither one', 'None of the above, thanks.', 'neither of them'],
  };
  for (const [expected, phrases] of Object.entries(cases)) {
    for (const phrase of phrases) assert.equal(spokenScreeningChoice(phrase), expected, phrase);
  }
  for (const phrase of [
    '', 'no', 'not free', 'do not choose the paid option', 'maybe free', 'free or five dollars',
    'Neither? Maybe monthly.', 'five dollars or neither', 'I would not pay five dollars', 'both',
    '$50', '$5.50', 'five hundred dollars', 'I used to pay five dollars', 'free trial of the monthly plan',
  ]) assert.equal(spokenScreeningChoice(phrase), null, phrase);
});

test('the copyable summary gives only aggregate results, the tested offer and the scope of the evidence', () => {
  const tally = { counts: { free: 3, monthly: 2, neither: 1 }, last: 'neither' };
  assert.deepEqual(screeningOptions.map(item => item.label), ['Free stock status', '$5 monthly plan', 'Neither option']);
  const output = screeningTallyText(tally);
  assert.ok(output.includes(screeningScenario + '\n' + screeningQuestion));
  assert.ok(output.includes('Neither stays last.'));
  assert.ok(output.includes(screeningReportingSource.url));
  for (const option of screeningOptions) {
    assert.ok(output.includes(option.label + ' · ' + tally.counts[option.id]));
    assert.ok(output.includes(option.detail));
  }
  assert.match(output, /6 of 10 volunteer answers counted/);
  assert.match(output, /No payment was collected/);
  assert.match(output, /stated preferences in a small convenience sample/);
  assert.match(output, /Paid conversion and citywide demand require separate evidence/);
  assert.ok(output.includes(screeningSource.url) && screeningSource.url.startsWith('https://help.zoya.finance/'));
  assert.equal(output, screeningTallyText({ ...tally, last: 'monthly' }));
  assert.ok(screeningTallyText(freshTally()).includes('0 of 10 volunteer answers counted'));
});

test('only a mixed tally breaks out all three option counts by the version used', () => {
  const older = { counts: { free: 2, monthly: 1, neither: 3 }, last: null };
  const current = countAnswer(freshTally(), 'monthly');
  assert.equal(screeningMethodNote(older), 'All counted answers came from the earlier version, before the optional example was available.');
  assert.equal(screeningMethodNote(current), 'The optional example was available for every counted answer.');
  for (const tally of [older, current, freshTally()]) {
    const output = screeningTallyText(tally);
    assert.ok(output.includes(screeningMethodNote(tally)));
    assert.doesNotMatch(output, /^(Optional example available|Earlier version)$/m);
  }

  const tally = countAnswer(countAnswer(older, 'monthly'), 'free');
  const output = screeningTallyText(tally, 'queens');
  assert.match(output, /8 of 10 volunteer answers counted/);
  assert.match(output, /The optional example was available for 2 of 8 counted answers\. The remaining answers came from the earlier version\./);
  assert.match(output, /\nOptional example available\nFree stock status · 1\n\$5 monthly plan · 1\nNeither option · 0\n/);
  assert.match(output, /\nEarlier version\nFree stock status · 2\n\$5 monthly plan · 1\nNeither option · 3\n/);
  assert.ok(!output.includes('sampleCounts'));
  assert.equal(output, screeningTallyText({ ...tally, last: 'monthly' }, 'queens'));
});

test('tallies with current answers include the exact optional example participants could open', () => {
  const legacy = { counts: { free: 0, monthly: 1, neither: 0 }, last: 'monthly' };
  const { summary, context, free, monthly, alert, limit } = screeningOfferExample;
  for (const tally of [countAnswer(legacy, 'free'), countAnswer(freshTally(), 'neither')]) {
    const output = screeningTallyText(tally);
    const example = [summary, context, free.label + ' · ' + free.text, monthly.label + ' · ' + monthly.text, alert, limit].join('\n');
    assert.ok(output.includes(example));
  }
  for (const tally of [legacy, freshTally(), undoAnswer(countAnswer(legacy, 'free'))]) {
    assert.ok(!screeningTallyText(tally).includes(context));
  }
});

test('the export reflects recorded instrument languages and includes the Bengali wording used', () => {
  const earlier = { counts: { free: 2, monthly: 0, neither: 1 }, last: null, sampleCounts: { free: 1, monthly: 0, neither: 0 } };
  const tally = countAnswer(countAnswer(earlier, 'free', 'en'), 'monthly', 'bn');
  const output = screeningTallyText(tally, 'queens');
  assert.match(output, /English · 1 answer\nFree stock status 1 · \$5 monthly plan 0 · Neither option 0/);
  assert.match(output, /Bengali · 1 answer\nFree stock status 0 · \$5 monthly plan 1 · Neither option 0/);
  assert.match(output, /Language unrecorded · 3 answers\nFree stock status 2 · \$5 monthly plan 0 · Neither option 1/);
  assert.match(output, /Counts describe the language of the question and choices/);
  const { scenario, question, options, example } = screeningBengali;
  for (const line of [scenario, question, ...options.flatMap(option => [option.label, option.detail]),
    example.summary, example.context, example.free.text, example.monthly.text, example.alert, example.limit]) {
    assert.ok(output.includes(line), line);
    assert.ok(!screeningTallyText(earlier).includes(line), line);
  }
  const bengaliOnly = screeningTallyText(countAnswer(freshTally(), 'neither', 'bn'));
  assert.match(bengaliOnly, /English reference wording/);
  assert.doesNotMatch(bengaliOnly, /English · \d+ answers?|Language unrecorded · \d+ answers?/);
});

test('Arabic answers round-trip and undo without relabeling historical or other language groups', () => {
  const legacy = { counts: { free: 2, monthly: 0, neither: 0 }, last: null };
  const withBengali = countAnswer(legacy, 'free', 'bn');
  const withEnglish = countAnswer(withBengali, 'monthly', 'en');
  const tally = countAnswer(withEnglish, 'neither', 'ar');
  const saved = parseScreeningTally(JSON.stringify(tally));
  assert.deepEqual(saved, tally);
  const before = screeningTallyText(withEnglish);
  const output = screeningTallyText(saved, 'brooklyn');
  assert.match(output, /Arabic · 1 answer\nFree stock status 0 · \$5 monthly plan 0 · Neither option 1/);
  assert.match(output, /Language unrecorded · 2 answers\nFree stock status 2/);
  for (const wording of [screeningArabic.question, screeningArabic.scenario, screeningArabic.example.alert,
    ...screeningArabic.options.flatMap(option => [option.label, option.detail])]) {
    assert.ok(output.includes(wording));
    assert.ok(!before.includes(wording));
  }
  assert.match(output, /Bengali interview wording/);
  assert.match(output, /English reference wording/);
  const undone = undoAnswer(saved);
  assert.deepEqual(undone.counts, withEnglish.counts);
  assert.deepEqual(undone.languageCounts, withEnglish.languageCounts);
  assert.ok(!screeningTallyText(undone).includes('Arabic interview wording'));
});

test('an Arabic-only tally survives undo, rejects excess counts and validates the last language', () => {
  const first = countAnswer(freshTally(), 'monthly', 'ar');
  const second = countAnswer(first, 'free', 'ar');
  const undone = undoAnswer(second);
  assert.deepEqual(undone.languageCounts, first.languageCounts);
  assert.deepEqual(parseScreeningTally(JSON.stringify(undone)), undone);
  assert.deepEqual(undoAnswer(first), freshTally());
  for (const invalid of [
    { ...second, lastLanguage: 'bn' },
    { ...second, languageCounts: { ...second.languageCounts, en: first.languageCounts.ar } },
  ]) assert.throws(() => parseScreeningTally(JSON.stringify(invalid)));
});

test('the results describe the actual group, report completed ties and carry the measured next test into the export', () => {
  const result = (free, monthly, neither) => ({ counts: { free, monthly, neither }, last: null });
  assert.equal(screeningFinding(freshTally()), 'No answers have been counted.');
  assert.match(screeningFinding(result(1, 0, 0)), /0 of 1 answer so far\.$/);
  assert.match(screeningFinding(result(3, 3, 3)), /3 of 9 answers so far\.$/);
  for (const [tally, finding] of [
    [result(4, 4, 2), /4 of 10 answers in this group\. “Free stock status” and “\$5 monthly plan” tied for the most choices at 4 each/],
    [result(5, 0, 5), /0 of 10 answers in this group\. “Free stock status” and “Neither option” tied for the most choices at 5 each/],
    [result(3, 4, 3), /4 of 10 answers in this group\. It was the most frequently chosen option/],
    [result(0, 0, 10), /0 of 10 answers in this group\. “Neither option” received the most choices \(10 of 10\)/],
  ]) {
    const text = screeningTallyText(tally);
    assert.match(screeningFinding(tally), finding);
    assert.ok(text.includes(screeningFinding(tally)) && text.includes(screeningScope) && text.includes(screeningPaidTest));
  }
  assert.match(screeningPaidTest, /first payments among eligible people who saw the offer/i);
  assert.match(screeningPaidTest, /renewals among subscribers due to renew/);
  assert.doesNotMatch(screeningTallyText(result(3, 3, 3)), /tied|most choices|Next paid test/);
  assert.ok(screeningTallyText(result(4, 4, 2)).includes('https://flowworkshop.vercel.app/nyc/investing#fi-example-report'));
  assert.ok(!screeningTallyText(result(3, 3, 3)).includes('#fi-example-report'));
});
