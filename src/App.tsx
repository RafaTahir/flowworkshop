import { lazy, Suspense, useState, useEffect } from 'react';
import EntryExperience from './features/entry/EntryExperience';
import { pageTitle } from './lib/pageTitle';
const GlobeHome = lazy(() => import('./components/GlobeHome'));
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
  const [route, setRoute] = useState(() => window.location.hash);
  const shortlist = useMarketShortlist();
  const { selectedCountries, setSelectedCountries, shortlistSaved } = shortlist;
  const recovery = <MarketShortlistRecovery shortlist={shortlist} />;
  useEffect(() => { document.title = pageTitle(route); }, [route]);
  useEffect(() => {
    const onHashChange = (event: HashChangeEvent) => {
      if (window.location.hash === '' || window.location.hash === '#city-directory' || window.location.hash.startsWith('#/')) {
        const navigation = new CustomEvent('flow:before-navigate', { cancelable: true, detail: window.location.hash });
        if (!window.dispatchEvent(navigation)) {
          window.history.replaceState(null, '', event.oldURL);
          return;
        }
        setRoute(window.location.hash);
        const previousPath = new URL(event.oldURL).hash.split('?')[0];
        const nextPath = window.location.hash.split('?')[0];
        const sameSectorPicker = [previousPath, nextPath].every(path => path.startsWith('#/nyc/industries'));
        if (previousPath !== nextPath && !sameSectorPicker) {
          window.scrollTo(0, 0);
        }
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);
  if (!route || route === '#/' || /^#\/(entry|markets|saved|nyc|client)(?:[/?]|$)/.test(route)) {
    return <EntryExperience route={route}/>;
  }
  if (route === '#city-directory' || route === '#/globe' || route === '#/decide' || route === '#/plans' || route.startsWith('#/city/')) {
    return <>{recovery}<Suspense fallback={<WorkspaceLoading/>}><GlobeHome workspace={route === '#/decide' ? 'decide' : route === '#/plans' ? 'plans' : undefined} cityId={route.startsWith('#/city/') ? route.split('/')[2] : undefined} citySection={route.startsWith('#/city/') ? route.split('/')[3] : undefined} onAddMarket={id => setSelectedCountries(previous => previous.includes(id) ? previous : [...previous, id])} /></Suspense></>;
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
