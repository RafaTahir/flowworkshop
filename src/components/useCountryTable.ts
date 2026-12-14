import { useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';

// A narrow table shows the sticky label and one complete country. Size it from
// the available panel width so browser zoom and narrow side panels work too.
export function useCountryTable(count: number) {
  const tableScroll = useRef<HTMLDivElement>(null);
  const step = useRef(0);
  const [column, setColumn] = useState(0);
  const [paged, setPaged] = useState(false);
  const [overflows, setOverflows] = useState(false);
  useLayoutEffect(() => {
    const el = tableScroll.current;
    if (!el || count === 0) { setOverflows(false); setPaged(false); return; }
    const active = () => step.current ? Math.min(count - 1, Math.max(0, Math.round(el.scrollLeft / step.current))) : 0;
    const sync = () => setColumn(active());
    const resize = () => {
      const width = el.clientWidth;
      if (!width) return;
      const previous = active();
      const narrow = width < 500;
      if (narrow) {
        const label = Math.min(128, Math.round(width * .36));
        step.current = width - label;
        el.style.setProperty('--country-label', label + 'px');
        el.style.setProperty('--country-column', step.current + 'px');
        el.style.setProperty('--country-table', (label + step.current * count) + 'px');
        el.dataset.paged = '';
        el.scrollLeft = previous * step.current;
      } else {
        step.current = 0;
        delete el.dataset.paged;
      }
      setPaged(narrow && count > 1);
      setOverflows(el.scrollWidth > width + 1);
      sync();
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    el.addEventListener('scroll', sync, { passive: true });
    return () => {
      observer.disconnect();
      el.removeEventListener('scroll', sync);
    };
  }, [count]);

  function goTo(index: number) {
    const el = tableScroll.current;
    if (!el || !step.current) return;
    el.scrollLeft = Math.min(count - 1, Math.max(0, index)) * step.current;
  }

  function navigate(event: KeyboardEvent<HTMLDivElement>) {
    if (!paged || event.target !== event.currentTarget || event.altKey || event.ctrlKey || event.metaKey) return;
    const next = { ArrowRight: column + 1, ArrowLeft: column - 1, Home: 0, End: count - 1 };
    if (!Object.prototype.hasOwnProperty.call(next, event.key)) return;
    event.preventDefault();
    goTo(next[event.key as keyof typeof next]);
  }
  return { tableScroll, paged, column, goTo, navigate, overflows };
}
