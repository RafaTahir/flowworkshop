import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Pause, Play, RotateCcw, X } from 'lucide-react';
import { createPassage, fetchScene, type Pose } from './passageRenderer';
import './passage.css';

const start: Pose = { progress: 0, yaw: 0, pitch: -.06, zoom: 1 };
const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));
type State = 'loading' | 'ready' | 'unavailable' | 'error';

export default function Passage({ dismiss }: { dismiss: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const slider = useRef<HTMLInputElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<State>('loading');
  const [playing, setPlaying] = useState(false);
  const controls = useRef<{ toggle: () => void; reset: () => void; move: (progress: number) => void }>();
  const exit = useRef(dismiss);
  const requestClose = useRef<() => void>();
  exit.current = dismiss;

  useEffect(() => {
    const node = dialog.current!;
    const address = location.href;
    const { scrollX, scrollY } = window;
    node.showModal();
    close.current?.focus();
    let mounted = true;
    let ownsEntry = false;
    let closing = false;
    const back = () => {
      ownsEntry = false;
      closing = true;
      // The browser can still restore an old URL fragment after popstate.
      // Keep the background inert until that navigation finishes.
      requestAnimationFrame(() => {
        if (!mounted) return;
        node.close();
        exit.current();
        if (location.href === address && (window.scrollX !== scrollX || window.scrollY !== scrollY))
          window.scrollTo({ left: scrollX, top: scrollY, behavior: 'instant' });
      });
    };
    requestClose.current = () => {
      if (closing) return;
      closing = true;
      if (ownsEntry && history.state?.flowStreet) history.back();
      else back();
    };
    // Keep the original page, section, camera and scroll position intact.
    queueMicrotask(() => {
      if (!mounted || !node.open || closing) return;
      history.pushState({ ...history.state, flowStreet: true }, '', location.href);
      ownsEntry = true;
    });
    window.addEventListener('popstate', back);
    return () => {
      mounted = false;
      window.removeEventListener('popstate', back);
      node.close();
      if (ownsEntry && !closing && history.state?.flowStreet) history.back();
    };
  }, []);

  useEffect(() => {
    const surface = canvas.current!;
    const controller = new AbortController();
    const { signal } = controller;
    const contacts = new Map<number, { x: number; y: number }>();
    const pose = { ...start };
    let renderer: ReturnType<typeof createPassage> | undefined;
    let frame = 0;
    let automatic = false;
    let previous = 0;
    let resize = true;

    function play(next: boolean) {
      automatic = next;
      previous = 0;
      setPlaying(next);
      if (next) request();
    }
    function paint(time: number) {
      frame = 0;
      if (!renderer || document.hidden || signal.aborted) return;
      if (!renderer.available()) { request(); return; }
      if (automatic) {
        if (previous) pose.progress = Math.min(1, pose.progress + Math.min(70, time - previous) / 12500);
        previous = time;
        if (pose.progress === 1) play(false);
      }
      if (resize) { renderer.resize(); resize = false; }
      renderer.draw(pose);
      if (slider.current) slider.current.value = String(Math.round(pose.progress * 100));
      if (automatic) request();
    }
    function request() { if (!frame && renderer && !signal.aborted) frame = requestAnimationFrame(paint); }
    function move(value: number) {
      play(false);
      pose.progress = clamp(value, 0, 1);
      request();
    }
    function look(dx: number, dy: number) {
      pose.yaw = clamp(pose.yaw + dx, -.44, .44);
      pose.pitch = clamp(pose.pitch + dy, -.41, .33);
      request();
    }
    function zoom(factor: number) {
      pose.zoom = clamp(pose.zoom * factor, 1, 2);
      request();
    }
    function reset() {
      Object.assign(pose, start);
      move(0);
    }
    controls.current = { reset, move, toggle() {
      if (pose.progress >= 1) pose.progress = 0;
      play(!automatic);
    } };
    const observer = new ResizeObserver(() => { resize = true; request(); });
    observer.observe(surface);
    surface.addEventListener('pointerdown', e => {
      if (e.button !== 0 || contacts.size >= 2) return;
      surface.setPointerCapture(e.pointerId);
      contacts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }, { signal });
    surface.addEventListener('pointermove', e => {
      const point = contacts.get(e.pointerId);
      if (!point) return;
      const other = contacts.size === 2 && [...contacts.values()].find(p => p !== point);
      if (other) {
        const prev = Math.hypot(point.x - other.x, point.y - other.y);
        if (prev > 3) zoom(Math.hypot(e.clientX - other.x, e.clientY - other.y) / prev);
      } else {
        const scale = 1.45 / (Math.max(surface.clientWidth, surface.clientHeight) * pose.zoom);
        look((point.x - e.clientX) * scale, (point.y - e.clientY) * scale);
      }
      point.x = e.clientX;
      point.y = e.clientY;
    }, { signal });
    const release = (e: PointerEvent) => contacts.delete(e.pointerId);
    surface.addEventListener('lostpointercapture', release, { signal });
    surface.addEventListener('pointercancel', release, { signal });
    surface.addEventListener('pointerup', release, { signal });
    surface.addEventListener('wheel', e => {
      e.preventDefault();
      const delta = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 500 : 1);
      if (e.ctrlKey) zoom(Math.exp(-delta * .01));
      else move(pose.progress + delta / 1600);
    }, { passive: false, signal });
    surface.addEventListener('keydown', e => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      switch (e.key) {
        case 'ArrowRight': look(.055, 0); break;
        case 'ArrowLeft': look(-.055, 0); break;
        case 'ArrowUp': move(pose.progress + .05); break;
        case 'ArrowDown': move(pose.progress - .05); break;
        case 'Home': reset(); break;
        case '+': case '=': zoom(1.12); break;
        case '-': zoom(1/1.12); break;
        default: return;
      }
      e.preventDefault();
    }, { signal });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) play(false);
      else request();
    }, { signal });
    surface.addEventListener('webglcontextlost', () => {
      cancelAnimationFrame(frame);
      play(false);
      setState('error');
    }, { signal });
    const small = matchMedia('(pointer: coarse), (max-width: 760px)').matches ||
      navigator.hardwareConcurrency <= 4 || ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8) <= 4;
    const timeout = window.setTimeout(() => {
      controller.abort();
      setState('error');
    }, 30000);
    async function init() {
      try {
        if (typeof WebGL2RenderingContext === 'undefined') { setState('unavailable'); return; }
        const data = await fetchScene(small, signal);
        if (signal.aborted) return;
        renderer = createPassage(surface, data, small);
        paint(performance.now());
        setState('ready');
      } catch {
        if (!signal.aborted) setState('error');
      } finally { clearTimeout(timeout); }
    }
    void init();
    return () => {
      controller.abort();
      clearTimeout(timeout);
      cancelAnimationFrame(frame);
      observer.disconnect();
      renderer?.dispose();
      controls.current = undefined;
    };
  }, [attempt]);

  return <dialog ref={dialog} className="passage" aria-labelledby="passage-title"
    data-state={state} onCancel={event => { event.preventDefault(); requestClose.current?.(); }}>
    <canvas key={attempt} ref={canvas} tabIndex={state === 'ready' ? 0 : -1}
      aria-label="Artillery Passage in 3D. Up and down arrows walk. Left and right look around. Plus and minus zoom. Home resets."/>
    <div className="passage-title">
      <p>Spitalfields · London</p>
      <h2 id="passage-title">Artillery Passage</h2>
      <a href="/earth/credits.html#artillery" target="_blank" rel="noreferrer">
        June 2024 scan by David Fletcher <ArrowUpRight size={14} aria-hidden="true"/>
      </a>
    </div>
    <button className="passage-close" type="button" ref={close} aria-label="Close street view" onClick={() => requestClose.current?.()}><X/></button>
    {state !== 'ready' ? <div className="passage-status" role="status">
      {state === 'loading' ? <><span/>Opening the 3D scan…</> :
        state === 'unavailable' ? 'This street view needs WebGL 2. Close to return to London.' : <>
          <p>Couldn’t load this street view.</p>
          <button type="button" onClick={() => {
            close.current?.focus();
            setState('loading');
            setAttempt(n => n + 1);
          }}>Retry</button>
        </>}
    </div> : <div className="passage-controls">
      <p>Drag to look around · {playing ? 'Walking' : 'Slide to walk'}</p>
      <div>
        <button type="button" aria-label={playing ? 'Pause walk' : 'Play walk'} onClick={() => controls.current?.toggle()}>
          {playing ? <Pause size={20}/> : <Play size={20} fill="currentColor"/>}
        </button>
        <input ref={slider} type="range" min={0} max={100} step={1} defaultValue={0} aria-label="Walk along Artillery Passage"
          onInput={e => controls.current?.move(e.currentTarget.valueAsNumber / 100)}/>
        <button type="button" aria-label="Reset street view" onClick={() => controls.current?.reset()}><RotateCcw size={19}/></button>
      </div>
    </div>}
  </dialog>;
}
