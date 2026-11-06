/** Lightweight navigation metadata; content and sources live in the lazy route packs. */
export const LAUNCH_COVERAGE: Readonly<Record<string, { routes: number; workstreams: number; title: string; scope: string }>> = {
  singapore: { routes: 3, workstreams: 12, title: 'Digital services, retail and food / beverage', scope: 'Three bounded activity routes; confirm the actual activity, entity, people and premises.' },
  'kuala-lumpur': { routes: 1, workstreams: 5, title: 'Foreign-owned digital-services company', scope: 'Malaysia company and work routes; DBKL premises coverage only within its jurisdiction.' },
  'new-york': { routes: 1, workstreams: 6, title: 'B2B software or consultancy', scope: 'NYC office pilot; company, work rights, exact premises and cross-border reporting are separate checks.' },
  london: { routes: 1, workstreams: 5, title: 'B2B software or consultancy', scope: 'UK company and work routes; exact London authority matters. Westminster is one borough example.' },
};
