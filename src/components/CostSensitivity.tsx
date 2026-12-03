import { TileSelect } from '../features/voice/AnswerTiles';
import { useState } from 'react';
import { Activity } from 'lucide-react';
import { EMPTY_COST, type CostScenario } from '../lib/decisionMath';
import { costStressCase } from '../lib/costStress';
import { describeRunway } from '../lib/runway';
import type { GlobeCity } from '../data/globeCities';
import './CostSensitivity.css';

function amount(value: number | null, currency: string) {
  return value === null ? 'Unknown' : new Intl.NumberFormat('en', { style:'currency', currency, currencyDisplay:'code', maximumFractionDigits:2 }).format(value);
}
export default function CostSensitivity({ cities, costs }: { cities: GlobeCity[]; costs: Record<string,CostScenario> }) {
  const [increase, setIncrease] = useState(20);
  if (!cities.length) return null;
  return <section className="cost-sensitivity" aria-labelledby="cost-sensitivity-title">
    <div className="cost-sensitivity-heading"><div><p><Activity size={15} aria-hidden="true"/>PRESSURE-TEST YOUR ASSUMPTIONS</p><h2 id="cost-sensitivity-title">What if monthly costs rise?</h2><span>Temporary illustration · not saved or exported. Setup costs stay unchanged.</span></div><div>Illustrative monthly increase<TileSelect value={increase} label="Cost increase" onChoose={answer => setIncrease(Number(answer))}><option value={10}>+10%</option><option value={20}>+20%</option><option value={30}>+30%</option><option value={50}>+50%</option></TileSelect></div></div>
    <div className="cost-sensitivity-grid">{cities.map(city=>{
      const cost={...EMPTY_COST,...costs[city.id]}, base=costStressCase(cost,1), stress=costStressCase(cost,1+increase/100);
      return <article key={city.id}><header><h3>{city.name}</h3><span>{cost.currency} · your inputs</span></header><div className="cost-stress-table" role="region" aria-label={`${city.name} cost sensitivity`} tabIndex={0}><table><caption>Base case compared with {increase}% higher monthly spend.</caption><thead><tr><th scope="col">Measure</th><th scope="col">Base</th><th scope="col">+{increase}%</th></tr></thead><tbody>
        <tr><th scope="row">Monthly spend</th><td>{amount(base.monthly,cost.currency)}</td><td>{amount(stress.monthly,cost.currency)}</td></tr>
        <tr><th scope="row">First-year cost</th><td>{amount(base.firstYear,cost.currency)}</td><td>{amount(stress.firstYear,cost.currency)}</td></tr>
        <tr><th scope="row">Runway after setup</th>{[base,stress].map((scenario,index)=>{const runway=describeRunway(cost,scenario);return <td key={index}>{runway.label}<small className="runway-detail">{runway.detail}</small></td>;})}</tr>
        <tr><th scope="row">12-month cash gap</th><td>{amount(base.cashGap,cost.currency)}</td><td>{amount(stress.cashGap,cost.currency)}</td></tr>
      </tbody></table></div><p className="cost-sensitivity-interpretation">{stress.cashGap===null?'Complete setup, monthly costs and starting cash above to expose this scenario’s funding gap.':stress.cashGap>0?`Under this illustration, starting cash falls ${amount(stress.cashGap,cost.currency)} short of setup plus twelve months of spending.`:'The entered cash covers this illustration’s setup plus twelve months of spending. That does not establish commercial viability.'}</p></article>;
    })}</div>
    <details><summary>How to read this sensitivity test</summary><p>Higher monthly spend = your monthly total × (1 + selected increase). First-year cost = setup + 12 × monthly spend. Cash gap = max(0, first-year cost − starting cash). Runway = max(0, cash − setup) ÷ monthly spend. Zero monthly spending has no finite runway estimate.</p><p>No revenue, tax, inflation path, financing or foreign-exchange conversion is modeled. A missing input stays unknown. The percentage is an illustration, not a probability or prediction. Compare each city in its own currency; do not rank mixed-currency totals.</p><p>This temporary sensitivity setting is not saved in your workspace backup or decision brief. Those retain the base-case inputs. The initial illustration is +20% whenever this view is opened.</p></details>
  </section>;
}
