import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import type { Plugin } from 'vite';
import { investingGuideSections } from '../src/features/entry/investingFilters.ts';
import { investingChecks, investingCostNote, investingDemandNote, investingProducts, investingReview } from '../src/features/entry/investingResearchData.ts';
import { screeningRecruitment } from '../src/features/pilot/screeningRecruitment.ts';
import { screeningSource } from '../src/features/pilot/screeningTally.ts';
import { getCertifiedSupplierLookup } from '../src/features/nyc/certifiedSuppliers.ts';
import { householdSpending } from '../src/features/nyc/householdSpending.ts';
import { getNYCAtlasBrief } from '../src/features/nyc/index.ts';
import { affiliationSummary } from '../src/features/nyc/boroughAffiliation.ts';
import { NYC_SECTORS } from '../src/features/nyc/sectors.ts';
import { NYC_SOURCES } from '../src/features/nyc/sources.ts';
import { getNycResearchHeadTags, getNycResearchMetadata, type NycResearchMetadata } from '../src/lib/nycResearchMetadata.ts';

type Link = { title: string; url: string };
type SectionContent = { details: readonly string[]; sources: readonly Link[] };
type ResearchContent = {
  details: readonly string[];
  sources: readonly Link[];
  links?: readonly Link[];
  linksHeading?: string;
  sections?: readonly (SectionContent & { id: string; label: string; heading: string })[];
  disclosure?: SectionContent & { title: string };
};
type ResearchPage = NycResearchMetadata & ResearchContent;

function researchPage(path: string, content: ResearchContent): ResearchPage {
  const metadata = getNycResearchMetadata(path);
  if (!metadata) throw new Error('Missing metadata for public research page: ' + path);
  return { ...metadata, ...content };
}

const sectorLinks = NYC_SECTORS.map(sector => ({
  title: sector.title,
  url: '/nyc/industries/' + sector.code,
}));
const atlas = getNYCAtlasBrief();

const investingRegulators = investingChecks.flatMap(check => check.sources).filter(source =>
  source.url === 'https://uscode.house.gov/us/usc/t15/s80b-2/' ||
  source.url.startsWith('https://ag.ny.gov/') ||
  source.url === 'https://www.sec.gov/resources-small-businesses/capital-raising-building-blocks/broker-dealers',
);
const recruitmentDisclosure = {
  title: screeningRecruitment.title,
  details: [screeningRecruitment.period, screeningRecruitment.steps, screeningRecruitment.test, screeningRecruitment.limits],
  sources: screeningRecruitment.sources,
};

const investingSectionContent: Record<typeof investingGuideSections[number]['id'], SectionContent> = {
  'fi-products': {
    details: [
      'US provider and storefront prices checked ' + investingReview.label + '. Zoya offers a free stock status. Pro adds screening explanations and status alerts.',
      investingCostNote,
    ],
    sources: investingProducts.map(product => ({
      title: product.name + ' · ' + product.price + ' (' + product.period + ')',
      url: product.sources[0].url,
    })).concat(screeningSource),
  },
  'fi-demand': {
    details: [
      NYC_SOURCES.mcn.scope,
      [householdSpending.finding, householdSpending.method, householdSpending.limit].join(' '),
      investingDemandNote,
    ],
    sources: [NYC_SOURCES.mcn, householdSpending.source],
  },
  'fi-checks': {
    details: [
      'Would everyone see the same stock report, or would the app recommend trades based on someone’s holdings? Paid stock analysis can raise federal and New York adviser-registration questions.',
      'Which firm would execute trades and hold customer assets? The SEC identifies handling funds or securities and receiving transaction-based fees as factors in broker registration.',
      screeningRecruitment.title + ' · ' + screeningRecruitment.period + '. ' + screeningRecruitment.steps,
      screeningRecruitment.test + ' ' + screeningRecruitment.limits,
    ],
    sources: [...investingRegulators, ...screeningRecruitment.sources],
  },
};

