import assert from 'node:assert/strict';
import test from 'node:test';
import { atlasMarketPdf } from '../src/features/nyc/atlasMarketPdf.ts';
import { atlasLayers, boroughGeography } from '../src/features/nyc/boroughAtlasRoute.ts';
import { formatBoroughBrief } from '../src/features/nyc/boroughBrief.ts';
import { boroughFieldPdf } from '../src/features/nyc/boroughFieldPdf.ts';
import { formatNYCAtlasBrief } from '../src/features/nyc/index.ts';

function checkSources(bytes, brief) {
  const pdf = Buffer.from(bytes).toString('latin1');
  assert.ok(pdf.startsWith('%PDF-'));
  for (const url of new Set(brief.match(/https?:\/\/\S+/g))) {
    const literal = url.replace(/[()\\]/g, '\\$&');
    assert.ok(pdf.includes('/URI (' + literal + ')'), 'Missing source or selection link ' + url);
  }
  return pdf;
}

test('the citywide atlas keeps the evidence directory and a navigable contents page', () => {
  const pdf = checkSources(atlasMarketPdf(), formatNYCAtlasBrief());
  assert.match(pdf, /\/Type \/Outlines/);
  for (const title of ['Borough overview', 'Investing research', 'Households and access', 'Methods and sources']) {
    assert.ok(pdf.includes('/Title (' + title + ')'), title);
  }
});

test('the 35 field notes keep all selected sources and fit on one or two pages', () => {
  for (const { id } of boroughGeography) {
    for (const layer of atlasLayers) {
      const pdf = checkSources(boroughFieldPdf(id, layer), formatBoroughBrief(id, layer));
      const pages = pdf.match(/\/Type\s*\/Page\b/g)?.length;
      assert.ok(pages === 1 || pages === 2, id + ' / ' + layer);
    }
  }
  assert.throws(() => boroughFieldPdf('queens', 'unknown'), /supported map layer/);
  assert.throws(() => boroughFieldPdf('unknown', 'finance'), /supported map layer/);
});
