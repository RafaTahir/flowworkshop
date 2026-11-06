import test from 'node:test';
import assert from 'node:assert/strict';
import { LAUNCH_COVERAGE } from '../src/data/launchCoverage.ts';
import { CITY_LAUNCH_RESEARCH, launchRouteText } from '../src/data/cityLaunchRoutes.ts';

test('launch research offers eight explicitly researched cities including all six SEA focus markets', () => {
  assert.deepEqual(Object.keys(CITY_LAUNCH_RESEARCH).sort(), ['bangkok','ho-chi-minh-city','jakarta','kuala-lumpur','london','manila','new-york','singapore']);
  assert.equal(CITY_LAUNCH_RESEARCH['new-york'].routes.length, 1);
  assert.equal(CITY_LAUNCH_RESEARCH['new-york'].routes[0].steps.length, 6);
  assert.equal(Object.keys(CITY_LAUNCH_RESEARCH['new-york'].sources).length, 16);
  assert.equal(CITY_LAUNCH_RESEARCH.singapore.routes.length, 3);
  assert.equal(CITY_LAUNCH_RESEARCH['kuala-lumpur'].routes.length, 1);
  assert.equal(CITY_LAUNCH_RESEARCH['kuala-lumpur'].routes[0].steps.length, 6);
  assert.equal(Object.keys(CITY_LAUNCH_RESEARCH['kuala-lumpur'].sources).length, 21);
  assert.equal(CITY_LAUNCH_RESEARCH.london.routes.length, 1);
  assert.equal(CITY_LAUNCH_RESEARCH.london.routes[0].steps.length, 5);
  assert.equal(Object.keys(CITY_LAUNCH_RESEARCH.london.sources).length, 18);
});
test('every route action has unique identity, bounded scope, substantive evidence and resolved official sources', () => {
  const stepIds = new Set();
  for (const research of Object.values(CITY_LAUNCH_RESEARCH)) {
    for (const route of research.routes) {
      assert.ok(route.appliesTo.length > 50 && route.outsideScope.length > 50);
      assert.ok(route.decisionGate.length > 50);
      for (const step of route.steps) {
        assert.ok(!stepIds.has(step.id)); stepIds.add(step.id);
        for (const key of ['action','finding','appliesWhen','evidenceToCollect','caveat']) assert.ok(step[key].length > 30, `${step.id}: ${key}`);
        assert.ok(step.sourceIds.length > 0);
        for (const id of step.sourceIds) {
          const source = research.sources[id];
          assert.ok(source, id); assert.equal(source.verification, 'official-page-content-read');
          const url = new URL(source.url);
          assert.equal(url.protocol, 'https:');
          assert.match(url.hostname, /(\.(gov|gov\.sg|gov\.my|gov\.uk|org\.uk|mdec\.my|ssm\.com\.my|go\.th|go\.id|gov\.ph|gov\.vn|adb\.org)$|^(en\.baochinhphu\.vn|washingtondc\.thaiembassy\.org|citycouncilofmanila\.com\.ph|www\.bpjsketenagakerjaan\.go\.id|dtiwebfiles\.s3-ap-southeast-1\.amazonaws\.com)$)/);
          assert.equal(source.readAt, route.reviewedAt);
        }
      }
    }
  }
  assert.equal(stepIds.size, 53);
});
test('exported routes retain every source link, evidence prompt, caveat, research limit and explicit policy date', () => {
  for (const research of Object.values(CITY_LAUNCH_RESEARCH)) for (const route of research.routes) {
    const output = launchRouteText(research, route);
    assert.ok(output.startsWith(`FLOW / ${research.cityName.toUpperCase()}`));
    for (const value of [route.appliesTo, route.outsideScope, route.decisionGate, ...research.limits]) assert.ok(output.includes(value));
    for (const step of route.steps) {
      for (const key of ['action','finding','appliesWhen','evidenceToCollect','caveat']) assert.ok(output.includes(step[key]));
      for (const id of step.sourceIds) {
        const source = research.sources[id];
        assert.ok(output.includes(source.url));
        for (const date of source.policyDates || []) assert.ok(output.includes(`Source date ${date.date}: ${date.meaning}`));
      }
    }
    assert.ok(!output.includes('undefined')); assert.ok(!output.includes('[object Object]'));
    assert.match(output, /not a licensing, work-permission or investment decision/);
  }
});
test('KL research preserves the boundaries that prevent false incorporation or work permission clearance', () => {
  const research = CITY_LAUNCH_RESEARCH['kuala-lumpur'];
  const output = launchRouteText(research, research.routes[0]);
  for (const marker of ['not a universal incorporation minimum', 'DBKL jurisdiction', 'Ownership is not permission to work', 'No activity-specific licence search has been completed', 'even if dormant', 'CRS/MyCoID', '2027-01-01', '2027-06-01']) assert.ok(output.includes(marker), marker);
  assert.ok(research.limits.some(limit => limit.includes('not readable') || limit.includes('rather than readable')));
});

 test('London route preserves work rights, exact-borough, ID and tax limits', () => {
 const research = CITY_LAUNCH_RESEARCH.london;
 const output = launchRouteText(research, research.routes[0]);
 for (const marker of ['Directors need not live in the UK', 'Neither ownership nor registration grants UK work rights', 'Westminster guidance applies only there', 'not the default for an ordinary consultancy', 'not a universal exemption', 'HTTP 403', '2025-11-18']) assert.ok(output.includes(marker) || Object.values(research.sources).some(source => source.supports.includes(marker)),marker);
});

