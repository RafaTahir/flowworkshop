import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, BedDouble, ChevronRight, Landmark, ShoppingBag, ShoppingBasket, Utensils, X } from 'lucide-react';
import type { ReleasedCityId } from '../../data/cityReleases';
import SpeakAnswer from '../voice/SpeakAnswer';
import { cityComparisonPreview } from './comparisonResearch';
import { businessGroups, resolveBusinessChoice, suggestBusinessChoice } from './relatedMarkets';
import type { MarketWorkbookPair } from './offer';

const icons: Record<string, typeof Landmark> = {
  'Food tours': Utensils, 'Visitor attractions': Landmark, Hotels: BedDouble,
  'Food pickup': ShoppingBasket, 'Visitor retail': ShoppingBag,
};

type Props = {
  initialGroup?: string;
  onFinish: (pair?: MarketWorkbookPair) => void;
};

export default function BusinessPairPicker({ initialGroup, onFinish }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [group, setGroup] = useState(() => businessGroups.find(item => item.slug === initialGroup));
  const [chosen, setChosen] = useState<ReleasedCityId[]>([]);
  const [speaking, setSpeaking] = useState(false);
  const [feedback, setFeedback] = useState('');
  const names = chosen.map(id => group?.options.find(city => city.id === id)?.name);
  const ready = chosen.length === 2 && !speaking;

  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);
  useEffect(() => {
    panel.current?.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, [group]);

  function changeGroup(next?: typeof group) {
    setGroup(next);
    setChosen([]);
    setFeedback('');
  }
  function toggle(id: ReleasedCityId) {
    setFeedback('');
    setChosen(ids => ids.includes(id) ? ids.filter(city => city !== id) : ids.length < 2 ? [...ids, id] : ids);
  }
  function acceptVoice(text: string) {
    const choice = resolveBusinessChoice(text, group?.label);
    if (!group && choice?.type === 'group') {
      const match = businessGroups.find(item => item.label === choice.label);
      if (match) { changeGroup(match); return; }
    }
    if (choice?.type === 'city' && group?.options.some(city => city.id === choice.id)) {
      if (chosen.includes(choice.id)) setFeedback('That city is already selected.');
      else if (chosen.length === 2) setFeedback('Remove a selected city before adding another.');
      else toggle(choice.id);
    } else setFeedback(group ? 'Selection unchanged. Say one city from this list.' : 'Say one business type from this list.');
    requestAnimationFrame(() => panel.current?.querySelector<HTMLButtonElement>('.flow-voice button')?.focus());
  }

  return <dialog ref={dialog} className="picker business-picker" aria-label="Find cities by business"
    onCancel={event => { event.preventDefault(); onFinish(); }}
    onClick={event => { if (event.target === dialog.current) onFinish(); }}>
    <div className="picker-inner">
      <div className="business-heading">
        <div>
          {group && <p className="eyebrow">Featured pilots</p>}
          <h2 ref={heading} tabIndex={-1}>{group?.label ?? 'Find cities by business'}</h2>
        </div>
        <button className="close" type="button" aria-label="Close business picker" onClick={() => onFinish()}><X size={20}/></button>
      </div>
      <div className="picker-cities business-body" ref={panel}>
        <div className="business-tools" data-active={speaking}>
          {!speaking && (group ?
            <button className="sample-link" type="button" onClick={() => changeGroup()}><ArrowLeft size={15} aria-hidden="true"/>Change business</button>
            : <p>Pick a business, then choose two cities.</p>)}
          <SpeakAnswer localOnly cancelOnEscape label="Speak a choice" maxLength={100}
            listeningHint={group ? 'Say one city from the list.' : 'Try “Food tours” or “Hotels”.'}
            suggestAnswer={text => suggestBusinessChoice(text, group?.label)}
            onActivityChange={setSpeaking} onAnswer={acceptVoice}/>
        </div>
        {!speaking && feedback && <p role="status">{feedback}</p>}
        {group ? <div className="business-list" role="group" aria-label="Cities and featured pilots">
          {group.options.map(city => {
            const position = chosen.indexOf(city.id);
            const description = 'business-pilot-' + city.id;
            return <button type="button" key={city.id} aria-label={city.name} aria-describedby={description}
              aria-pressed={position >= 0} disabled={speaking || (chosen.length === 2 && position < 0)}
              onClick={() => toggle(city.id)}>
              <img alt="" width="56" height="62" loading="lazy" src={'/cities/flyovers/' + city.id + '-mobile.webp'}/>
              <span><strong>{city.name}</strong><small id={description}>{cityComparisonPreview(city.id, 'opportunity').title}</small></span>
              <span className="business-position" aria-hidden="true">{position >= 0 && position + 1}</span>
            </button>;
          })}
        </div> : <div className="business-list business-types" role="group" aria-label="Business types">
          {businessGroups.map(item => {
            const Icon = icons[item.label] ?? Landmark;
            const count = 'business-count-' + item.slug;
            return <button type="button" key={item.slug} aria-label={item.label} aria-describedby={count} disabled={speaking}
              onClick={() => changeGroup(item)}>
              <span className="business-icon"><Icon size={20} aria-hidden="true"/></span>
              <strong>{item.label}</strong><small id={count}>{item.options.length} cities</small>
              <ChevronRight size={17} aria-hidden="true"/>
            </button>;
          })}
        </div>}
      </div>
      {group && <div className="business-actions">
        <p role="status">{!names.length ? 'Choose two cities' : names.length === 1 ? names[0] + ' · Choose one more' : names.join(' and ')}</p>
        <button type="button" className="button solid" disabled={!ready}
          onClick={() => { if (ready) onFinish({ first: chosen[0], second: chosen[1] }); }}>
          Compare cities <ArrowRight size={17} aria-hidden="true"/>
        </button>
      </div>}
    </div>
  </dialog>;
}
