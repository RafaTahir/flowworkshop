import { useEffect, useRef, useState } from 'react';
import { FileText, Sheet } from 'lucide-react';
import { downloadFile } from '../../lib/downloadText';
import {
  annualPriceComparison, isScreeningPrice, screeningBillingPlans, screeningPriceOptions, spokenScreeningPrice,
} from '../nyc/screeningBilling';
import SpeakAnswer from '../voice/SpeakAnswer';
import { screeningTestPrice } from './marketSignals/newYorkInvesting';
import { ScreeningOffers } from './ScreeningOffers';

const savedPrice = () => {
  const value = window.history.state?.screeningPrice;
  return isScreeningPrice(value) ? Number(value) : screeningTestPrice;
};

function suggestion(transcript: string) {
  const amount = spokenScreeningPrice(transcript);
  return amount === null ? null : '$' + amount;
}

export default function ScreeningPricePicker() {
  const [price, setPrice] = useState(savedPrice);
  const [voice, setVoice] = useState(false);
  const [session, setSession] = useState(0);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const picker = useRef<HTMLDivElement>(null);
  const { total, lower } = annualPriceComparison(price);

  useEffect(() => {
    const restore = () => { setPrice(savedPrice()); setMessage(''); };
    window.addEventListener('popstate', restore);
    return () => window.removeEventListener('popstate', restore);
  }, []);

  // A disclosure or topic change can hide the microphone without unmounting this card.
  useEffect(() => {
    const panel = picker.current;
    if (!panel || !voice) return;
    const observer = new ResizeObserver(() => {
      if (!panel.getClientRects().length || !panel.closest('details')?.open) setSession(previous => previous + 1);
    });
    observer.observe(panel);
    const details = panel.closest('details');
    const close = () => { if (!details?.open) setSession(previous => previous + 1); };
    details?.addEventListener('toggle', close);
    return () => { observer.disconnect(); details?.removeEventListener('toggle', close); };
  }, [voice]);

  function choose(amount: number) {
    setPrice(amount);
    setMessage('');
    // Keep Back from a citation on this scenario, without recording a price in the URL.
    window.history.replaceState({ ...window.history.state, screeningPrice: amount }, '');
  }

  async function save(format: 'pdf' | 'xlsx') {
    const filename = 'flow-nyc-screening-' + price + '-usd-monthly.' + format;
    setMessage('Preparing your comparison…');
    setBusy(true);
    try {
      const bytes = format === 'pdf'
        ? (await import('../nyc/screeningBillingPdf')).screeningBillingPdf(price)
        : await (await import('../nyc/screeningBillingWorkbook')).screeningBillingWorkbook(price);
      const type = format === 'pdf' ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
      downloadFile(filename, new Blob([new Uint8Array(bytes)], { type }));
      setMessage('$' + price + ' comparison sent to downloads.');
    } catch {
      setMessage('Could not prepare this file. Check your connection and try again.');
    } finally { setBusy(false); }
  }

  return <div className="city-screening-billing" ref={picker}>
    <div className="city-price-choice">
      <strong id="city-price-label">Try a monthly price</strong>
      <div role="group" aria-labelledby="city-price-label">
        {screeningPriceOptions.map(amount => <button key={amount} type="button" aria-pressed={price === amount}
          disabled={busy || voice} onClick={() => choose(amount)}>${amount}</button>)}
      </div>
      {!busy && <SpeakAnswer key={session} localOnly label="Say a price" cancelOnEscape listeningHint="Say three, five, seven or ten dollars."
        onActivityChange={setVoice} suggestAnswer={suggestion} maxLength={70}
        onAnswer={answer => {
          const amount = spokenScreeningPrice(answer);
          if (amount !== null) choose(amount);
          else setMessage('Choose $3, $5, $7 or $10. Your price is unchanged.');
          requestAnimationFrame(() => picker.current?.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus());
        }}/>}
    </div>
    <div className="city-price-total" role="status" aria-atomic="true">
      <div><small>12 payments of ${price}</small><strong>${total}<span> / year</span></strong></div>
      <div><span aria-hidden="true">{screeningBillingPlans.map(plan =>
        <i key={plan.name} className={plan.annual < total ? 'below' : undefined}/>)}</span>
        {lower} of {screeningBillingPlans.length} annual offers cost less.</div>
    </div>
    <ScreeningOffers price={price} total={total}/>
    <div className="city-price-actions">
      <button type="button" disabled={busy || voice} onClick={() => save('pdf')}><FileText size={17} aria-hidden="true"/>Save PDF</button>
      <button type="button" disabled={busy || voice} onClick={() => save('xlsx')}><Sheet size={17} aria-hidden="true"/>Edit in Excel</button>
    </div>
    <p className="city-hub-note" role="status">{message || 'Both files use your price. The interview stays at $5.'}</p>
  </div>;
}
