import { ArrowRight, Compass } from 'lucide-react';
import type { DecisionPlan } from '../lib/decisionPlan';
import type { GlobeCity } from '../data/globeCities';
import { buildDecisionJourney, type DecisionDestination } from '../lib/decisionJourney';
import './DecisionJourney.css';
export default function DecisionJourney({plan,cities,today,onOpen}:{plan:DecisionPlan;cities:GlobeCity[];today:string;onOpen:(target:DecisionDestination)=>void}){
 const journey=buildDecisionJourney(plan,cities,today);
 return <section className="decision-journey" aria-labelledby="decision-journey-title"><header><span><Compass size={15} aria-hidden="true"/>YOUR RESEARCH PATH</span><p>Inputs and evidence, not a launch-readiness score.</p></header>
 <div className="decision-journey-steps">{journey.steps.map((step,index)=><button key={step.target} type="button" onClick={()=>onOpen(cities.length||step.target==='profile'?step.target:'shortlist')} aria-label={`${step.title}: ${step.value}. ${step.detail}`}><span className="decision-journey-number">0{index+1}</span><span><strong>{step.title}</strong><small>{step.detail}</small></span><b>{step.value}</b></button>)}</div>
 <div className="decision-journey-next"><div><span>NEXT RESEARCH MOVE</span><h2 id="decision-journey-title">{journey.next.title}</h2><p>{journey.next.detail}</p></div><button type="button" onClick={()=>onOpen(journey.next.target)}>{journey.next.button}<ArrowRight size={15} aria-hidden="true"/></button></div>
 </section>;
}
