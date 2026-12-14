import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { runInNewContext } from 'node:vm';

const bundle = await build({
  stdin: { contents: "export * from './src/lib/pageTitle'; export * from './src/lib/publicResearchLocation'; export * from './src/features/client/workspaceConfig';", resolveDir: process.cwd() },
  bundle: true, platform: 'node', format: 'cjs', write: false, define: { 'import.meta.env': '{}' },
});
const module = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, { module, exports: module.exports, URL, URLSearchParams, atob });
const { flowLocation, investingAtlasReturn, investingPlanBorough, savedAtlasPath, isPublicResearchPath, pageTitle, readWorkspaceConfig, workspaceConfig } = module.exports;

test('investing links retain one valid borough and reset inherited map context on an explicit citywide choice', () => {
  const source = '/nyc/muslim-markets?borough=queens&layer=households';
  for (const area of ['queens', 'manhattan', 'brooklyn', 'bronx', 'staten-island', 'citywide']) {
    const route = '/nyc/investing?filter=fund&balance=25000&borough=' + area;
    const direct = flowLocation(new URL('https://flow.example' + route + '&extra=remove#fi-demand'));
    assert.equal(direct.address, route + '#fi-demand');
    assert.equal(direct.route, '#' + route);
    assert.equal(flowLocation(new URL('https://flow.example/#' + route)).address, route);
    const nextMap = investingAtlasReturn(direct.route, '#/nyc/investing', source, source);
    if (area === 'citywide') assert.equal(nextMap, null);
    else assert.equal(investingPlanBorough(nextMap), area);
    if (area === 'queens') assert.equal(nextMap, source);
  }
  for (const rejected of ['queens-bronx', 'Queens', '__proto__', ' ', 'manhattan%23private']) {
    assert.equal(flowLocation(new URL('https://flow.example/nyc/investing?borough=' + rejected)).address, '/nyc/investing');
  }
});

test('guide history can restore only a canonical borough map, including after filtering or a pilot visit', () => {
  const map = '/nyc/muslim-markets?borough=queens&layer=affiliation';
  assert.equal(investingAtlasReturn('#/nyc/investing', '#' + map, null), map);
  const queensPilot = '#/nyc/investing/pilot/queens';
  assert.equal(investingAtlasReturn('#/nyc/investing?filter=fund', queensPilot, map), map);
  assert.equal(investingAtlasReturn(queensPilot, '#/nyc/investing', null, map), map);
  const queensPaid = '#/nyc/investing/paid-pilots/queens';
  assert.equal(investingAtlasReturn(queensPaid, queensPilot, map, null), map);
  assert.equal(investingAtlasReturn('#/nyc/investing', queensPaid, map, null), map);
  assert.equal(investingAtlasReturn('#/nyc/investing/paid-pilots/bronx', queensPaid, map, map), '/nyc/muslim-markets?borough=bronx');
  assert.equal(investingAtlasReturn('#/nyc/investing/paid-pilots', queensPilot, map, map), null);
  assert.equal(investingAtlasReturn('#/nyc/industries/52', '#/nyc/investing', map), null);
  assert.equal(investingPlanBorough(map), 'queens');
  assert.equal(investingPlanBorough(investingAtlasReturn('#/nyc/investing', '#/nyc/muslim-markets', null)), 'manhattan');
  assert.equal(investingPlanBorough(investingAtlasReturn('#/nyc/investing/pilot', '#/nyc/investing', null)), undefined);
  assert.equal(investingAtlasReturn('#/nyc/investing/pilot', queensPilot, map, map), null);
  assert.equal(investingAtlasReturn('#/nyc/investing/pilot/bronx', queensPilot, map, map), '/nyc/muslim-markets?borough=bronx');
  const queensPlan = '#/entry/new-york?industry=52&borough=queens';
  assert.equal(investingAtlasReturn(queensPlan, queensPilot, map, null), map);
  assert.equal(investingAtlasReturn(queensPilot, queensPlan, map, null), map);
  assert.equal(investingAtlasReturn(queensPlan, '#/saved', '/nyc/muslim-markets?borough=bronx', null), '/nyc/muslim-markets?borough=queens');
  for (const input of ['https://bad.example', '/nyc/muslim-markets?access_token=private', '/nyc/muslim-markets#private', { href: map }]) {
    assert.equal(savedAtlasPath(input), null);
    assert.equal(investingAtlasReturn('#/nyc/investing', '', null, input), null);
    assert.equal(investingPlanBorough(input), undefined);
  }
});

