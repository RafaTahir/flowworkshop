import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Bookmark, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Download, Focus, Globe2, List, Moon, Navigation, RotateCcw, Sun, X } from 'lucide-react';
import { EarthCard, EarthDestinations, LandmarkViews, ZoomKey } from './EarthTools';
import { hasOrbit, passage, shibuya, tower, viewCredit, viewLabel, viewName, viewSource, type Site } from '../features/street/splatSites';
import type { SplatReadout } from '../features/street/earthLens';
import { closestCity, destinationCity, destinationLabel, isDestination, localScene, minRange, type Destination, type EarthView } from '../lib/earthView';
import { RegionDownloads } from './RegionDownloads';
import { GlobeSectors, CityTiles, NewYorkFinanceLinks } from './GlobeSectors';
import { financeShortcuts } from '../lib/globeFinance';
import { businessLabel, cityBusinesses, type Business } from '../features/cities/businessCatalog';
import { spokenSector, spokenSectorFile, type SectorRequest } from '../features/cities/spokenSector';
import './regionDownloads.css';
import { useGuideShortlist } from '../hooks/useGuideShortlist';
import { globeComparisonPath } from '../features/commerce/comparisonLinks';
import { releasedCities, cityHubPath, isReleasedCity } from '../data/cityReleases';
import { readGlobeLanding, spokenFlight, type GlobeOpener } from '../lib/globeLandingState';
import { spokenDestination } from '../features/commerce/spokenDestination';
import { businessDestination } from '../features/commerce/relatedMarkets';
import { spokenRegionReport } from '../lib/spokenRegionReport';
import type { GlobeHandle } from './GlobeScene';
import type { EarthLayer } from '../lib/globeProjection';
import FlowEarth from './FlowEarth';
import ErrorBoundary from './ErrorBoundary';
import '../features/voice/answers.css';
import './GlobeLanding.css';
import './FlowEarth.css';

const earthEnabled = import.meta.env.VITE_FLOW_EARTH !== 'false';
const GlobeScene = lazy(() => import('./GlobeScene'));
const SectorDownloads = lazy(() => import('./SectorDownloads'));
const SpeakAnswer = lazy(() => import('../features/voice/SpeakAnswer'));
const cityIds = releasedCities.map(city => city.id);
const regions = [...new Set(releasedCities.map(city => city.region))];
const idle = () => {};

function suggestCity(answer: string, saved: readonly string[], sector?: Business) {
  const flight = spokenFlight(answer, releasedCities);
  if (flight && isDestination(flight)) return 'Zoom into ' + (releasedCities.find(city => city.id === flight)?.name ?? destinationLabel(flight));
  const destination = spokenDestination(answer);
  if (sector && destination && destination.href === cityHubPath(destination.city) && cityBusinesses(destination.city).includes(sector)) {
    return businessLabel(sector) + ' in ' + destination.label;
  }
  return destination?.label ?? spokenRegionReport(answer)?.label ?? businessDestination(answer)?.label
    ?? spokenSectorFile(answer, saved)?.label ?? spokenSector(answer)?.label ?? null;
}

function QuickCityVoice({ choose, saved }: { choose: (text: string) => void; saved: readonly string[] }) {
  const [active, setActive] = useState(false);
  return <div className="gl-quick-voice" data-active={active}>
    <SpeakAnswer localOnly cancelOnEscape label="Say a city" maxLength={450} suggestAnswer={answer => suggestCity(answer, saved)}
      listeningHint="Try “London”, “Zoom into New York” or “Retail PDF for London and Paris”."
      onActivityChange={setActive} onAnswer={choose}/>
  </div>;
}

function GraphicsUnavailable({ onFailure }: { onFailure: () => void }) {
  useEffect(onFailure, [onFailure]);
  return null;
}

