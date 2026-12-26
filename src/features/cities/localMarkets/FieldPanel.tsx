import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Activity, ArrowLeft, ArrowRight, Check, ChevronDown, Clock3, Delete, Download, Footprints,
  Mic, Minus, Pause, Play, Plus, ShoppingBag, Trash2, X,
} from 'lucide-react';
import { releasedCities } from '../../../data/cityReleases.ts';
import { downloadFile } from '../../../lib/downloadText.ts';
import { localRecognizer } from '../../voice/capture.ts';
import { markets } from './data.ts';
import { pairToken, type Pair } from './pairSelection.ts';
import {
  amountMinor, conversion, finished, formatSales, moneyFor, observationDuration, perRecordedHour, relevant, startTest,
  summarize, transition, zoneFor, type FieldTest, type Finished,
} from './fieldData.ts';
import { useFieldTests } from './useFieldTests.ts';
import FieldContext from './FieldContext.tsx';

const nameOf = (row: Pair) => markets[row.city].places[row.first][0];
const counts = ({ visitors, buyers }: FieldTest) =>
  visitors + (visitors === 1 ? ' person' : ' people') + ' · ' + buyers + (buyers === 1 ? ' buyer' : ' buyers');
const stamp = (row: FieldTest) => new Date(row.startedAt).toLocaleString('en-US', {
  timeZone: zoneFor(row.city), day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit',
});
function elapsed(ms: number) {
  if (ms > 0 && ms < 1000) return '<1 sec';
  const n = Math.max(0, Math.floor(ms / 1000));
  const two = (v: number) => String(v).padStart(2, '0');
  return (n >= 3600 ? Math.floor(n / 3600) + ':' : '') + two(Math.floor(n / 60) % 60) + ':' + two(n % 60);
}

