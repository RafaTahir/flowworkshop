export const DECISION_STATUSES = ['planned', 'in_progress', 'blocked', 'complete'] as const;
export const MAX_OUTCOME_LENGTH = 2000;

export type DecisionStatus = typeof DECISION_STATUSES[number];
export type WorkspaceRole = 'editor' | 'viewer';

export const STATUS_LABELS: Record<DecisionStatus, string> = {
  planned: 'Planned',
  in_progress: 'In progress',
  blocked: 'Blocked',
  complete: 'Complete',
};

export interface DecisionOutcome {
  status: DecisionStatus;
  outcome: string;
}

interface Source {
  title: string;
  url: string;
  scope: string;
}

export interface Decision {
  id: string;
  title: string;
  phase: string;
  question: string;
  context: string;
  gate: string;
  choices: string[];
  sources: Source[];
}

export interface Workspace {
  id: string;
  title: string;
  summary: string;
  revision: number;
  updatedAt: string;
  decisions: Decision[];
  progress: Record<string, DecisionOutcome>;
}

export interface AccessLink {
  tokenHash: string;
  type: 'invite' | 'email';
}

export function readAccessLink(hash: string): AccessLink | null {
  if (!hash.startsWith('#/client?')) return null;
  const params = new URLSearchParams(hash.slice('#/client?'.length));
  const tokens = params.getAll('token_hash');
  const types = params.getAll('type');
  const [tokenHash] = tokens;
  const [type] = types;
  if (tokens.length !== 1 || types.length !== 1 || !/^[A-Za-z0-9_-]{32,256}$/.test(tokenHash) || (type !== 'invite' && type !== 'email')) {
    throw new Error('This access link is incomplete. Open a current link from your workspace administrator.');
  }
  return { tokenHash, type };
}

function object(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || !value || Array.isArray(value)) throw new Error('Invalid workspace record.');
  return value as Record<string, unknown>;
}

function string(value: unknown): string {
  if (typeof value !== 'string') throw new Error('Invalid workspace text.');
  return value;
}

function list<T>(value: unknown, read: (item: unknown) => T): T[] {
  if (!Array.isArray(value)) throw new Error('Invalid workspace list.');
  return value.map(read);
}

function readSource(value: unknown): Source {
  const source = object(value);
  const url = new URL(string(source.url));
  if (url.protocol !== 'https:' || url.username || url.password) throw new Error('Invalid workspace source URL.');
  return { title: string(source.title), url: url.href, scope: string(source.scope) };
}

function readDecision(value: unknown): Decision {
  const decision = object(value);
  const id = string(decision.id);
  if (!/^[a-z0-9-]{1,80}$/.test(id)) throw new Error('Invalid workspace decision ID.');
  return {
    id,
    title: string(decision.title),
    phase: string(decision.phase),
    question: string(decision.question),
    context: string(decision.context),
    gate: string(decision.gate),
    choices: list(decision.choices, string),
    sources: list(decision.sources, readSource),
  };
}

export function readProgress(value: unknown, decisions: readonly Decision[]): Record<string, DecisionOutcome> {
  const entries = object(value);
  return Object.fromEntries(decisions.flatMap(({ id }) => {
    if (!Object.prototype.hasOwnProperty.call(entries, id)) return [];
    const entry = object(entries[id]);
    const status = string(entry.status) as DecisionStatus;
    if (!DECISION_STATUSES.includes(status)) throw new Error('Invalid workspace decision status.');
    return [[id, { status, outcome: string(entry.outcome) }] as const];
  }));
}

export function readWorkspace(value: unknown): Workspace {
  const row = object(value);
  const decisions = list(row.decisions, readDecision);
  if (!decisions.length || new Set(decisions.map(({ id }) => id)).size !== decisions.length) throw new Error('Invalid workspace decisions.');
  const revision = row.revision;
  if (typeof revision !== 'number' || !Number.isSafeInteger(revision) || revision < 0) throw new Error('Invalid workspace revision.');
  return {
    id: string(row.id),
    title: string(row.title),
    summary: string(row.summary),
    revision,
    updatedAt: string(row.updated_at),
    decisions,
    progress: readProgress(row.progress, decisions),
  };
}

export function getOutcome(workspace: Workspace, id: string): DecisionOutcome {
  if (Object.prototype.hasOwnProperty.call(workspace.progress, id)) return workspace.progress[id];
  return { status: 'planned', outcome: '' };
}

export function workspaceText(workspace: Workspace): string {
  return [workspace.title, workspace.summary, `Saved version ${workspace.revision} · ${workspace.updatedAt}`, ...workspace.decisions.flatMap(decision => {
    const result = getOutcome(workspace, decision.id);
    return ['', `${decision.phase} · ${decision.title}`, decision.question, decision.context, `Decision gate: ${decision.gate}`,
      `Status: ${STATUS_LABELS[result.status]}`, `Outcome: ${result.outcome || 'Pending'}`,
      ...decision.sources.map(source => `${source.title} · ${source.scope}\n${source.url}`)];
  })].join('\n');
}
