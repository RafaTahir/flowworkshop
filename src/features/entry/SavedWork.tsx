import { GLOBE_CITIES } from '../../data/globeCities';
import { entryHref, industryChoices, readSavedBriefs, type SavedBrief } from './selection';
import { Bookmark, NotebookPen } from 'lucide-react';

export default function SavedWork() {
  let saved: SavedBrief[] = [];
  let unavailable = false;
  try { saved = readSavedBriefs(); } catch { unavailable = true; }
  return <div className="fe-wrap fe-page"><a className="fe-back" href="#/">‹ Home</a>
    <h1>Saved work</h1><p className="fe-lede">Reopen a public plan saved on this device, or go to your existing notes.</p>
    <h2>Market-entry plans</h2>
    {unavailable ? <p role="status">The saved plan list could not be read. Your downloaded briefs remain available.</p> : !saved.length ? <p>Save a brief from its action plan to find it here. <a href="#/entry/new-york">Open the New York plan</a></p> : <div className="fe-choice-grid">{saved.map(item => {
      const city = GLOBE_CITIES.find(row => row.id === item.cityId);
      if (!city) return null;
      const industry = industryChoices(city).find(choice => choice.id === item.industry);
      return <a className="fe-choice" key={entryHref(city.id, item.industry)} href={entryHref(city.id, item.industry)}><Bookmark/><span><strong>{city.name}</strong><small>{industry?.label ?? item.industry}</small></span></a>;
    })}</div>}
    <h2>Existing workspaces</h2><div className="fe-choice-grid">{[
      ['Shortlisted cities & decisions', '#/plans'], ['Market plans & notes', '#/plan'], ['Evidence notebook', '#/plan/notebook'], ['Private client workspace', '#/client']
    ].map(([label, href]) => <a className="fe-choice" href={href} key={href}><NotebookPen/><strong>{label}</strong></a>)}</div>
  </div>;
}