function Timer({ row }: { row: FieldTest }) {
  const [time, tick] = useState(Date.now);
  const paused = row.pause?.since != null;
  useEffect(() => {
    if (paused) return;
    tick(Date.now());
    const id = window.setInterval(() => tick(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [paused]);
  return <span className="ft-clock"><Clock3 size={15} aria-hidden/>{elapsed(observationDuration(row, time))}</span>;
}

function Counter({ row, update, discard }: {
  row: FieldTest; update: (next: FieldTest) => void; discard: () => void;
}) {
  const paused = row.pause?.since != null;
  function control(key: 'visitors' | 'buyers', label: string, hint: string, icon: React.ReactNode) {
    const value = row[key];
    const atLimit = key === 'visitors' ? row.visitors >= 99999999 : row.visitors <= row.buyers;
    return <div className={'ft-tile ft-' + key}>
      <button type="button" className="ft-add" aria-label={hint} disabled={paused || atLimit}
        onClick={() => update(transition(row, { type: key, change: 1 }))}>
        {icon}<span>{label}</span><b>{value.toLocaleString('en-US')}</b>
        <span className="ft-plus"><Plus size={19} aria-hidden/>{key === 'visitors' ? 'Person' : 'Buyer'}</span>
      </button>
      <button type="button" className="ft-minus" disabled={paused || !value || (key === 'visitors' && value === row.buyers)}
        onClick={() => update(transition(row, { type: key, change: -1 }))}>
        <Minus size={15} aria-hidden/>Undo {key === 'visitors' ? 'person' : 'sale'}
      </button>
    </div>;
  }

  return <>
    <div className="ft-hero" data-paused={paused || undefined}>
      <div className="ft-line"><span className="ft-running" role="status">{paused ? 'Timer paused' : 'Counting'}</span><Timer row={row}/></div>
      <h2>{nameOf(row)}</h2>
      <div className="ft-rate" role="status">
        <b>{conversion(row.visitors, row.buyers)}</b> conversion
        <span className="ft-sr">{counts(row)}</span>
      </div>
      <div className="ft-meter" aria-hidden><i style={{ width: (row.visitors ? row.buyers / row.visitors * 100 : 0) + '%' }}/></div>
    </div>
    <div className="ft-tiles">
      {control('visitors', 'Foot traffic', 'Add one person', <Footprints size={23} aria-hidden/>)}
      {control('buyers', 'Sales', 'Add one buyer', <ShoppingBag size={23} aria-hidden/>)}
    </div>
    <p>{paused ? 'Resume when you’re ready to count again. Breaks are excluded from hourly rates.' :
      'Tap Person for each passerby. If they buy, also tap Buyer. Count each person once.'}</p>
    <div className="ft-counter-actions">
      <button type="button" className="ft-pause"
        onClick={() => update(transition(row, { type: paused ? 'continue' : 'pause', now: Date.now() }))}>
        {paused ? <Play size={17} aria-hidden/> : <Pause size={17} aria-hidden/>}
        {paused ? 'Resume timer' : 'Pause timer'}
      </button>
      <button type="button" className="ft-primary" onClick={() => update(transition(row, { type: 'stop', now: Date.now() }))}>
        Finish count <ArrowRight size={18} aria-hidden/>
      </button>
    </div>
    <div className="ft-line"><small>Counts autosave. Pause the timer during breaks.</small>
      <button type="button" className="ft-quiet" onClick={discard}>Discard</button></div>
  </>;
}

function Amount({ row, save, back }: {
  row: FieldTest; save: (amount: number | null) => void; back: () => void;
}) {
  const { currency, digits } = moneyFor(row.city);
  const [value, setValue] = useState(row.revenueMinor === null ? '' : (row.revenueMinor / 10 ** digits).toFixed(digits));
  const [recognition, setRecognition] = useState<Awaited<ReturnType<typeof localRecognizer>>>(null);
  const [speech, setSpeech] = useState('');
  const [listening, listen] = useState(false);
  useEffect(() => {
    let alive = true;
    let device: typeof recognition = null;
    void localRecognizer().then(rec => {
      if (!alive || !rec) return;
      device = rec;
      rec.onresult = event => {
        const text = event.results[0][0].transcript.trim().replace(/,/g, '');
        if (amountMinor(text, digits) === null) setSpeech('Try the number pad to enter the total.');
        else { setValue(text); setSpeech('Check the total before saving.'); }
      };
      rec.onend = () => listen(false);
      rec.onerror = () => { listen(false); setSpeech('Use the number pad to enter the total.'); };
      setRecognition(rec);
    });
    return () => {
      alive = false;
      if (device) {
        device.onresult = device.onerror = device.onend = null;
        device.abort();
      }
    };
  }, [digits]);

  const amount = amountMinor(value, digits);
  return <>
    <h2>{nameOf(row)}</h2>
    <p>{counts(row)} · {conversion(row.visitors, row.buyers)} conversion</p>
    {row.buyers > 0 ? <>
      <div className="ft-line"><h3>Sales total <small>Optional</small></h3>
        {recognition && <button type="button" className="ft-quiet" onClick={() => {
          if (listening) { recognition.stop(); return; }
          setSpeech('');
          try { recognition.start(); listen(true); } catch { setSpeech('Use the number pad.'); }
        }}><Mic size={16} aria-hidden/>{listening ? 'Listening…' : 'Say total'}</button>}
      </div>
      <output className="ft-amount">{currency} {value || '—'}</output>
      <div className="ft-keypad">
        {['1','2','3','4','5','6','7','8','9',digits ? '.' : '00','0','delete'].map(key =>
          <button key={key} type="button" aria-label={key === 'delete' ? 'Delete digit' : key} onClick={() => {
            setSpeech('');
            const next = key === 'delete' ? value.slice(0, -1) : ((key === '.' && !value ? '0' : value) + key).replace(/^0+(?=\d)/, '');
            if (!next || amountMinor(next, digits) !== null) setValue(next);
          }}>{key === 'delete' ? <Delete size={21} aria-hidden/> : key}</button>)}
      </div>
      <p role="status">{speech || 'Leave blank if you don’t know the amount. You can add it later.'}</p>
    </> : <p>No sales recorded. Revenue is {formatSales(row.city, 0)}.</p>}
    <button type="button" className="ft-primary" disabled={listening} onClick={() => save(amount)}>
      <Check size={18} aria-hidden/>{finished(row) ? 'Update total' : 'Save test'}
    </button>
    <button type="button" className="ft-quiet" onClick={back}><ArrowLeft size={16} aria-hidden/>{finished(row) ? 'Cancel' : 'Resume count'}</button>
  </>;
}

function Results({ pair, rows }: { pair: Pair; rows: Finished[] }) {
  const [hourly, setHourly] = useState(false);
  const stats = [pair.first, pair.second].map(index => {
    const group = rows.filter(row => row.first === index);
    return {
      name: markets[pair.city].places[index][0],
      ...summarize(group),
      durationForRate: group.every(row => observationDuration(row) > 0),
    };
  });
  const numbers = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 });
  const countText = (amount: number) => amount > 0 && amount < .1 ? '<0.1' : numbers.format(amount);
  const salesText = (amount: number) => (amount > 0 && amount < 1 ? '< ' : '') +
    formatSales(pair.city, amount > 0 && amount < 1 ? 1 : amount);
  const observed = (title: string, key: 'visitors' | 'buyers' | 'revenue', format: (value: number) => string) => {
    const sizes = stats.map(s => hourly ? perRecordedHour(s[key], s.durationForRate ? s.duration : 0) : s[key]);
    return {
      title: hourly ? title + ' / hr' : title,
      sizes: sizes.map(n => n ?? 0),
      values: sizes.map((n, i) => {
        if (key === 'revenue' && stats[i].missing) return 'Incomplete';
        return n === null ? '—' : format(n);
      }),
      maximum: Math.max(...sizes.map(n => n ?? 0)) || 1,
    };
  };
  const metrics = [
    { title: 'Conversion', values: stats.map(s => s.rate),
      sizes: stats.map(s => s.visitors ? s.buyers / s.visitors : 0), maximum: 1 },
    observed('Foot traffic', 'visitors', countText),
    observed('Sales · buyers', 'buyers', countText),
    observed('Revenue', 'revenue', salesText),
  ];
  return <div className="ft-results">
    <div className="ft-basis" role="group" aria-label="Compare results by">
      <button type="button" aria-pressed={!hourly} onClick={() => setHourly(false)}>Totals</button>
      <button type="button" aria-pressed={hourly} onClick={() => setHourly(true)}>Per hour</button>
    </div>
    <div className="ft-cols ft-result-sites">{stats.map(s => <div key={s.name}>
      <b>{s.name}</b>
      <small>{s.sessions ? s.sessions + (s.sessions === 1 ? ' test' : ' tests') + ' · ' + elapsed(s.duration) : 'No tests yet'}</small>
    </div>)}</div>
    {metrics.map(({ title, values, sizes, maximum }) => <div className="ft-measure" key={title} role="group" aria-label={title}>
      <span aria-hidden>{title}</span><div className="ft-cols">{stats.map((s, i) =>
        <div key={s.name}><span className="ft-sr">{s.name} </span><strong>{s.sessions ? values[i] : '—'}</strong>
          <div className="ft-meter" aria-hidden><i style={{ width: 100 * sizes[i] / maximum + '%' }}/></div>
        </div>)}</div>
    </div>)}
    <p>{hourly ? 'Hourly rates use time spent counting. Compare similar offers and times of day.' :
      'Compare similar offers and time slots. Use Per hour when your tests ran for different lengths.'}
      {' '}Conversion is buyers divided by foot traffic.</p>
    {hourly && stats.some(s => s.sessions && !s.durationForRate) && <p>Hourly rates need elapsed time for every test at a location.</p>}
    {stats.some(s => s.missing) && <p>Complete missing sales totals in the test history to see full revenue.</p>}
  </div>;
}

function ExportLog({ pair, rows }: { pair: Pair; rows: Finished[] }) {
  const [status, setStatus] = useState('');
  const busy = status === 'Preparing…';
  return <button className="ft-quiet" type="button" disabled={busy} onClick={async () => {
    setStatus('Preparing…');
    try {
      const { fieldWorkbook } = await import('./fieldWorkbook.ts');
      const bytes = await fieldWorkbook(pair, rows.map(row => ({ ...row, place: row.first })));
      downloadFile('flow-' + pair.city + '-' + pairToken(pair) + '-field-tests.xlsx',
        new Blob([new Uint8Array(bytes).buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
      setStatus('');
    } catch { setStatus('Download failed · retry'); }
  }}><Download size={16} aria-hidden/>{status || 'Export results to Excel'}</button>;
}

type FieldProps = { pair: Pair; close: () => void; choosePair: (first: number, second: number) => void };
function Recorder({ pair, close, choosePair }: FieldProps) {
  const { tests, message, change } = useFieldTests();
  const { city, first, second } = pair;
  const { places } = markets[city];
  const [period, setPeriod] = useState<'all' | 'today' | 'week'>('all');
  const [choose, setChoose] = useState<'first' | 'second'>();
  const [editing, setEditing] = useState<string>();
  const [deleting, setDeleting] = useState<string>();
  const [notice, announce] = useState('');
  const [showAll, setShowAll] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const [localNow, setLocalNow] = useState(Date.now);
  const here = (t: FieldTest, index: number) => t.city === city && t.first === index;
  const draft = tests.find(t => !finished(t) && (here(t, first) || here(t, second)));
  const active = tests.find(t => t.id === editing) ?? draft;
  const target = tests.find(t => t.id === deleting);
  const rows = active || target ? [] : relevant(tests, pair, period, localNow);
  const screen = target ? 'delete' : active?.status ?? 'home';

  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    const old = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      el.close();
      document.body.style.overflow = old;
    };
  }, []);
  useEffect(() => {
    if (body.current) body.current.scrollTop = 0;
    if (screen !== 'home') return;
    setLocalNow(Date.now());
    const timer = window.setInterval(() => setLocalNow(Date.now()), 60000);
    return () => window.clearInterval(timer);
  }, [screen]);

  function select(side: 'first' | 'second', index: number) {
    choosePair(side === 'first' ? index : first, side === 'second' ? index : second);
    setChoose(undefined);
    announce('');
  }
  function resume(row: FieldTest) {
    setEditing(row.id);
    announce('');
  }
  function save(row: FieldTest, amount: number | null) {
    if (!change(row, transition(row, { type: 'save', amount }))) return;
    setEditing(undefined);
    setPeriod('all');
    announce(finished(row) ? 'Sales total updated.' : 'Test recorded for ' + nameOf(row) + '.');
  }
  function start(index: number) {
    const existing = tests.find(t => here(t, index) && !finished(t));
    if (existing) { resume(existing); return; }
    const row = startTest(index === first ? pair : { city, first: second, second: first });
    if (change(null, row)) resume(row);
  }
  function remove(row: FieldTest) {
    if (!change(row, null)) return;
    setDeleting(undefined);
    setEditing(undefined);
    announce('Test removed.');
  }

  return <dialog className="ft-dialog" ref={dialog} aria-labelledby="ft-title"
    onCancel={event => { event.preventDefault(); close(); }}>
    <header className="ft-head">
      <div><Activity size={19} aria-hidden/><strong id="ft-title">Field test</strong><span>{releasedCities.find(c => c.id === city)?.name}</span></div>
      <button type="button" onClick={close} aria-label="Close field test"><X size={22} aria-hidden/></button>
    </header>
    <div className="ft-body" ref={body}>
      {message && <p role="alert" className="ft-alert">{message}</p>}
      {target ? <>
        <h2>{finished(target) ? 'Delete this test?' : 'Discard this count?'}</h2>
        <p>{nameOf(target)} · {stamp(target)} · {counts(target)}. This cannot be undone.</p>
        <button type="button" className="ft-primary" onClick={() => setDeleting(undefined)}>Keep test</button>
        <button type="button" className="ft-quiet ft-danger" onClick={() => remove(target)}>Delete permanently</button>
      </> : active ? active.status === 'count' ?
        <Counter row={active} update={next => change(active, next)} discard={() => setDeleting(active.id)}/> :
        <Amount key={active.id} row={active} save={amount => save(active, amount)}
          back={() => finished(active) ? setEditing(undefined) : change(active, transition(active, { type: 'resume', now: Date.now() }))}/> :
      <>
        <h2>Count on location</h2>
        <p>Choose a site and tap to count. Try the same offer for equal periods at both locations.</p>
        <div className="ft-sites">
          {(['first', 'second'] as const).map(side => {
            const index = pair[side];
            const label = places[index][0];
            const existing = tests.some(t => here(t, index) && !finished(t));
            return <div key={side}>
              <button type="button" aria-label={'Change ' + label} aria-expanded={choose === side}
                onClick={() => setChoose(choose === side ? undefined : side)}>
                {label}<ChevronDown size={16} aria-hidden/>
              </button>
              <button type="button" aria-label={(existing ? 'Resume ' : 'Start ') + label} onClick={() => start(index)}>
                {existing ? 'Resume' : 'Start'}<ArrowRight size={17} aria-hidden/>
              </button>
            </div>;
          })}
        </div>
        {choose && <div className="ft-options" role="group" aria-label="Choose a location">
          {places.map(([name], index) => <button type="button" key={name}
            disabled={index === pair[choose === 'first' ? 'second' : 'first']}
            aria-pressed={pair[choose] === index} onClick={() => select(choose, index)}>{name}</button>)}
        </div>}
        <small>Private to this browser. Shared links and public reports exclude your counts.</small>
        {notice && <p className="ft-success" role="status">{notice}</p>}
        <div className="ft-separator"/>
        <div className="ft-line"><h3>Your results</h3>
          <div className="ft-filters" role="group" aria-label="Results period">
            {([['today','Today'], ['week','7 days'], ['all','All']] as const).map(([id,label]) =>
              <button type="button" key={id} aria-pressed={period === id} onClick={() => { setPeriod(id); setShowAll(false); }}>{label}</button>)}
          </div>
        </div>
        {rows.length ? <>
          <Results pair={pair} rows={rows}/>
          <ExportLog pair={pair} rows={rows}/>
          <h3>Test history</h3>
          <small>By local start time · {zoneFor(city).replace('_', ' ')}</small>
          <ul className="ft-history">{rows.slice(0, showAll ? undefined : 4).map(row => <li key={row.id}>
            <div className="ft-line"><strong>{nameOf(row)}</strong><span>{conversion(row.visitors, row.buyers)}</span></div>
            <small>{stamp(row)} · {elapsed(observationDuration(row))} counted</small>
            <p>{counts(row)}</p>
            <div className="ft-line">
              {row.buyers ? <button className="ft-quiet" type="button" onClick={() => resume(row)}>
                {row.revenueMinor === null ? 'Add sales total' : 'Edit ' + formatSales(city, row.revenueMinor)}
              </button> : <span>{formatSales(city, 0)}</span>}
              <button className="ft-remove" type="button" aria-label={'Delete ' + nameOf(row) + ' test'} onClick={() => setDeleting(row.id)}>
                <Trash2 size={16} aria-hidden/></button>
            </div>
          </li>)}</ul>
          {rows.length > 4 && <button type="button" className="ft-quiet" onClick={() => setShowAll(!showAll)}>
            {showAll ? 'Show fewer' : 'Show all ' + rows.length + ' tests'}</button>}
        </> : <p className="ft-empty">No completed tests for this period. Start a count above to see foot traffic, sales and conversion here.</p>}
        <FieldContext pair={pair}/>
      </>}
    </div>
  </dialog>;
}

export default function FieldPanel(props: FieldProps) {
  return createPortal(<Recorder {...props}/>, document.body);
}
