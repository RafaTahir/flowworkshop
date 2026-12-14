import { useEffect, useRef, type MouseEvent } from 'react';
import { CityExportContext, type OpenCityExport } from './CitySectionExport';
import CityFlyover from './CityFlyover';
import { cityHubGuide, cityHubMainId } from './cityHubPresentation';
import { cityGuideTabs, cityGuideTop } from './cityGuideSections';
import CityGuideJumps from './CityGuideJumps';
import { CityHubView } from './CityHubView';
import CityReportExport from './CityReportExport';
import './cityHub.css';
import './cityAtlas.css';
import './marketBriefing.css';
import './cityReportExport.css';
import { marketSignalSections } from './marketSignals/index';

const cityHubAnchors = new Set<string>([
  cityHubMainId, cityGuideTop, ...[...cityGuideTabs, ...marketSignalSections].map(section => section.id),
]);

function revealSection(anchor: string, restoreSource: boolean) {
  let target = document.getElementById(anchor);
  if (target?.classList.contains('city-market-findings')) {
    const topic = target.closest('details');
    if (!topic) return;
    topic.open = true;
    const saved = restoreSource && window.history.state?.cityGuideSource;
    const source = saved && target.querySelectorAll('a')[saved.index];
    target = source && source.href === saved.href ? source : topic.querySelector('summary');
  } else if (anchor === 'market-screening') {
    const specialty = target?.closest<HTMLDetailsElement>('.mb-specialty');
    if (!specialty) return;
    specialty.open = true;
  } else if (!cityHubAnchors.has(anchor)) return;
  target?.focus({ preventScroll: true });
  target?.scrollIntoView({ block: 'start' });
}

function jumpToSection(id: string) {
  if (window.location.hash === '#' + id) revealSection(id, false);
  else window.location.hash = id;
}

function rememberMarketTopic(event: MouseEvent<HTMLDivElement>) {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
  const target = event.target;
  if (!(target instanceof Element)) return;
  const topic = target.closest<HTMLDetailsElement>('.city-market-topic');
  const findings = topic?.querySelector('.city-market-findings');
  if (!topic || !findings) return;
  const source = target.closest<HTMLAnchorElement>('a[href]');
  const summary = target.closest('summary');
  if (!source && !summary) return;
  // The summary's default action toggles the disclosure after the click.
  // Replacing the fragment keeps Back available for the trip to the globe.
  const hash = '#' + findings.id;
  const closing = summary && topic.open;
  if (closing && window.location.hash !== hash) return;
  window.history.replaceState(
    {
      ...window.history.state,
      cityGuideSource: source ? { href: source.href, index: Array.from(findings.querySelectorAll('a')).indexOf(source) } : null,
    },
    '',
    closing ? '#city-local-market' : hash,
  );
}

export default function CityHub({ cityId }: { cityId: string }) {
  const openReport = useRef<OpenCityExport>(null);
  useEffect(() => {
    let frame = 0;
    function focusSection() {
      window.cancelAnimationFrame(frame);
      const anchor = window.location.hash.slice(1);
      frame = window.requestAnimationFrame(() => revealSection(anchor, true));
    }
    focusSection();
    window.addEventListener('hashchange', focusSection);
    window.addEventListener('popstate', focusSection);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('hashchange', focusSection);
      window.removeEventListener('popstate', focusSection);
    };
  }, [cityId]);
  const page = cityHubGuide(cityId);
  if (!page) return null;
  return <CityExportContext.Provider value={openReport}>
    <CityHubView page={page} liveMedia={<CityFlyover key={cityId} media={page.media}/>}
      navigation={<CityGuideJumps key={cityId} city={page.guide.id} cityName={page.guide.name} jump={jumpToSection}/>}
      reportOptions={<CityReportExport key={cityId} cityId={page.guide.id} cityName={page.guide.name}/>} onMarketClick={rememberMarketTopic}/>
  </CityExportContext.Provider>;
}
