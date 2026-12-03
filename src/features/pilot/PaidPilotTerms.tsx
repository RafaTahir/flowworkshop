import { paidPilotTerms } from './paidPilotRenewal';

export function PaidPilotTerms() {
  return <details className="fe-disclosure">
    <summary>{paidPilotTerms.title}</summary>
    <p>{paidPilotTerms.scope}</p>
    <ul>{paidPilotTerms.steps.map(step => <li key={step}>{step}</li>)}</ul>
    <p>{paidPilotTerms.exemptions}</p>
    <ul>{paidPilotTerms.sources.map(({ title, url }) => <li key={url}>
      <a href={url} target="_blank" rel="noopener noreferrer">{title}</a>
    </li>)}</ul>
  </details>;
}
