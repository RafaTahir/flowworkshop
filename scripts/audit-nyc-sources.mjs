import { fileURLToPath, pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { runInNewContext } from 'node:vm';
import { build } from 'esbuild';

// Run with --list for the inventory or --check to opt in to live requests.
const scopeNote = 'Transport check only. Review the publisher’s content, date, scope, and reuse terms before marking a source verified.';
const redirectStatuses = new Set([301, 302, 303, 307, 308]);

function requestAddress(url) {
  const address = new URL(url);
  if (address.protocol !== 'https:' || address.username || address.password || address.port) return null;
  address.hash = '';
  return address;
}

export async function publicCatalog() {
  const bundle = await build({
    stdin: {
      contents: `
        export { NYC_SOURCES, NYC_SECTOR_CODES, getNYCAtlasBrief } from './src/features/nyc/index.ts';
        export { getCertifiedSupplierLookup } from './src/features/nyc/certifiedSuppliers.ts';
        export { getBusinessDynamics } from './src/features/nyc/businessDynamics.ts';
        export { jobsTrendSources } from './src/features/nyc/jobsTrend.ts';
        export { researchSources, resourceNotes } from './src/features/resources/researchSources.ts';
        export { investingProducts, investingEvidence, investingChecks } from './src/features/entry/investingResearchData.ts';
        export { annualBalances, annualCostRows } from './src/features/entry/investingAnnualCosts.ts';
        export { screeningExampleSources } from './src/features/entry/screeningExample.ts';
        export { screeningReportingSource } from './src/features/pilot/screeningTally.ts';
        export { dividendPurification } from './src/features/entry/dividendPurification.ts';
        export { cashSettings } from './src/features/entry/cashSettings.ts';
        export { paidPilotPaymentSource } from './src/features/pilot/paidPilotGuide.ts';
      `,
      resolveDir: fileURLToPath(new URL('..', import.meta.url)),
      sourcefile: 'audit-nyc-catalog.ts',
      loader: 'ts',
    },
    bundle: true,
    format: 'cjs',
    platform: 'node',
    write: false,
  });
  const module = { exports: {} };
  runInNewContext(bundle.outputFiles[0].text, { module, exports: module.exports, URLSearchParams });
  const { NYC_SOURCES, NYC_SECTOR_CODES, getNYCAtlasBrief, getCertifiedSupplierLookup, getBusinessDynamics, jobsTrendSources,
    researchSources, resourceNotes, investingProducts, investingEvidence, investingChecks, annualBalances, annualCostRows, screeningExampleSources, screeningReportingSource, dividendPurification, cashSettings, paidPilotPaymentSource } = module.exports;
  const entries = new Map();

  function add(catalog, url, title) {
    const address = requestAddress(url);
    if (!address) throw new Error(`Invalid HTTPS source in ${catalog}: ${title}`);
    let entry = entries.get(address.href);
    if (!entry) {
      entry = { url: address.href, citations: [] };
      entries.set(address.href, entry);
    }
    if (!entry.citations.some(item => item.catalog === catalog && item.url === url && item.title === title)) {
      entry.citations.push({ catalog, url, title });
    }
  }

  for (const item of Object.values(NYC_SOURCES)) add('NYC_SOURCES', item.url, item.title);
  for (const item of jobsTrendSources) add('NYC June payroll jobs', item.url, item.title);
  for (const { religionReport } of getNYCAtlasBrief().activity) {
    add('NYC borough atlas', religionReport.url, religionReport.title);
  }
  for (const code of NYC_SECTOR_CODES) {
    const { directory, example } = getCertifiedSupplierLookup(code);
    for (const item of [directory, example]) add('NYC suppliers · NAICS ' + code, item.url, item.title);
    for (const item of getBusinessDynamics(code).sources) add('NYC employer locations', item.url, item.title);
  }
  const namesByResource = new Map(researchSources.map(item => [item.url, item.title]));
  for (const line of resourceNotes().split('\n')) {
    if (line.startsWith('https://')) add('resourceNotes', line, namesByResource.get(line) ?? 'Research source notes');
  }
  for (const item of [...investingProducts, ...investingEvidence.flatMap(group => group.findings), ...investingChecks]) {
    for (const citation of item.sources) add('investing research', citation.url, citation.title);
  }
  for (const item of screeningExampleSources) add('screening example references', item.url, item.title);
  add('Screening pilot reporting', screeningReportingSource.url, screeningReportingSource.title);
  for (const example of dividendPurification.examples) {
    for (const item of example.sources) add('Dividend purification · ' + example.fund, item.url, item.title);
  }
  add('Paid pilot payment records', paidPilotPaymentSource.url, paidPilotPaymentSource.title);
  for (const check of cashSettings.checks) {
    for (const item of check.sources) add('Uninvested cash checklist', item.url, item.title);
  }
  for (const balance of annualBalances) {
    for (const row of annualCostRows(balance)) {
      if (row.proposed) continue;
      for (const citation of [row.source, ...(row.references ?? [])]) {
        add('Annual fees · ' + row.name, citation.url, citation.title);
      }
    }
  }

  return [...entries.values()];
}

function observedOutcome(response) {
  const status = response.status;
  if (status === 429 || ([403, 503].includes(status) && response.headers.has('retry-after'))) return 'host-throttled';
  if (response.headers.get('cf-mitigated') === 'challenge') return 'bot-challenge';
  if ([401, 403, 407, 451].includes(status)) return 'access-restricted';
  if (status === 404) return 'http-not-found';
  if (status === 410) return 'http-gone';
  if (status >= 200 && status < 300) return 'http-success';
  return status >= 500 ? 'server-unavailable' : 'http-error';
}

export async function auditPublicCatalog({ request = fetch, pause = sleep, now = () => new Date() } = {}) {
  const entries = await publicCatalog();
  const allowed = new Set(entries.map(({ url }) => url));
  const blocked = new Map();
  const lastRequest = new Map();
  const observations = new Map();

  async function observe(url) {
    if (observations.has(url)) return observations.get(url);
    const host = new URL(url).hostname;
    if (blocked.has(host)) {
      return { url, status: null, outcome: 'skipped-host-throttled', checkedAt: now().toISOString(), ...blocked.get(host) };
    }

    const remaining = 1000 - (now().getTime() - (lastRequest.get(host) ?? -Infinity));
    if (remaining > 0) await pause(remaining);
    lastRequest.set(host, now().getTime());
    const checkedAt = now().toISOString();
    let observation;
    try {
      // A range GET avoids the false failures some publishers return for HEAD.
      // Cancel immediately when the server ignores Range and sends a full body.
      const response = await request(url, {
        method: 'GET',
        headers: { Range: 'bytes=0-0', 'User-Agent': 'Flow NYC public source audit' },
        redirect: 'manual',
        signal: AbortSignal.timeout(7000),
      });
      observation = { url, status: response.status, checkedAt, outcome: observedOutcome(response) };
      const retryAfter = response.headers.get('retry-after');
      if (observation.outcome === 'host-throttled') {
        observation.retryAfter = retryAfter;
        blocked.set(host, { throttledAt: url, retryAfter });
      }

      if (redirectStatuses.has(response.status)) {
        const location = response.headers.get('location');
        let target;
        try { target = location && requestAddress(new URL(location, url)); } catch { /* Invalid destination. */ }
        const inCatalog = !!target && allowed.has(target.href);
        observation.outcome = inCatalog ? 'catalog-redirect' : target ? 'redirect-outside-catalog' : 'redirect-unusable';
        if (target) observation.redirect = inCatalog ? target.href : target.origin + target.pathname + (target.search ? '?[query omitted]' : '');
      }
      await response.body?.cancel().catch(() => {});
    } catch (error) {
      const timeout = error?.name === 'TimeoutError';
      observation = { url, status: null, checkedAt, outcome: timeout ? 'request-timeout' : 'network-unavailable' };
    }

    observations.set(url, observation);
    return observation;
  }

  const startedAt = now().toISOString();
  const results = [];
  for (const entry of entries) {
    const hops = [];
    let url = entry.url;
    let end;
    while (true) {
      const hop = await observe(url);
      hops.push(hop);
      end = hop.outcome;
      if (hop.outcome !== 'catalog-redirect') break;
      if (hops.some(previous => previous.url === hop.redirect)) { end = 'redirect-loop'; break; }
      if (hops.length === 5) { end = 'redirect-limit'; break; }
      url = hop.redirect;
    }
    const latest = hops.at(-1);
    results.push({ ...entry, outcome: end, status: latest.status, checkedAt: latest.checkedAt, contentVerified: false, hops });
  }

  return { startedAt, completedAt: now().toISOString(), note: scopeNote, results };
}

async function main(args) {
  if (args.length === 0 || (args.length === 1 && args[0] === '--help')) {
    process.stdout.write('Usage: node scripts/audit-nyc-sources.mjs --list | --check\n--list reads the catalog without network requests. --check opts in to live transport checks.\n');
    return;
  }
  if (args.length !== 1 || !['--list', '--check'].includes(args[0])) throw new Error('Choose --list or --check. Arbitrary URL inputs are unsupported.');
  const result = args[0] === '--list' ? { note: scopeNote, results: await publicCatalog() } : await auditPublicCatalog();
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  main(process.argv.slice(2)).catch(error => {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
  });
}
