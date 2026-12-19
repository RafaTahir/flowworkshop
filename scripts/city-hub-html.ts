import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { RegionDownloads } from '../src/components/RegionDownloads.ts';
import { cityHubPath } from '../src/data/cityReleases.ts';
import {
  cityHubGuide, cityHubPlanPath, cityHubPriorityEvidence, cityHubSections, cityHubSources,
} from '../src/features/cities/cityHubPresentation.ts';
import type { CityHubEvidence, CityHubSource } from '../src/features/cities/cityHubTypes.ts';
import { marketTopics } from '../src/features/cities/evidence/index.ts';
import { CityHubView } from '../src/features/cities/CityHubView.ts';
import { atlasGuideText } from '../src/features/cities/cityAtlasModel.ts';
import { marketSignalsText } from '../src/features/cities/marketSignals/index.ts';
import { reachText } from '../src/features/cities/marketSignals/customerReach.ts';
import { localText } from '../src/features/cities/localMarkets/data.ts';

export const regionDownloadStyles = readFileSync(new URL('../src/components/regionDownloads.css', import.meta.url), 'utf8');
export const regionDownloadMarkup = () => renderToStaticMarkup(createElement(RegionDownloads));

export const cityHubStyles = [
  readFileSync(new URL('../src/features/cities/cityHub.css', import.meta.url), 'utf8'),
  readFileSync(new URL('../src/features/cities/cityAtlas.css', import.meta.url), 'utf8'),
  readFileSync(new URL('../src/features/cities/marketBriefing.css', import.meta.url), 'utf8'),
  readFileSync(new URL('../src/features/cities/customerReach.css', import.meta.url), 'utf8'),
  readFileSync(new URL('../src/features/cities/localMarkets/neighbourhoods.css', import.meta.url), 'utf8'),
  readFileSync(new URL('../src/features/cities/cityReportExport.css', import.meta.url), 'utf8'),
].join('\n');
const origin = 'https://flowworkshop.vercel.app';

export function cityHubMarkup(cityId: string) {
  const page = cityHubGuide(cityId);
  return page ? renderToStaticMarkup(createElement(CityHubView, { page })) : '';
}

function sourceText(source: CityHubSource) {
  return `${source.title} · ${source.publisher}\n${new URL(source.url, origin).href}`;
}

function evidenceText(evidence: CityHubEvidence, label?: string) {
  return [
    label ? `${label} — ${evidence.title}` : evidence.title,
    evidence.reading, `${evidence.scope} · ${evidence.period}`, evidence.limit,
    ...evidence.sources.map(sourceText), '',
  ];
}

export function cityHubDownload(cityId: string) {
  const page = cityHubGuide(cityId);
  if (!page) return '';
  const { guide, plan, investing, starter, related } = page;
  const [market, priorities, launch, overview, industries, sources] = cityHubSections;
  const links = [plan, ...(investing ? [investing] : []), ...(starter ? [{ title: starter.label, url: starter.path }] : []), ...related];
  return [
    guide.heading, new URL(cityHubPath(cityId), origin).href, '', guide.description, '',
    market.title.toUpperCase(), '',
    ...marketSignalsText(guide.id),
    ...localText(guide.id),
    ...reachText(guide.id),
    ...marketTopics.flatMap(({ key, label }) => [
      label.toUpperCase(), '',
      ...page.market[key].flatMap(finding => [
        finding.title, finding.detail, `${finding.scope} · ${finding.period}`,
        ...finding.sources.map(source => `${source.title} — ${source.url}`), '',
      ]),
    ]),
    ...atlasGuideText(guide.id),
    priorities.title.toUpperCase(), '',
    ...(guide.research ? [
      guide.research.pilot.title, guide.research.pilot.action, guide.research.pilot.measure, '',
      'Questions for your first pilot', ...guide.research.questions, '',
    ] : []),
    ...guide.priorities.flatMap(priority => [
      priority.title, priority.scope, '',
      ...cityHubPriorityEvidence(priority).flatMap(item => evidenceText(item.evidence, item.label)),
      'Test the offer', priority.test,
      ...(priority.links ?? []).map(link => `${link.title} — ${new URL(link.url, origin).href}`), '',
    ]),
    launch.title.toUpperCase(), '',
    ...guide.phases.flatMap(phase => [
      `By day ${phase.day} — ${phase.title}`, phase.action, phase.outcome,
      new URL(cityHubPlanPath(cityId, phase.day), origin).href, '',
    ]),
    overview.title.toUpperCase(), '', guide.boundary, '',
    ...guide.overview.flatMap(evidence => evidenceText(evidence)),
    industries.title.toUpperCase(), '',
    guide.industries.heading, guide.industries.classification, guide.industries.scope, '',
    ...guide.industries.categories.map(category => category.code ? `${category.code} — ${category.name}` : category.name),
    ...(guide.industries.directory ? ['', new URL(guide.industries.directory.url, origin).href] : []), '',
    sources.title.toUpperCase(), '',
    ...cityHubSources(guide).flatMap(source => [sourceText(source), '']),
    'WORK IN FLOW', ...links.map(link => `${link.title} — ${new URL(link.url, origin).href}`), '',
  ].join('\n');
}
