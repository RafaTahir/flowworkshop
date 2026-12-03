import { Children, isValidElement, useRef, useState, type ReactNode, type RefObject } from 'react';
import SpeakAnswer from './SpeakAnswer';
import { spokenDate, spokenDigitSuggestion, spokenNumber } from './spokenValues';

interface Field {
  value: number | string;
  onChoose: (value: string) => void;
  label: string;
  id?: string;
  disabled?: boolean;
  localOnly?: boolean;
}
interface Option { value: string; name: string; disabled?: boolean }

function words(text: string) {
  return text.toLocaleLowerCase().replace(/[.,!?]/g, '').trim();
}

export function TileSelect({ value, onChoose, label, children, id, disabled, localOnly }: Field & { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  const options: Option[] = [];
  Children.forEach(children, child => {
    if (!isValidElement<{ value?: string | number; children: ReactNode; disabled?: boolean }>(child)) return;
    const name = Children.toArray(child.props.children).join('');
    options.push({ value: String(child.props.value ?? name), name, disabled: child.props.disabled });
  });
  const current = options.find(option => option.value === String(value));
  function select(next: string) { if (!disabled) { onChoose(next); setOpen(false); setMessage(''); } }
  const expanded = options.length <= 4 || open;
  return <span className="answer-tiles" data-value={String(value)} id={id} role="group" aria-label={label}>
    {options.length > 4 && <button type="button" className="answer-summary" disabled={disabled} aria-expanded={open} onClick={() => setOpen(!open)}>{current?.name || label} ▾</button>}
    {expanded && <span className="answer-choices">
      {options.map(option => <button key={option.value} data-option-value={option.value} type="button" aria-pressed={option.value === String(value)} disabled={disabled || option.disabled} onClick={() => select(option.value)}>{option.name}</button>)}
      {!disabled && <SpeakAnswer label="Say a choice" localOnly={localOnly} onAnswer={answer => {
        const number = spokenNumber(answer);
        const option = options.find(item => !item.disabled && (words(item.name) === words(answer) || words(item.value) === words(answer) || number === item.value));
        if (option) select(option.value);
        else setMessage('Choose one of the listed options or say its name.');
      }}/>}
    </span>}
    {message && <span role="status">{message}</span>}
  </span>;
}

export function TileNote({ value, onChoose, label, id, disabled, suggestions = [], maxLength = 3000, focusRef, sources, localOnly = false, appendable = false }: Field & {
  suggestions?: readonly string[];
  sources?: readonly { url: string; title?: string; label?: string }[];
  maxLength?: number;
  focusRef?: RefObject<HTMLButtonElement>;
  appendable?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  function apply(answer: string) {
    if (disabled) return;
    if (sources) {
      try {
        const url = new URL(answer);
        if (url.protocol !== 'https:' || url.username || url.password || url.href.length > maxLength) throw new Error();
        answer = url.href;
      } catch { setMessage('Choose a source or paste a complete public web address.'); return; }
    }
    onChoose(answer.slice(0, maxLength));
    setOpen(false);
    setMessage('');
  }
  return <span className="answer-tiles" data-value={String(value)} role="group" aria-label={label}>
    <button ref={focusRef} type="button" id={id} className="answer-summary" disabled={disabled} aria-expanded={open} onClick={() => setOpen(!open)}>{String(value).length > 140 ? String(value).slice(0,137) + '…' : value || label}</button>
    {open && !disabled && <span className="answer-choices">
      {String(value).length > 140 && <span className="answer-current-note">{value}</span>}
      {suggestions.map(item => <button key={item} type="button" onClick={() => apply(item)}>{item}</button>)}
      {sources?.map(source => <button type="button" key={source.url} onClick={() => apply(source.url)}>{source.title ?? source.label ?? new URL(source.url).hostname}</button>)}
      {sources && <button type="button" onClick={async () => {
        try { apply(await navigator.clipboard.readText()); }
        catch { setMessage('Clipboard access is unavailable. Choose a source or use the answer editor.'); }
      }}>Paste source link</button>}
      <SpeakAnswer label={sources ? 'Add another source' : (value && appendable ? 'Replace note by voice' : 'Speak an answer')} maxLength={maxLength} onAnswer={apply} localOnly={localOnly}/>
      {appendable && Boolean(value) && String(value).length + 1 < maxLength && <SpeakAnswer label="Append by voice" maxLength={maxLength - String(value).length - 1} localOnly={localOnly} onAnswer={answer => apply(String(value) + '\n' + answer)}/>}
      {Boolean(value) && <button type="button" onClick={() => { onChoose(''); setOpen(false); setMessage(''); }}>Clear</button>}
      {message && <span role="status">{message}</span>}
    </span>}
  </span>;
}

export function TileNumber({ value, onChoose, label, id, min, max, step, localOnly, disabled }: Field & {
  min?: string; max?: string; step?: string;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [message, setMessage] = useState('');
  function allowed(number: number) {
    if (min !== undefined && number < Number(min)) return false;
    if (max !== undefined && number > Number(max)) return false;
    return Number.isFinite(number) && (step !== '1' || Number.isInteger(number));
  }
  function suggestDigit(transcript: string) {
    const digit = spokenDigitSuggestion(transcript);
    return digit !== null && allowed(Number(digit)) ? digit : null;
  }
  function apply(input: string) {
    if (disabled) return;
    const numeric = spokenNumber(input) ?? '';
    const number = Number(numeric);
    if (!/^-?(?:\d+(?:\.\d*)?|\.\d+)$/.test(numeric) || !allowed(number)) {
      setMessage('Choose a valid amount' + (min !== undefined ? ' of at least ' + min : '') + (max !== undefined ? ' up to ' + max : '') + '.');
      return;
    }
    onChoose(String(number));
    setOpen(false);
    setMessage('');
  }
  return <span className="answer-tiles" data-value={String(value)} role="group" aria-label={label}>
    <button id={id} type="button" className="answer-summary" disabled={disabled} aria-expanded={open && !disabled} onClick={() => { setDraft(''); setOpen(!open); setMessage(''); }}>{String(value) || label}</button>
    {open && !disabled && <span className="answer-picker">
      <output aria-label={label + ' draft'}>{draft || 'Choose digits'}</output>
      <span className="answer-keypad">{['1','2','3','4','5','6','7','8','9','0', ...(step === '1' ? [] : ['.']), ...(min === undefined || Number(min) < 0 ? ['−'] : [])].map(key =>
        <button key={key} type="button" onClick={() => setDraft(previous => key === '−' ? (previous.startsWith('-') ? previous.slice(1) : '-' + previous) : (previous + key).slice(0, 24))}>{key}</button>)}
        <button type="button" onClick={() => setDraft(draft.slice(0, -1))}>⌫</button></span>
      <span className="answer-choices"><button type="button" disabled={!draft} onClick={() => apply(draft)}>Use amount</button>
        <button type="button" onClick={() => { onChoose(''); setOpen(false); }}>Clear</button>
        <SpeakAnswer label="Say amount" localOnly={localOnly} suggestAnswer={suggestDigit} onAnswer={apply}/></span>
      {message && <span role="status">{message}</span>}
    </span>}
  </span>;
}

export function TileDate({ value, onChoose, label, id, max, localOnly, disabled }: Field & { max?: string }) {
  const picker = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState('');
  function apply(raw: string) {
    if (disabled) return;
    const iso = spokenDate(raw);
    if (!iso) { setMessage('Use the calendar or say a month, day and year.'); return; }
    if (max && iso > max) { setMessage('Choose a date within the allowed range.'); return; }
    onChoose(iso); setMessage('');
  }
  return <span className="answer-tiles" data-value={String(value)} role="group" aria-label={label}>
    <span className="answer-choices"><span className="answer-calendar">
      <span aria-hidden="true">{value || 'Pick a date'}</span>
      <input type="date" ref={picker} id={id} disabled={disabled} aria-label={label} value={value} max={max} onClick={() => { try { picker.current?.showPicker?.(); } catch { /* Browser calendar remains available. */ } }} onChange={event => { onChoose(event.target.value); setMessage(''); }}/>
    </span>{!disabled && <SpeakAnswer label="Say date" localOnly={localOnly} onAnswer={apply}/>}</span>
    {message && <span role="status">{message}</span>}
  </span>;
}

