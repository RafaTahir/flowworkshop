import { GLOBE_CITIES } from '../data/globeCities';
import { TileDate, TileNote } from '../features/voice/AnswerTiles';
import { CalendarCheck2, RotateCcw } from 'lucide-react';
import type { DecisionPlan } from '../lib/decisionPlan';
import { budgetReviewStatus, recordBudgetReview, type BudgetReview } from '../lib/budgetReview';
import './BudgetProvenance.css';
interface Props { plan:DecisionPlan; cityId:string; cityName:string; onChange:(update:(plan:DecisionPlan)=>DecisionPlan)=>void }
export default function BudgetProvenance({plan,cityId,cityName,onChange}:Props) {
 const today = new Date().toISOString().slice(0,10);
 const status = budgetReviewStatus(plan,cityId,today);
 const update = (key:keyof BudgetReview,value:string)=>onChange(previous=>({...previous,budgetReviews:{...previous.budgetReviews,[cityId]:{...status.review,[key]:value}}}));
 return <section className="budget-provenance" aria-label={`${cityName} budget provenance`}>
  <div className="budget-provenance-heading"><CalendarCheck2 size={15} aria-hidden="true"/><h4>Where did this budget come from?</h4></div>
  <p>Describe the quotes and assumptions behind all six inputs, including cash. This is a whole-budget record, not per-line verification. Do not enter account numbers or confidential quote documents.</p>
  <div>Source & assumption explanation<TileNote appendable value={status.review.note} maxLength={3000} label={`${cityName}: Budget source and assumptions`} localOnly onChoose={answer => update('note',answer)} /></div>
  <div>Supporting public URL <span>(optional)</span><TileNote value={status.review.sourceUrl} maxLength={2000} label={`${cityName}: Budget source URL`} sources={GLOBE_CITIES.find(city => city.id === cityId)?.sources ?? []} onChoose={answer => update('sourceUrl',answer)} /></div>
  <div className="budget-review-date"><div>Review date <span>(UTC)</span><TileDate value={status.review.reviewedOn} max={today} label={`${cityName}: Budget review date`} onChoose={answer => update('reviewedOn',answer)} /></div><div className="budget-date-actions"><button type="button" onClick={()=>update('reviewedOn',today)}>Use today</button><button type="button" aria-disabled={!status.review.reviewedOn} onClick={()=>{if(status.review.reviewedOn)update('reviewedOn','');}}>Clear date</button></div></div>
  <div className={`budget-review-status is-${status.state}`} role="status"><strong>{status.state==='recorded'?'Review recorded for these inputs':status.state==='needs_review'?'Review needed before relying on this budget':'Budget review incomplete'}</strong><p>{status.state==='recorded'?'Your record matches the current costs, currency, evidence and business brief. Flow has not verified the quote or its continuing validity.':status.missing.length?`Still needed: ${status.missing.join('; ')}.`:'The costs, business brief or evidence differ from the recorded review, or no review has been recorded yet. Check them, choose the review date and record again.'}</p></div>
  <button className="budget-review-record" type="button" disabled={!status.canRecord} aria-disabled={!status.canRecord||status.state==='recorded'} onClick={()=>{if(status.state!=='recorded')onChange(previous=>recordBudgetReview(previous,cityId,today));}}><RotateCcw size={13} aria-hidden="true"/>{status.state==='recorded'?'Review recorded':'Record my budget review'}</button>
 </section>;
}