export default function GlobeLanding({ directoryOpen = false }: { directoryOpen?: boolean }) {
  const [saved] = useState(() => readGlobeLanding(window.history.state?.flowGlobe, cityIds, regions));
  const { ids: shortlist } = useGuideShortlist();
  const [directory, setDirectory] = useState(directoryOpen || saved.directory);
  const [downloads, setDownloads] = useState<boolean | string>(false);
  const [sector, setSector] = useState(saved.sector);
  const [sectorRequest, setSectorRequest] = useState<SectorRequest>();
  const reviewed = useCallback(() => setSectorRequest(undefined), []);
  const [choosing, setChoosing] = useState(false);
  const sectorToggle = useRef<HTMLButtonElement>(null);
  const reportToggle = useRef<HTMLButtonElement>(null);
  const [layer, setLayer] = useState(saved.layer);
  const [region, setRegion] = useState(saved.region ?? 'World');
  const [ready, setReady] = useState(false);
  const [earth, setEarth] = useState(earthEnabled);
  const [detailError, setDetailError] = useState(false);
  const [splat, setSplat] = useState<SplatReadout>();
  const [selection, setSelection] = useState<Destination | undefined>(() => {
    if (saved.opener?.source === 'earth' && isDestination(saved.opener.city)) return saved.destination ?? saved.opener.city;
  });
  const [places, setPlaces] = useState<'cities' | 'boroughs'>();
  const [viewsCity, setViewsCity] = useState<string>();
  const [compactName, setCompactName] = useState('');
  const [inNewYork, setInNewYork] = useState(false);
  const [nearby, setNearby] = useState<string>();
  const [depth, setDepth] = useState('world');
  const [flat, setFlat] = useState(false);
  const card = earth && !directory && selection && releasedCities.find(city => city.id === destinationCity(selection));
  function showPlaces(group: 'cities' | 'boroughs') {
    controls.current?.stop?.();
    setPlaces(group);
  }
  function showViews(city: string, opener: HTMLButtonElement) {
    controls.current?.stop?.();
    opener.focus({ preventScroll: true });
    setViewsCity(city);
  }
  function visitView(site: Site) {
    if (!isDestination(site.city) || !controls.current?.exploreLandmark) return;
    setSelection(site.city);
    setCompactName('');
    controls.current.exploreLandmark(site);
    main.current?.querySelector<HTMLElement>('#gl-world')?.focus({ preventScroll: true });
  }
  function cameraChanged(view: EarthView, manual: boolean) {
    const level = view.range < 14000 ? 'street' : view.range < 7500000 ? 'region' : 'world';
    if (level !== depth) setDepth(level);
    if (view.flat !== flat) setFlat(view.flat);
    if (view.range > 900000) {
      if (manual && selection) setSelection(undefined);
      if (inNewYork) setInNewYork(false);
      if (nearby) setNearby(undefined);
      return;
    }
    const { scene, distance } = localScene(view);
    const nyc = scene.id === 'new-york' && distance < 15000 && view.range < 140000;
    if (nyc !== inNewYork) setInNewYork(nyc);
    const atLimit = distance > 2000 && view.range < 495000 && view.range < minRange(view) * 1.03;
    const next = atLimit ? closestCity(view).id : undefined;
    if (next !== nearby) setNearby(next);
    if (manual && selection && (scene.id !== destinationCity(selection) || distance > 30000)) setSelection(undefined);
  }
  const fallback = useCallback(() => {
    setSplat(undefined);
    setViewsCity(undefined);
    setReady(false); setEarth(false); setSelection(undefined); setDepth('world');
  }, []);
  const [imageError, setImageError] = useState<EarthLayer | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const [feedback, setFeedback] = useState('');
  const controls = useRef<GlobeHandle | null>(null);
  const dragStart = useRef<{ id: number; x: number; y: number }>();
  const main = useRef<HTMLElement>(null);
  const details = useRef<HTMLDetailsElement>(null);
  const restore = useRef(saved.opener);
  const onReady = useCallback(() => setReady(true), []);
  const onUnavailable = useCallback(() => { setUnavailable(true); setDirectory(true); }, []);
  const navigation = useMemo(() => ({
    cities: releasedCities, href: cityHubPath, initialView: saved.view, onReady, onUnavailable, onImageError: setImageError,
  }), [saved.view, onReady, onUnavailable]);

  useEffect(() => {
    if (directoryOpen) {
      setDirectory(true);
      if (!restore.current) details.current?.querySelector('summary')?.focus();
    }
  }, [directoryOpen]);

  useEffect(() => {
    if (!directory || downloads || choosing) return;
    const list = details.current?.querySelector('nav');
    if (!list || list.contains(document.activeElement) || restore.current?.source === 'directory') return;
    const group = list.querySelector<HTMLElement>(`[data-region="${region}"]`);
    list.scrollTop = group?.offsetTop ?? 0;
  }, [directory, region, downloads, sector, choosing]);

  useEffect(() => {
    if (!directory || typeof downloads !== 'string') return;
    const file = details.current?.querySelector<HTMLAnchorElement>('.gl-report-row a[data-selected="true"]');
    file?.focus({ preventScroll: true });
    file?.scrollIntoView({ block: 'center' });
  }, [directory, downloads]);

  useEffect(() => {
    const opener = restore.current;
    if (!opener || ((opener.source === 'marker' || opener.source === 'earth') && !ready && !unavailable)) return;
    const area = main.current;
    if (!area) return;
    const focusOrigin = (directoryFallback = false) => {
      if (document.activeElement !== document.body) return true;
      if ((opener.source === 'voice' || (opener.source === 'business' && !saved.directory)) && !unavailable) {
        const mic = area.querySelector<HTMLButtonElement>('.gl-quick-voice button');
        if (mic) { mic.focus({ preventScroll: true }); return true; }
        if (!directoryFallback) return false;
      }
      if (opener.source === 'business') {
        const link = details.current?.querySelector<HTMLAnchorElement>('.gl-by-business');
        if (link) { link.focus(); return true; }
        return false;
      }
      const marker = area.querySelector<HTMLElement>(`a.globe-pin[data-city="${opener.city}"]`);
      if (opener.source === 'earth') {
        const link = area.querySelector<HTMLAnchorElement>('.earth-card a');
        if (link) { link.focus({ preventScroll: true }); return true; }
      }
      if (opener.source === 'marker' && !unavailable && marker?.getClientRects().length && !marker.hasAttribute('data-outside')) {
        marker.focus({ preventScroll: true });
        return true;
      }
      if (opener.source === 'directory' || unavailable || directoryFallback) {
        if (!details.current) return false;
        details.current.open = true;
        const link = details.current.querySelector<HTMLElement>(opener.shortcut
          ? `a[data-shortcut="${opener.shortcut}"]` : `a[data-city="${opener.city}"]`);
        if (!link) return false;
        link.focus();
        return true;
      }
      return false;
    };
    let frame = 0, attempts = 0;
    const restoreFocus = () => {
      if (focusOrigin()) { restore.current = undefined; return; }
      if (++attempts < 50) frame = window.requestAnimationFrame(restoreFocus);
      else {
        restore.current = undefined;
        if (!focusOrigin(true)) details.current?.querySelector('summary')?.focus({ preventScroll: true });
      }
    };
    frame = window.requestAnimationFrame(restoreFocus);
    return () => cancelAnimationFrame(frame);
  }, [ready, unavailable, saved.directory]);

  function remember(opener: GlobeOpener) {
    try {
      history.replaceState({ ...history.state, flowGlobe: {
        view: controls.current?.getView() ?? saved.view, layer, region,
        earth: controls.current?.getEarthView?.(), destination: selection,
        directory: details.current?.open === true, sector, opener,
      } }, '');
    } catch { /* Native navigation still works when history cannot be written. */ }
  }
  function fly(id: string) {
    if (!isDestination(id) || !controls.current?.flyTo) return;
    setPlaces(undefined);
    closeDirectory();
    setRegion('World');
    setSelection(id);
    setCompactName('');
    controls.current.flyTo(id);
    main.current?.querySelector<HTMLElement>('#gl-world')?.focus({ preventScroll: true });
  }
  function openSpoken(text: string) {
    setChoosing(false);
    const flight = spokenFlight(text, releasedCities);
    if (flight && isDestination(flight)) {
      if (controls.current?.getEarthView) fly(flight);
      else window.location.assign(cityHubPath(destinationCity(flight)));
      return;
    }
    const destination = spokenDestination(text);
    if (destination) {
      const shortcut = sector === 'finance' ? financeShortcuts.find(item => item.href === destination.href)?.key : undefined;
      remember({ city: destination.city, source: details.current?.open ? 'directory' : 'voice', shortcut });
      window.location.assign(destination.href);
    } else {
      const business = businessDestination(text);
      if (business) {
        remember({ source: 'business' });
        window.location.assign(business.href);
        return;
      }
      const report = spokenRegionReport(text);
      if (report) {
        setFeedback('');
        revealDirectory();
        setDownloads(report.href);
        return;
      }
      const file = spokenSectorFile(text, shortlist);
      const filter = file ?? spokenSector(text);
      if (filter) {
        setFeedback('');
        setDownloads(false);
        setSector(filter.business);
        setSectorRequest(file ?? undefined);
        revealDirectory();
        if (!file) requestAnimationFrame(() => sectorToggle.current?.focus());
        return;
      }
      if (!directory) revealDirectory();
      setFeedback('Choose a city below or say one city name again.');
      requestAnimationFrame(() => details.current?.querySelector<HTMLElement>('nav a')?.focus());
    }
  }
  function revealDirectory() {
    setDirectory(true);
    if (details.current) { details.current.open = true; details.current.querySelector('summary')?.focus(); }
  }
  function showRegion(name: string) {
    setSelection(undefined);
    if (name === 'World') controls.current?.reset();
    else controls.current?.showRegion(name);
    setRegion(name);
  }
  function rotate(direction: number) {
    // Release the marker filter without resetting the current camera or zoom.
    setRegion('World');
    controls.current?.rotate(direction);
  }
  const landmark = splat?.state === 'ready' ? splat.site : undefined;
  const horizontal = !landmark ? 'Rotate' : hasOrbit(landmark) ? 'Orbit' : landmark === passage ? 'Look' : 'Pan';
  const left = landmark ? horizontal + ' left' : 'Rotate west';
  const right = landmark ? horizontal + ' right' : 'Rotate east';
  const up = landmark === shibuya ? 'Raise camera' : landmark === tower ? 'Move up tower' : horizontal + ' up';
  const down = landmark === shibuya ? 'Lower camera' : landmark === tower ? 'Move down tower' : horizontal + ' down';

  function landmarkKey(event: React.KeyboardEvent<HTMLElement>) {
    if (!landmark || event.ctrlKey || event.altKey || event.metaKey) return false;
    const key = event.key;
    const action = key === 'ArrowLeft' ? 'left' : key === 'ArrowRight' ? 'right' :
      key === 'ArrowUp' ? 'up' : key === 'ArrowDown' ? 'down' : key === 'Home' ? 'reset' : undefined;
    if (action) controls.current?.adjustLandmark?.(action);
    else if (key === '+' || key === '=' || key === '-') controls.current?.zoom(key === '-' ? -1 : 1);
    else return false;
    event.preventDefault();
    return true;
  }
  function returnToGlobe() {
    controls.current?.exitDetail?.();
    main.current?.querySelector<HTMLElement>('#gl-world')?.focus({ preventScroll: true });
  }
  function endDrag() {
    dragStart.current = undefined;
  }
  function closeDirectory() {
    setDirectory(false);
    if (details.current) details.current.open = false;
  }
  function chooseSector(next?: Business) {
    setSectorRequest(undefined);
    setSector(next);
    setFeedback('');
    setChoosing(false);
    requestAnimationFrame(() => {
      sectorToggle.current?.closest('.gl-city-list')?.scrollTo(0, 0);
      sectorToggle.current?.focus({ preventScroll: true });
    });
  }
  function backToCities() {
    setDownloads(false);
    requestAnimationFrame(() => {
      const toggle = reportToggle.current;
      if (!toggle || !details.current?.open) return;
      toggle.closest('.gl-city-list')?.scrollTo(0, 0);
      toggle.focus({ preventScroll: true });
      toggle.scrollIntoView({ block: 'nearest' });
    });
  }
  function chooseRegion(name: string) {
    showRegion(name);
    closeDirectory();
    const globe = main.current?.querySelector<HTMLElement>('#gl-world');
    globe?.focus({ preventScroll: true });
    globe?.scrollIntoView({ block: 'nearest' });
  }

  return <main className="globe-landing" data-earth={earth ? depth : undefined} data-detail={splat?.state} ref={main}
    onKeyDown={event => {
      if (event.key !== 'Escape' || event.defaultPrevented || event.repeat || event.nativeEvent.isComposing ||
          !splat || directory || places || viewsCity) return;
      // The voice panel handles Escape on document, after this handler.
      if (event.currentTarget.querySelector('.gl-quick-voice[data-active="true"]')) return;
      event.preventDefault();
      returnToGlobe();
    }} onClickCapture={event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[data-city]') : null;
    const city = link?.dataset.city;
    if (city && link?.classList.contains('globe-pin') && controls.current?.getEarthView) {
      event.preventDefault();
      if (!event.detail || !controls.current.wasDragged?.()) fly(city);
      return;
    }
    if (link && city && isReleasedCity(city)) remember({
      city, source: link.closest('.earth-card, .splat-info') ? 'earth' : link.classList.contains('globe-pin') ? 'marker' : 'directory',
      shortcut: financeShortcuts.find(item => item.key === link.dataset.shortcut)?.key,
    });
  }}>
    <a className="gl-skip" href="#gl-cities" onClick={event => { event.preventDefault(); revealDirectory(); }}>Browse cities without the globe</a>
    <header className="gl-header">
      <a className="gl-brand" href="/" aria-label="Flow home">flow<span aria-hidden="true">.</span></a>
      <nav aria-label="Compare and plan">
        {!!shortlist.length && <a className="gl-saved" href="/#/saved"
          aria-label={'Saved cities (' + shortlist.length + ')'} title="Saved cities">
          <Bookmark size={16} fill="currentColor" aria-hidden="true"/><span>Saved</span>{shortlist.length}
        </a>}
        <a href={globeComparisonPath(shortlist)}>Compare cities</a>
        <a className="gl-pricing" href="/pricing#plans">Pricing</a>
      </nav>
    </header>
    <div className="gl-intro"><h1>Choose a city</h1><p>Explore local market research and 90-day launch plans. {earth ? 'Scroll or pinch to street level.' : 'Zoom in for more city names.'}</p>
      {earth && !card && <div className="earth-shortcuts">
        <button type="button" className="earth-launch" aria-haspopup="dialog" aria-label="Choose a 3D destination"
          disabled={!ready} onClick={() => showPlaces('cities')}>24 cities in 3D<ChevronDown size={16} aria-hidden="true"/></button>
        <button type="button" className="earth-all" disabled={!ready} onClick={() => fly('new-york')}
          title="Fly to New York" aria-label="Fly to New York"><Navigation size={12} aria-hidden="true"/>NYC</button>
      </div>}
    </div>
    {!unavailable && <div id="gl-world" className="gl-scene" tabIndex={0} role="group"
      aria-label={landmark ? viewName(landmark) + '. Use arrow keys to explore, plus and minus to zoom, Home to reset this view, Escape to return to the globe.' :
        'World globe. Use the left and right arrow keys to rotate, plus and minus to zoom, or browse cities.'}
      onPointerDownCapture={event => {
        // Both renderers rotate by dragging their canvas. A second touch starts a pinch.
        dragStart.current = region !== 'World' && event.target instanceof HTMLCanvasElement && event.isPrimary && event.button === 0
          ? { id: event.pointerId, x: event.clientX, y: event.clientY } : undefined;
      }}
      onPointerMoveCapture={event => {
        const start = dragStart.current;
        if (!start || event.pointerId !== start.id || Math.hypot(event.clientX - start.x, event.clientY - start.y) < 5) return;
        endDrag();
        setRegion('World');
      }}
      onPointerUpCapture={endDrag} onPointerCancelCapture={endDrag} onLostPointerCapture={endDrag}
      onKeyDown={event => {
        if (event.target !== event.currentTarget || event.ctrlKey || event.altKey || event.metaKey) return;
        if (landmarkKey(event)) return;
        const key = event.key;
        if (key === 'Escape') controls.current?.stop?.();
        if (key === 'Home') { event.preventDefault(); showRegion('World'); }
        if (key === 'ArrowUp' || key === 'ArrowDown') { event.preventDefault(); controls.current?.zoom(key === 'ArrowUp' ? 1 : -1); }
        if (key === 'ArrowLeft' || key === 'ArrowRight') { event.preventDefault(); rotate(key === 'ArrowRight' ? 1 : -1); }
        if (key === '+' || key === '=' || key === '-') { event.preventDefault(); controls.current?.zoom(key === '-' ? -1 : 1); }
      }}>
      {!ready && <div className="gl-loading" role="status" aria-label="Opening globe">
        <img src="/globe/world-poster.webp" alt="" width="512" height="512" />
      </div>}
      <ErrorBoundary key={String(earth)} fallback={<GraphicsUnavailable onFailure={earth ? fallback : onUnavailable}/>}>
        <Suspense fallback={null}>
          {earth ? <FlowEarth layer={layer} region={region} controlsRef={controls} navigation={navigation} initial={saved.earth}
            fallback={fallback} onMove={cameraChanged} onDetailError={setDetailError} onSplat={info => {
              setSplat(info);
              if (info?.state === 'ready') setCompactName(viewName(info.site));
            }}/> :
          <GlobeScene layer={layer} selected={null} region={region} spinning={false} onSelect={idle} onInteract={idle} onHover={idle}
            controlsRef={controls} navigation={navigation}/>}
        </Suspense>
      </ErrorBoundary>
    </div>}
    {card && selection && <EarthCard key={selection} city={card} destination={selection} change={() => showPlaces(card.id === 'new-york' ? 'boroughs' : 'cities')}
      compactName={compactName} explore={opener => showViews(card.id, opener)}
      closeUp={(view, name) => { setCompactName(name); controls.current?.closeUp?.(view); }}
      dismiss={() => { setSelection(undefined); main.current?.querySelector<HTMLElement>('#gl-world')?.focus(); }}/>}
    {earth && viewsCity && <LandmarkViews city={viewsCity}
      active={splat?.state === 'error' ? undefined : splat?.site}
      choose={visitView} dismiss={() => setViewsCity(undefined)}/>}
    {splat && !directory && <aside className="splat-info" aria-label="Landmark view">
      <div className="splat-summary">
        <button className="view-switch" type="button" aria-haspopup="dialog" aria-label={viewLabel(splat.site.city)}
          aria-describedby="current-view current-credit" onClick={event => showViews(splat.site.city, event.currentTarget)}>
          <strong id="current-view">{viewName(splat.site)}</strong><ChevronDown size={17} aria-hidden="true"/>
        </button>
        <span id="current-credit" role="status">{splat.state === 'loading' ? 'Loading 3D view…' : splat.state === 'error' ?
          'View unavailable · Zoom in to retry' : viewCredit(splat.site)}
          {splat.offset > 245 && splat.state !== 'error' ? ' · About ' + Math.round(splat.offset / 10) * 10 + ' m from map point' : ''}</span>
        {isReleasedCity(splat.site.city) && <a className="splat-guide" href={cityHubPath(splat.site.city)}
          data-city={splat.site.city}>Open market guide →</a>}
      </div>
      <a href={viewSource(splat.site)} target="_blank" rel="noreferrer" title={splat.site.author}
        aria-label={'Source for ' + viewName(splat.site) + ' by ' + splat.site.author + ' (opens in a new tab)'}>Source ↗</a>
      <button type="button" aria-label="Return to globe" aria-keyshortcuts="Escape" onClick={returnToGlobe}><X size={19}/></button>
    </aside>}
    {earth && depth !== 'world' && !card && !directory && !nearby &&
      <button type="button" className="earth-suggestion" aria-haspopup="dialog" onClick={() => showPlaces(inNewYork ? 'boroughs' : 'cities')}>
        <Navigation size={15} aria-hidden="true"/>{inNewYork ? 'Explore the boroughs' : 'Explore cities in 3D'}<ChevronDown size={15}/></button>}
    {earth && places && <EarthDestinations group={places} selected={selection} fly={fly} dismiss={() => setPlaces(undefined)}/>}
    {earth && nearby && !card && !directory && <button type="button" className="earth-suggestion" onClick={() => fly(nearby)}>
      Nearest guide · {releasedCities.find(city => city.id === nearby)?.name} ↗</button>}
    <div className="gl-dock">
      <div className="gl-chooser">
        <details ref={details} className="gl-directory" id="gl-cities" open={directory} onToggle={event => {
          setDirectory(event.currentTarget.open);
          if (!event.currentTarget.open) { setFeedback(''); setDownloads(false); setChoosing(false); setSector(undefined); setSectorRequest(undefined); }
        }} onKeyDown={event => {
          if (event.key !== 'Escape' || !directory || event.defaultPrevented || (event.target instanceof Element && event.target.closest('.flow-voice, dialog'))) return;
          event.preventDefault();
          if (downloads) { backToCities(); return; }
          if (choosing) { chooseSector(sector); return; }
          closeDirectory();
          details.current?.querySelector('summary')?.focus();
        }}>
          <summary><List size={18} aria-hidden="true"/>Browse cities<ChevronDown size={16} aria-hidden="true"/></summary>
          {directory && <div className="gl-city-list">
            {!downloads && <div className="gl-directory-heading">
              <button ref={sectorToggle} type="button" className="gl-sector-toggle" aria-expanded={choosing}
                onClick={() => { setChoosing(!choosing); setFeedback(''); }}>
                <span>{sector ? businessLabel(sector) : 'All sectors'}
                  <small>{sector === 'finance' ? 'New York City' :
                    (sector ? releasedCities.filter(city => cityBusinesses(city.id).includes(sector)).length : releasedCities.length) + ' city guides'}</small>
                </span>
                <ChevronDown size={16} aria-hidden="true"/>
              </button>
              <ErrorBoundary fallback={<p>Choose a city below.</p>}>
                <Suspense fallback={null}><SpeakAnswer localOnly label="Speak a city" maxLength={450}
                  suggestAnswer={answer => suggestCity(answer, shortlist, sector)}
                  listeningHint="Try “London”, “Retail costs in London” or “New York screening prices”." onAnswer={openSpoken}/></Suspense>
              </ErrorBoundary>
            </div>}
            {choosing ? <GlobeSectors selected={sector} choose={chooseSector}/> : <>
            {(!sector || downloads) && <div className="gl-file-actions">
            <button className="gl-report-toggle" ref={reportToggle} type="button" aria-expanded={Boolean(downloads)}
              onClick={event => {
                if (downloads) { backToCities(); return; }
                event.currentTarget.closest('.gl-city-list')?.scrollTo(0, 0);
                setDownloads(true);
              }}>
              {downloads ? <><ChevronLeft size={17} aria-hidden="true"/>Back to cities</> :
                <><Download size={16} aria-hidden="true"/>Download research<span aria-hidden="true">PDF · Excel · ZIP</span></>}
            </button>
            {!downloads && <a href="/pricing#by-business" className="gl-by-business" onClick={event => {
              if (!(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)) remember({ source: 'business' });
            }}>Find cities by business<ChevronRight size={15} aria-hidden="true"/></a>}
            </div>}
            {downloads ? <RegionDownloads selected={typeof downloads === 'string' ? downloads : undefined}/> : <>
            {feedback && <p role="status">{feedback}</p>}
            {unavailable && <p role="status">Choose a city to open its guide.</p>}
            <CityTiles key={sector ?? 'all'} sector={sector} shortlist={shortlist}/>
            {sector === 'finance' && <NewYorkFinanceLinks/>}
            {sector && <div className="gl-sector-actions">
              <button className="gl-sector-clear" type="button" onClick={() => chooseSector(undefined)}>
                <ChevronLeft size={16} aria-hidden="true"/>All city guides
              </button>
              <ErrorBoundary fallback={<span>Open a city to download.</span>}>
                <Suspense fallback={<span role="status">Loading downloads…</span>}>
                  <SectorDownloads key={sector} business={sector} shortlist={shortlist} request={sectorRequest} onReview={reviewed}/>
                </Suspense>
              </ErrorBoundary>
            </div>}
            {!sector && ready && !unavailable && <div className="gl-regions" role="group" aria-labelledby="gl-regions-heading">
              <span id="gl-regions-heading">Show on globe</span>
              {['World', ...regions].map(name => <button key={name} type="button" aria-pressed={region === name} aria-controls="gl-world"
                onClick={() => chooseRegion(name)}>{name}</button>)}
            </div>}
            </>}
            </>}
          </div>}
        </details>
        {!directory && <ErrorBoundary fallback={<></>}>
          <Suspense fallback={null}><QuickCityVoice choose={openSpoken} saved={shortlist}/></Suspense>
        </ErrorBoundary>}
      </div>
      {!unavailable && <div className="gl-tools" role="group" aria-label={landmark ? 'Landmark controls' : 'Globe controls'}
        onKeyDown={landmarkKey}>
        <button type="button" title={left} aria-label={left} disabled={!ready}
          onClick={() => landmark ? controls.current?.adjustLandmark?.('left') : rotate(-1)}><ChevronLeft/></button>
        <button type="button" title={right} aria-label={right} disabled={!ready}
          onClick={() => landmark ? controls.current?.adjustLandmark?.('right') : rotate(1)}><ChevronRight/></button>
        <ZoomKey direction={1} ready={ready} zoom={value => controls.current?.zoom(value)} holdZoom={controls.current?.holdZoom}/>
        <ZoomKey direction={-1} ready={ready} zoom={value => controls.current?.zoom(value)} holdZoom={controls.current?.holdZoom}/>
        {landmark ? <>
          <button type="button" title={up} aria-label={up} onClick={() => controls.current?.adjustLandmark?.('up')}><ChevronUp/></button>
          <button type="button" title={down} aria-label={down} onClick={() => controls.current?.adjustLandmark?.('down')}><ChevronDown/></button>
          <button type="button" title="Reset landmark view (Home)" aria-label="Reset landmark view" aria-keyshortcuts="Home"
            onClick={() => controls.current?.adjustLandmark?.('reset')}><Focus/></button>
        </> : <>
          {earth && depth === 'street' && <button type="button" aria-label={flat ? 'Show skyline' : 'Overhead view'}
            title={flat ? 'Show skyline' : 'Overhead view'} onClick={() => controls.current?.toggleTilt?.()}>{flat ? '3D' : '2D'}</button>}
          <button type="button" title="Reset globe" aria-label="Reset globe" disabled={!ready} onClick={() => showRegion('World')}><RotateCcw/></button>
          <button type="button" title="Night lights" aria-label="Night lights" aria-pressed={layer === 'night'} onClick={() => setLayer(layer === 'day' ? 'night' : 'day')}>{layer === 'day' ? <Moon/> : <Sun/>}</button>
        </>}
      </div>}
    </div>
    <footer className="gl-credit">
      {ready && imageError === layer && !unavailable && <button className="gl-retry-image" type="button" onClick={() => {
        controls.current?.retryImage?.();
        main.current?.querySelector<HTMLElement>('#gl-world')?.focus({ preventScroll: true });
      }}>Retry {layer === 'day' ? 'Earth imagery' : 'night lights'}</button>}
      {earth && detailError && <span role="status">Some buildings unavailable</span>}
      <a href={earth ? '/earth/credits.html' : '/globe/NASA-IMAGERY-CREDITS.txt'} target="_blank" rel="noreferrer"><Globe2 size={13} aria-hidden="true"/>{earth ? 'NASA · Copernicus' + (inNewYork ? ' · © City of New York' : '') : 'NASA Earth imagery'}</a>
      {earth && depth !== 'world' && !inNewYork && <a href="/earth/credits.html#overture" target="_blank" rel="noreferrer">© OpenStreetMap contributors · Overture</a>}
        {earth && depth === 'street' && !nearby && <a href="/earth/frontages/credits.html" target="_blank" rel="noreferrer">Building photos</a>}
    </footer>
  </main>;
}
