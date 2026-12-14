import { useEffect, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight, BookmarkMinus, Columns2 } from 'lucide-react';
import { cityHubPath, releasedCities, type ReleasedCityId } from '../../data/cityReleases';
import { useGuideShortlist } from '../../hooks/useGuideShortlist';
import { compareFromGuide } from '../commerce/comparisonLinks';
import { marketWorkbookPricingPath } from '../commerce/offer';
import './savedCities.css';

const directory = new Map(releasedCities.map(city => [city.id, city]));

export default function SavedCities() {
  const { ids, issue, toggle } = useGuideShortlist();
  const [pairStart, setPairStart] = useState<ReleasedCityId>();
  const [lastRemoval, setLastRemoval] = useState<{ id: ReleasedCityId; before?: ReleasedCityId }>();
  const removed = lastRemoval && !ids.includes(lastRemoval.id) ? directory.get(lastRemoval.id) : null;
  const undo = useRef<HTMLButtonElement>(null);
  const gallery = useRef<HTMLUListElement>(null);
  const focusCity = useRef<ReleasedCityId>();
  useEffect(() => {
    if (removed && !focusCity.current) undo.current?.focus();
    if (focusCity.current && ids.includes(focusCity.current)) {
      gallery.current?.querySelector<HTMLAnchorElement>('[data-saved-city="' + focusCity.current + '"]')?.focus();
      focusCity.current = undefined;
      setLastRemoval(undefined);
    }
  }, [removed, ids]);
  const first = pairStart && ids.includes(pairStart) && ids.length > 2 ? directory.get(pairStart) : null;
  const destination = ids.length === 2
    ? marketWorkbookPricingPath({ first: ids[0], second: ids[1] })
    : ids.length === 1 ? compareFromGuide(ids[0], 'demand') : null;

  return <section className="fe-saved-cities" aria-labelledby="saved-city-title">
    <div className="fe-saved-heading">
      <h2 id="saved-city-title">Saved cities</h2>
      {destination && <a className="fe-button fe-ink" href={destination}>
        <Columns2 size={17} aria-hidden="true"/>{ids.length === 2 ? 'Compare both cities' : 'Compare with another city'}
      </a>}
    </div>
    <div role="status" className="fe-saved-status">
      {issue || (removed && <>{removed.name} removed.
        <button type="button" ref={undo} onClick={() => {
          focusCity.current = removed.id;
          toggle(removed.id, lastRemoval?.before);
        }}>Undo</button>
      </>)}
    </div>
    {ids.length > 2 && <p className="fe-saved-hint" aria-live="polite">{first
      ? 'Choose a city to compare with ' + first.name + '.'
      : 'Tap Compare on the first city, then choose the second.'}</p>}
    {ids.length ? <ul className="fe-saved-gallery" ref={gallery}>{ids.map((id, index) => {
      const city = directory.get(id)!;
      const active = id === first?.id;
      return <li key={id} className={active ? 'is-selected' : ''}>
        <a className="fe-saved-cover" data-saved-city={id} href={cityHubPath(id)} aria-label={'Open ' + city.name + ' guide'}>
          <img alt="" loading="lazy" src={'/cities/flyovers/' + id + '-mobile.webp'} width="640" height="500"/>
          <div><small>{city.country}</small><strong>{city.name}</strong></div>
          <ArrowUpRight size={21} aria-hidden="true" />
        </a>
        <div className="fe-saved-actions">
          {ids.length > 2 && (first && !active
            ? <a href={marketWorkbookPricingPath({ first: first.id, second: id })} aria-label={'Compare ' + first.name + ' and ' + city.name}>
              Compare <ArrowRight size={16} aria-hidden="true"/>
            </a>
            : <button type="button" onClick={() => setPairStart(active ? undefined : id)}
              aria-label={(active ? 'Cancel comparison with ' : 'Compare ') + city.name}>
              <Columns2 size={16} aria-hidden="true"/>{active ? 'Cancel' : 'Compare'}
            </button>)}
          <button type="button" className="fe-saved-remove" aria-label={'Remove ' + city.name + ' from saved cities'}
            onClick={() => {
              focusCity.current = undefined;
              setLastRemoval({ id, before: ids[index + 1] });
              setPairStart(undefined);
              toggle(id);
            }}>
            <BookmarkMinus size={16} aria-hidden="true"/>Remove
          </button>
        </div>
      </li>;
    })}</ul> : !issue && <p>Tap <strong>Save city</strong> on any guide to keep it here.</p>}
    <a className="fe-saved-browse" href="/#city-directory">Browse all cities <ArrowRight size={16} aria-hidden="true"/></a>
  </section>;
}
