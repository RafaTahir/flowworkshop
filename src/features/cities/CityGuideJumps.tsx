import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import { List, X } from 'lucide-react';
import SpeakAnswer from '../voice/SpeakAnswer';
import { CityGuideLinks } from './CityHubView';
import { businessJumps, cityGuideTabs, guideJumps, newYorkShortcuts, researchJumps, spokenGuideSection } from './cityGuideSections';
import type { ReleasedCityId } from '../../data/cityReleases';

export default function CityGuideJumps({ city, cityName, jump }: {
  city: ReleasedCityId; cityName: string; jump: (id: string) => void;
}) {
  const bar = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [current, setCurrent] = useState<string>(cityGuideTabs[0].id);
  const [open, setOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const headings = cityGuideTabs.map(({ id }) => document.getElementById(id)).filter((h): h is HTMLElement => !!h);
    let frame = 0;
    let width = window.innerWidth;
    let reading: Element | null = null;
    function update() {
      frame = 0;
      const height = bar.current?.offsetHeight ?? 0;
      const focused = document.activeElement;
      // A multi-column guide can grow by thousands of pixels on rotation. Keep a
      // focused heading or citation in view only while the reader is still there.
      if (width !== window.innerWidth && reading && reading === focused) reading.scrollIntoView({ block: 'start' });
      width = window.innerWidth;
      const rect = focused?.closest('.city-hub-body') && focused.getBoundingClientRect();
      reading = rect && rect.bottom > height && rect.top < window.innerHeight ? focused : null;
      const line = height + window.innerHeight * .16;
      const bottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1;
      const section = headings.filter(h => bottom || h.getBoundingClientRect().top <= line).pop();
      setCurrent(section?.id ?? cityGuideTabs[0].id);
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    const observer = new ResizeObserver(schedule);
    observer.observe(document.body);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    update();
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      cancelAnimationFrame(frame);
    };
  }, []);

  // Reveal the active tab horizontally without moving the page or changing browser history.
  useLayoutEffect(() => {
    const tab = bar.current?.querySelector<HTMLAnchorElement>('a[aria-current]');
    const row = tab?.parentElement;
    if (!tab || !row) return;
    const reveal = () => {
      if (row.contains(document.activeElement)) return;
      const left = tab.getBoundingClientRect().left - row.getBoundingClientRect().left;
      if (left < -1 || left + tab.offsetWidth > row.clientWidth + 1) row.scrollLeft += left;
    };
    reveal();
    const observer = new ResizeObserver(reveal);
    observer.observe(row);
    return () => observer.disconnect();
  }, [current]);

  function show(event: MouseEvent<HTMLButtonElement>) {
    event.currentTarget.focus({ preventScroll: true });
    setNotice('');
    setOpen(true);
    dialog.current?.showModal();
    dialog.current?.scrollTo(0, 0);
  }

  function go(id: string) {
    if (!dialog.current?.open) return;
    dialog.current.close();
    setOpen(false);
    if (city === 'new-york' && id.startsWith('/nyc/')) window.location.assign(id);
    else jump(id);
  }

  function accept(answer: string) {
    const id = spokenGuideSection(answer, city);
    if (id) return go(id);
    setNotice('Choose one section. Try saying “Spending” or tap a tile.');
    requestAnimationFrame(() => dialog.current?.querySelector<HTMLButtonElement>('.flow-voice button')?.focus());
  }

  return <div className="city-guide-bar" ref={bar}>
    <CityGuideLinks current={current}/>
    <button type="button" className="city-jump-open" aria-haspopup="dialog" onClick={show}>
      <List size={17} aria-hidden="true"/> Jump to
    </button>
    <dialog ref={dialog} className="city-report-dialog city-jump-dialog" aria-labelledby="city-jump-title"
      onClose={() => { if (!dialog.current?.open) { setOpen(false); setListening(false); } }}>
      <div className="city-report-panel">
        <div className="city-report-heading">
          <h2 id="city-jump-title">Jump to a section</h2>
          <button type="button" className="city-report-close" aria-label="Close section menu" onClick={() => dialog.current?.close()}>
            <X size={19} aria-hidden="true"/>
          </button>
        </div>
        {open && <div className="city-report-voice" data-active={listening}>
          {listening && <span>{city === 'new-york'
            ? 'Say a section or borough, like “Spending” or “Queens”.'
            : 'Say one section, like “Spending” or “Retail”.'}</span>}
          <SpeakAnswer label="Say a section" localOnly onActivityChange={active => {
            setListening(active);
            if (active) setNotice('');
          }} onAnswer={accept}/>
          {notice && <span role="status">{notice}</span>}
        </div>}
        {city === 'new-york' && <div className="city-jump-ny" role="group" aria-label="New York research">
          {newYorkShortcuts.map(link =>
            <a key={link.href} href={link.href} onClick={event => {
              if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
              if (link.href.startsWith('#')) {
                event.preventDefault();
                go(link.href.slice(1));
              } else dialog.current?.close();
            }}>{link.label}</a>)}
        </div>}
        {[
          { title: 'Market research', items: researchJumps },
          { title: 'Business opportunities', items: businessJumps(city) },
          { title: cityName + ' guide', items: guideJumps },
        ].map(({ title, items }) => <div key={title} role="group" aria-label={title}>
          <p className="city-hub-kicker">{title}</p>
          <div className={'city-report-tiles' + (items.length === 3 ? ' city-business-jumps' : '')}>
            {items.map(({ id, label }) =>
              <button key={id} type="button" onClick={() => go(id)}>{label}</button>)}
          </div>
        </div>)}
      </div>
    </dialog>
  </div>;
}
