import { useState } from 'react';
import { Globe2, MapPin } from 'lucide-react';
import { GLOBE_CITIES, type GlobeCity } from '../../data/globeCities';
import SpeakAnswer from '../voice/SpeakAnswer';
import { cityChoices, entryHref, industryChoices, matchChoices, type Choice } from './selection';

export default function MarketPicker({ city }: { city?: GlobeCity }) {
  const [matches, setMatches] = useState<Choice[] | null>(null);
  const [heard, setHeard] = useState('');
  const [region, setRegion] = useState('');
  const choices = city ? industryChoices(city) : cityChoices;
  const href = (id: string) => city ? entryHref(city.id, id) : '#/markets/' + id;
  const onAnswer = (text: string) => {
    const result = matchChoices(text, choices);
    if (result.length === 1) window.location.hash = href(result[0].id);
    else { setMatches(result); setHeard(text); }
  };
  const displayed = matches?.length ? matches : choices.filter(choice => city || !region || GLOBE_CITIES.find(item => item.id === choice.id)?.region === region);
  return <div className="fe-wrap fe-page fe-picker">
    <a className="fe-back" href={city ? '#/markets' : '#/'}>{city ? '‹ All markets' : '‹ Home'}</a>
    <p className="fe-overline">{city ? city.name + ' / Step 2 of 2' : 'Custom plan / Step 1 of 2'}</p>
    <h1>{city ? 'Which industry?' : 'Which market?'}</h1>
    <p className="fe-lede">{city ? 'Choose a focus for your action plan, or open the whole market.' : 'Choose a city to get its evidence and a 90-day entry plan.'}</p>
    <SpeakAnswer onAnswer={onAnswer}/>
    {matches && <div className="fe-status" role="status">{matches.length ? 'Choose the match you meant' : 'No match'} for “{heard}”. <button onClick={() => { setMatches(null); setRegion(''); }}>Show all choices</button></div>}
    {!city && !matches?.length && <div className="fe-tabs" aria-label="Filter markets by region">{['', ...new Set(GLOBE_CITIES.map(item => item.region))].map(item => <button key={item} aria-pressed={region === item} onClick={() => setRegion(item)}>{item || 'All regions'}</button>)}</div>}
    <div className="fe-choice-grid">{displayed.map(option => <a className="fe-choice" key={option.id} href={href(option.id)}>
      {city ? <Globe2 aria-hidden="true"/> : <MapPin aria-hidden="true"/>}<span><strong>{option.label}</strong>{option.detail && <small>{option.detail}</small>}</span>
    </a>)}</div>
  </div>;
}
