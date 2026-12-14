import { lazy, Suspense, useState, useEffect } from 'react';
import { pageTitle } from './lib/pageTitle';
import { updateNycResearchHead } from './lib/nycResearchHead';
import { flowLocation, investingAtlasReturn, isPublicResearchPath } from './lib/publicResearchLocation';
import { beforeUnload } from './lib/workspaceRecovery';
import { readCityHubPath } from './data/cityReleases';
const GlobeHome = lazy(() => import('./components/GlobeHome'));
const GlobeLanding = lazy(() => import('./components/GlobeLanding'));
const CityHub = lazy(() => import('./features/cities/CityHub'));
const EntryExperience = lazy(() => import('./features/entry/EntryExperience'));
import { useMarketShortlist } from './hooks/useMarketShortlist';
import MarketShortlistRecovery from './components/MarketShortlistRecovery';
const ResearchWorkspace = lazy(() => import('./components/ResearchWorkspace'));
const Header = lazy(() => import('./components/Header'));
const EntryPlanner = lazy(() => import('./components/EntryPlanner'));
const MarketPlanHub = lazy(() => import('./components/MarketPlanHub'));
function WorkspaceLoading() { return <main style={{minHeight:'100vh',background:'#080f19',color:'#aac8c1',display:'grid',placeItems:'center',fontFamily:'system-ui'}} role="status">Opening your Flow workspace…</main>; }
type ResearchView = 'main' | 'live-data' | 'analytics' | 'reports' | 'report-generator' | 'dashboard' | 'playground' | 'scheduler' | 'data-sync' | 'enterprise-intelligence';

const researchViews = new Set<ResearchView>(['main', 'live-data', 'analytics', 'reports', 'report-generator', 'dashboard', 'playground', 'scheduler', 'data-sync', 'enterprise-intelligence']);

