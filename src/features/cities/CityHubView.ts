import { createElement as el, type MouseEventHandler, type ReactNode, type Ref } from 'react';
import { ArrowDown, ArrowRight, BookOpen, Bookmark, ChevronDown, Compass, Download, FileText, Landmark, Sheet, Store, TrendingUp, UsersRound } from 'lucide-react';
import { businessLabel } from './businessCatalog.ts';
import { screeningPilotPath } from '../pilot/screeningPilotRoute.ts';
import { screeningBillingPlans } from '../nyc/screeningBilling.ts';
import { screeningTestPrice, twelveScreeningPayments } from './marketSignals/newYorkInvesting.ts';
import {
  cityFlyoverMobile, cityHubMainId, cityHubPlanPath, cityHubPriorityEvidence, cityHubSections, cityHubSources,
  type cityFlyoverMedia, type cityHubGuide,
} from './cityHubPresentation.ts';
import { marketTopics } from './evidence/index.ts';
import { CityAtlas } from './CityAtlas.ts';
import { CitySectionExport } from './CitySectionExport.ts';
import { CompareTopic, MarketBriefing } from './MarketBriefing.ts';
import type { ReleasedCityId } from '../../data/cityReleases.ts';
import { marketWorkbookOffer } from '../commerce/offer.ts';
import { cityGuideTabs, cityGuideTop } from './cityGuideSections.ts';
import type { CityMarketEvidence } from './evidence/types.ts';
import type { CityHubEvidence, CityHubLink, CityHubPriority } from './cityHubTypes.ts';
import { CityLocalTime } from './CityLocalTime.ts';
import { businessAnchor, businessDownload, cityReportDownloads } from './cityReportSections.ts';

export function CityHubPoster({ media, imageRef, onLoad }: {
  media: ReturnType<typeof cityFlyoverMedia>;
  imageRef?: Ref<HTMLImageElement>;
  onLoad?: () => void;
}) {
  return el('picture', null,
    el('source', { media: cityFlyoverMobile, srcSet: media.mobilePoster }),
    el('img', { ref: imageRef, src: media.desktopPoster, alt: '', fetchpriority: 'high', onLoad }),
  );
}

function sourceLinks(links: readonly CityHubLink[]) {
  return links.length ? el('ul', { className: 'city-hub-source-links' },
    links.map(link => el('li', { key: link.url }, el('a', { href: link.url }, link.title))),
  ) : null;
}

function BusinessDownloads({ city, item }: { city: ReleasedCityId; item: CityHubPriority }) {
  return el('div', { className: 'city-business-downloads', role: 'group', 'aria-label': 'Downloads for ' + item.title },
    (['pdf', 'xlsx'] as const).map(format => {
      const { path, filename } = businessDownload(city, item.id, format);
      const pdf = format === 'pdf';
      const label = pdf ? 'PDF brief' : 'Excel tracker';
      return el('a', {
        key: format, href: path, download: filename, 'aria-label': 'Download ' + label + ' for ' + item.title,
      },
      el(pdf ? FileText : Sheet, { size: 20, 'aria-hidden': true }),
      el('span', null, el('strong', null, label), el('small', null,
        pdf ? '1 page with sources' : item.id === 'finance' ? 'Test prices and results' : '4 editable rounds')),
      el(Download, { size: 16, 'aria-hidden': true }));
    }),
  );
}

function ScreeningBillingTable() {
  const dollars = (value: number) => '$' + value.toFixed(2);
  const file = businessDownload('new-york', 'finance', 'xlsx');
  return el('div', { className: 'city-screening-billing' },
    el('p', null, 'At $' + screeningTestPrice + ' a month, twelve payments would cost ',
      el('strong', null, '$' + twelveScreeningPayments(screeningTestPrice)), '. Both Penny Pro annual quotes are lower.'),
    el('table', null,
      el('caption', null, 'Published offers in USD'),
      el('thead', null, el('tr', null,
        el('th', { scope: 'col' }, 'Plan and source'), el('th', { scope: 'col' }, 'Monthly'), el('th', { scope: 'col' }, 'Yearly'))),
      el('tbody', null, screeningBillingPlans.map(plan => el('tr', { key: plan.name },
        el('th', { scope: 'row' }, el('a', { href: plan.source.url }, plan.name)),
        el('td', null, dollars(plan.monthly)), el('td', null, dollars(plan.annual))))),
    ),
    el('p', { className: 'city-hub-note' }, 'Penny’s app description matches its website. Apple’s purchase list shows different prices. Check your renewal price at checkout.'),
    el('a', { href: file.path, download: file.filename, className: 'city-billing-file' },
      el(Sheet, { size: 18, 'aria-hidden': true }), 'Test your price in Excel',
    ),
    el('p', { className: 'city-hub-note' }, 'Open Screening prices and change the gold $5 cell to compare a full year.'),
  );
}

