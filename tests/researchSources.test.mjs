import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { runInNewContext } from 'node:vm';

const bundle = await build({ entryPoints: ['src/features/resources/researchSources.ts'], bundle: true, format: 'cjs', platform: 'node', write: false });
const module = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, { module, exports: module.exports });
const { isResearchTopic, resourceNotes, researchSources, researchTopics, bankAccessReport } = module.exports;

test('the NYC customer source library keeps the Baruch training example tied to the manual', () => {
  const note = resourceNotes('customers');
  assert.match(note, /Manhattan · Student analyst training · August 2026/);
  assert.match(note, /Its portfolio is simulated/);
  assert.match(note, /MBA_BIIRG_Equities_Analyst_Guide\.pdf#page=41/);
});

test('customer notes preserve the scope and attribution of the New York halal investing topic selections', () => {
  const text = resourceNotes('customers');
  assert.match(text, /39 responses with a self-reported state/);
  assert.match(text, /23% selected halal investing/);
  assert.match(text, /HalalWallet · The American Muslim Money Report/);
  assert.match(text, /summarizes the NY row under CC BY 4.0/);
});

test('each topic exports its complete source notes and only its selected publications', () => {
  assert.equal(new Set(researchSources.map(row => row.url)).size, researchSources.length);
  const all = resourceNotes();
  for (const topic of Object.keys(researchTopics)) {
    assert.ok(isResearchTopic(topic));
    const output = resourceNotes(topic);
    for (const row of researchSources) {
      assert.match(row.url, /^https:\/\//);
      assert.ok(all.includes(row.url));
      if (row.topic !== topic) { assert.equal(output.includes(row.url), false); continue; }
      for (const field of ['url','title','scope','period','publisher','question','limit']) assert.ok(output.includes(row[field]));
    }
  }
  for (const invalid of [null, '', 'unknown', '__proto__', 'constructor']) assert.equal(isResearchTopic(invalid), false);
});

test('the same FINRA state source includes ownership, investment risk and survey citations in customer notes', () => {
  const source = researchSources.find(row => row.title.includes('state summaries (ZIP) · New York'));
  assert.ok(source);
  assert.equal(source.topic, 'customers');
  assert.equal(source.publisher, 'FINRA Investor Education Foundation');
  assert.match(source.title, /state summaries \(ZIP\) · New York, pp\. 2 and 4/);
  assert.equal(source.url, 'https://www.finrafoundation.org/sites/finrafoundation/files/2025-07/2024-NFCS-State-Summaries.zip');
  const notes = resourceNotes('customers');
  assert.match(notes, /New York State · 500 adults, state-weighted online survey · June–October 2024/);
  assert.match(notes, /38% reported that they or their household held stocks, bonds, mutual funds or other securities outside retirement accounts/);
  assert.match(notes, /separate question.*45% correctly answered false, 44% answered “don’t know,” and 10% answered true/);
  assert.match(notes, /omits the share who declined to answer/);
  assert.deepEqual(Array.from(source.references, reference => new URL(reference.url).hash), ['#page=33', '#page=2']);
  for (const { title, url } of source.references) {
    assert.ok(notes.includes(title + '\n' + url));
    assert.ok(!resourceNotes('households').includes(url));
  }
  assert.match(notes, /local pilot would need to measure how many NYC Muslim investors would pay/);
  assert.doesNotMatch(resourceNotes('households'), /National Financial Capability Study/);
});

test('customer notes keep the national mobile trading result separate from state account ownership', () => {
  const source = researchSources.find(row => row.title === 'Mobile app trading among U.S. investors');
  assert.ok(source);
  assert.equal(source.topic, 'customers');
  assert.equal(source.publisher, 'FINRA Investor Education Foundation');
  const notes = resourceNotes('customers');
  assert.match(notes, /United States · 2,861 adults age 18 and older with non-retirement investments · July–December 2024/);
  assert.match(notes, /46% reported sometimes or frequently placing buy or sell orders through a mobile app/);
  assert.match(notes, /C22_4.*weighted by age and education.*national survey measures self-reported trading methods/);
  assert.ok(notes.includes(source.question));
  assert.match(notes, /NFCS_Investor_Survey_Report_White_Paper\.pdf#page=14/);
  assert.ok(!resourceNotes('households').includes(source.url));
});

test('customer research preserves the NYC employment survey’s self-identified subgroup and field dates', () => {
  const source = researchSources.find(row => row.publisher === 'NYC Commission on Human Rights');
  assert.ok(source);
  assert.equal(source.topic, 'customers');
  assert.equal(source.url, 'https://www.nyc.gov/assets/cchr/downloads/pdf/publications/MASAJS_Report.pdf#page=12');
  assert.match(source.scope, /Five boroughs · residents age 16 and older/);
  assert.match(source.period, /October 12–December 4, 2017/);
  assert.match(source.limit, /Of 3,105 respondents, 50\.4% identified as Muslim\. Among Muslim respondents, 18\.7%/);
  assert.match(source.limit, /race, religion or ethnicity in their job or while seeking work since July 2016/);
  assert.match(source.limit, /cannot establish citywide prevalence or demand for an investment app/);
  assert.match(source.question, /interview times.*volunteers.*work or religious commitments/);
  assert.ok(resourceNotes('customers').includes(source.limit));
  assert.ok(!resourceNotes('households').includes(source.url));
});

test('bank access preserves five borough estimates and the separately rounded citywide total', () => {
  assert.equal(bankAccessReport.boroughs.length, 5);
  assert.equal(bankAccessReport.boroughs.reduce((sum,row) => sum + row.households, 0), 239000);
  assert.equal(bankAccessReport.city.households, 238900);
  assert.equal(bankAccessReport.city.percent, 7);
  assert.match(resourceNotes('households'), /Bronx · 72,500 households · 13.5%/);
  assert.match(resourceNotes('households'), /Staten Island · 7,600 households · 4.5%/);
  assert.match(resourceNotes('households'), /New York City · 2021: 9.4% · 2023: 7.0% · -2.4 percentage points/);
  assert.doesNotMatch(resourceNotes('rules'), /238,900/);
});

test('household notes identify the period, geography and method for the ISPU spending estimate', () => {
  const output = resourceNotes('households');
  assert.match(output, /Muslim households in New York City · 2016 estimate/);
  assert.match(output, /nearly \$17 billion.*2016/);
  assert.match(output, /12\.7% of a 2014 US Muslim consumer spending estimate/);
  assert.match(output, /Current spending on investing tools requires separate local evidence/);
});

test('City buyers notes preserve all six FY 2026 categories and distinguish awards and payments', () => {
  const output = resourceNotes('buyers');
  assert.equal(researchTopics.buyers, 'City buyers');
  assert.match(output, /NYC mayoral agencies · July 1, 2025–June 30, 2026/);
  assert.match(output, /\$35\.9B in awarded procurement value \(USD\) · More than 209,000 procurement transactions/);
  for (const row of [
    'Human Services · $17.8B · 50%', 'Professional Services · $6.8B · 19%', 'Construction · $3.8B · 11%',
    'Goods · $3.6B · 10%', 'Standardized Services · $2.3B · 6%', 'Architecture and Engineering · $1.6B · 4%',
  ]) assert.ok(output.includes(row));
  assert.match(output, /Filter for Released/);
  assert.match(output, /compare recorded payments for that contract across fiscal years/);
  assert.match(output, /Published July 1, 2026\n.*\$715,309 janitorial renewal.*07124M0001001R001/);
  assert.match(output, /https:\/\/a856-cityrecord\.nyc\.gov\/RequestDetail\/20260625008/);
  assert.match(output, /Look for comparable awards and recorded payments/);
  assert.doesNotMatch(resourceNotes('customers'), /\$35\.9B|07124M0001001R001/);
  assert.match(resourceNotes(), /CITY BUYERS · FY 2026/);
});