export default function App() {
  const [route, setRoute] = useState(() => flowLocation(new URL(window.location.href)).route);
  const shortlist = useMarketShortlist();
  const { selectedCountries, setSelectedCountries, shortlistSaved } = shortlist;
  const recovery = <MarketShortlistRecovery shortlist={shortlist} />;
  useEffect(() => {
    if (route === '#/plans') { window.location.replace('/pricing'); return; }
    document.title = pageTitle(route);
    updateNycResearchHead(route);
  }, [route]);
  useEffect(() => {
    let current = flowLocation(new URL(window.location.href));
    let currentMap = investingAtlasReturn(current.route, '', null, history.state?.flowAtlasReturn);
    function showAddress(address: string, returnMap = currentMap) {
      const saveMap = (history.state?.flowAtlasReturn ?? null) !== returnMap;
      if (location.pathname + location.search + location.hash !== address || saveMap) {
        const state = saveMap ? { ...history.state, flowAtlasReturn: returnMap } : history.state;
        history.replaceState(state, '', address);
      }
    }
    showAddress(current.address);
    function navigate() {
      const next = flowLocation(new URL(location.href));
      if (next.route && !next.route.startsWith('#/') && next.route !== '#city-directory') return;
      if (next.route !== current.route) {
        const navigation = new CustomEvent('flow:before-navigate', { cancelable: true, detail: next.route });
        if (!window.dispatchEvent(navigation)) {
          showAddress(current.route.startsWith('#/client?') ? '/#/client' : current.address);
          return;
        }
        const previousPath = current.route.split('?')[0];
        const nextPath = next.route.split('?')[0];
        const sameSectorPicker = [previousPath, nextPath].every(path => path.startsWith('#/nyc/industries'));
        if (previousPath !== nextPath && !sameSectorPicker) window.scrollTo(0, 0);
        setRoute(next.route);
      }
      currentMap = investingAtlasReturn(next.route, current.route, currentMap, history.state?.flowAtlasReturn);
      current = next;
      showAddress(next.address);
    }
    // Render public research links in place while preserving normal open-in-new-tab behavior.
    function openResearch(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href]') : null;
      if (!anchor || anchor.target || anchor.hasAttribute('download')) return;
      const target = new URL(anchor.href);
      if (target.origin !== location.origin) return;
      // Keep the map return link when crossing from the pilot to a section of the guide.
      if (target.hash && !target.hash.startsWith('#/') && target.pathname !== location.pathname &&
        isPublicResearchPath(target.pathname.replace(/\/$/, ''))) {
        event.preventDefault();
        history.pushState(null, '', flowLocation(target).address);
        navigate();
        return;
      }
      const cleanResearch = !target.hash && isPublicResearchPath(target.pathname.replace(/\/$/, ''));
      const leavingResearch = target.pathname === '/' && !target.search && target.hash.startsWith('#/') && isPublicResearchPath(location.pathname);
      if (!cleanResearch && !leavingResearch) return;
      event.preventDefault();
      const next = flowLocation(target);
      if (next.route !== current.route) location.hash = next.route;
    }
    document.addEventListener('click', openResearch);
    window.addEventListener('beforeunload', beforeUnload);
    window.addEventListener('hashchange', navigate);
    window.addEventListener('popstate', navigate);
    return () => {
      document.removeEventListener('click', openResearch);
      window.removeEventListener('beforeunload', beforeUnload);
      window.removeEventListener('hashchange', navigate);
      window.removeEventListener('popstate', navigate);
    };
  }, []);
  if (!route || route === '#/' || route === '#/globe' || route === '#city-directory') {
    return <>{recovery}<Suspense fallback={<WorkspaceLoading/>}><GlobeLanding directoryOpen={route === '#city-directory'}/></Suspense></>;
  }
  const cityHub = readCityHubPath(route.slice(1));
  if (cityHub) return <Suspense fallback={<WorkspaceLoading/>}><CityHub key={cityHub} cityId={cityHub}/></Suspense>;
  if (/^#\/(entry|markets|saved|nyc|client)(?:[/?]|$)/.test(route)) {
    return <Suspense fallback={<WorkspaceLoading/>}><EntryExperience route={route}/></Suspense>;
  }
  if (route === '#/plans') return <main><a href="/pricing">Open pricing and city comparison</a></main>;
  if (route === '#/decide' || route.startsWith('#/city/')) {
    return <>{recovery}<Suspense fallback={<WorkspaceLoading/>}><GlobeHome workspace={route === '#/decide' ? 'decide' : undefined} cityId={route.startsWith('#/city/') ? route.split('/')[2] : undefined} citySection={route.startsWith('#/city/') ? route.split('/')[3] : undefined} onAddMarket={id => setSelectedCountries(previous => previous.includes(id) ? previous : [...previous, id])} /></Suspense></>;
  }
  if (!route.startsWith('#/plan')) {
    const requested = route.split('/')[2] as ResearchView;
    const initialView = researchViews.has(requested) ? requested : 'main';
    const initialAction = requested === ('search' as string) || requested === ('compare' as string) ? requested as 'search' | 'compare' : undefined;
    return <>{recovery}<Suspense fallback={<WorkspaceLoading/>}><ResearchWorkspace route={route} selectedCountries={selectedCountries} setSelectedCountries={setSelectedCountries} shortlistSaved={shortlistSaved} initialView={initialView} initialAction={initialAction} /></Suspense></>;
  }
  const isNotebook = route === '#/plan/notebook';
  return <>{recovery}<Suspense fallback={<WorkspaceLoading/>}><div className={isNotebook ? 'min-h-screen flow-planner-shell' : 'flow-explore-shell'}>
    <Header
      onLogoClick={() => { window.location.hash = '/'; }}
      onLiveDataClick={() => { window.location.hash = '/research/live-data'; }}
      onAnalyticsClick={() => { window.location.hash = '/research/analytics'; }}
      onEnterpriseIntelligenceClick={() => { window.location.hash = '/research/enterprise-intelligence'; }}
    />
    {isNotebook ? <EntryPlanner /> : <MarketPlanHub selectedCountries={selectedCountries} />}
  </div></Suspense></>;
}
