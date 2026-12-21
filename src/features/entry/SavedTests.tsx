import { Activity, ArrowUpRight } from 'lucide-react';
import { releasedCities } from '../../data/cityReleases';
import { markets } from '../cities/localMarkets/data';
import { fieldLink, finished, zoneFor, type FieldTest } from '../cities/localMarkets/fieldData';
import { useFieldTests } from '../cities/localMarkets/useFieldTests';

function byPair(tests: FieldTest[]) {
  const pairs = new Map<string, FieldTest>();
  // Keep the observed site first in the link so a draft opens directly on the counter.
  for (const row of [...tests].sort((a, b) => Number(finished(a)) - Number(finished(b)) || b.startedAt - a.startedAt)) {
    const { city, first, second } = row;
    const key = [city, Math.min(first, second), Math.max(first, second)].join('/');
    if (!pairs.has(key)) pairs.set(key, row);
  }
  return [...pairs.values()];
}

export default function SavedTests() {
  const { tests } = useFieldTests();
  if (!tests.length) return null;
  return <section className="fe-field-tests" aria-labelledby="saved-tests-heading">
    <h2 id="saved-tests-heading">Field tests</h2>
    <div className="fe-choice-grid">{byPair(tests).map(row => {
      const { city, first, second, status } = row;
      const { places } = markets[city];
      const date = new Date(row.startedAt).toLocaleDateString('en-US', {
        timeZone: zoneFor(city), day: 'numeric', month: 'short', year: 'numeric',
      });
      return <a className="fe-choice" href={fieldLink(row)} key={row.id}>
        <div>
          <small>{releasedCities.find(c => c.id === city)?.name} · {date}</small>
          <strong>{places[first][0]} &amp; {places[second][0]}</strong>
          <span>{status === 'count' ? 'Resume count' : status === 'review' ? 'Review count' : 'View results'}</span>
        </div>
        {finished(row) ? <ArrowUpRight aria-hidden="true"/> : <Activity aria-hidden="true"/>}
      </a>;
    })}</div>
  </section>;
}
