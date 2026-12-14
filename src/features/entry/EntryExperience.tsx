import { lazy, Suspense } from 'react';
import { GLOBE_CITIES } from '../../data/globeCities';
import { isNYCSectorCode, readIndustryMeasure } from '../nyc/sectorNames';
import { readAtlasSelection } from '../nyc/boroughAtlasRoute';
import { readPilotBorough } from '../pilot/screeningPilotRoute';
import { paidPilotPath, readPaidPilotBorough } from '../pilot/paidPilotGuide';
import { boroughInvestingPlansPath } from './boroughInvestingRoute';
import { readPlanBorough } from './planBookmarks';
import { buyerBriefPath } from '../resources/procurement';
import Home from './Home';
import { PublicShell } from './PublicShell';

const ActionBrief = lazy(() => import('./ActionBrief'));
const MarketPicker = lazy(() => import('./MarketPicker'));
const SavedWork = lazy(() => import('./SavedWork'));
const NYCResearch = lazy(() => import('../nyc/NYCResearch'));
const InvestingResearch = lazy(() => import('./InvestingResearch'));
const BoroughInvestingChooser = lazy(() => import('./BoroughInvestingChooser'));
const ScreeningPilot = lazy(() => import('../pilot/ScreeningPilot'));
const PaidPilotPage = lazy(() => import('../pilot/PaidPilotPage'));
const ResearchLibrary = lazy(() => import('../resources/ResearchLibrary'));
const CityBuying = lazy(() => import('../resources/CityBuying'));
const IndustryComparison = lazy(() => import('../comparison/IndustryComparison'));
const ClientWorkspace = lazy(() => import('../client/ClientWorkspace'));

export default function EntryExperience({route}: {route:string}) {
  const [path, query = ''] = route.replace(/^#\/?/, '').split('?');
  const [section, id, detail] = path.split('/');
  const city = GLOBE_CITIES.find(item => item.id === id);
  const params = new URLSearchParams(query);
  const pilotBorough = readPilotBorough('/' + path);
  const paidBorough = readPaidPilotBorough('/' + path);
  let content;
  if (section === 'client') return <Suspense fallback={<main role="status">Opening private workspace…</main>}><ClientWorkspace/></Suspense>;
  if (section === 'saved') content = <SavedWork/>;
  else if (section === 'entry' && city) {
    const industry = params.get('industry') || 'all';
    const borough = readPlanBorough(city.id, industry, params.get('borough'));
    content = <ActionBrief key={path + query} city={city} industry={industry} borough={borough} day={params.get('day')}/>;
  }
  else if (section === 'markets' && (!id || city)) content = <MarketPicker key={path} city={city}/>;
  else if ('/' + path === boroughInvestingPlansPath) content = <BoroughInvestingChooser/>;
  else if (path === 'nyc/investing/pilot' || pilotBorough) content = <ScreeningPilot key={path} borough={pilotBorough}/>;
  else if ('/' + path === paidPilotPath || paidBorough) content = <PaidPilotPage key={path} borough={paidBorough}/>;
  else if (path === 'nyc/investing') content = <InvestingResearch selected={params.get('filter')} balanceParam={params.get('balance')} boroughParam={params.get('borough')}/>;
  else if ('/' + path === buyerBriefPath) content = <CityBuying standalone/>;
  else if (section === 'nyc' && id === 'sources') content = <ResearchLibrary selected={params.get('topic')}/>;
  else if (section === 'nyc' && id === 'compare') content = <IndustryComparison route={route}/>;
  else if (section === 'nyc' && ((id === 'industries' && (!detail || isNYCSectorCode(detail))) || id === 'muslim-markets')) {
    content = <div className="fe-wrap fe-research">
      <NYCResearch key={id} view={id === 'industries' ? 'sectors' : 'boroughs'} initialSector={detail}
        industryMeasure={readIndustryMeasure(params.get('measure'))} atlasSelection={id === 'muslim-markets' ? readAtlasSelection(params) : undefined}/>
    </div>;
  } else if (section === 'nyc' && !id) content = <Home/>;
  else content = <section className="fe-wrap fe-page"><h1>Plan unavailable</h1><p>Choose a market to open its current brief.</p><a className="fe-button fe-ink" href="#/markets">Choose a market</a></section>;
  const pageRoute = section === 'nyc' && id === 'industries' ? '#/nyc/industries' : route;
  return <PublicShell route={pageRoute}><Suspense fallback={<p role="status" className="fe-wrap fe-page">Opening your workspace…</p>}>{content}</Suspense></PublicShell>;
}
