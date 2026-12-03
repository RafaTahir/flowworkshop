import { useEffect, useRef, useState } from 'react';
import { Globe2, MapPin } from 'lucide-react';
import { GLOBE_CITIES, type GlobeCity } from '../../data/globeCities';
import SpeakAnswer from '../voice/SpeakAnswer';
import { cityChoices, entryHref, industryChoices, resolveSpokenChoice, type Choice } from './selection';

export default function MarketPicker({ city }: { city?: GlobeCity }) {
  const [response, setResponse] = useState<{ text: string; matches: Choice[] } | null>(null);
  const [region, setRegion] = useState('');
  const feedback = useRef<HTMLDivElement>(null);
  const choices = city ? industryChoices(city) : cityChoices;
  const href = (id: string) => city ? entryHref(city.id, id) : '#/markets/' + id;
  useEffect(() => { if (response) feedback.current?.focus(); }, [response]);
  const onAnswer = (text: string) => {
    const result = resolveSpokenChoice(text, choices);
    if (result.certain) window.location.hash = href(result.choices[0].id);
    else { setRegion(''); setResponse({ text, matches: result.choices }); }
  };
  const suggested = Boolean(response?.matches.length);
  const displayed = response && suggested ? response.matches : choices.filter(choice => city || !region || GLOBE_CITIES.find(item => item.id === choice.id)?.region === region);
  return <div className="fe-wrap fe-page fe-picker">
    <a className="fe-back" href={city ? '#/markets' : '#/'}>{city ? '‹ All markets' : '‹ Home'}</a>
    <p className="fe-overline">{city ? city.name + ' / Step 2 of 2' : 'Custom plan / Step 1 of 2'}</p>
    <h1>{city ? 'Which industry?' : 'Which market?'}</h1>
    <p className="fe-lede">{city ? 'Choose a focus for your action plan, or open the whole market.' : 'Choose a city to get its evidence and a 90-day entry plan.'}</p>
    <SpeakAnswer onAnswer={onAnswer}/>
    {response && <div className="fe-status" role="status" tabIndex={-1} ref={feedback}>
      {suggested ? <>For “{response.text}”, {response.matches.length === 1 ? 'tap the suggested choice to continue' : 'tap the choice you meant'}. <button onClick={() => setResponse(null)}>Show all choices</button></> :
        <>No listed {city ? 'industry' : 'city'} matched “{response.text}”. Try speaking again or tap a choice below.</>}
    </div>}
    {!city && !suggested && <div className="fe-tabs" role="group" aria-label="Filter markets by region">{['', ...new Set(GLOBE_CITIES.map(item => item.region))].map(item => <button key={item} aria-pressed={region === item} onClick={() => { setRegion(item); setResponse(null); }}>{item || 'All regions'}</button>)}</div>}
    <div className="fe-choice-grid">{displayed.map(option => <a className="fe-choice" key={option.id} href={href(option.id)}>
      {city ? <Globe2 aria-hidden="true"/> : <MapPin aria-hidden="true"/>}<span><strong>{option.label}</strong>{option.detail && <small>{option.detail}</small>}</span>
    </a>)}</div>
  </div>;
}
