import { Layers3, LockKeyhole } from 'lucide-react';
import { type ReactNode, useEffect, useRef } from 'react';
import { workspaceConfig } from '../client/workspaceConfig';
import { atlasBasePath } from '../nyc/boroughAtlasRoute';
import './entry.css';

function focusAtlasTopic(main: HTMLElement) {
  // The atlas may still be loading inside Suspense when the guide closes.
  let frame = 0;
  const observer = new MutationObserver(findTopic);
  function findTopic() {
    const topic = main.querySelector<HTMLButtonElement>('.nyc-map-tools button[aria-pressed="true"]');
    if (!topic) return;
    observer.disconnect();
    frame = requestAnimationFrame(() => {
      if (location.hash || !topic.isConnected || document.activeElement !== main) return;
      topic.focus({ preventScroll: true });
      topic.scrollIntoView({ block: 'center', inline: 'nearest' });
    });
  }
  observer.observe(main, { childList: true, subtree: true });
  findTopic();
  return () => {
    observer.disconnect();
    cancelAnimationFrame(frame);
  };
}

export function PublicShell({ route, children }: { route: string; children: ReactNode }) {
  const main = useRef<HTMLElement>(null);
  const previous = useRef(route.split('?')[0]);
  useEffect(() => {
    const next = route.split('?')[0];
    const from = previous.current;
    previous.current = next;
    if (next === from || !main.current) return;
    main.current.focus({ preventScroll: true });
    if (from === '#/nyc/investing' && next === '#' + atlasBasePath && !location.hash) {
      return focusAtlasTopic(main.current);
    }
  }, [route]);
  return <div className="fe-shell">
    <a className="fe-skip" href="#fe-content" onClick={event => { event.preventDefault(); main.current?.focus(); }}>Skip to content</a>
    <header className="fe-top"><div className="fe-wrap fe-top-inner">
      <a className="fe-brand" href="/#/" aria-label="Flow home"><Layers3 strokeWidth={2.5} aria-hidden="true"/>Flow<span className="fe-brand-dot">.</span></a>
      <nav aria-label="Main navigation"><a href="/#/markets" aria-current={route.startsWith('#/markets') ? 'page' : undefined}>Markets</a><a href="/#/nyc/sources" aria-current={route.startsWith('#/nyc/sources') ? 'page' : undefined}>Sources</a><a href="/#/saved" aria-current={route === '#/saved' ? 'page' : undefined}>Saved work</a>{workspaceConfig && <a className="fe-client-link" href="/#/client"><LockKeyhole size={15}/>Client workspace</a>}</nav>
    </div></header>
    <main id="fe-content" ref={main} tabIndex={-1} className="fe-main">{children}</main>
    <footer className="fe-footer fe-wrap"><a href="/#/" className="fe-brand"><Layers3 size={22}/>Flow.</a><div><a href="/#/markets">Markets</a><a href="/#/nyc/sources">Sources</a><a href="/#/saved">Saved work</a>{workspaceConfig && <a href="/#/client">Client workspace</a>}</div></footer>
  </div>;
}