test('shared research addresses keep supported filters and keep private links in fragments', () => {
  const cases = [
    ['/#/nyc/industries/31-33', '#/nyc/industries/31-33', '/nyc/industries/31-33'],
    ['/nyc/industries/31-33/index.html', '#/nyc/industries/31-33', '/nyc/industries/31-33'],
    ['/nyc/industries/72?measure=openings&secret=drop', '#/nyc/industries/72?measure=openings', '/nyc/industries/72?measure=openings'],
    ['/#/nyc/industries/92?measure=nonemployers', '#/nyc/industries/92?measure=nonemployers', '/nyc/industries/92?measure=nonemployers'],
    ['/nyc/industries/11?measure=unknown', '#/nyc/industries/11', '/nyc/industries/11'],
    ['/nyc/industries?measure=openings', '#/nyc/industries?measure=openings', '/nyc/industries?measure=openings'],
    ['/nyc/industries?measure=jobsTrend', '#/nyc/industries?measure=jobsTrend', '/nyc/industries?measure=jobsTrend'],
    ['/#/nyc/industries/52?measure=jobsTrend', '#/nyc/industries/52?measure=jobsTrend', '/nyc/industries/52?measure=jobsTrend'],
    ['/nyc/industries/52?measure=jobsTrend&drop=1', '#/nyc/industries/52?measure=jobsTrend', '/nyc/industries/52?measure=jobsTrend'],
    ['/nyc/industries/52?measure=constructor', '#/nyc/industries/52', '/nyc/industries/52'],
    ['/nyc/investing/?filter=selfDirected', '#/nyc/investing?filter=selfDirected', '/nyc/investing?filter=selfDirected'],
    ['/nyc/investing/launch-plans/queens', '#/entry/new-york?industry=52&borough=queens', '/nyc/investing/launch-plans/queens'],
    ['/nyc/investing/launch-plans/queens/index.html?day=90&ignored=1', '#/entry/new-york?industry=52&borough=queens&day=90', '/nyc/investing/launch-plans/queens?day=90'],
    ['/#/entry/new-york?industry=52&borough=bronx&day=85', '#/entry/new-york?industry=52&borough=bronx', '/nyc/investing/launch-plans/bronx'],
    ['/nyc/investing/pilot#/entry/new-york?industry=52&borough=staten-island&day=60', '#/entry/new-york?industry=52&borough=staten-island&day=60', '/nyc/investing/launch-plans/staten-island?day=60'],
    ['/nyc/investing?filter=constructor', '#/nyc/investing', '/nyc/investing'],
    ['/nyc/investing?filter=managed&token_hash=test', '#/nyc/investing?filter=managed', '/nyc/investing?filter=managed'],
    ['/nyc/investing?balance=25000&filter=fund&other=test#fi-costs', '#/nyc/investing?filter=fund&balance=25000', '/nyc/investing?filter=fund&balance=25000#fi-costs'],
    ['/#/nyc/investing?balance=1000', '#/nyc/investing?balance=1000', '/nyc/investing?balance=1000'],
    ['/nyc/investing?filter=managed&balance=9973', '#/nyc/investing?filter=managed', '/nyc/investing?filter=managed'],
    ['/nyc/investing/pilot?balance=25000', '#/nyc/investing/pilot', '/nyc/investing/pilot'],
    ['/#/nyc/investing/launch-plans?voice=queens', '#/nyc/investing/launch-plans', '/nyc/investing/launch-plans'],
    ['/nyc/investing/launch-plans/index.html?token_hash=omit', '#/nyc/investing/launch-plans', '/nyc/investing/launch-plans'],
    ['/#/nyc/investing/pilot/queens?count=1', '#/nyc/investing/pilot/queens', '/nyc/investing/pilot/queens'],
    ['/nyc/investing/pilot/staten-island/index.html?choice=free', '#/nyc/investing/pilot/staten-island', '/nyc/investing/pilot/staten-island'],
    ['/nyc/investing/paid-pilots?spend=595&paid=12', '#/nyc/investing/paid-pilots', '/nyc/investing/paid-pilots'],
    ['/#/nyc/investing/paid-pilots?paid=12', '#/nyc/investing/paid-pilots', '/nyc/investing/paid-pilots'],
    ['/nyc/investing/paid-pilots/queens/index.html?paid=4&cohort=A', '#/nyc/investing/paid-pilots/queens', '/nyc/investing/paid-pilots/queens'],
    ['/#/nyc/investing/paid-pilots/bronx?eligible=5', '#/nyc/investing/paid-pilots/bronx', '/nyc/investing/paid-pilots/bronx'],
    ['/nyc/investing/pilot/?choice=monthly&count=9', '#/nyc/investing/pilot', '/nyc/investing/pilot'],
    ['/#/nyc/investing/pilot?participant=test', '#/nyc/investing/pilot', '/nyc/investing/pilot'],
    ['/#/nyc/muslim-markets?access_token=test', '#/nyc/muslim-markets', '/nyc/muslim-markets'],
    ['/#/nyc/muslim-markets?layer=households&borough=queens&token_hash=omit', '#/nyc/muslim-markets?borough=queens&layer=households', '/nyc/muslim-markets?borough=queens&layer=households'],
    ['/nyc/muslim-markets?borough=brooklyn&layer=invalid', '#/nyc/muslim-markets?borough=brooklyn', '/nyc/muslim-markets?borough=brooklyn'],
    ['/nyc/muslim-markets?borough=brooklyn&layer=affiliation', '#/nyc/muslim-markets?borough=brooklyn&layer=affiliation', '/nyc/muslim-markets?borough=brooklyn&layer=affiliation'],
    ['/nyc/muslim-markets?borough=invalid&layer=schools', '#/nyc/muslim-markets?layer=schools', '/nyc/muslim-markets?layer=schools'],
    ['/nyc/muslim-markets?borough=manhattan&layer=finance', '#/nyc/muslim-markets', '/nyc/muslim-markets'],
    ['/nyc/investing?filter=managed#/client?token_hash=test', '#/client?token_hash=test', '/#/client?token_hash=test'],
    ['/nyc/industries/52#/markets', '#/markets', '/#/markets'],
    ['/#/entry/new-york?day=60', '#/entry/new-york?day=60', '/#/entry/new-york?day=60'],
  ];
  for (const [path, route, address] of cases) {
    const result = flowLocation(new URL(path, 'https://example.test'));
    assert.equal(result.route, route);
    assert.equal(result.address, address);
  }
  for (const path of ['/client', '/nyc/industries/00', '/nyc/industries/__proto__', '//example.test']) {
    assert.equal(isPublicResearchPath(path), false);
  }
});

