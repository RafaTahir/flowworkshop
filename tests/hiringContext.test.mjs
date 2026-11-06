import test from 'node:test';import assert from 'node:assert/strict';import {build} from 'esbuild';import {runInNewContext} from 'node:vm';import {fileURLToPath} from 'node:url';
const compiled=await build({entryPoints:[fileURLToPath(new URL('../src/data/cityMarketContext.ts',import.meta.url))],bundle:true,platform:'node',format:'cjs',write:false});const module={exports:{}};runInNewContext(compiled.outputFiles[0].text,{module,exports:module.exports});const {CITY_MARKET_CONTEXT,MARKET_CONTEXT_CREDITS,marketContextCreditLines}=module.exports;
test('historical hiring observations preserve vintage, metro scope and the published statistic',()=>{const ny=CITY_MARKET_CONTEXT['new-york'],pay=ny.facts.filter(f=>f.sourceLabel.includes('Labor Statistics'));assert.equal(pay.length,2);assert.equal(pay[0].value,'US$152,100 annual mean');assert.equal(pay[1].value,'US$131,980 annual mean');for(const fact of pay){assert.equal(fact.scope,'regional');assert.match(fact.observedPeriod,/May 2023.*historical/);assert.match(fact.detail,/2,080/);assert.match(fact.detail,/not.*(?:current|offer)/);assert.equal(fact.sourceUrl,'https://www.bls.gov/oes/2023/may/oes_35620.htm');assert.notEqual(fact.checkedAt,fact.observedPeriod);}assert.match(ny.limitations.join(' '),/different boundaries/);assert.match(ny.limitations.join(' '),/Self-employed/);assert.match(ny.limitations.join(' '),/overtime/);assert.equal(ny.facts.filter(f=>f.scope==='city').length,4);});
test('attribution and methodology survive text exports without inventing Singapore role values',()=>{const credit=MARKET_CONTEXT_CREDITS['new-york'],lines=marketContextCreditLines('new-york').join('\n');assert.match(lines,/public domain/);for(const link of credit.links)assert.ok(lines.includes(link.url));assert.equal(credit.links.length,4);assert.equal(CITY_MARKET_CONTEXT.singapore.facts.some(f=>/software developer|management analyst/i.test(f.label)),false);assert.equal(marketContextCreditLines('unknown').length,0);});

test('Sydney earnings and historical industry employment cannot be presented as equivalent hiring offers',()=>{
 const sydney=CITY_MARKET_CONTEXT.sydney;
 assert.equal(sydney.facts.length,2);
 const [earnings,industry]=sydney.facts;
 assert.equal(earnings.value,'A$1,500 per week');
 assert.equal(earnings.observedPeriod,'August 2025');
 assert.match(earnings.detail,/full-time and part-time/);assert.match(earnings.detail,/living in Greater Sydney/);
 assert.match(earnings.detail,/before tax, salary sacrifice/);
 assert.match(earnings.detail,/not a role-specific offer or total employer cost/);
 assert.equal(industry.value,'75,278 employed residents · 3.1%');
 assert.match(industry.observedPeriod,/2021 Census/);
 assert.match(industry.detail,/Historical/);
 assert.match(industry.detail,/main job/);
 assert.match(industry.detail,/not a count of software developers, businesses, local workplaces or available recruits/);
 assert.ok(sydney.facts.every(f=>f.scope==='regional'&&new URL(f.sourceUrl).hostname==='www.abs.gov.au'));
 assert.match(sydney.limitations.join(' '),/not the City of Sydney local government area or the CBD/);
 assert.match(sydney.limitations.join(' '),/place of usual residence, not workplace location/);
 assert.match(sydney.limitations.join(' '),/No current business count/);
 const credits=marketContextCreditLines('sydney').join('\n');
 assert.match(credits,/CC BY 4.0/);assert.match(credits,/does not endorse/);assert.match(credits,/reformatted/);
 assert.ok(credits.includes('https://www.abs.gov.au/website-privacy-copyright-and-disclaimer'));
});