function Evidence({ evidence, label, billing }: { evidence: CityHubEvidence; label?: string; billing?: boolean }) {
  return el('div', { className: 'city-hub-evidence' },
    label && el('p', { className: 'city-hub-kicker' }, label),
    el('h3', null, evidence.title),
    billing ? el(ScreeningBillingTable) : el('p', null, evidence.reading),
    el('p', { className: 'city-hub-meta' }, `${evidence.scope} · ${evidence.period}`),
    evidence.limit && el('p', { className: 'city-hub-note' }, evidence.limit),
    !billing && sourceLinks(evidence.sources),
  );
}

function BusinessReadings({ item }: { item: CityHubPriority }) {
  const group = businessAnchor(item.id) + '-topic';
  return el('fieldset', { className: 'city-business-topics', 'aria-label': 'Research for ' + item.title },
    cityHubPriorityEvidence(item).flatMap(({ label, evidence }, i) => {
      const id = businessAnchor(item.id) + '-' + label.toLowerCase();
      return [
        el('label', { key: id + '-choice', className: 'city-business-choice' },
          el('input', {
            type: 'radio', name: group, value: label, defaultChecked: i === 0, 'aria-controls': id,
            onChange: () => window.history.replaceState({ ...window.history.state, cityGuideSource: null }, '', '#' + id),
          }),
          label,
        ),
        el('div', { key: id, id, className: 'city-business-reading' }, el(Evidence, {
          label, evidence, billing: item.id === 'finance' && evidence === item.cost,
        })),
      ];
    }),
  );
}

function MarketTopics({ city, market, onClick }: { city: ReleasedCityId; market: CityMarketEvidence; onClick?: MouseEventHandler<HTMLDivElement> }) {
  const icons = { demand: TrendingUp, competitors: Store, regulations: Landmark, demographics: UsersRound };
  return el('div', { className: 'city-market-topics', onClick },
    marketTopics.map(({ key, label }) => el('details', { key, className: 'city-market-topic', 'data-topic': key },
      el('summary', null,
        el('strong', null, el(icons[key], { 'aria-hidden': true, size: 19, strokeWidth: 1.65 }), label),
        el('span', { className: 'city-market-preview' }, market[key][0].title),
        el('small', { className: 'city-market-count' }, market[key].length + ' findings'),
      ),
      el('ul', { className: 'city-market-findings', id: 'city-market-' + key, 'aria-label': label }, market[key].map(finding =>
        el('li', { key: finding.title },
          el('h3', null, finding.title),
          el('p', null, finding.detail),
          el('p', { className: 'city-hub-meta' }, finding.scope, ' · ', finding.period),
          sourceLinks(finding.sources),
        ),
      )),
      (key === 'regulations' || key === 'demographics') && el(CompareTopic, { city, topic: key }),
    )),
  );
}

function section(section: typeof cityHubSections[number], ...body: ReactNode[]) {
  return el('section', { className: 'city-hub-section', 'aria-labelledby': section.id },
    el('h2', { id: section.id, tabIndex: -1 }, section.title),
    ...body,
  );
}

export function CityGuideLinks({ current }: { current?: string }) {
  return el('nav', { className: 'city-hub-tabs', 'aria-label': 'In this city guide' },
    cityGuideTabs.map(item => el('a', {
      key: item.id, href: '#' + item.id, 'aria-current': item.id === current ? 'location' : undefined,
    }, item.nav)),
  );
}

