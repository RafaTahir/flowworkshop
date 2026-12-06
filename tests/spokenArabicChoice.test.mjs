import assert from 'node:assert/strict';
import test from 'node:test';
import { screeningDebtExample } from '../src/features/entry/screeningExample.ts';
import { arabicBoroughNames, screeningArabic } from '../src/features/pilot/screeningArabic.ts';
import { screeningBengali } from '../src/features/pilot/screeningBengali.ts';
import { spokenArabicChoice } from '../src/features/pilot/spokenArabicChoice.ts';

test('Arabic review accepts the displayed offers, complete spoken choices and common digit forms', () => {
  for (const { id, label } of screeningArabic.options) assert.equal(spokenArabicChoice(label), id);
  for (const [phrase, answer] of [
    ['مَجَّانًا', 'free'], ['  بالمجـان!  ', 'free'], ['الخيار المجاني', 'free'],
    ['خَمْسَة دُولَارَات', 'monthly'], ['5 دولارات شهريا', 'monthly'], ['٥ دولارات', 'monthly'],
    ['۵ دولار', 'monthly'], ['اشتراك شهري بقيمة 5 دولارات', 'monthly'],
    ['لا هذا ولا ذاك', 'neither'], ['لا أريد أيًا منهما', 'neither'], ['ولا واحد منهما', 'neither'],
  ]) assert.equal(spokenArabicChoice(phrase), answer, phrase);
});

test('unclear, negated, mixed and out-of-scope choices require an explicit new choice', () => {
  for (const phrase of [
    '', 'لا', 'نعم', '٥', 'خمسة عشر دولارًا', 'خمسة دولارات سنويًا',
    'لا أريد الخيار المجاني', 'مجاني أو خمسة دولارات', 'هل تقصد خمسة دولارات؟', 'free', 'মাসে পাঁচ ডলার',
  ]) assert.equal(spokenArabicChoice(phrase), null, phrase);
});

test('the Arabic question, field card and reviewed input carry the same price, sample and optional participation', () => {
  const { options, example, ui, card } = screeningArabic;
  assert.deepEqual(Object.keys(ui).sort(), Object.keys(screeningBengali.ui).sort());
  assert.deepEqual(Object.keys(card).sort(), Object.keys(screeningBengali.card).sort());
  assert.deepEqual(Object.keys(arabicBoroughNames).sort(), ['bronx', 'brooklyn', 'manhattan', 'queens', 'staten-island']);
  assert.deepEqual(options.map(option => option.id), ['free', 'monthly', 'neither']);
  assert.equal(example.free.label, options[0].label);
  assert.equal(example.monthly.label, options[1].label);
  assert.match(options[1].detail, /٥ دولارات أمريكية شهريًا/);
  for (const instructions of [ui.instructions, card.instructions]) assert.match(instructions, /المشاركة طوعية ولا تتضمن أي عملية شراء/);
  assert.match(example.context, /الخيالية/);
  assert.match(example.free.text, /مراجعة بشرية/);
  const fmt = value => new Intl.NumberFormat('ar-EG').format(value);
  const { debtMillions, assetsMillions, earlierPercent, latestPercent } = screeningDebtExample;
  for (const value of [fmt(debtMillions), fmt(assetsMillions), fmt(latestPercent) + '٪']) assert.ok(example.monthly.text.includes(value));
  for (const value of [earlierPercent, latestPercent]) assert.ok(example.alert.includes(fmt(value) + '٪'));
});
