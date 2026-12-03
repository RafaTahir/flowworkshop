import { useEffect, useId, useRef, useState } from 'react';
import { Globe2, MapPin } from 'lucide-react';
import { GLOBE_CITIES, type GlobeCity } from '../../data/globeCities';
import { NYC_SECTORS } from '../nyc/sectors';
import SpeakAnswer from '../voice/SpeakAnswer';
import { allIndustriesOption } from './planMetadata';
import { homeInvestingPlanLink, spokenBoroughInvestingPlan } from './boroughInvestingRoute';
import { cityChoices, entryHref, industryChoices, resolveNycIndustryChoice, resolveSpokenChoice, type Choice } from './selection';

const nycExamples = new Map<string, string>([
  [allIndustriesOption.id, 'Citywide starter checklist'],
  ...NYC_SECTORS.map(({ code, example }) => [code, example] as const),
]);

export default function MarketPicker({ city }: { city?: GlobeCity }) {
  const [response, setResponse] = useState<{ text: string; matches: Choice[] } | null>(null);
  const [region, setRegion] = useState('');
  const feedback = useRef<HTMLDivElement>(null);
  const choiceId = useId();
  const isNycPicker = city?.id === 'new-york';
  const choices = city ? industryChoices(city) : cityChoices;
  const href = (id: string) => city ? entryHref(city.id, id) : '#/markets/' + id;
  useEffect(() => { if (response) feedback.current?.focus(); }, [response]);
  const onAnswer = (text: string) => {
    const launchPlan = isNycPicker && spokenBoroughInvestingPlan(text);
    if (launchPlan) {
      window.location.hash = launchPlan;
      return;
    }
    const result = isNycPicker ? resolveNycIndustryChoice(text, choices) : resolveSpokenChoice(text, choices);
    if (result.certain) window.location.hash = href(result.choices[0].id);
    else { setRegion(''); setResponse({ text, matches: result.choices }); }
  };
  const suggested = Boolean(response?.matches.length);
  const displayed = response && suggested ? response.matches : choices.filter(choice => city || !region || GLOBE_CITIES.find(item => item.id === choice.id)?.region === region);
  const intro = isNycPicker
    ? 'Get a downloadable six-task, 90-day plan. Pick an industry for a local pilot example and sources.'
    : city ? 'Choose a focus for your action plan, or open the whole market.' : 'Choose a city to get its evidence and a 90-day entry plan.';
  return <div className="fe-wrap fe-page fe-picker">
    <a className="fe-back" href={city ? '#/markets' : '#/'}>{city ? '‹ All markets' : '‹ Home'}</a>
    <p className="fe-overline">{city ? city.name + ' / Step 2 of 2' : 'Custom plan / Step 1 of 2'}</p>
    <h1>{city ? 'Which industry?' : 'Which market?'}</h1>
    <p className="fe-lede">{intro}</p>
    {isNycPicker && <a className="fe-button" href={homeInvestingPlanLink.url}>{homeInvestingPlanLink.title}</a>}
    <SpeakAnswer onAnswer={onAnswer}/>
    {response && <div className="fe-status" role="status" tabIndex={-1} ref={feedback}>
      {suggested ? <>For “{response.text}”, {response.matches.length === 1 ? 'tap the suggested choice to continue' : 'tap the choice you meant'}. <button onClick={() => setResponse(null)}>Show all choices</button></> :
        <>No listed {city ? 'industry' : 'city'} matched “{response.text}”. Try speaking again or tap a choice below.</>}
    </div>}
    {!city && !suggested && <div className="fe-tabs" role="group" aria-label="Filter markets by region">{['', ...new Set(GLOBE_CITIES.map(item => item.region))].map(item => <button key={item} aria-pressed={region === item} onClick={() => { setRegion(item); setResponse(null); }}>{item || 'All regions'}</button>)}</div>}
    <div className={isNycPicker ? 'fe-choice-grid fe-industry-choices' : 'fe-choice-grid'}>{displayed.map(option => {
      const example = isNycPicker ? nycExamples.get(option.id) : undefined;
      const labelId = example ? choiceId + '-' + option.id + '-label' : undefined;
      const exampleId = example ? choiceId + '-' + option.id + '-example' : undefined;
      const detail = example ?? option.detail;
      return <a className="fe-choice" key={option.id} href={href(option.id)} aria-labelledby={labelId} aria-describedby={exampleId}>
        {city ? <Globe2 aria-hidden="true"/> : <MapPin aria-hidden="true"/>}
        <span><strong id={labelId}>{option.label}</strong>{detail && <small id={exampleId}>{detail}</small>}</span>
      </a>;
    })}</div>
  </div>;
}
