import { useState } from 'react';
import { ChevronDown, FileSpreadsheet, FileText } from 'lucide-react';
import { TileNumber } from '../voice/AnswerTiles';
import { estimateExpenses, expenseFields, expenseLimits, initialPilotExpenses, type ExpenseKey, type PilotExpenses } from './pilotExpenses';
import './pilotExpenseEstimate.css';

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const filename = 'flow-nyc-pilot-expenses';

function Estimate({ inputs }: { inputs: PilotExpenses }) {
  const totals = estimateExpenses(inputs);
  if (totals.status === 'invalid') return <p>Check the price and subscriber count. Billings must be below $10 trillion.</p>;
  if (totals.status === 'incomplete') {
    const missing = expenseFields.filter(field => inputs[field.key] === undefined);
    return <>
      <strong>{missing.length} {missing.length === 1 ? 'amount' : 'amounts'} left</strong>
      <progress value={expenseFields.length - missing.length} max={expenseFields.length} aria-label="Amounts set"/>
      <p>Choose each amount to see what remains. Enter zero only for a confirmed zero cost.</p>
    </>;
  }
  const { billings, expenses, remaining } = totals;
  const peak = Math.max(billings, expenses, 1);
  return <>
    <span>{remaining < 0 ? 'Monthly shortfall' : remaining === 0 ? 'Billings match expenses' : 'Amount remaining'}</span>
    <strong>{money.format(Math.abs(remaining))}</strong>
    <dl>{([['Subscription billings', billings], ['Listed expenses', expenses]] as const).map(([label, value]) =>
      <div key={label}><dt>{label}</dt><dd>{money.format(value)}</dd>
        <div aria-hidden="true"><i style={{ width: 100 * value / peak + '%' }}/></div>
      </div>)}</dl>
    <p>One payment per subscriber. Excludes other operating costs, taxes and refunds.</p>
  </>;
}

export default function PilotExpenseEstimate() {
  const [inputs, setInputs] = useState<PilotExpenses>(initialPilotExpenses);
  const [editing, setEditing] = useState<{ key: ExpenseKey; text: string } | null>(null);
  const [voice, setVoice] = useState(false);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const status = estimateExpenses(inputs).status;

  async function save(type: 'pdf' | 'xlsx') {
    setBusy(true);
    setMessage('Preparing your file…');
    try {
      if (type === 'pdf') {
        const [{ pilotExpensesPdf }, { downloadFile }] = await Promise.all([import('./pilotExpensesPdf'), import('../../lib/downloadText')]);
        const bytes = new Uint8Array(pilotExpensesPdf(inputs));
        downloadFile(filename + '.pdf', new Blob([bytes], { type: 'application/pdf' }));
      } else {
        const [{ pilotExpensesWorkbook }, { downloadSelectionWorkbook }] = await Promise.all([
          import('./investingBenchmarksWorkbook'), import('../../lib/selectionWorkbook'),
        ]);
        await downloadSelectionWorkbook(filename + '.xlsx', pilotExpensesWorkbook(inputs));
      }
      setMessage((type === 'pdf' ? 'Estimate' : 'Workbook') + ' sent to downloads.');
    } catch {
      setMessage('Could not prepare your file. Try again.');
    } finally { setBusy(false); }
  }

  return <details className="fi-study fi-expenses" onToggle={event => {
    if (!event.currentTarget.open) { setEditing(null); setVoice(false); }
  }}>
    <summary id="fi-pilot-expenses"><strong>Estimate pilot expenses</strong><ChevronDown size={21} aria-hidden="true"/></summary>
    <div className="fi-expense-body">
      <div className="fi-expense-assumptions">
        <h3>One month of stock screening</h3>
        <p>Tap or say your own amounts in USD. The $5 price is a starting point. Nothing here changes your pilot records.</p>
        {expenseFields.map(({ key, label, hint }) => {
          const value = inputs[key];
          const active = editing?.key === key;
          const id = 'fi-expense-' + key;
          const isCount = key === 'subscribers';
          return <div className="fi-expense-line" key={key}>
            <label htmlFor={id}>{label.replace(' (USD)', '')}</label>
            <TileNumber id={id} label={isCount ? 'Set count' : 'Set amount'} localOnly
              value={value === undefined ? '' : isCount ? value.toLocaleString('en-US') : money.format(value)}
              {...expenseLimits(key)} quantity={isCount ? 'count' : 'usd'} describedBy={active ? id + '-hint' : undefined}
              disabled={busy || (!!editing && !active)}
              keypad={{
                draft: active ? editing.text : null,
                onDraftChange: text => {
                  setMessage('');
                  setEditing(text === null ? null : { key, text });
                  if (text === null) {
                    setVoice(false);
                    requestAnimationFrame(() => document.getElementById(id)?.focus({ preventScroll: true }));
                  }
                },
                onVoiceActivityChange: setVoice,
              }}
              onChoose={raw => setInputs(previous => ({ ...previous, [key]: raw === '' ? undefined : Number(raw) }))}/>
            {active && <small id={id + '-hint'}>{hint}</small>}
          </div>;
        })}
      </div>
      <div className="fi-expense-preview">
        <div className="fi-expense-result" role="status" aria-atomic="true">
          <span className="fi-expense-kicker">NYC · Your scenario</span>
          <Estimate inputs={inputs}/>
        </div>
        <div className="fi-expense-actions">
          <button type="button" className="fe-button fe-ink" disabled={busy || !!editing || status !== 'ready'} onClick={() => save('pdf')}>
            <FileText size={17} aria-hidden="true"/>Save estimate (PDF)
          </button>
          <button type="button" className="fe-button" disabled={busy || !!editing || status === 'invalid'} onClick={() => save('xlsx')}>
            <FileSpreadsheet size={17} aria-hidden="true"/>Edit in Excel
          </button>
        </div>
        <p role="status">{message || (editing ? voice ? 'Review your spoken amount before saving.' : 'Apply or cancel this amount before saving.'
          : 'Save a copy before leaving. Excel keeps any unknown amounts blank.')}</p>
      </div>
    </div>
  </details>;
}
