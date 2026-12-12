import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { ArrowDownToLine, ArrowLeft, ArrowUpRight, Lock, LogOut, RefreshCw } from 'lucide-react';
import type { Session, SupabaseClient } from '@supabase/supabase-js';
import SpeakAnswer from '../voice/SpeakAnswer';
import PilotComparison from '../pilot/PilotComparison';
import { privateSupabase } from './privateSupabase';
import {
  DECISION_STATUSES, MAX_OUTCOME_LENGTH, STATUS_LABELS, getOutcome, readAccessLink, readProgress, readWorkspace, workspaceText,
  type AccessLink, type Decision, type DecisionOutcome, type Workspace, type WorkspaceRole,
} from './workspaceModel';
import './ClientWorkspace.css';

interface Assignment {
  role: WorkspaceRole;
  workspace: Workspace;
}

interface Draft {
  value: DecisionOutcome;
  base: DecisionOutcome;
  revision: number;
}

const WORKSPACE_COLUMNS = 'id,title,summary,decisions,progress,revision,updated_at';

function ClientShell({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return <div className="flow-client">
    <header className="flow-client-nav">
      <a href="#/" className="flow-client-home"><ArrowLeft size={16} aria-hidden="true" /> Explore Flow</a>
      {action}
    </header>
    <main id="private-workspace">{children}</main>
  </div>;
}

function AccessCard({ children }: { children: ReactNode }) {
  return <section className="flow-client-access">
    <Lock size={24} aria-hidden="true" />
    <h1>Private client workspace</h1>
    {children}
  </section>;
}

function readAssignments(value: { role: string; flow_workspaces: unknown }[]): Assignment[] {
  return value.flatMap(row => {
    if ((row.role !== 'editor' && row.role !== 'viewer') || row.flow_workspaces == null) return [];
    return [{ role: row.role, workspace: readWorkspace(row.flow_workspaces) }];
  });
}

function DecisionEditor({ assignment, decision, client, onUpdate, onRecheck, onDirty, blockEdits }: {
  assignment: Assignment;
  decision: Decision;
  client: SupabaseClient;
  onUpdate: (workspace: Workspace) => void;
  onRecheck: () => void;
  onDirty: (key: string, dirty: boolean) => void;
  blockEdits: boolean;
}) {
  const { workspace, role } = assignment;
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [editingText, setEditingText] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const name = useId();
  const stored = getOutcome(workspace, decision.id);
  const current = draft?.value ?? stored;
  const dirty = !!draft && (draft.value.status !== draft.base.status || draft.value.outcome !== draft.base.outcome);
  const conflict = dirty && draft.revision !== workspace.revision;

  useEffect(() => {
    onDirty(name, dirty && role === 'editor');
    return () => onDirty(name, false);
  }, [dirty, name, onDirty, role]);

  function change(value: Partial<DecisionOutcome>) {
    const next = { ...current, ...value };
    const base = draft?.base ?? stored;
    setDraft(next.status === base.status && next.outcome === base.outcome ? null : { value: next, base, revision: draft?.revision ?? workspace.revision });
    setError('');
    setMessage('');
  }

  function applyResult(row: { revision: number; progress: unknown; updated_at: string }) {
    onUpdate({ ...workspace, revision: row.revision, updatedAt: row.updated_at, progress: readProgress(row.progress, workspace.decisions) });
  }

  async function save() {
    if (!draft || !dirty || conflict || saving || blockEdits) return;
    if (current.status === 'complete' && !current.outcome.trim()) {
      setError('Add the outcome before marking the decision complete.');
      return;
    }

    setSaving(true);
    setError('');
    setMessage('');
    try {
      const { data, error } = await client.rpc('save_flow_workspace_decision', {
        p_workspace_id: workspace.id,
        p_decision_id: decision.id,
        p_expected_revision: draft.revision,
        p_status: draft.value.status,
        p_outcome: draft.value.outcome.trim(),
      }).single();
      if (error || !data) throw new Error('Save failed');
      const row = data as { result: string; revision: number; progress: unknown; updated_at: string };
      if (row.result === 'saved') {
        applyResult(row);
        setDraft(null);
        setMessage('Outcome saved to the workspace.');
      } else if (row.result === 'denied') {
        setError('Your workspace permissions changed.');
        onRecheck();
      } else if (row.result === 'conflict') {
        applyResult(row);
      } else {
        setError('The workspace could not accept this outcome. Check the status and note, then try again.');
      }
    } catch {
      setError('Could not save. Your edit is still here. Check your connection and try again.');
    } finally {
      setSaving(false);
    }
  }

  return <details className="flow-client-decision">
    <summary><span>{decision.title}</span><span className="flow-client-status" data-status={stored.status}>{STATUS_LABELS[stored.status]}</span></summary>
    <div className="flow-client-decision-body">
      <h3>{decision.question}</h3>
      <p>{decision.context}</p>
      <p className="flow-client-gate"><strong>Decision gate</strong> {decision.gate}</p>
      {decision.sources.length > 0 && <ul className="flow-client-sources" aria-label="Supporting sources">{decision.sources.map(source => <li key={source.url}>
        <a href={source.url} target="_blank" rel="noopener noreferrer">{source.title} <ArrowUpRight size={14} aria-hidden="true" /></a><span>{source.scope}</span>
      </li>)}</ul>}
      {role === 'editor' ? <div className="flow-client-form">
        <fieldset className="flow-client-choices">
          <legend>Status</legend>
          {DECISION_STATUSES.map(status => <button key={status} type="button" className="flow-client-button" disabled={saving || blockEdits}
            aria-pressed={current.status === status} onClick={() => change({ status })}>{STATUS_LABELS[status]}</button>)}
        </fieldset>
        {editingText ? <>
          <label htmlFor={`${name}-outcome`}>Correct the outcome</label>
          <textarea id={`${name}-outcome`} rows={4} maxLength={MAX_OUTCOME_LENGTH} value={current.outcome} disabled={saving || blockEdits} onChange={event => change({ outcome: event.currentTarget.value })} />
          <p className="flow-client-input-count">{current.outcome.length} / {MAX_OUTCOME_LENGTH}</p>
        </> : <p className="flow-client-gate"><strong>Outcome or next action</strong> {current.outcome || 'Pending'}</p>}
        {!saving && !blockEdits && <><SpeakAnswer localOnly maxLength={MAX_OUTCOME_LENGTH} onAnswer={answer => change({ outcome: answer })} />
          {!!decision.choices.length && <fieldset className="flow-client-choices"><legend>Use a suggested answer</legend>
            {decision.choices.map(choice => <button key={choice} type="button" className="flow-client-button" aria-pressed={current.outcome === choice}
              onClick={() => change({ outcome: choice })}>{choice}</button>)}
          </fieldset>}
          <button type="button" className="flow-client-button" aria-expanded={editingText} onClick={() => setEditingText(value => !value)}>{editingText ? 'Done editing text' : 'Correct outcome text'}</button>
        </>}
        {conflict && <section className="flow-client-conflict" aria-label="Concurrent edit">
          <p role="alert">Someone saved the workspace after you started editing. Review the latest outcome before saving yours.</p>
          <p><strong>Latest saved:</strong> {STATUS_LABELS[stored.status]}{stored.outcome && ` · ${stored.outcome}`}</p>
          <button type="button" className="flow-client-button" onClick={() => setDraft(null)}>Use saved outcome</button>
          <button type="button" className="flow-client-button" onClick={() => setDraft({ value: current, base: stored, revision: workspace.revision })}>Keep my edit</button>
        </section>}
        {error && <p role="alert" className="flow-client-error">{error}</p>}
        {message && <p role="status">{message}</p>}
        <button type="button" className="flow-client-button flow-client-primary" disabled={!dirty || conflict || saving || blockEdits} onClick={() => void save()}>{saving ? 'Saving…' : 'Save outcome'}</button>
      </div> : <p className="flow-client-gate"><strong>Saved outcome</strong> {stored.outcome || 'Pending'}</p>}
    </div>
  </details>;
}

function WorkspacePortal({ client, userId, signOut, signingOut, signOutError }: {
  client: SupabaseClient; userId: string; signOut: () => void; signingOut: boolean; signOutError: string;
}) {
  const [assignments, setAssignments] = useState<Assignment[] | null>(null);
  const [selectedId, setSelectedId] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [syncIssue, setSyncIssue] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportIssue, setExportIssue] = useState('');
  const latest = useRef(0);
  const unsaved = useRef(new Set<string>());

  const markDirty = useCallback((key: string, dirty: boolean) => {
    if (dirty) unsaved.current.add(key);
    else unsaved.current.delete(key);
  }, []);

  const refresh = useCallback(async (visible = false) => {
    const request = ++latest.current;
    if (visible) setSyncing(true);
    try {
      const { data, error } = await client.from('flow_workspace_members')
        .select(`role,flow_workspaces(${WORKSPACE_COLUMNS})`).eq('user_id', userId);
      if (error) throw error;
      const found = readAssignments(data ?? []);
      if (request !== latest.current) return null;
      setAssignments(previous => found.map(assignment => {
        const cached = previous?.find(item => item.workspace.id === assignment.workspace.id)?.workspace;
        return cached && cached.revision > assignment.workspace.revision ? { ...assignment, workspace: cached } : assignment;
      }));
      setSyncIssue(false);
      return found;
    } catch {
      if (request === latest.current) setSyncIssue(true);
      return null;
    } finally {
      if (request === latest.current) setSyncing(false);
    }
  }, [client, userId]);

  useEffect(() => {
    const refreshWhenVisible = () => { if (document.visibilityState === 'visible') void refresh(); };
    const beforeUnload = (event: BeforeUnloadEvent) => { if (unsaved.current.size) event.preventDefault(); };
    const confirmNavigation = (event: Event) => {
      if (unsaved.current.size && !window.confirm('Leave the workspace and discard your unsaved outcomes?')) event.preventDefault();
    };
    void refresh();
    const timer = window.setInterval(refreshWhenVisible, 30000);
    document.addEventListener('visibilitychange', refreshWhenVisible);
    window.addEventListener('beforeunload', beforeUnload);
    window.addEventListener('flow:before-navigate', confirmNavigation);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refreshWhenVisible);
      window.removeEventListener('beforeunload', beforeUnload);
      window.removeEventListener('flow:before-navigate', confirmNavigation);
      latest.current += 1;
    };
  }, [refresh]);

  const assignment = assignments?.find(item => item.workspace.id === selectedId) ?? assignments?.[0];
  const changeWorkspace = (id: string) => {
    if (window.dispatchEvent(new CustomEvent('flow:before-navigate', { cancelable: true }))) setSelectedId(id);
  };
  const leave = () => {
    if (window.dispatchEvent(new CustomEvent('flow:before-navigate', { cancelable: true }))) signOut();
  };

  async function exportSaved(id: string) {
    setExporting(true);
    setExportIssue('');
    try {
      const checked = await refresh();
      const authorized = checked?.find(item => item.workspace.id === id);
      if (authorized) {
        const { downloadReportPdf } = await import('../../lib/textReportPdf');
        const { workspace } = authorized;
        await downloadReportPdf('flow-private-strategy.pdf', { title: workspace.title, subtitle: 'Private strategy brief', lines: workspaceText(workspace) });
      }
    } catch { setExportIssue('The PDF could not download. Try again.'); }
    finally { setExporting(false); }
  }

  const signOutButton = <button className="flow-client-button" type="button" onClick={leave} disabled={signingOut}><LogOut size={16} aria-hidden="true" /> {signingOut ? 'Signing out…' : 'Sign out'}</button>;

  return <ClientShell action={signOutButton}>
    {signOutError && <div className="flow-client-sync" role="alert">{signOutError}</div>}
    {syncIssue && <div className="flow-client-sync" role="alert">Could not verify the latest workspace access. <button className="flow-client-button" type="button" disabled={syncing} onClick={() => void refresh(true)}>Retry sync</button></div>}
    {!assignment && <AccessCard>
      {assignments ? <p>There are no workspaces assigned to this sign-in. Ask your administrator to confirm your access.</p>
        : !syncIssue && <p role="status">Checking your workspace access…</p>}
    </AccessCard>}
    {assignment && <div className="flow-client-workspace">
      <div className="flow-client-heading">
        <div><p className="flow-client-eyebrow"><Lock size={15} aria-hidden="true" /> Private client workspace</p>
          <h1>{assignment.workspace.title}</h1><p>{assignment.workspace.summary}</p></div>
        <div className="flow-client-actions">
          <button className="flow-client-button" type="button" disabled={syncing} onClick={() => void refresh(true)}><RefreshCw size={16} aria-hidden="true" /> {syncing ? 'Checking…' : 'Sync now'}</button>
          <button className="flow-client-button" type="button" disabled={exporting || syncing || syncIssue} onClick={() => void exportSaved(assignment.workspace.id)}><ArrowDownToLine size={16} aria-hidden="true" /> {exporting ? 'Preparing PDF…' : 'Download saved brief (PDF)'}</button>
          {exportIssue && <p role="status">{exportIssue}</p>}
        </div>
      </div>
      {assignments && assignments.length > 1 && <fieldset className="flow-client-choices flow-client-switch"><legend>Workspace</legend>
        {assignments.map(({ workspace }) => <button key={workspace.id} type="button" className="flow-client-button"
          aria-pressed={workspace.id === assignment.workspace.id} onClick={() => changeWorkspace(workspace.id)}>{workspace.title}</button>)}
      </fieldset>}
      <p className="flow-client-saved" role="status">
        {assignment.workspace.decisions.filter(decision => getOutcome(assignment.workspace, decision.id).status === 'complete').length} of {assignment.workspace.decisions.length} decisions complete
        {' · '}Version {assignment.workspace.revision}{assignment.role === 'viewer' && ' · View access'}
      </p>
      <PilotComparison key={assignment.workspace.id} client={client} workspaceId={assignment.workspace.id} canEdit={assignment.role === 'editor'} />
      {[...new Set(assignment.workspace.decisions.map(decision => decision.phase))].map(phase => <section key={phase} className="flow-client-phase">
        <h2>{phase}</h2>
        {assignment.workspace.decisions.filter(decision => decision.phase === phase).map(decision => <DecisionEditor
          key={`${assignment.workspace.id}/${decision.id}`} assignment={assignment} decision={decision} client={client} blockEdits={syncIssue || signingOut} onDirty={markDirty}
          onRecheck={() => void refresh()} onUpdate={workspace => setAssignments(current => current?.map(item => (
            item.workspace.id === workspace.id && item.workspace.revision <= workspace.revision ? { ...item, workspace } : item
          )) ?? null)} />)}
      </section>)}
    </div>}
  </ClientShell>;
}

