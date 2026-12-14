import { Children, isValidElement, useRef, useState, type ReactNode, type RefObject } from 'react';
import SpeakAnswer from './SpeakAnswer';
import { numericTileSuggestion, numericTileValue, spokenDate, spokenNumber, type NumericTileLimits } from './spokenValues';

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

export type NumberKeypad = {
  draft: string | null;
  onDraftChange: (draft: string | null) => void;
  onVoiceActivityChange: (active: boolean) => void;
};

export function TileNumber({ value, onChoose, label, id, min, max, step, quantity, localOnly, disabled, keypad, describedBy }: Field & NumericTileLimits & {
  keypad?: NumberKeypad;
  describedBy?: string;
}) {
  const [standaloneDraft, setStandaloneDraft] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const summary = useRef<HTMLButtonElement>(null);
  const draft = keypad ? keypad.draft : standaloneDraft;
  const open = draft !== null;
  const setDraft = keypad?.onDraftChange ?? setStandaloneDraft;
  const limits = { min, max, step, quantity };
  function editDraft(edit: (previous: string) => string) {
    if (keypad) keypad.onDraftChange(edit(draft ?? ''));
    else setStandaloneDraft(previous => edit(previous ?? ''));
  }
  function close() {
    setDraft(null);
    setMessage('');
  }
  function apply(input: string) {
    if (disabled) return;
    const number = numericTileValue(input, limits);
    if (number === null) {
      const hint = quantity === 'usd' ? 'Use US dollars with up to two decimal places, like 12.50.' : 'Use a whole number.';
      const range = quantity && min !== undefined && max !== undefined
        ? ' Enter a value from ' + Number(min).toLocaleString('en-US') + ' to ' + Number(max).toLocaleString('en-US') + '.' : '';
      setMessage(quantity ? hint + range : 'Choose a valid amount' + (min !== undefined ? ' of at least ' + min : '') + (max !== undefined ? ' up to ' + max : '') + '.');
      return;
    }
    onChoose(String(number));
    close();
  }
  return <span className="answer-tiles" data-value={String(value)} role="group" aria-label={label}>
    <button ref={summary} id={id} type="button" className="answer-summary" disabled={disabled} aria-expanded={open && !disabled}
      aria-describedby={describedBy} onClick={() => { setDraft(open ? null : ''); setMessage(''); }}>{String(value) || label}</button>
    {open && !disabled && <span className="answer-picker">
      <output aria-label={label + ' draft'}>{draft || 'Choose digits'}</output>
      <span className="answer-keypad">{['1','2','3','4','5','6','7','8','9','0', ...(step === '1' || quantity === 'count' ? [] : ['.']), ...(!quantity && (min === undefined || Number(min) < 0) ? ['−'] : [])].map(key =>
        <button key={key} type="button" onClick={() => editDraft(previous => key === '−' ? (previous.startsWith('-') ? previous.slice(1) : '-' + previous) : (previous + key).slice(0, 24))}>{key}</button>)}
        <button type="button" onClick={() => editDraft(previous => previous.slice(0, -1))}>⌫</button></span>
      <span className="answer-choices"><button type="button" disabled={!draft} onClick={() => apply(draft ?? '')}>Use amount</button>
        <button type="button" onClick={() => { onChoose(''); close(); }}>Clear</button>
        {keypad && <button type="button" onClick={() => { close(); summary.current?.focus(); }}>Cancel amount</button>}
        <SpeakAnswer label="Say amount" localOnly={localOnly} suggestAnswer={answer => numericTileSuggestion(answer, limits)} onAnswer={apply}
          onActivityChange={keypad?.onVoiceActivityChange}/></span>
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