const hubs: readonly ResearchPage[] = [
  researchPage('/nyc/investing', {
    details: [],
    sources: [...investingRegulators, screeningSource, NYC_SOURCES.mcn, householdSpending.source],
    linksHeading: 'Test the proposed price',
    links: [{ title: 'Run a customer test', url: '/nyc/investing/pilot' }],
    sections: investingGuideSections.map(section => ({ ...section, ...investingSectionContent[section.id] })),
  }),
  researchPage('/nyc/muslim-markets', {
    details: [
      NYC_SOURCES.usbcci.scope,
      'The atlas links dated program records and general financial counseling to borough-level household and industry data. Each measure has a different scope.',
      atlas.religion.cityFinding + ' ' + atlas.religion.queensFinding,
      affiliationSummary,
      atlas.religion.congregations,
    ],
    sources: [NYC_SOURCES.usbcci, NYC_SOURCES.meals, NYC_SOURCES.counseling, NYC_SOURCES.population, NYC_SOURCES.prri, NYC_SOURCES.prriMap, ...atlas.activity.map(row => row.religionReport)],
    linksHeading: 'Research Islamic investing',
    links: [{ title: 'See the evidence for NYC demand', url: '/nyc/investing#fi-demand' }],
  }),
  researchPage('/nyc/industries', {
    details: ['The briefs use Bureau of Labor Statistics employer data and New York State taxable sales. Industry-wide figures help frame a pilot with a specific buyer and offer.'],
    sources: [NYC_SOURCES.naics, NYC_SOURCES.qcew, NYC_SOURCES.sales],
    links: sectorLinks,
  }),
];

export const nycResearchPages: readonly ResearchPage[] = [
  ...hubs,
  researchPage('/nyc/investing/pilot', {
    details: [
      'Invite up to ten volunteers, one at a time, to choose between a free stock status, a proposed $5 monthly plan with explanations and alerts, or neither.',
      'Open the interactive test to tally choices on this device. Participation is voluntary. The result measures stated preference and involves no purchase.',
    ],
    sources: [screeningSource],
    disclosure: recruitmentDisclosure,
  }),
  ...NYC_SECTORS.map((sector, index) => {
    const suppliers = getCertifiedSupplierLookup(sector.code);
    const primaryKeys = new Set([sector.demand.sources[0], ...(sector.marketSources ?? []), sector.regulation.sources[0], 'qcew' as const]);
    return researchPage(sectorLinks[index].url, {
      details: [sector.marketReading, 'Example pilot · ' + sector.example, sector.pilot, suppliers.coverage, suppliers.scope],
      sources: [...Array.from(primaryKeys, key => NYC_SOURCES[key]), suppliers.example, suppliers.directory, NYC_SOURCES.sbsSuppliers],
    });
  }),
];

const entities: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, character => entities[character]);
}

function linkMarkup(link: Link, active = false) {
  return `<a href="${escapeHtml(link.url)}"${active ? ' aria-current="page"' : ''}>${escapeHtml(link.title)}</a>`;
}

function linkList(links: readonly Link[]) {
  return `<ul>${links.map(link => `<li>${linkMarkup(link)}</li>`).join('')}</ul>`;
}

function paragraphs(details: readonly string[]) {
  return details.map(detail => `<p>${escapeHtml(detail)}</p>`).join('\n');
}

function sectionMarkup(sections: NonNullable<ResearchContent['sections']>) {
  const nav = sections.map(section => linkMarkup({ title: section.label, url: '#' + section.id })).join('\n');
  const content = sections.map(section => {
    const id = escapeHtml(section.id);
    return `<section aria-labelledby="${id}"><h2 id="${id}" tabindex="-1">${escapeHtml(section.heading)}</h2>
      ${paragraphs(section.details)}
      ${linkList(section.sources)}</section>`;
  });
  return '<nav class="flow-guide-nav" aria-label="In this guide">' + nav + '</nav>\n' + content.join('\n');
}

function replaceTemplate(html: string, token: RegExp, replacement: string) {
  if (!token.test(html)) throw new Error('NYC research pages could not find an HTML template field: ' + token);
  return html.replace(token, () => replacement);
}

