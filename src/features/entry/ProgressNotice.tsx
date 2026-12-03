import { planTracker } from './actionProgress';

export function ProgressNotice({ readable, pending }: { readable: boolean; pending: number }) {
  if (readable && !pending) return null;
  return <div className="fe-tracking-notice">
    <p role="status">{pending
      ? 'Some changes are kept only in this tab. Retry saving or download the plan before closing this tab.'
      : 'Browser storage is unavailable. Download your plan to keep a copy.'}</p>
    <button type="button" onClick={planTracker.retry}>Retry saving</button>
  </div>;
}