test('browser titles distinguish public journeys and keep private link parameters out of tab history', () => {
  assert.equal(pageTitle('#/nyc/sources?topic=households'), 'New York research sources · Flow');
  assert.equal(pageTitle('#/entry/new-york?industry=52'), 'New York City action plan · Flow');
  assert.equal(pageTitle('#/entry/new-york?industry=52&borough=queens'), 'Queens halal investing launch plan · Flow');
  assert.equal(pageTitle('#/entry/new-york?industry=72&borough=queens'), 'New York City action plan · Flow');
  assert.equal(pageTitle('#/markets/london'), 'Choose an industry in London · Flow');
  assert.equal(pageTitle('#/client?token_hash=private'), 'Private client workspace · Flow');
  assert.equal(pageTitle('#/city/london/launch-path'), 'London launch guide · Flow');
  assert.equal(pageTitle('#/vanished'), 'Flow — Market-entry plans');
  assert.equal(pageTitle('#/'), 'World market guide · Flow');
  assert.equal(pageTitle('#/cities/kuala-lumpur'), 'Kuala Lumpur market-entry guide · Flow');
});

test('public navigation enables client sign-in only for a configured browser-safe endpoint', () => {
  const local = 'http://127.0.0.1:54326';
  const https = 'https://example.supabase.co';
  const publishable = 'sb_publishable_example';
  assert.equal(workspaceConfig, null);
  assert.equal(readWorkspaceConfig(https, '', false), null);
  assert.equal(readWorkspaceConfig(https, 'sb_publishable_', false), null);
  assert.equal(readWorkspaceConfig(https, 'sb_secret_example', false), null);
  assert.equal(readWorkspaceConfig(local, publishable, false), null);
  assert.equal(readWorkspaceConfig('https://localhost', publishable, false), null);
  assert.equal(readWorkspaceConfig('https://user:pass@example.org', publishable, false), null);
  assert.equal(readWorkspaceConfig(https, publishable, false).url, https);
  assert.equal(readWorkspaceConfig(local, publishable, true).url, local);
  const legacy = role => 'test.' + Buffer.from(JSON.stringify({role})).toString('base64url') + '.signature';
  assert.equal(readWorkspaceConfig(https, legacy('anon'), false).url, https);
  assert.equal(readWorkspaceConfig(https, legacy('service_role'), false), null);
});
