import { useEffect, useState } from 'react';
import { BarChart3, BookOpen, Bookmark, Check, Coffee, Globe2, Landmark, Laptop, MapPin, MessagesSquare, ShoppingBag } from 'lucide-react';
import { cityHubPath, releasedCities, type ReleasedCityId } from '../data/cityReleases';
import { businessLabel, cityBusinesses, type Business } from '../features/cities/businessCatalog';
import { businessAnchor } from '../features/cities/cityReportSections';
import { financeShortcuts } from '../lib/globeFinance';

const choices = [
  { id: undefined, icon: Globe2 }, { id: 'retail', icon: ShoppingBag }, { id: 'food-service', icon: Coffee },
  { id: 'digital-services', icon: Laptop }, { id: 'finance', icon: Landmark },
] as const;
const all = releasedCities;
const available = (sector?: Business) => sector ? all.filter(city => cityBusinesses(city.id).includes(sector)) : all;
const regions = [...new Set(all.map(city => city.region))];
const icons = { research: BookOpen, atlas: MapPin, prices: BarChart3, pilot: MessagesSquare };

export function NewYorkFinanceLinks() {
  return <div className="gl-finance-links" role="group" aria-label="New York halal investing">
    {financeShortcuts.map(({ key, label, href }) => {
      const Icon = icons[key];
      return <a href={href} key={key} data-city="new-york" data-shortcut={key}>
        <Icon size={17} aria-hidden="true"/>{label}
      </a>;
    })}
  </div>;
}

export function GlobeSectors({ selected, choose }: { selected?: Business; choose: (sector?: Business) => void }) {
  return <div className="gl-sectors" role="group" aria-label="Choose a sector">
    {choices.map(({ id, icon: Icon }) => {
      const count = available(id).length;
      return <button type="button" key={id ?? 'all'} aria-pressed={selected === id} onClick={() => choose(id)}>
        <Icon size={18} aria-hidden="true"/>
        <span>{id ? businessLabel(id) : 'All city guides'}
          <small>{count === 1 ? 'New York City' : count + ' cities'}</small></span>
        {id === selected && <Check size={15} aria-hidden="true"/>}
      </button>;
    })}
  </div>;
}

export function CityTiles({ sector, shortlist }: { sector?: Business; shortlist: readonly string[] }) {
  const [titles, setTitles] = useState<Partial<Record<ReleasedCityId, string>>>({});
  useEffect(() => {
    if (!sector) return;
    let current = true;
    // Only fetch research after a sector choice. Links still work if the preview text is unavailable.
    import('../features/cities/cityHubContent').then(({ cityHubContent }) => {
      if (current) setTitles(Object.fromEntries(available(sector).map(({ id }) =>
        [id, cityHubContent[id].priorities.find(item => item.id === sector)?.title])));
    }).catch(() => {});
    return () => { current = false; };
  }, [sector]);

  const cities = available(sector);
  return <nav aria-label="City guides" data-sector={sector}>{regions.map(name => {
    const group = cities.filter(city => city.region === name);
    if (!group.length) return null;
    return <div key={name} data-region={name}>
      <h2>{sector === 'finance' ? 'Halal investing' : name}</h2>
      {group.map(city => {
        const detail = sector ? titles[city.id] || businessLabel(sector) : city.name === city.country ? '' : city.country;
        return <a key={city.id} data-city={city.id} href={cityHubPath(city.id) + (sector ? '#' + businessAnchor(sector) : '')}
          aria-labelledby={'gl-city-' + city.id}
          aria-describedby={detail ? 'gl-country-' + city.id : undefined}>
          {sector && <img alt="" width="56" height="62" loading="lazy" src={'/cities/flyovers/' + city.id + '-mobile.webp'}
            onError={event => { event.currentTarget.hidden = true; }}/>}
          <span id={'gl-city-' + city.id}>{city.name}{shortlist.includes(city.id) && <Bookmark size={12} fill="currentColor" aria-hidden="true"/>}</span>
          {detail && <small id={'gl-country-' + city.id}>{detail}</small>}
        </a>;
      })}
    </div>;
  })}</nav>;
}
