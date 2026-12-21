import { createElement as el, useState } from 'react';
import { Bookmark, BookmarkCheck, Check, Download, Link2 } from 'lucide-react';
import { PairDownloads } from './PairDownloads.ts';
import { pairPath, samePair, type Pair } from './pairSelection.ts';
import { useSavedPairs } from './useSavedPairs.ts';

const icon = { size: 17, 'aria-hidden': true, strokeWidth: 1.8 } as const;

export function PairActions({ pair }: { pair: Pair }) {
  const { items, issue, setSaved } = useSavedPairs();
  const saved = items.some(item => samePair(item, pair));
  const [copy, setCopy] = useState<'copied' | 'manual'>();
  const [notice, setNotice] = useState('');
  const [open, setOpen] = useState(false);
  // Only the public location names go into the URL.
  const link = new URL(pairPath(pair), window.location.origin).href;

  async function copyPair() {
    setNotice('');
    try {
      await navigator.clipboard.writeText(link);
      setCopy('copied');
    } catch {
      setCopy('manual');
    }
  }

  return el('div', { className: 'nm-tools' },
    el('div', { className: 'nm-buttons', role: 'group', 'aria-label': 'Keep this comparison' },
      el('button', { type: 'button', 'aria-pressed': saved, onClick: () => {
        setCopy(undefined);
        if (setSaved(pair, !saved)) setNotice(saved ? 'Removed from Saved work.' : 'Pair saved in this browser.');
      } }, el(saved ? BookmarkCheck : Bookmark, icon), saved ? 'Saved' : 'Save pair'),
      el('button', { type: 'button', onClick: copyPair }, el(copy === 'copied' ? Check : Link2, icon),
        copy === 'copied' ? 'Link copied' : 'Copy link'),
      el('button', { type: 'button', 'aria-expanded': open, onClick: () => setOpen(!open) },
        el(Download, icon), 'Export')),
    open && el(PairDownloads, { pair }),
    el('div', { className: 'nm-feedback', role: 'status' },
      copy === 'manual' ? el('span', null, 'Select and copy this link to share the pair. ', el('a', { href: link }, link)) :
        copy === 'copied' ? 'Link copied for this pair.' : issue || notice,
      saved && !copy && !issue && el('a', { href: '/#/saved' }, 'Open Saved work')));
}
