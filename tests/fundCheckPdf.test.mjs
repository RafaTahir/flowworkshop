import assert from 'node:assert/strict';
import test from 'node:test';
import { jsPDF } from 'jspdf';
import { fundCheckPdf } from '../src/features/nyc/fundCheckPdf.ts';
import { nycIndexProfile, nycIndexReading, planAssetInfo, planAssetSources } from '../src/features/nyc/planAssets.ts';
import { fundHoldings } from '../src/features/entry/fundHoldings.ts';

test('the one-page fund exercise separates employee plan balances from the two example funds', () => {
  // Capture the visible text before jsPDF encodes the embedded fonts.
  const text = [];
  jsPDF.API.events.push(['preProcessText', event => text.push(event.text)]);
  let pdf;
  try { pdf = Buffer.from(fundCheckPdf()).toString('latin1'); }
  finally { jsPDF.API.events.pop(); }
  assert.ok(pdf.startsWith('%PDF-'));
  assert.equal((pdf.match(/\/Type\s*\/Page\b/g) ?? []).length, 1);
  const [context, exercise] = text.flat(Infinity).join(' ').replace(/\s+/g, ' ').split('Volunteer exercise');
  for (const item of [
    planAssetInfo.title, 'December 31, 2024 and 2025', '457 and 401(k) combined', 'USD millions',
    '112.288', '2024 · 0.34% of $32.73bn', '144.951', '2025 · 0.40% of $36.28bn', '$112.3m to $145.0m',
    planAssetInfo.scope, 'combined investments', planAssetInfo.limit,
  ]) assert.ok(context.includes(item), item);
  assert.doesNotMatch(context, /SPUS|HLAL/);
  for (const item of [
    'hypothetical test', 'do not show whether either plan offered or held SPUS or HLAL',
    nycIndexProfile.title, nycIndexProfile.period, nycIndexReading.holdings, nycIndexReading.question,
    '573 stocks', '30.12%', 'SRI label alone cannot establish Shariah compliance',
    'August 31, 2026 · Share of each fund’s net assets', 'Company SPUS HLAL',
    'NVIDIA 13.81% 12.80%', 'Apple 12.02% 11.61%', 'Microsoft 9.73% 9.55%',
    'Three stocks combined 35.56% 33.96%', fundHoldings.note,
    'Which stocks appear in both funds?', 'What do the totals mean, and what date do they describe?',
    'passed a Shariah screen', 'cannot establish a screening result or review date',
  ]) assert.ok(exercise.includes(item), item);
  const sources = [...planAssetSources, ...fundHoldings.sources, nycIndexProfile.source];
  const links = [...pdf.matchAll(/\/URI \(([^)]+)\)/g)].map(match => match[1]);
  assert.deepEqual([...new Set(links)], sources.map(source => source.url));
  for (const source of sources) assert.ok(exercise.includes(source.title));
});
