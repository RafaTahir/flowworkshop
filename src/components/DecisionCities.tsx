import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Check, Plus, SlidersHorizontal, X } from 'lucide-react';
import { cityHubPath, isReleasedCity, releasedCities, type ReleasedCityId } from '../data/cityReleases';
import { spokenShortlist } from '../features/entry/shortlistSelection';
import SpeakAnswer from '../features/voice/SpeakAnswer';
import { decisionLimit } from '../lib/decisionCities';
import './DecisionCities.css';

const names = new Map(releasedCities.map(city => [city.id, city.name]));
const all = releasedCities.map(city => city.id);

type Props = {
  saved: string[];
  ids: ReleasedCityId[];
  onChoose: (ids: ReleasedCityId[]) => void;
};

function CityPicker({ ids, saved, onChoose, close }: Props & { close: () => void }) {
  const modal = useRef<HTMLDialogElement>(null);
  const [picked, setPicked] = useState(ids);
  const [notice, setNotice] = useState('');
  const [speaking, setSpeaking] = useState(false);
  const additions = picked.filter(id => !saved.includes(id)).length;
  const included = saved.filter(isReleasedCity);
  const others = all.filter(id => !saved.includes(id));

  useEffect(() => {
    const dialog = modal.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  function toggle(id: ReleasedCityId) {
    setNotice('');
    if (picked.includes(id)) setPicked(picked.filter(city => city !== id));
    else if (picked.length < decisionLimit) setPicked([...picked, id]);
    else setNotice('Tap a selected city to make room for ' + names.get(id) + '.');
  }

  function group(label: string, choices: ReleasedCityId[]) {
    if (!choices.length) return null;
    return <section aria-label={label}>
      <h3>{label}</h3>
      <div className="dc-options">{choices.map(id =>
        <button key={id} type="button" aria-pressed={picked.includes(id)} disabled={speaking} onClick={() => toggle(id)}>
          {picked.includes(id) ? <Check size={16} aria-hidden="true"/> : <Plus size={16} aria-hidden="true"/>}
          {names.get(id)}
        </button>)}
      </div>
    </section>;
  }

  return <dialog className="dc-dialog" aria-labelledby="dc-title" ref={modal} onClose={event => {
    if (!event.currentTarget.open) close();
  }}>
    <header>
      <h2 id="dc-title">Choose up to four cities</h2>
      <button type="button" aria-label="Cancel city selection" onClick={() => modal.current?.close()}><X size={20}/></button>
    </header>
    <div className="dc-scroll">
      <p>Tap a city again to leave it out of this comparison. It stays in Saved work.</p>
      <SpeakAnswer localOnly label="Say city names" maxLength={140} onActivityChange={setSpeaking} onAnswer={answer => {
        const next = spokenShortlist(answer, [...included, ...others]);
        if (!next?.length || next.length > decisionLimit) {
          setNotice('Selection unchanged. Say up to four city names separated by “and”.');
        } else {
          setPicked(next);
          setNotice(next.map(id => names.get(id)).join(' · '));
        }
      }}/>
      {group('Saved cities', included)}
      {group('Other cities', others)}
    </div>
    <footer>
      <div role="status">{notice || (additions ? 'This adds ' + additions + (additions === 1 ? ' city' : ' cities') + ' to Saved work.' : '')}</div>
      <div className="dc-confirm">
        <button type="button" disabled={speaking || !picked.length} onClick={() => { setPicked([]); setNotice(''); }}>Clear selection</button>
        <button type="button" className="dc-primary" disabled={speaking || !picked.length} onClick={() => {
          onChoose(picked);
          modal.current?.close();
        }}>{additions ? 'Save and compare' : 'Compare'} ({picked.length})</button>
      </div>
    </footer>
  </dialog>;
}

export default function DecisionCities(props: Props) {
  const [open, setOpen] = useState(false);
  const { ids, saved } = props;
  return <section className="decision-shortlist dc-summary" aria-label="City comparison">
    <header>
      <strong aria-live="polite">{ids.length} of {decisionLimit} cities</strong>
      <button id="decision-choose" className="dc-primary" type="button" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <SlidersHorizontal size={16} aria-hidden="true"/>{ids.length ? 'Change cities' : 'Choose cities'}
      </button>
    </header>
    {ids.length > 0 && <div className="dc-cards">{ids.map(id =>
      <a key={id} href={cityHubPath(id)} aria-label={'Open ' + names.get(id) + ' guide'}>
        <img alt="" src={'/cities/flyovers/' + id + '-mobile.webp'} width="640" height="500"/>
        {names.get(id)} <ArrowUpRight size={17} aria-hidden="true"/>
      </a>)}</div>}
    <p>{ids.length ? 'Only these cities appear in your decision memo.' : 'Pick cities to start a comparison.'} <a href="#/saved">Saved cities ({saved.length})</a></p>
    {open && <CityPicker {...props} close={() => setOpen(false)}/>}
  </section>;
}
