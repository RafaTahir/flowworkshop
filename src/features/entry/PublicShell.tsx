import { Layers3, LockKeyhole } from 'lucide-react';
import { type ReactNode, useEffect, useRef } from 'react';
import { workspaceConfig } from '../client/workspaceConfig';
import './entry.css';

export function PublicShell({ route, children }: { route: string; children: ReactNode }) {
  const main = useRef<HTMLElement>(null);
  const previous = useRef(route.split('?')[0]);
  useEffect(() => {
    const next = route.split('?')[0];
    if (next !== previous.current) main.current?.focus({ preventScroll: true });
    previous.current = next;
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