export function CityHubView({ page, liveMedia, reportOptions, navigation, onMarketClick }: {
  page: NonNullable<ReturnType<typeof cityHubGuide>>;
  liveMedia?: ReactNode;
  reportOptions?: ReactNode;
  navigation?: ReactNode;
  onMarketClick?: MouseEventHandler<HTMLDivElement>;
}) {
  return el('div', { className: 'city-hub-shell' },
    el('a', { className: 'city-hub-skip', href: '#' + cityHubMainId }, 'Skip to city guide'),
    el('header', { className: 'city-hub-header', id: cityGuideTop, tabIndex: -1 },
      el('div', { className: 'city-hub-header-inner' },
        el('a', { className: 'city-hub-brand', href: '/', 'aria-label': 'Flow home' }, 'Flow', el('span', { 'aria-hidden': true }, '.')),
        el('nav', { 'aria-label': 'Main navigation' },
          el('a', { href: '/#city-directory' }, el(Compass, { size: 17, 'aria-hidden': true }), 'Browse cities'),
          el('a', { href: '/#/saved' }, el(Bookmark, { size: 16, 'aria-hidden': true }), 'Saved work'),
        ),
      ),
    ),
    el('main', { id: cityHubMainId, tabIndex: -1 }, cityGuide(page, liveMedia, reportOptions, navigation, onMarketClick)),
  );
}

