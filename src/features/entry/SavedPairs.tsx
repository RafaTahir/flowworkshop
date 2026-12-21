import { useRef, useState } from 'react';
import { ArrowUpRight, BookmarkMinus } from 'lucide-react';
import { releasedCities } from '../../data/cityReleases';
import { markets } from '../cities/localMarkets/data';
import { pairPath, samePair, type Pair } from '../cities/localMarkets/pairSelection';
import { useSavedPairs } from '../cities/localMarkets/useSavedPairs';

function label({ city, first, second }: Pair) {
  const { places } = markets[city];
  return places[first][0] + ' & ' + places[second][0];
}

export default function SavedPairs() {
  const { items, issue, setSaved } = useSavedPairs();
  const [last, setLast] = useState<Pair>();
  const undo = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const removed = last && !items.some(item => samePair(item, last)) ? last : null;

  return <section className="fe-saved-cities fe-pairs" aria-labelledby="saved-pairs-heading">
    <div className="fe-saved-heading"><h2 id="saved-pairs-heading">Neighbourhood comparisons</h2></div>
    <div role="status" className="fe-saved-status">
      {issue || (removed && <>{label(removed)} removed.
        <button type="button" ref={undo} onClick={() => {
          if (setSaved(removed, true)) {
            setLast(undefined);
            requestAnimationFrame(() => list.current?.querySelector('a')?.focus());
          }
        }}>Undo</button>
      </>)}
    </div>
    {items.length ? <ul ref={list} className="fe-saved-gallery">{items.map(pair => {
      const href = pairPath(pair);
      return <li key={href}>
        <a href={href} className="fe-saved-cover">
          <img src={'/market-maps/' + pair.city + '.webp'} loading="lazy" alt=""/>
          <div><small>{releasedCities.find(c => c.id === pair.city)?.name}</small><strong>{label(pair)}</strong></div>
          <ArrowUpRight size={18} aria-hidden="true"/>
        </a>
        <div className="fe-saved-actions"><a href={href}>Open comparison</a>
          <button type="button" aria-label={'Remove ' + label(pair)} onClick={() => {
            if (setSaved(pair, false)) {
              setLast(pair);
              requestAnimationFrame(() => undo.current?.focus());
            }
          }}><BookmarkMinus size={16} aria-hidden="true"/>Remove</button>
        </div>
      </li>;
    })}</ul> : !removed && !issue && <p>Open a city’s neighbourhood map, choose <strong>Compare locations</strong> and save a pair here.</p>}
  </section>;
}
