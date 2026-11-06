import { lazy, Suspense, useState, useEffect } from 'react';
import GlobeHome from './components/GlobeHome';
import { MARKETS } from './data/marketCatalog';
const ResearchWorkspace = lazy(() => import('./components/ResearchWorkspace'));
const Header = lazy(() => import('./components/Header'));
const EntryPlanner = lazy(() => import('./components/EntryPlanner'));
const MarketPlanHub = lazy(() => import('./components/MarketPlanHub'));
function WorkspaceLoading() { return <main style={{minHeight:'100vh',background:'#080f19',color:'#aac8c1',display:'grid',placeItems:'center',fontFamily:'system-ui'}} role="status">Opening your Flow workspace…</main>; }
type ResearchView = 'main' | 'live-data' | 'analytics' | 'reports' | 'report-generator' | 'dashboard' | 'playground' | 'scheduler' | 'data-sync' | 'enterprise-intelligence';

const SHORTLIST_KEY = 'flow-market-shortlist-v1';
function loadShortlist(): string[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(SHORTLIST_KEY) || 'null');
    if (stored && typeof stored === 'object' && 'version' in stored && stored.version === 1 && 'countries' in stored && Array.isArray(stored.countries)) {
      const supported = new Set(MARKETS.map(market => market.id));
      return [...new Set(stored.countries.filter((country): country is string => typeof country === 'string' && supported.has(country)))];
    }
  } catch { /* Browser storage is optional; the current selection remains usable. */ }
  return ['singapore', 'thailand'];
}

const researchViews = new Set<ResearchView>(['main', 'live-data', 'analytics', 'reports', 'report-generator', 'dashboard', 'playground', 'scheduler', 'data-sync', 'enterprise-intelligence']);

export default function App() {
  const [route, setRoute] = useState(() => window.location.hash);
  const [selectedCountries, setSelectedCountries] = useState<string[]>(loadShortlist);
  const [shortlistSaved, setShortlistSaved] = useState(false);
  useEffect(() => {
    try { localStorage.setItem(SHORTLIST_KEY, JSON.stringify({ version: 1, countries: selectedCountries })); setShortlistSaved(true); }
    catch { setShortlistSaved(false); }
  }, [selectedCountries]);
  useEffect(() => {
    const onHashChange = (event: HashChangeEvent) => {
      if (window.location.hash === '' || window.location.hash.startsWith('#/')) {
        const navigation = new CustomEvent('flow:before-navigate', { cancelable: true, detail: window.location.hash });
        if (!window.dispatchEvent(navigation)) {
          window.history.replaceState(null, '', event.oldURL);
          return;
        }
        setRoute(window.location.hash);
        window.scrollTo(0, 0);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);
  if (!route || route === '#/' || route === '#city-directory' || route === '#/decide' || route === '#/plans' || route.startsWith('#/city/')) {
    return <GlobeHome workspace={route === '#/decide' ? 'decide' : route === '#/plans' ? 'plans' : undefined} cityId={route.startsWith('#/city/') ? route.split('/')[2] : undefined} citySection={route.startsWith('#/city/') ? route.split('/')[3] : undefined} onAddMarket={id => setSelectedCountries(previous => previous.includes(id) ? previous : [...previous, id])} />;
  }
  if (!route.startsWith('#/plan')) {
    const requested = route.split('/')[2] as ResearchView;
    const initialView = researchViews.has(requested) ? requested : 'main';
    const initialAction = requested === ('search' as string) || requested === ('compare' as string) ? requested as 'search' | 'compare' : undefined;
    return <Suspense fallback={<WorkspaceLoading/>}><ResearchWorkspace route={route} selectedCountries={selectedCountries} setSelectedCountries={setSelectedCountries} shortlistSaved={shortlistSaved} initialView={initialView} initialAction={initialAction} /></Suspense>;
  }
  const isNotebook = route === '#/plan/notebook';
  return <Suspense fallback={<WorkspaceLoading/>}><div className={isNotebook ? 'min-h-screen flow-planner-shell' : 'flow-explore-shell'}>
    <Header
      onLogoClick={() => { window.location.hash = '/'; }}
      onLiveDataClick={() => { window.location.hash = '/research/live-data'; }}
      onAnalyticsClick={() => { window.location.hash = '/research/analytics'; }}
      onEnterpriseIntelligenceClick={() => { window.location.hash = '/research/enterprise-intelligence'; }}
    />
    {isNotebook ? <EntryPlanner /> : <MarketPlanHub selectedCountries={selectedCountries} />}
  </div></Suspense>;
}
