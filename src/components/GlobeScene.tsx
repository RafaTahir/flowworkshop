import { SEA_REGION, globeRegionView, seaFeature, seaMarket } from '../lib/seaFocus';
import { useEffect, useRef, useState } from 'react';
import type { GlobeInstance } from 'globe.gl';
import CanvasGlobe from './CanvasGlobe';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { EARTH_TEXTURES, type EarthLayer } from '../lib/globeProjection';
import { GLOBE_CITIES, type GlobeCity } from '../data/globeCities';
import { globeHomeView, globeMarkerMatchesRegion, readGlobeView } from '../lib/globeLandingState';
import type { GlobeView } from '../lib/globeGesture';
import { globeMarkerLabels } from './globeMarkerLabels';

export interface GlobeHandle {
  getEarthView?: () => import('../lib/earthView').EarthView;
  flyTo?: (destination: import('../lib/earthView').Destination) => void;
  closeUp?: (view: import('../lib/earthView').EarthView) => void;
  exploreLandmark?: (point: import('../lib/earthView').Point) => void;
  adjustLandmark?: (action: import('../features/street/landmarkPose').LandmarkAction) => void;
  toggleTilt?: () => void;
  exitDetail?: () => void;
  stop?: () => void;
  wasDragged?: () => boolean;
  retryImage?: () => void;
  focus: (city: GlobeCity) => void;
  zoom: (direction: number) => void;
  holdZoom?: (direction: number) => void;
  reset: () => void;
  rotate: (direction: number) => void;
  getView: () => GlobeView;
  showRegion: (region: string) => void;
}
export interface GlobeNavigation {
  cities: readonly GlobeCity[];
  href: (id: string) => string;
  initialView: GlobeView;
  onReady: () => void;
  onUnavailable: () => void;
  onImageError: (layer: EarthLayer | null) => void;
}
export interface GlobeSceneProps {
  navigation?: GlobeNavigation;
  layer?: EarthLayer;
  selected: GlobeCity | null;
  region: string;
  spinning: boolean;
  onSelect: (city: GlobeCity) => void;
  onHover: (city: GlobeCity | null) => void;
  onInteract: () => void;
  controlsRef: React.MutableRefObject<GlobeHandle | null>;
}
const LABELS = new Set(['singapore', 'tokyo', 'dubai', 'london', 'new-york', 'san-francisco', 'sydney', 'sao-paulo', 'cape-town']);

