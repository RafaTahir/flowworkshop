import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cityDataSections, cityReportSections } from '../src/features/cities/cityReportSections.ts';
import { spokenReportSections, suggestedReportSections } from '../src/features/cities/spokenReportSections.ts';

test('every nonempty report selection round-trips through the spoken review button', () => {
  for (let mask = 1; mask < 2 ** cityReportSections.length; mask++) {
    const sections = cityReportSections.filter((_, index) => mask & (1 << index));
    const expected = sections.map(section => section.id);
    const labels = sections.map(section => section.label);
    const prompt = [...labels].reverse().join(' and ');
    const suggestion = suggestedReportSections(prompt);
    assert.deepEqual(spokenReportSections(prompt), expected);
    assert.equal(suggestion, labels.length === cityDataSections.length ? 'all sections' : labels.join(', '));
    assert.deepEqual(spokenReportSections(suggestion), expected);
  }
});

test('report speech accepts complete, natural combinations and removes duplicates', () => {
  for (const [input, result] of [
    ['Only spending and local demand please.', ['demand', 'spending']],
    ['Please include competition, demand, and a 90‑day plan.', ['demand', 'competition', 'plan']],
    ['I’d like the customer spending, spend & spending.', ['spending']],
    ['Demographics and local research and pilot idea', ['opportunity', 'atlas', 'evidence']],
    ['I want the ninety day plan', ['plan']],
    ['The market brief please', ['demand', 'spending', 'competition']],
    ['I would like a pilot kit.', ['competition', 'opportunity']],
    ['Pilot kit and spending', ['spending', 'competition', 'opportunity']],
    ['Market brief, pilot kit and the launch plan', ['demand', 'spending', 'competition', 'opportunity', 'plan']],
    ['CUSTOMER DEMAND and local competitors only!', ['demand', 'competition']],
    ['everything', cityDataSections], ['The full report.', cityDataSections], ['All seven sections', cityDataSections],
  ]) assert.deepEqual(spokenReportSections(input), result, input);
});

test('ambiguous or partial recognition cannot select sections or issue commands', () => {
  for (const input of [
    '', '  ', 'New York demand', 'all but spending', 'not demand', 'demand and not spending',
    'opportunity or spending', 'competition or local evidence', 'do not use demand', 'demand and',
    'demand,', ',spending', 'demand,,spending', 'demand and spending and taxes',
    'clear everything', 'spending?', 'download PDF', 'all sections and download Excel', 'customer',
    'market brief or pilot kit', 'pilot kit and download', 'market brief except spending', 'no pilot kit',
  ]) {
    assert.equal(spokenReportSections(input), null, input);
    assert.equal(suggestedReportSections(input), null, input);
  }
});