function cityGuide(page: NonNullable<ReturnType<typeof cityHubGuide>>, liveMedia?: ReactNode, reportOptions?: ReactNode, navigation?: ReactNode, onMarketClick?: MouseEventHandler<HTMLDivElement>) {
  const { guide, media, plan, download, investing, starter, related } = page;
  const { paths, names } = cityReportDownloads(guide.id);
  const [, priorities, launch, overview, industries, sources] = cityHubSections;
  return el('article', { className: 'city-hub' },
    el('section', { className: 'city-hub-hero', 'aria-labelledby': 'city-hub-title' },
      el('div', { className: 'city-hub-photo' },
        el('div', { className: 'city-hub-photo-frame' },
          liveMedia ?? el('div', { className: 'city-hub-art', 'aria-hidden': true }, el(CityHubPoster, { media })),
        ),
      ),
      el('div', { className: 'city-hub-hero-content' },
        el('h1', { id: 'city-hub-title', 'aria-label': guide.heading },
          el('small', null, guide.heading.slice(guide.name.length).trim()), ' ',
          el('span', null, guide.name),
        ),
        el('p', null, guide.description),
        el(CityLocalTime, { cityId: guide.id }),
        el('div', { className: 'city-hub-hero-actions' },
          el('a', { className: 'city-hub-button city-hub-primary', href: '#' + cityHubSections[0].id },
            'View research', el(ArrowDown, { size: 16, 'aria-hidden': true })),
          el('a', { className: 'city-hub-button city-hub-secondary', href: plan.url, 'aria-label': '90-day plan for ' + guide.name, title: plan.title },
            '90-day plan', el(ArrowRight, { size: 16, 'aria-hidden': true })),
        ),
        el('div', { className: 'city-report-tools' },
          el('a', { className: 'city-hub-hero-link', href: paths.pdf, download: names.pdf },
            el(Download, { size: 15, 'aria-hidden': true }), 'Download PDF'),
          reportOptions ?? el('a', { className: 'city-hub-hero-link', href: paths.xlsx, download: names.xlsx },
            el(Download, { size: 15, 'aria-hidden': true }), 'Download Excel'),
        ),
        investing && el('nav', { className: 'city-hub-investing', 'aria-label': 'Halal investing' },
          el('strong', null, 'Halal investing'),
          el('a', { href: '/nyc/investing', 'aria-label': 'Open the halal investing research guide' }, 'Research'),
          el('a', { href: investing.url, 'aria-label': investing.title }, 'Launch plan'),
        ),
      ),
    ),
    navigation ?? el(CityGuideLinks),
    el('div', { className: 'city-hub-body' },
      el(MarketBriefing, { city: guide.id, children: el(MarketTopics, { city: guide.id, market: page.market, onClick: onMarketClick }) }),
      el(CityAtlas, { cityId: guide.id, cityName: guide.name, demand: page.market.demand[0].title }),
      section(priorities, el('div', { className: 'city-hub-disclosures', onClick: onMarketClick },
        guide.research && el('div', { className: 'city-hub-evidence' },
          el('h3', null, guide.research.pilot.title),
          el('p', null, guide.research.pilot.action),
          el('p', { className: 'city-hub-note' }, guide.research.pilot.measure),
        ),
        guide.research && el('details', { className: 'city-hub-detail' },
          el('summary', null, el('strong', null, 'Questions for your first pilot')),
          el('ul', { className: 'city-hub-detail-content' }, guide.research.questions.map(question => el('li', { key: question }, question))),
        ),
        guide.priorities.map(priority => el('details', { key: priority.id, className: 'city-hub-detail', 'data-business': priority.id },
          el('summary', null,
            el('span', { className: 'city-business-sector' }, businessLabel(priority.id)),
            el('strong', null, priority.title),
            el('span', { className: 'city-business-scope' }, priority.scope),
            el(ChevronDown, { size: 19, 'aria-hidden': true }),
          ),
          el('div', { className: 'city-hub-detail-content city-business-body', id: businessAnchor(priority.id) },
            el('div', { className: 'city-business-start' },
              el('p', { className: 'city-hub-pilot' },
                el('strong', null, 'First test'), priority.test,
                priority.id === 'finance' && el('a', { className: 'city-business-test', href: screeningPilotPath() },
                  'Open the one-question test', el(ArrowRight, { size: 17, 'aria-hidden': true })),
              ),
              el(BusinessDownloads, { city: guide.id, item: priority }),
            ),
            el(BusinessReadings, { item: priority }),
            sourceLinks(priority.links ?? []),
          ),
        )),
      )),
      section(launch,
        el('ol', { className: 'city-hub-phases' },
          guide.phases.map(phase => el('li', { key: phase.day },
            el('p', { className: 'city-hub-kicker' }, 'By day ' + phase.day),
            el('h3', null, phase.title),
            el('p', null, phase.action),
            el('p', { className: 'city-hub-note' }, phase.outcome),
            el('a', { href: cityHubPlanPath(guide.id, phase.day) }, `Open day ${phase.day} checklist`),
          )),
        ),
        starter && el('a', { className: 'city-hub-inline-link', href: starter.path, download: starter.filename }, starter.label),
        el(CitySectionExport, { section: 'plan', label: 'Export 90-day plan' }),
        el('a', { className: 'city-hub-workbook', href: marketWorkbookOffer.path + '?city=' + guide.id + '#plans' },
          el(BookOpen, { size: 18, 'aria-hidden': true }),
          el('span', null, 'Preview the ' + marketWorkbookOffer.name),
          el('small', null, marketWorkbookOffer.priceLabel + ' once per city pair'),
        ),
      ),
      section(overview,
        el('p', null, guide.boundary),
        el('div', { className: 'city-hub-grid' },
          guide.overview.map(evidence => el(Evidence, { key: evidence.title, evidence })),
        ),
      ),
      section(industries,
        el('p', null, guide.industries.scope),
        el('details', { className: 'city-hub-detail' },
          el('summary', null, el('strong', null, guide.industries.heading), el('span', null, guide.industries.classification)),
          el('div', { className: 'city-hub-detail-content' },
            el('ul', { className: 'city-hub-categories' },
              guide.industries.categories.map(category => el('li', { key: category.code ?? category.name },
                category.url ? el('a', { href: category.url }, category.name) : category.name,
                category.code && el('small', null, category.code),
              )),
            ),
            guide.industries.directory && el('a', { className: 'city-hub-inline-link', href: guide.industries.directory.url }, guide.industries.directory.title),
          ),
        ),
      ),
      section(sources, el('ul', { className: 'city-hub-reference-list' },
        cityHubSources(guide).map(source => el('li', { key: source.url },
          el('a', { href: source.url }, source.title), el('small', null, source.publisher),
        )),
      )),
      el('nav', { className: 'city-hub-related', 'aria-label': 'More from Flow' },
        related.map(link => el('a', { key: link.url, href: link.url }, link.title)),
        el('span', { className: 'city-report-text' },
          el('a', { href: paths.xlsx, download: names.xlsx }, 'Download full city workbook (.xlsx)'),
          ' · ', el('a', { href: download.url, download: download.filename }, download.title), ' (.txt)'),
      ),
    ),
  );
}
