import { useState } from 'react';
import type { useMarketShortlist } from '../hooks/useMarketShortlist';
import './MarketShortlistRecovery.css';

type Props = { shortlist: ReturnType<typeof useMarketShortlist> };
export default function MarketShortlistRecovery({ shortlist }: Props) {
  const [downloadMessage, setDownloadMessage] = useState('');
  if (shortlist.status === 'saved') return null;
  const download = (kind: 'draft' | 'original', raw: string) => {
    try {
      const url = URL.createObjectURL(new Blob([raw], { type: kind === 'draft' ? 'application/json;charset=utf-8' : 'text/plain;charset=utf-8' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `flow-sea-shortlist-${kind}.${kind === 'draft' ? 'json' : 'txt'}`;
      try { link.click(); } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
      setDownloadMessage('Download requested. Check your browser’s downloads.');
    } catch { setDownloadMessage('Download could not start. Keep this tab open and try again.'); }
  };
  return <section className="sea-shortlist-recovery" aria-label="SEA shortlist recovery">
    <div role="status"><strong>SEA shortlist: {shortlist.status === 'conflict' ? 'saved copy changed' : shortlist.status === 'unreadable' ? 'saved copy cannot be read' : 'not saved on this browser'}</strong>
      <p>Your current selection stays in this tab. Saved data is never automatically merged or replaced. Download your draft before closing this tab or loading another copy.</p></div>
    <div className="sea-shortlist-recovery-actions">
      <button type="button" onClick={() => download('draft', shortlist.draftText())}>Download current draft</button>
      {shortlist.original !== null && <button type="button" onClick={() => download('original', shortlist.original!)}>Download original saved text</button>}
      <button type="button" onClick={() => {
        if (window.confirm('Load the latest saved SEA shortlist instead of this tab’s selection? Download your current draft first if you need to keep it.')) shortlist.loadLatest();
      }}>Load latest saved copy</button>
      {shortlist.status === 'unreadable' ? <button type="button" onClick={() => {
        if (window.confirm('Replace the unreadable saved SEA shortlist with this tab’s current selection? This overwrites the original saved text. Download the original first if you need to keep it.')) shortlist.replaceUnreadable();
      }}>Replace unreadable saved copy</button> : <button type="button" onClick={shortlist.retry}>{shortlist.hasDraft ? 'Retry saving current draft' : 'Check storage again'}</button>}
    </div>
    {downloadMessage && <p role="status">{downloadMessage}</p>}
  </section>;
}