test('lightweight route navigation never overstates actual content coverage', () => {
 assert.deepEqual(Object.keys(LAUNCH_COVERAGE).sort(),Object.keys(CITY_LAUNCH_RESEARCH).sort());
 for (const [id,coverage] of Object.entries(LAUNCH_COVERAGE)) {
  const research = CITY_LAUNCH_RESEARCH[id];
  assert.equal(coverage.routes,research.routes.length);
  assert.equal(coverage.workstreams,research.routes.reduce((total,route)=>total+route.steps.length,0));
 }
});

 test('New York route distinguishes formation, ownership, work rights and current-source limits', () => {
 const research=CITY_LAUNCH_RESEARCH['new-york']; const output=launchRouteText(research,research.routes[0]);
 for(const marker of ['within 90 days','within 120 days','does not grant permission to work','not the same as a foreign-country-formed LLC','BOI exemption does not remove IRS','2026-08-14','2025-12-23','2014-08-05','HTTP 403','No address, zoning outcome']) assert.ok(output.includes(marker), marker);
 assert.equal(new Set(research.routes[0].steps.flatMap(step=>step.sourceIds)).size,Object.keys(research.sources).length);
});

test('KL payroll research preserves category exceptions and separates employee deductions from employer cost',()=>{
 const research=CITY_LAUNCH_RESEARCH['kuala-lumpur'];
 const step=research.routes[0].steps.find(step=>step.id==='kl-employee-contributions');
 assert.ok(step);assert.equal(step.sourceIds.length,5);
 const output=launchRouteText(research,research.routes[0]);
 for(const term of ['October 2025 wages','2% employer and 2% employee','following month’s 15th','PR and pre-August-1998','employee-funded','age below 75','domestic workers','not universal','Do not count the statutory employee share as an additional statutory employer share','Do not use a single hiring-cost multiplier','phase dates remain unverified'])assert.ok(output.includes(term),term);
 assert.ok(!step.finding.includes('1 June 2026'));
 assert.equal(research.sources.kwspForeignAnnouncement.policyDates[0].date,'2025-10-01');
 assert.equal(research.sources.kwspForeignGuide.policyDates[0].date,'2025-11-15');
 assert.equal(research.sources.perkesoLindung24.policyDates,undefined);
 assert.equal(research.sources.perkesoLindungSchedule.policyDates,undefined);
 assert.ok(output.includes('Keep identity documents private'));
});
