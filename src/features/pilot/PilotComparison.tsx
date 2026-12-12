import { useCallback, useEffect, useRef, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { TileDate, TileNumber } from '../voice/AnswerTiles';
import SpeakAnswer from '../voice/SpeakAnswer';
import { downloadText } from '../../lib/downloadText';
import { downloadPrivatePilotPdf } from './pilotExports';
import { downloadPrivatePilotWorkbook } from './pilotWorkbooks';
import { blankPilot, channels, decisions, fields, metricText, pilotExport, pilotMetrics, pilotProblem, type PilotValues } from './pilotMath';
import './pilot.css';

interface StoredTrial { arm: 'A' | 'B'; revision: number; observations: PilotValues }
const arms = ['A','B'] as const;
const table = 'flow_pilot_trials';

export default function PilotComparison({client, workspaceId, canEdit}: {client: SupabaseClient; workspaceId: string; canEdit: boolean}) {
  const [open,setOpen] = useState(false);
  const [rows,setRows] = useState<StoredTrial[] | null>(null);
  const [draft,setDraft] = useState<{ arm:'A'|'B'; revision:number; value:PilotValues } | null>(null);
  const [busy,setBusy] = useState(false);
  const [status,setStatus] = useState('');
  const [stale,setStale] = useState(false);
  const latestRequest = useRef<symbol | null>(null);
  const fetchRows = useCallback(async () => {
    const id = Symbol();
    latestRequest.current = id;
    const {data,error} = await client.from(table).select('arm,revision,observations').eq('workspace_id',workspaceId);
    if (latestRequest.current !== id) return null;
    if (error) { setRows(null); setStatus('Could not load the pilot results. Retry when the workspace is connected.'); return null; }
    const next = (data ?? []) as StoredTrial[];
    setRows(next);
    return next;
  },[client,workspaceId]);
  useEffect(() => {
    if (open) { void fetchRows().catch(() => setStatus('Could not reach the private workspace.')); }
    return () => { latestRequest.current = null; };
  },[fetchRows,open]);
  useEffect(() => {
    if (!draft) return;
    const leave = (event: Event) => {
      if (!window.confirm('Leave without saving this pilot edit?')) event.preventDefault();
    };
    const unload = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('flow:before-navigate',leave); window.addEventListener('beforeunload',unload);
    return () => { window.removeEventListener('flow:before-navigate',leave); window.removeEventListener('beforeunload',unload); };
  },[draft]);

  const trial = (arm:'A'|'B') => rows?.find(row => row.arm === arm);
  function change(value: Partial<PilotValues>) {
    if (busy || stale) return;
    setDraft(old => old && { ...old,value:{ ...old.value,...value } });
    setStatus('');
  }
  async function save() {
    if (!draft || busy || !canEdit || stale) return;
    const problem = pilotProblem(draft.value);
    if (problem) { setStatus(problem); return; }
    setBusy(true);
    try {
      const {data,error} = await client.rpc('save_flow_pilot_trial', {p_workspace:workspaceId,p_arm:draft.arm,p_revision:draft.revision,p_values:draft.value});
      if (error) throw error;
      if (data === 0) { setStale(true); setStatus('This pilot changed on another device. Discard this draft and reopen the saved trial to review the changes.'); await fetchRows(); return; }
      if (!Number.isInteger(data) || data < 1) throw new Error('Missing saved revision');
      const saved = {arm:draft.arm,revision:data,observations:draft.value};
      setRows(previous => [...(previous??[]).filter(row => row.arm !== draft.arm),saved]);
      setDraft(null); setStatus('Pilot results saved to this workspace.');
    } catch { setStatus('Could not save. Verify your editor access or connection and try again.'); }
    finally { setBusy(false); }
  }
  async function exportSaved(format: 'pdf' | 'xlsx' | 'text') {
    setBusy(true);
    try {
      const latest = await fetchRows();
      if (!latest?.length) { setStatus('Save a pilot observation before exporting.'); return; }
      const A = latest.find(row => row.arm === 'A')?.observations ?? blankPilot();
      const B = latest.find(row => row.arm === 'B')?.observations ?? blankPilot();
      const filename = 'flow-private-pilot-comparison.txt';
      try {
        if (format === 'pdf') await downloadPrivatePilotPdf(filename, [A, B]);
        else if (format === 'xlsx') await downloadPrivatePilotWorkbook(filename, [A, B]);
        else downloadText(filename, pilotExport([A, B]));
        setStatus('Exported the latest saved pilot results.');
      } catch { setStatus('Could not start the download.'); }
    } catch { setStatus('Could not verify access to the saved results.'); }
    finally { setBusy(false); }
  }
  return <section className="flow-pilot">
    <button className="flow-pilot-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>Compare subscription pilots</button>
    {open && <div>
      <p>Compare two opt-in cohorts. Set the price and targets before the test, then add observed totals through a chosen date.</p>
      {rows && <div className="flow-pilot-pair">{arms.map(arm => {
        const row = trial(arm); const value = row?.observations ?? blankPilot();
        return <article key={arm}><h3>Pilot {arm}</h3><p>{value.channel} · {row ? value.decision : 'Awaiting data'}</p>
          <p>Monthly price <strong>{metricText(value.price,'USD')}</strong></p>
          {value.observedOn && <p>Observed through {value.observedOn}</p>}
          <dl>{pilotMetrics(value).map(metric => <div key={metric.name}><dt>{metric.name}</dt><dd>{metricText(metric.actual,metric.unit)} <small> / target {metricText(metric.target,metric.unit)}</small></dd></div>)}</dl>
          {canEdit && <button disabled={!!draft || busy} onClick={() => { setDraft({arm,revision:row?.revision ?? 0,value:{...value}}); setStale(false); setStatus(''); }}>Edit pilot {arm}</button>}
        </article>;
      })}</div>}
      {canEdit && draft && <section aria-label={'Edit pilot ' + draft.arm}><h3>Edit pilot {draft.arm}</h3>
        <div role="group" aria-label="Acquisition channel"><strong>Acquisition channel</strong><div className="flow-pilot-choices">{channels.map(channel => <button key={channel} disabled={busy} aria-pressed={draft.value.channel === channel} onClick={() => change({channel})}>{channel}</button>)}</div>
          <SpeakAnswer localOnly label="Say a channel" onAnswer={text => { const channel=channels.find(item => item.toLowerCase()===text.trim().toLowerCase()); if (channel) change({channel}); else setStatus('Choose the matching channel tile.'); }}/></div>
        {(['Assumptions','Observed results'] as const).map(group => <details key={group}><summary>{group}</summary>
          {fields.filter(field => field.group === group).map(field => <div className="flow-pilot-field" key={field.key}>
            <strong>{field.label}</strong><TileNumber localOnly disabled={busy || stale} label={field.label} value={String(draft.value[field.key] ?? '')} min="0" max={field.unit === 'percent' ? '100' : '1000000000'} step={field.unit === 'count' ? '1' : 'any'} onChoose={text => change({[field.key]:text === '' ? undefined : Number(text)})}/>
          </div>)}
          {group === 'Observed results' && <div className="flow-pilot-field"><strong>Observed through</strong><TileDate localOnly disabled={busy || stale} label="Observed through" value={draft.value.observedOn ?? ''} max={new Date().toLocaleDateString('en-CA')} onChoose={value => change({observedOn:value || undefined})}/></div>}
        </details>)}
        <div role="group" aria-label="Pilot decision"><strong>Decision</strong><div className="flow-pilot-choices">{decisions.map(decision => <button key={decision} disabled={busy} aria-pressed={draft.value.decision === decision} onClick={() => change({decision})}>{decision}</button>)}</div></div>
        <div className="flow-pilot-choices"><button disabled={busy || stale} onClick={() => void save()}>Save pilot</button><button disabled={busy} onClick={() => {setDraft(null);setStale(false);setStatus('Draft discarded.');}}>Discard draft</button></div>
      </section>}
      {!draft && <div className="flow-pilot-choices">
        <button disabled={busy} onClick={() => {setStatus('');void fetchRows().catch(() => setStatus('Could not reload results.'));}}>Reload saved results</button>
        <button disabled={busy || !rows?.length} onClick={() => void exportSaved('pdf')}>Download pilot comparison PDF</button>
        <button disabled={busy || !rows?.length} onClick={() => void exportSaved('xlsx')}>Download editable Excel</button>
        <button disabled={busy || !rows?.length} title="Download plain text" onClick={() => void exportSaved('text')}>
          Download pilot comparison<span aria-hidden="true"> (.txt)</span>
        </button>
      </div>}
      <p role="status" aria-live="polite">{status}</p>
    </div>}
  </section>;
}