function ClientSession({ client }: { client: SupabaseClient }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [link, setLink] = useState<AccessLink | null>(null);
  const [error, setError] = useState('');
  const [opening, setOpening] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState('');

  useEffect(() => {
    const read = () => {
      const hash = window.location.hash;
      if (!hash.startsWith('#/client?')) return;
      window.history.replaceState(null, '', '#/client');
      try {
        setLink(readAccessLink(hash));
        setError('');
      } catch (error) {
        setLink(null);
        setError(error instanceof Error ? error.message : 'This access link is invalid.');
      }
    };
    read();
    window.addEventListener('hashchange', read);
    const { data: { subscription } } = client.auth.onAuthStateChange((_event, current) => setSession(current));
    return () => {
      subscription.unsubscribe();
      window.removeEventListener('hashchange', read);
    };
  }, [client]);

  async function openInvite() {
    if (!link || opening) return;
    setOpening(true);
    setError('');
    try {
      const { data, error } = await client.auth.verifyOtp({ token_hash: link.tokenHash, type: link.type });
      if (error && (!error.status || error.status >= 500)) {
        setError('Could not open the workspace. Check your connection and try again.');
      } else if (error || !data.session) {
        setError('This access link is expired or has already been used. Ask your administrator for a new link.');
      } else {
        setSession(data.session);
        setLink(null);
      }
    } catch {
      setError('Could not open the workspace. Check your connection and try again.');
    } finally {
      setOpening(false);
    }
  }

  async function signOut() {
    setSigningOut(true);
    setSignOutError('');
    try {
      const { error } = await client.auth.signOut({ scope: 'local' });
      if (error) throw error;
      setSession(null);
      setError('');
    } catch {
      setSignOutError('Could not sign out. Check your connection and try again.');
    } finally {
      setSigningOut(false);
    }
  }

  if (session && !link) return <WorkspacePortal key={session.user.id} client={client} userId={session.user.id} signOut={() => void signOut()} signingOut={signingOut} signOutError={signOutError} />;

  return <ClientShell><AccessCard>
    {!link && !error && session === undefined ? <p role="status">Checking your sign-in…</p> : <p>{link ? 'Continue with the access link you opened.' : 'Open the sign-in link your workspace administrator shared.'}</p>}
    {error && <p role="alert" className="flow-client-error">{error}</p>}
    {link && <button className="flow-client-button flow-client-primary" type="button" disabled={opening} onClick={() => void openInvite()}>{opening ? 'Opening…' : 'Open workspace'}</button>}
    {link && session && <button type="button" className="flow-client-button" onClick={() => setLink(null)}>Continue current session</button>}
  </AccessCard></ClientShell>;
}

export default function ClientWorkspace() {
  useEffect(() => {
    if (!privateSupabase && window.location.hash.startsWith('#/client?')) window.history.replaceState(null, '', '#/client');
  }, []);
  if (privateSupabase) return <ClientSession client={privateSupabase} />;
  return <ClientShell><AccessCard>
    <p>This deployment offers public market research. For your team’s decisions and pilot results, use the invitation from your workspace administrator.</p>
    <a className="flow-client-button flow-client-primary" href="#/entry/new-york">Open the public NYC plan</a>
  </AccessCard></ClientShell>;
}
