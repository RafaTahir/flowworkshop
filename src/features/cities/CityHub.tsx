import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { Bookmark, BookmarkCheck } from 'lucide-react';
import type { ReleasedCityId } from '../../data/cityReleases';
import { useGuideShortlist } from '../../hooks/useGuideShortlist';
import { CityExportContext, type OpenCityExport } from './CitySectionExport';
import CityFlyover from './CityFlyover';
import { cityHubGuide, cityHubMainId } from './cityHubPresentation';
import { cityGuideTabs, cityGuideTop } from './cityGuideSections';
import { mapSection } from './cityReportSections';
import CityGuideJumps from './CityGuideJumps';
import { CityHubView } from './CityHubView';
import { InteractivePrices } from './ScreeningOffers';
import ScreeningPricePicker from './ScreeningPricePicker';
import CityReportExport from './CityReportExport';
import './cityHub.css';
import './cityAtlas.css';
import './marketBriefing.css';
import './customerReach.css';
import './localMarkets/neighbourhoods.css';
import './localMarkets/field.css';
import './localMarkets/updates.css';
import './cityReportExport.css';
import { marketSignalSections } from './marketSignals/index';

const cityHubAnchors = new Set<string>([
  cityHubMainId, cityGuideTop, mapSection.id, ...[...cityGuideTabs, ...marketSignalSections].map(section => section.id),
]);

function revealSection(anchor: string, restoreSource: boolean) {
  let target = document.getElementById(anchor);
  const reading = target?.classList.contains('city-business-reading') ? target : null;
  if (reading) target = reading.closest('.city-business-body');
  if (target?.matches('.city-market-findings, .city-business-body')) {
    const topic = target.closest('details');
    if (!topic) return;
    topic.open = true;
    const saved = restoreSource && window.history.state?.cityGuideSource;
    const source = saved && target.querySelectorAll('a')[saved.index];
    const choice = reading?.previousElementSibling?.querySelector('input');
    if (choice) choice.checked = true;
    target = source && source.href === saved.href ? source : choice ?? topic.querySelector('summary');
  } else if (anchor === 'market-screening') {
    const specialty = target?.closest<HTMLDetailsElement>('.mb-specialty');
    if (!specialty) return;
    specialty.open = true;
  } else if (!cityHubAnchors.has(anchor)) return;
  target?.focus({ preventScroll: true });
  // Show both rows of options when an exact topic opens on a narrow phone.
  const start = target?.matches('.city-business-choice input') ? target.closest('fieldset') : target;
  start?.scrollIntoView({ block: 'start' });
}

function jumpToSection(id: string) {
  if (window.location.hash === '#' + id) revealSection(id, false);
  else window.location.hash = id;
}

function rememberMarketTopic(event: MouseEvent<HTMLDivElement>) {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
  const target = event.target;
  if (!(target instanceof Element)) return;
  const topic = target.closest<HTMLDetailsElement>('.city-market-topic, details[data-business]');
  const findings = topic?.querySelector('.city-market-findings, .city-business-body');
  if (!topic || !findings) return;
  const source = target.closest<HTMLAnchorElement>('a[href]');
  if (source?.hasAttribute('download')) return;
  const summary = target.closest('summary');
  if (!source && !summary) return;
  // The summary's default action toggles the disclosure after the click.
  // Replacing the fragment keeps Back available for the trip to the globe.
  const currentChoice = summary && !topic.open
    ? findings.querySelector<HTMLInputElement>('.city-business-choice input:checked') : null;
  const reopenedPanel = currentChoice && !currentChoice.defaultChecked ? currentChoice.getAttribute('aria-controls') : null;
  const hash = '#' + (source?.closest('.city-business-reading')?.id ?? reopenedPanel ?? findings.id);
  const closing = summary && topic.open;
  if (closing && window.location.hash !== hash && !window.location.hash.startsWith(hash + '-')) return;
  window.history.replaceState(
    {
      ...window.history.state,
      cityGuideSource: source ? { href: source.href, index: Array.from(findings.querySelectorAll('a')).indexOf(source) } : null,
    },
    '',
    closing ? (topic.dataset.business ? '#city-industry-priorities' : '#city-local-market') : hash,
  );
}

function SaveCity({ id, name }: { id: ReleasedCityId; name: string }) {
  const { ids, toggle, issue } = useGuideShortlist();
  const [attempted, setAttempted] = useState(false);
  const saved = ids.includes(id);
  const Icon = saved ? BookmarkCheck : Bookmark;
  return <div className="city-save">
    <button type="button" aria-label={'Save ' + name + ' to Saved work'} aria-pressed={saved}
      title={saved ? 'Remove from Saved work' : 'Save this city in this browser'}
      onClick={() => { setAttempted(true); toggle(id); }}>
      <Icon size={17} aria-hidden="true"/>{saved ? 'Saved' : 'Save city'}
    </button>
    <span role="status">{attempted && issue}</span>
  </div>;
}

export default function CityHub({ cityId }: { cityId: string }) {
  const openReport = useRef<OpenCityExport>(null);
  useEffect(() => {
    let frame = 0;
    function focusSection(event?: Event) {
      // Back from the walk dismisses it without revisiting a previous section.
      if (event?.type === 'popstate' && document.querySelector('dialog.passage[open]')) return;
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
    <InteractivePrices.Provider value={cityId === 'new-york' ? <ScreeningPricePicker/> : null}>
    <CityHubView page={page} liveMedia={<>
      <CityFlyover key={cityId} media={page.media} street={cityId === 'london'}/>
      <SaveCity key={'save-' + cityId} id={page.guide.id} name={page.guide.name}/>
    </>}
      navigation={<CityGuideJumps key={cityId} city={page.guide.id} cityName={page.guide.name} jump={jumpToSection}/>}
      reportOptions={<CityReportExport key={cityId} cityId={page.guide.id} cityName={page.guide.name}/>} onMarketClick={rememberMarketTopic}/>
    </InteractivePrices.Provider>
  </CityExportContext.Provider>;
}
