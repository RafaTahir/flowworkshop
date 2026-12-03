import { useEffect, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import {
  getScreeningExample, screeningExampleDownloadPath, screeningExampleOptions,
  screeningExamplePlan, screeningExampleViews, type ScreeningExampleView,
} from './screeningExample';

function fragmentView(hash: string) {
  return screeningExampleViews.find(view => hash === '#fi-example-' + view);
}

export default function ScreeningExamplePanel() {
  const panel = useRef<HTMLDetailsElement>(null);
  const [view, setView] = useState<ScreeningExampleView>(() => fragmentView(window.location.hash) ?? 'report');
  const example = getScreeningExample(view);
  const option = screeningExampleOptions[view];

  useEffect(() => {
    function followFragment() {
      const hash = window.location.hash;
      const selected = fragmentView(hash);
      if (!selected && hash !== '#fi-example') {
        if (!hash) setView('report');
        return;
      }
      if (panel.current) panel.current.open = true;
      setView(selected ?? 'report');
      const target = document.getElementById(hash.slice(1));
      target?.focus({ preventScroll: true });
      target?.scrollIntoView({ block: 'nearest' });
    }
    followFragment();
    window.addEventListener('hashchange', followFragment);
    return () => window.removeEventListener('hashchange', followFragment);
  }, []);

  return <details className="fi-example" ref={panel}>
    <summary id="fi-example">Preview the $5 screening plan</summary>
    <div className="fi-example-body">
      <div className="fe-tabs" role="group" aria-label="Screening example views">
        {screeningExampleViews.map(key => <button type="button" key={key} id={'fi-example-' + key}
          aria-pressed={key === view} aria-controls="fi-example-result"
          onClick={() => { setView(key); window.location.hash = 'fi-example-' + key; }}>{screeningExampleOptions[key].label}</button>)}
      </div>
      <section id="fi-example-result" aria-labelledby="fi-example-title">
        <p className="fi-label">{example.company} · {screeningExamplePlan}</p>
        <h2 id="fi-example-title">{example.heading}</h2>
        <p className="fi-period">{example.period}</p>
        <p>{example.summary}</p>
        <dl className="fi-example-measures">{example.measures.map(measure => <div key={measure.label}>
          <dt>{measure.label}</dt>
          <dd><strong>{measure.value}</strong><span>{measure.detail}</span></dd>
        </div>)}</dl>
        <p><strong>{example.status}.</strong> {example.scope}</p>
        {example.delivery && <p className="fi-period">{example.delivery}</p>}
        <a className="fe-button" href={screeningExampleDownloadPath(view)} download={option.filename}>
          <Download size={16} aria-hidden="true"/>{option.downloadLabel}
        </a>
        <details className="fi-example-sources">
          <summary>Sources for the example</summary>
          <p>{example.sourceNote}</p>
          <ul>{example.sources.map(source => <li key={source.url}>
            <a href={source.url} target="_blank" rel="noopener noreferrer">{source.title}</a> — {source.detail}
          </li>)}</ul>
        </details>
      </section>
    </div>
  </details>;
}
