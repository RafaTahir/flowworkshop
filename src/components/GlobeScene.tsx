import { useEffect, useRef, useState } from 'react';
import type { GlobeInstance } from 'globe.gl';
import CanvasGlobe from './CanvasGlobe';
import { EARTH_TEXTURES, type EarthLayer } from '../lib/globeProjection';
import { GLOBE_CITIES, type GlobeCity } from '../data/globeCities';

export interface GlobeHandle {
  zoom: (direction: number) => void;
  reset: () => void;
  rotate: (direction: number) => void;
}
interface Props {
  layer?: EarthLayer;
  selected: GlobeCity | null;
  region: string;
  spinning: boolean;
  onSelect: (city: GlobeCity) => void;
  onHover: (city: GlobeCity | null) => void;
  onInteract: () => void;
  controlsRef: React.MutableRefObject<GlobeHandle | null>;
}
const REGION_VIEWS: Record<string, { lat: number; lng: number }> = {
  All: { lat: 20, lng: 90 }, Asia: { lat: 22, lng: 105 }, Europe: { lat: 47, lng: 12 },
  Americas: { lat: 16, lng: -85 }, Africa: { lat: -5, lng: 20 }, Oceania: { lat: -25, lng: 140 },
  'Middle East': { lat: 25, lng: 48 },
};
const LABELS = new Set(['singapore', 'tokyo', 'dubai', 'london', 'new-york', 'san-francisco', 'sydney', 'sao-paulo', 'cape-town']);

