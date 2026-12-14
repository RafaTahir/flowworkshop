import { useEffect, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { atlasBasePath, boroughGeography } from '../nyc/boroughAtlasRoute';
import SpeakAnswer from '../voice/SpeakAnswer';
import { boroughInvestingChooser, boroughInvestingPlanPath } from './boroughInvestingRoute';
import { boroughPlanPreviews } from './boroughPlanPreviews';
import { BoroughAccessChart } from './BoroughEvidence';
import { resolveSpokenChoice } from './selection';

const boroughs = boroughGeography.map(({ id, name }) => ({ id, label: name, href: boroughInvestingPlanPath(id) }));

export default function BoroughInvestingChooser() {
  const [review, setReview] = useState<{ text: string; matches: string[] } | null>(null);
  const feedback = useRef<HTMLDivElement>(null);
  const planLinks = useRef<HTMLElement>(null);
  const narrowed = Boolean(review?.matches.length);
  const visible = narrowed ? boroughs.filter(row => review?.matches.includes(row.id)) : boroughs;

  useEffect(() => { if (review) feedback.current?.focus(); }, [review]);

  function chooseSpokenBorough(text: string) {
    const answer = text.replace(/\b(?:the\s+)?borough\s+of\s+/gi, '');
    const result = resolveSpokenChoice(answer, boroughs);
    const destination = result.certain && boroughs.find(row => row.id === result.choices[0]?.id);
    if (destination) window.location.hash = '#' + destination.href;
    else setReview({ text, matches: result.choices.map(choice => choice.id) });
  }

  function showAll() {
    setReview(null);
    requestAnimationFrame(() => planLinks.current?.querySelector('a')?.focus());
  }

  return <article className="fe-wrap fe-page fe-borough-chooser">
    <h1>{boroughInvestingChooser.heading}</h1>
    <p className="fe-lede">{boroughInvestingChooser.intro}</p>
    {review && <div ref={feedback} role="status" tabIndex={-1} className="fe-status">
      {narrowed ? <>For “{review.text}”, choose the borough you meant. <button type="button" onClick={showAll}>Show all boroughs</button></>
        : <>Choose a tile or say one borough name.</>}
    </div>}
    <nav ref={planLinks} className="fe-borough-links" aria-label="Borough launch plans">
      {visible.map(row => <a className="fe-choice" href={row.href} key={row.id}
        aria-labelledby={'bp-name-' + row.id} aria-describedby={'bp-preview-' + row.id}>
        <span><strong id={'bp-name-' + row.id}>{row.label}</strong>
          <small id={'bp-preview-' + row.id}>{boroughPlanPreviews[row.id]}</small></span>
        <ArrowRight size={16} aria-hidden="true"/>
      </a>)}
    </nav>
    <SpeakAnswer localOnly label="Speak a borough" maxLength={80} onAnswer={chooseSpokenBorough}/>
    <nav className="fe-crosslinks" aria-label="Citywide research">
      <a href="/nyc/investing#fi-demand">See NYC investing evidence</a>
      <a href="/nyc/investing#fi-products">Compare investing products</a>
      <a href={atlasBasePath}>Compare boroughs on the atlas</a>
    </nav>
    {!narrowed && <BoroughAccessChart/>}
  </article>;
}