export default function GlobeScene({ layer = 'day', selected, region, spinning, onSelect, onHover, onInteract, controlsRef, navigation }: GlobeSceneProps) {
  const host = useRef<HTMLDivElement>(null);
  const globe = useRef<GlobeInstance | null>(null);
  const requestImage = useRef<(layer: EarthLayer) => void>();
  const latest = useRef({ layer, selected, region, spinning, onSelect, onHover, onInteract, navigation });
  latest.current = { layer, selected, region, spinning, onSelect, onHover, onInteract, navigation };
  const lostView = useRef<GlobeView>();
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const reduceMotion = useReducedMotion();
  const reducedMotion = useRef(reduceMotion); reducedMotion.current = reduceMotion;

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
    let markerLabels: ReturnType<typeof globeMarkerLabels> | undefined;
    let image: HTMLImageElement | undefined;
    const abort = new AbortController();
    const releaseWorld = () => {
      requestImage.current = undefined;
      if (image) image.onload = image.onerror = null;
      image = undefined;
      observer?.disconnect();
      markerLabels?.dispose();
      if (visibility) document.removeEventListener('visibilitychange', visibility);
      if (contextCanvas && contextLost) contextCanvas.removeEventListener('webglcontextlost', contextLost);
      controlsRef.current = null;
      const old = globe.current; globe.current = null;
      old?._destructor();
      element.replaceChildren();
    };
    const duration = () => reducedMotion.current ? 0 : 1100;
    const fly = (city: GlobeCity | null, activeRegion: string) => {
      const view = city ? { lat: city.lat, lng: city.lng, altitude: .68 } : globeRegionView(activeRegion);
      globe.current?.pointOfView(view, duration());
    };
    // Borders are optional. A slow map request must not block the Earth or its city links.
    const borders = fetch('/globe/countries.json', { signal: abort.signal })
      .then(response => response.ok ? response.json() : null)
      .then(data => Array.isArray(data?.features) ? data.features : [])
      .catch(() => []);
    // Fetch in parallel with the renderer. Keep city links and geography usable
    // without a texture, and ignore late responses after switching day/night.
    const applyImage = () => {
      const world = globe.current;
      if (!world || !image?.complete || !image.naturalWidth) return;
      world.globeImageUrl(image.src).showGraticules(false)
        .polygonCapColor(feature => !latest.current.navigation && seaFeature(feature) ? '#54dcac55' : 'rgba(0,0,0,0)');
    };
    requestImage.current = requestedLayer => {
      if (image) image.onload = image.onerror = null;
      const next = new Image();
      image = next;
      next.crossOrigin = 'anonymous';
      latest.current.navigation?.onImageError(null);
      next.onload = applyImage;
      next.onerror = () => latest.current.navigation?.onImageError(requestedLayer);
      next.src = EARTH_TEXTURES[requestedLayer];
    };
    import('globe.gl').then(({ default: Globe }) => {
      if (disposed) return;
      const guide = latest.current.navigation;
      const world = new Globe(element, {
        waitForGlobeReady: false, animateIn: !guide && !reducedMotion.current,
        rendererConfig: { alpha: true, antialias: true, powerPreference: 'low-power' },
      });
      globe.current = world;
      const cities = guide
        ? guide.cities.filter(city => globeMarkerMatchesRegion(city, latest.current.region))
        : GLOBE_CITIES;
      world.width(element.clientWidth).height(element.clientHeight)
        .backgroundColor('rgba(0,0,0,0)').showGraticules(true).showAtmosphere(true).atmosphereColor('#4dc8dd').atmosphereAltitude(.17)
        .polygonAltitude(.0015).polygonCapColor(feature => !guide && seaFeature(feature) ? '#54dcac77' : '#417f76ad')
        .polygonSideColor('rgba(0,0,0,0)').polygonStrokeColor(feature => !guide && seaFeature(feature) ? '#a6ffdd' : '#8dbfc933').polygonsTransitionDuration(0)
        .htmlElementsData([...cities]).htmlLat('lat').htmlLng('lng').htmlAltitude(.015)
        .htmlTransitionDuration(0).htmlElement(data => {
          const city = data as GlobeCity;
          const button = guide ? document.createElement('a') : document.createElement('button');
          if (button instanceof HTMLAnchorElement && guide) button.href = guide.href(city.id);
          else if (button instanceof HTMLButtonElement) button.type = 'button';
          button.className = `globe-pin${LABELS.has(city.id) ? ' has-label' : ''}${seaMarket(city.id) ? ' is-sea' : ''}${seaMarket(city.id)?.depth === 'pilot' ? ' is-pilot' : ''}`;
          button.dataset.city = city.id;
          if (guide) button.dataset.outside = '';
          button.setAttribute('aria-label', `Explore ${city.name}, ${city.country}`);
          const dot = document.createElement('span'); dot.className = 'globe-pin-dot'; dot.setAttribute('aria-hidden', 'true');
          const label = document.createElement('span'); label.className = 'globe-pin-label'; label.textContent = city.name;
          if (seaMarket(city.id)) { const country = document.createElement('small'); country.textContent = city.country; label.append(country); }
          button.append(dot, label);
          button.addEventListener('pointerdown', event => event.stopPropagation());
          if (!guide) button.addEventListener('click', event => { event.stopPropagation(); latest.current.onSelect(city); });
          button.addEventListener('mouseenter', () => { world.controls().autoRotate = false; latest.current.onHover(city); });
          button.addEventListener('mouseleave', () => { world.controls().autoRotate = latest.current.spinning && !latest.current.selected && !reducedMotion.current; latest.current.onHover(null); });
          button.addEventListener('focus', () => { latest.current.onInteract(); latest.current.onHover(city); });
          button.addEventListener('blur', () => latest.current.onHover(null));
          return button;
        });
      const material = world.globeMaterial();
      if ('color' in material) material.color.set('#12405a');
      if ('shininess' in material) material.shininess = 8;
      applyImage();
      const controls = world.controls();
      controls.enablePan = false;
      controls.minDistance = 138;
      controls.maxDistance = 470;
      controls.zoomSpeed = .65;
      controls.rotateSpeed = .5;
      controls.enableDamping = !reducedMotion.current;
      controls.autoRotateSpeed = .22;
      controls.autoRotate = latest.current.spinning && !latest.current.selected && !reducedMotion.current;
      controls.addEventListener('start', () => {
        // The library otherwise keeps writing its flight tween over a user's drag.
        world.pointOfView(world.pointOfView(), 0);
        latest.current.onInteract();
      });
      // On the landing page the interactive markers are HTML links, outside WebGL.
      if (guide) world.enablePointerInteraction(false);
      void borders.then(features => {
        if (features.length && !disposed && globe.current === world) world.polygonsData(features);
      });
      world.renderer().setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
      if (guide) markerLabels = globeMarkerLabels(element, () => 2.1 / world.pointOfView().altitude);
      world.onZoom(pov => {
        element.classList.toggle('is-close', pov.altitude < 1.15);
        markerLabels?.schedule();
      });
      observer = new ResizeObserver(() => world.width(element.clientWidth).height(element.clientHeight));
      observer.observe(element);
      visibility = () => { if (document.hidden) world.pauseAnimation(); else world.resumeAnimation(); };
      document.addEventListener('visibilitychange', visibility);
      contextLost = (event: Event) => {
        event.preventDefault();
        if (!disposed) { lostView.current = controlsRef.current?.getView(); releaseWorld(); setStatus('failed'); }
      };
      contextCanvas = world.renderer().domElement;
      contextCanvas?.addEventListener('webglcontextlost', contextLost);
      world.renderer().domElement.setAttribute('aria-hidden', 'true');
      controlsRef.current = {
        retryImage: () => requestImage.current?.(latest.current.layer),
        zoom: direction => { const pov = world.pointOfView(); world.pointOfView({ ...pov, altitude: Math.max(.4, Math.min(3.6, pov.altitude * (direction > 0 ? .75 : 1.33))) }, reducedMotion.current ? 0 : 400); },
        reset: () => guide
          ? world.pointOfView({ ...globeHomeView, altitude: 2.1 / globeHomeView.zoom }, duration())
          : fly(null, SEA_REGION),
        focus: city => fly(city, latest.current.region),
        showRegion: name => fly(null, name),
        rotate: direction => { const pov = world.pointOfView(); world.pointOfView({ ...pov, lng: pov.lng + direction * 25 }, reducedMotion.current ? 0 : 400); },
        getView: () => {
          const { lat, lng, altitude } = world.pointOfView();
          return readGlobeView({ lat, lng, zoom: 2.1 / altitude });
        },
      };
      if (guide) world.pointOfView({ ...guide.initialView, altitude: 2.1 / guide.initialView.zoom }, 0);
      else fly(latest.current.selected, latest.current.region);
      setStatus('ready');
    }).catch(error => { if (!disposed && error.name !== 'AbortError') { releaseWorld(); setStatus('failed'); } });
    return () => {
      disposed = true; abort.abort(); releaseWorld();
    };
  }, [controlsRef]);

  useEffect(() => {
    const world = globe.current;
    if (!world || status !== 'ready') return;
    if (navigation) {
      world.htmlElementsData(navigation.cities.filter(city => globeMarkerMatchesRegion(city, region)));
      navigation.onReady();
      return;
    }
    const view = selected ? { lat: selected.lat, lng: selected.lng, altitude: .68 } : globeRegionView(region);
    world.pointOfView(view, reducedMotion.current ? 0 : 1100);
    host.current?.querySelectorAll<HTMLElement>('.globe-pin').forEach(pin => {
      pin.classList.toggle('is-selected', pin.dataset.city === selected?.id);
      pin.setAttribute('aria-pressed', String(pin.dataset.city === selected?.id));
    });
  }, [selected, region, status, navigation]);
  useEffect(() => {
    const world = globe.current;
    if (!world || status !== 'ready') return;
    world.controls().autoRotate = spinning && !selected && !reduceMotion;
    world.controls().enableDamping = !reduceMotion;
    if (reduceMotion) world.pointOfView(world.pointOfView(), 0);
  }, [spinning, selected, status, reduceMotion]);

  useEffect(() => { requestImage.current?.(layer); }, [layer]);
  useEffect(() => {
    if (status === 'failed') navigation?.onImageError(null);
  }, [navigation, status]);

  return <div className={`flow-globe-scene${region === SEA_REGION && !selected ? ' is-sea-focus' : ''}`}>
    <div ref={host} className={`globe-canvas${status === 'failed' ? ' is-failed' : ''}`} />
    {!navigation && status === 'loading' && <div className="globe-load" role="status"><span className="globe-load-orbit" /><span>Opening up your world…</span></div>}
    {status === 'failed' && <CanvasGlobe layer={layer} selected={selected} region={region} spinning={spinning} onSelect={onSelect} onHover={onHover} onInteract={onInteract} controlsRef={controlsRef}
      navigation={navigation && lostView.current ? { ...navigation, initialView: lostView.current } : navigation}/>}
  </div>;
}
