import { useEffect, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import SpeakAnswer from '../voice/SpeakAnswer';
import { resolveSpokenChoice } from './selection';
import {
  getScreeningExample, screeningCharts, screeningExamplePdfPath, screeningExampleOptions,
  screeningExamplePlan, screeningExampleViews, type ScreeningExampleView,
} from './screeningExample';

function fragmentView(hash: string) {
  return screeningExampleViews.find(view => hash === '#fi-example-' + view);
}

const spokenExamples = screeningExampleViews.map(id => ({ id, label: screeningExampleOptions[id].label }));

export default function ScreeningExamplePanel() {
  const panel = useRef<HTMLDetailsElement>(null);
  const [view, setView] = useState<ScreeningExampleView>(() => fragmentView(window.location.hash) ?? 'report');
  const [open, setOpen] = useState(false);
  const [voiceHint, setVoiceHint] = useState('');
  const example = getScreeningExample(view);
  const chart = screeningCharts[view];
  const option = screeningExampleOptions[view];

  function choose(next: ScreeningExampleView) {
    setVoiceHint('');
    const id = 'fi-example-' + next;
    if (window.location.hash === '#' + id) document.getElementById(id)?.focus();
    else window.location.hash = id;
    setView(next);
  }

  useEffect(() => {
    function followFragment() {
      setVoiceHint('');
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

  return <details className="fi-example" ref={panel} onToggle={event => setOpen(event.currentTarget.open)}>
    <summary id="fi-example">Preview the $5 screening plan</summary>
    <div className="fi-example-body">
      <div className="fe-tabs" role="group" aria-label="Screening example views">
        {screeningExampleViews.map(key => <button type="button" key={key} id={'fi-example-' + key}
          aria-pressed={key === view} aria-controls="fi-example-result"
          onClick={() => choose(key)}>{screeningExampleOptions[key].label}</button>)}
      </div>
      {open && <SpeakAnswer key={view} localOnly label="Speak an example" maxLength={80} onAnswer={answer => {
        const match = resolveSpokenChoice(answer, spokenExamples);
        const next = match.certain && screeningExampleViews.find(id => id === match.choices[0]?.id);
        if (next) choose(next);
        else setVoiceHint('Choose one example by saying “report”, “alert” or “rule change”.');
      }}/>}
      {voiceHint && <p role="status">{voiceHint}</p>}
      <section id="fi-example-result" aria-labelledby="fi-example-title">
        <p className="fi-label">{example.company} · {screeningExamplePlan}</p>
        <h2 id="fi-example-title">{example.heading}</h2>
        <p className="fi-period">{example.period}</p>
        <p>{example.summary}</p>
        <figure className="fi-example-chart">
          <figcaption>{chart.unit}</figcaption>
          {chart.points.map(point => <div key={point.label}>
            <span>{point.label}</span>
            <span className="fi-example-track" aria-hidden="true"><i style={{ width: point.value / chart.scaleMax * 100 + '%' }}/></span>
            <strong>{point.value}%</strong>
          </div>)}
        </figure>
        <dl className="fi-example-measures">{example.measures.map(measure => <div key={measure.label}>
          <dt>{measure.label}</dt>
          <dd><strong>{measure.value}</strong><span>{measure.detail}</span></dd>
        </div>)}</dl>
        <p><strong>{example.status}.</strong> {example.scope}</p>
        {example.delivery && <p className="fi-period">{example.delivery}</p>}
        <a className="fe-button" href={screeningExamplePdfPath(view)} download={option.filename.replace(/\.txt$/, '.pdf')}>
          <Download size={16} aria-hidden="true"/>{option.downloadLabel} (PDF)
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