export default function GlobeScene({ layer = 'day', selected, region, spinning, onSelect, onHover, onInteract, controlsRef }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const globe = useRef<GlobeInstance | null>(null);
  const latest = useRef({ selected, region, spinning, onSelect, onHover, onInteract });
  latest.current = { selected, region, spinning, onSelect, onHover, onInteract };
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const reducedMotion = useRef(window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    // Skip the large GPU renderer on devices that cannot create WebGL2.
    try {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) { setStatus('failed'); return; }
      probe.getExtension('WEBGL_lose_context')?.loseContext();
    } catch { setStatus('failed'); return; }
    let disposed = false;
    let observer: ResizeObserver | undefined;
    let visibility: (() => void) | undefined;
    let contextCanvas: HTMLCanvasElement | undefined;
    let contextLost: ((event: Event) => void) | undefined;
    const abort = new AbortController();
    const duration = () => reducedMotion.current ? 0 : 1100;
    const fly = (city: GlobeCity | null, activeRegion: string) => {
      const view = city ? { lat: city.lat, lng: city.lng, altitude: .68 } : { ...(REGION_VIEWS[activeRegion] || REGION_VIEWS.All), altitude: activeRegion === 'All' ? 2.1 : 1.65 };
      globe.current?.pointOfView(view, duration());
    };
    Promise.all([import('globe.gl'), fetch('/globe/countries.json', { signal: abort.signal }).then(response => {
      if (!response.ok) throw new Error('Geography unavailable');
      return response.json();
    })]).then(([{ default: Globe }, countries]) => {
      if (disposed) return;
      const world = new Globe(element, { animateIn: !reducedMotion.current, rendererConfig: { alpha: true, antialias: true, powerPreference: 'low-power' } });
      globe.current = world;
      world.width(element.clientWidth).height(element.clientHeight)
        .backgroundColor('rgba(0,0,0,0)').globeImageUrl(EARTH_TEXTURES[layer]).showAtmosphere(true).atmosphereColor('#4dc8dd').atmosphereAltitude(.17)
        .polygonsData(countries.features).polygonAltitude(.0015).polygonCapColor('rgba(0,0,0,0)')
        .polygonSideColor('rgba(0,0,0,0)').polygonStrokeColor('#8dbfc933').polygonsTransitionDuration(0)
        .htmlElementsData([...GLOBE_CITIES]).htmlLat('lat').htmlLng('lng').htmlAltitude(.015)
        .htmlTransitionDuration(0).htmlElement(data => {
          const city = data as GlobeCity;
          const button = document.createElement('button');
          button.type = 'button';
          button.className = `globe-pin${LABELS.has(city.id) ? ' has-label' : ''}${city.countryId ? ' is-sea' : ''}`;
          button.dataset.city = city.id;
          button.setAttribute('aria-label', `Explore ${city.name}, ${city.country}`);
          const dot = document.createElement('span'); dot.className = 'globe-pin-dot'; dot.setAttribute('aria-hidden', 'true');
          const label = document.createElement('span'); label.className = 'globe-pin-label'; label.textContent = city.name;
          button.append(dot, label);
          button.addEventListener('pointerdown', event => event.stopPropagation());
          button.addEventListener('click', event => { event.stopPropagation(); latest.current.onSelect(city); });
          button.addEventListener('mouseenter', () => { world.controls().autoRotate = false; latest.current.onHover(city); });
          button.addEventListener('mouseleave', () => { world.controls().autoRotate = latest.current.spinning && !latest.current.selected && !reducedMotion.current; latest.current.onHover(null); });
          button.addEventListener('focus', () => { latest.current.onInteract(); latest.current.onHover(city); });
          button.addEventListener('blur', () => latest.current.onHover(null));
          return button;
        });
      const material = world.globeMaterial();
      // The material is supplied by the renderer; no external texture requests.
      if ('color' in material) material.color.set('#ffffff');
      if ('shininess' in material) material.shininess = 8;
      const controls = world.controls();
      controls.enablePan = false;
      controls.minDistance = 138;
      controls.maxDistance = 470;
      controls.zoomSpeed = .65;
      controls.rotateSpeed = .5;
      controls.enableDamping = true;
      controls.autoRotateSpeed = .22;
      controls.autoRotate = latest.current.spinning && !latest.current.selected && !reducedMotion.current;
      controls.addEventListener('start', () => latest.current.onInteract());
      world.renderer().setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
      world.onZoom(pov => element.classList.toggle('is-close', pov.altitude < 1.15));
      observer = new ResizeObserver(() => world.width(element.clientWidth).height(element.clientHeight));
      observer.observe(element);
      visibility = () => { if (document.hidden) world.pauseAnimation(); else world.resumeAnimation(); };
      document.addEventListener('visibilitychange', visibility);
      contextLost = (event: Event) => { event.preventDefault(); if (!disposed) { world.pauseAnimation(); observer?.disconnect(); if (visibility) document.removeEventListener('visibilitychange', visibility); setStatus('failed'); } };
      contextCanvas = world.renderer().domElement;
      contextCanvas?.addEventListener('webglcontextlost', contextLost);
      world.renderer().domElement.setAttribute('aria-hidden', 'true');
      controlsRef.current = {
        zoom: direction => { const pov = world.pointOfView(); world.pointOfView({ ...pov, altitude: Math.max(.4, Math.min(3.6, pov.altitude * (direction > 0 ? .75 : 1.33))) }, reducedMotion.current ? 0 : 400); },
        reset: () => fly(null, 'All'),
        rotate: direction => { const pov = world.pointOfView(); world.pointOfView({ ...pov, lng: pov.lng + direction * 25 }, reducedMotion.current ? 0 : 400); },
      };
      fly(latest.current.selected, latest.current.region);
      setStatus('ready');
    }).catch(error => { if (!disposed && error.name !== 'AbortError') setStatus('failed'); });
    return () => {
      disposed = true; abort.abort(); observer?.disconnect();
      if (visibility) document.removeEventListener('visibilitychange', visibility);
      if (contextCanvas && contextLost) contextCanvas.removeEventListener('webglcontextlost', contextLost);
      controlsRef.current = null;
      if (globe.current) { globe.current._destructor(); globe.current.renderer().dispose(); globe.current = null; }
      element.replaceChildren();
    };
  }, [controlsRef]);

  useEffect(() => {
    const world = globe.current;
    if (!world || status !== 'ready') return;
    const view = selected ? { lat: selected.lat, lng: selected.lng, altitude: .68 } : { ...(REGION_VIEWS[region] || REGION_VIEWS.All), altitude: region === 'All' ? 2.1 : 1.65 };
    world.pointOfView(view, reducedMotion.current ? 0 : 1100);
    host.current?.querySelectorAll<HTMLElement>('.globe-pin').forEach(pin => {
      pin.classList.toggle('is-selected', pin.dataset.city === selected?.id);
      pin.setAttribute('aria-pressed', String(pin.dataset.city === selected?.id));
    });
  }, [selected, region, status]);
  useEffect(() => {
    if (globe.current) globe.current.controls().autoRotate = spinning && !selected && !reducedMotion.current;
  }, [spinning, selected, status]);

  useEffect(() => { globe.current?.globeImageUrl(EARTH_TEXTURES[layer]); }, [layer, status]);

  return <div className="flow-globe-scene">
    <div ref={host} className={`globe-canvas${status === 'failed' ? ' is-failed' : ''}`} />
    {status === 'loading' && <div className="globe-load" role="status"><span className="globe-load-orbit" /><span>Opening up your world…</span></div>}
    {status === 'failed' && <CanvasGlobe layer={layer} selected={selected} region={region} spinning={spinning} onSelect={onSelect} onHover={onHover} onInteract={onInteract} controlsRef={controlsRef} />}
  </div>;
}