export function renderNycResearchPage(template: string, page: ResearchPage) {
  const title = escapeHtml(page.title);
  const description = escapeHtml(page.description);
  const [, ...shareTags] = getNycResearchHeadTags(page);
  const shareMarkup = shareTags.map(({ tag, keyAttribute, key, valueAttribute, value }) =>
    `<${tag} ${keyAttribute}="${key}" ${valueAttribute}="${escapeHtml(value)}" />`,
  ).join('\n    ');
  const social = `
    ${shareMarkup}
    <style>
      .flow-research-document { max-width: 48rem; margin: auto; padding: 1.5rem 1rem 3rem; line-height: 1.6; }
      .flow-research-document nav { display: flex; flex-wrap: wrap; gap: .75rem 1.25rem; }
      .flow-guide-nav a { display: inline-flex; align-items: center; min-height: 44px; }
      .flow-research-document h1 { margin: 1rem 0; font-size: clamp(1.8rem, 5vw, 2.6rem); line-height: 1.15; font-weight: 650; }
      .flow-research-document h2 { margin-top: 1.25rem; font-size: 1.25rem; font-weight: 650; }
      .flow-research-document h2[id] { scroll-margin-top: .75rem; }
      .flow-research-document p { margin: .75rem 0; }
      .flow-research-document ul { padding-left: 1.5rem; list-style-type: disc; }
      .flow-research-document a { text-decoration: underline; text-underline-offset: .2em; }
      .flow-research-document summary { cursor: pointer; padding-block: .55rem; }
    </style>`;
  const body = `<main class="flow-research-document" aria-labelledby="flow-research-heading">
    <nav aria-label="New York research">${hubs.map(hub => linkMarkup({ title: hub.heading, url: hub.path }, hub.path === page.path)).join('\n')}</nav>
    <h1 id="flow-research-heading">${escapeHtml(page.heading)}</h1>
    <p>${description}</p>
    ${paragraphs(page.details)}
    ${page.links ? '<h2>' + escapeHtml(page.linksHeading ?? 'Industries') + '</h2>' + linkList(page.links) : ''}
    ${page.sections ? sectionMarkup(page.sections) : ''}
    <h2>Primary sources</h2>
    ${linkList(page.sources)}
    ${page.disclosure ? `<details><summary>${escapeHtml(page.disclosure.title)}</summary>
      ${paragraphs(page.disclosure.details)}
      ${linkList(page.disclosure.sources)}</details>` : ''}
  </main>`;

  let html = replaceTemplate(template, /<title>[^<]*<\/title>/i, '<title>' + title + '</title>');
  html = replaceTemplate(html, /<meta\b[^>]*\bname=["']description["'][^>]*>/i, `<meta name="description" content="${description}" />`);
  html = replaceTemplate(html, /<\/head>/i, social + '\n  </head>');
  return replaceTemplate(html, /<div\s+id=["']root["']\s*>\s*<\/div>/i, '<div id="root">' + body + '</div>');
}

export function nycResearchHtml(): Plugin {
  const documents = new Map(nycResearchPages.map(page => [page.path, { page, fileName: page.path.slice(1) + '/index.html' }]));
  return {
    name: 'flow-nyc-research-html',
    apply: (_config, { command, isPreview }) => command === 'build' || isPreview === true,
    configurePreviewServer(server) {
      const outDir = resolve(server.config.root, server.config.build.outDir);
      server.middlewares.use((request, response, next) => {
        if (request.method !== 'GET' && request.method !== 'HEAD') return next();
        const path = request.url?.split('?', 1)[0].replace(/\/$/, '');
        const entry = path && documents.get(path);
        if (!entry) return next();

        // Vite's SPA fallback intercepts slashless directory requests before serving their index.
        void readFile(resolve(outDir, entry.fileName)).then(html => {
          response.setHeader('Content-Type', 'text/html; charset=utf-8');
          response.setHeader('Content-Length', html.length);
          response.end(request.method === 'HEAD' ? undefined : html);
        }).catch(next);
      });
    },
    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        const index = bundle['index.html'];
        if (index?.type !== 'asset' || typeof index.source !== 'string') {
          throw new Error('Vite must produce the Flow index.html entry before generating NYC research pages.');
        }
        const template = index.source;
        for (const { page, fileName } of documents.values()) {
          this.emitFile({
            type: 'asset',
            fileName,
            source: renderNycResearchPage(template, page),
          });
        }
      },
    },
  };
}
