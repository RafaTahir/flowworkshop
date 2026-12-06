import { useState } from 'react';
import { paidPilotRehearsal, paidPilotSampleReceipt, paidPilotTerms } from './paidPilotRenewal';

function PaidPilotRenewalRehearsal() {
  const [renewal, setRenewal] = useState<'scheduled' | 'stopped' | 'reset'>('scheduled');
  const { title, notice, task, stopLabel, resetLabel, stopped, reset } = paidPilotRehearsal;
  const renewalStopped = renewal === 'stopped';
  const receipt = paidPilotSampleReceipt(renewalStopped);

  return <details className="pp-renewal-rehearsal">
    <summary>{title}</summary>
    <p>{notice}</p>
    <dl>{Object.entries(receipt).map(([key, { label, value }]) => <div key={key}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>)}</dl>
    <p>{task}</p>
    <button className="fe-button" type="button" onClick={() => setRenewal(renewalStopped ? 'reset' : 'stopped')}>
      {renewalStopped ? resetLabel : stopLabel}
    </button>
    <p role="status" aria-atomic="true">{renewalStopped ? stopped : renewal === 'reset' ? reset : ''}</p>
  </details>;
}

export function PaidPilotTerms() {
  return <details className="fe-disclosure">
    <summary>{paidPilotTerms.title}</summary>
    <p>{paidPilotTerms.scope}</p>
    <ul>{paidPilotTerms.steps.map(step => <li key={step}>{step}</li>)}</ul>
    <PaidPilotRenewalRehearsal/>
    <p>{paidPilotTerms.exemptions}</p>
    <ul>{paidPilotTerms.sources.map(({ title, url }) => <li key={url}>
      <a href={url} target="_blank" rel="noopener noreferrer">{title}</a>
    </li>)}</ul>
  </details>;
}
