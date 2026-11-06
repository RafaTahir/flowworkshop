/** Lightweight navigation metadata; content and sources live in the lazy route packs. */
export const LAUNCH_COVERAGE: Readonly<Record<string, { routes: number; workstreams: number; title: string; scope: string }>> = {
  bangkok: { routes: 1, workstreams: 6, title: 'Foreign founder and team setup', scope: 'Thailand activity, BOI, work and employer gates; Bangkok food-premises rules are a conditional local example.' },
  manila: { routes: 1, workstreams: 6, title: 'Launch in City of Manila', scope: 'National company, tax and people checks; local scope is City of Manila, not all Metro Manila.' },
  jakarta: { routes: 1, workstreams: 6, title: 'Foreign-owned operating company', scope: 'National PT PMA and OSS rules; Jakarta site review excludes other Greater Jakarta municipalities.' },
  'ho-chi-minh-city': { routes: 1, workstreams: 6, title: 'Foreign-invested services company', scope: 'Vietnam entity/IRC, premises, dated work-route and investment-reporting checks; no exact site assessed.' },
  singapore: { routes: 3, workstreams: 12, title: 'Digital services, retail and food / beverage', scope: 'Three bounded activity routes; confirm the actual activity, entity, people and premises.' },
  'kuala-lumpur': { routes: 1, workstreams: 6, title: 'Foreign-owned digital-services company', scope: 'Malaysia company and work routes; DBKL premises coverage only within its jurisdiction.' },
  'new-york': { routes: 1, workstreams: 6, title: 'B2B software or consultancy', scope: 'NYC office pilot; company, work rights, exact premises and cross-border reporting are separate checks.' },
  london: { routes: 1, workstreams: 5, title: 'B2B software or consultancy', scope: 'UK company and work routes; exact London authority matters. Westminster is one borough example.' },
};
