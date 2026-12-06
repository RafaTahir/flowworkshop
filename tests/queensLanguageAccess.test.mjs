import assert from 'node:assert/strict';
import test from 'node:test';
import { queensLanguageAccess } from '../src/features/nyc/queensLanguageAccess.ts';
import { investingComparisonText, investingEvidence, investingResearchText } from '../src/features/entry/investingResearchData.ts';

test('Queens language-access evidence retains the survey subgroup, missing religion and pilot-design scope', () => {
  const evidence = investingEvidence.find(group => group.title === 'Activity in New York City').findings;
  assert.ok(evidence.includes(queensLanguageAccess));
  const { title, period, finding, question, sources } = queensLanguageAccess;
  assert.match(title, /Southeast Queens survey/);
  assert.equal(period, 'Surveyed August 4–October 16, 2023 · Published November 27, 2025');
  assert.match(finding, /Community organizations.*395 South Asian participants.*English, Bengali and Hindi/);
  assert.match(finding, /290 who reported Islam.*210 were in the study’s limited English proficiency group and 80 were in its comparison group/);
  assert.match(finding, /Religion was missing for 82 of the 395/);
  assert.match(finding, /did not measure investment spending or willingness to pay for screening/);
  assert.match(question, /Could pilot volunteers.*free and \$5 options.*preferred language/);
  assert.match(question, /separate practice session.*monthly charge and the free result/);
  const text = investingResearchText();
  for (const field of [title, period, finding, question, ...sources.map(source => source.url)]) assert.ok(text.includes(field));
  assert.deepEqual(sources.map(source => source.url), [
    'https://pmc.ncbi.nlm.nih.gov/articles/PMC13241436/', 'https://doi.org/10.1007/s10900-025-01534-x',
    'https://ccsg.isr.umich.edu/chapters/translation/overview/',
  ]);
  assert.ok(!investingComparisonText('screening').includes(title));
});
