import assert from 'node:assert/strict';
import { test } from 'node:test';
import { marketRegions, marketRegionPath } from '../src/data/marketRegions.ts';
import { spokenDestination } from '../src/features/commerce/spokenDestination.ts';
import { spokenRegionReport } from '../src/lib/spokenRegionReport.ts';

test('every regional file can be reviewed and selected by its spoken label', () => {
  assert.equal(marketRegions.length, 7);
  for (const region of marketRegions) {
    for (const [format, words, label] of [
      ['pdf', 'P.D.F. for the ' + region.name, 'PDF for ' + region.name],
      ['xlsx', region.name + ' as an Excel workbook', 'Excel for ' + region.name],
      ['zip', 'market research kit for ' + region.name, region.name + ' market kit'],
    ]) {
      const selected = { label, href: marketRegionPath(region, format) };
      for (const request of [words, label, 'Could you please download the ' + words + '?']) {
        assert.deepEqual(spokenRegionReport(request), selected, request);
        assert.equal(spokenDestination(request), null, request);
      }
    }
  }
});

test('regional voice commands require a single region and unambiguous file', () => {
  for (const words of ['Asia and Africa PDF', 'Europe', 'just PDF', 'Market kit', 'not Africa kit',
    'do not download the World ZIP', 'Africa ZIP or PDF', 'PDF for Africa and Asia', 'Paris kit', 'Excel for Lagos',
    'Northern Europe PDF', 'PDF for North America', 'Asia or World kit', 'Asia ZIP for Oceania', '']) {
    assert.equal(spokenRegionReport(words), null, words);
  }
  for (const words of ['Middle East ZIP', 'Give me the PDF & Excel for the Middle East', 'Please show me the Middle East kit.']) {
    assert.equal(spokenRegionReport(words)?.href, '/markets/flow-middle-east-markets.zip', words);
  }
});
