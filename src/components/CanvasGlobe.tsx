import { SEA_REGION, globeRegionView, seaFeature, seaMarket } from '../lib/seaFocus';
import type { FeatureCollection } from 'geojson';
import { useEffect, useRef, useState } from 'react';
import { geoGraticule10, geoOrthographic, geoPath } from 'd3-geo';
import { GLOBE_CITIES } from '../data/globeCities';
import type { GlobeSceneProps } from './GlobeScene';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { dragGlobeView, pinchGlobeView, interruptGlobeFlight, wheelPixelDelta, globeDisplayView, isCurrentGlobeFrame, type GlobeFramePose } from '../lib/globeGesture';
import { canvasTextureSize, EARTH_TEXTURES, type EarthLayer } from '../lib/globeProjection';
import { globeHomeView, globeMarkerMatchesRegion, readGlobeView } from '../lib/globeLandingState';
import { globeMarkerLabels } from './globeMarkerLabels';

const labels = new Set(['singapore', 'tokyo', 'dubai', 'london', 'new-york', 'san-francisco', 'sydney', 'sao-paulo', 'cape-town']);
export default function CanvasGlobe(props: GlobeSceneProps) {
  const [textureState, setTextureState] = useState<Record<string, 'loading' | 'ready' | 'failed'>>({ day: 'loading', night: 'loading' });
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef(props); latest.current = props;
  const initial = props.navigation?.initialView ?? { lng: 90, lat: 20, zoom: 1 };
  const view = useRef({ ...initial });
  const target = useRef({ ...initial });
  const displayed = useRef({ ...initial });
  const generation = useRef(0);
  const loadLayer = useRef<((layer: EarthLayer, retry?: boolean) => void) | null>(null);
  const reduceMotion = useReducedMotion();
  const reduced = useRef(reduceMotion); reduced.current = reduceMotion;
  useEffect(() => { if (reduceMotion) { generation.current++; view.current = interruptGlobeFlight(displayed.current); target.current = interruptGlobeFlight(displayed.current); } }, [reduceMotion]);
  useEffect(() => {
    generation.current++;
    if (latest.current.navigation) return;
    const { lng, lat, zoom } = globeRegionView(props.region);
    target.current = props.selected ? { lng: props.selected.lng, lat: props.selected.lat, zoom: 2.6 } : { lng, lat, zoom };
    if (reduced.current) view.current = { ...target.current };
  }, [props.selected, props.region]);
  useEffect(() => {
    const element = host.current, surface = canvas.current;
    let context: CanvasRenderingContext2D | null = null;
    try { context = surface?.getContext('2d') ?? null; } catch { /* Offer city links when graphics are disabled. */ }
    if (!element || !surface || !context) { latest.current.navigation?.onUnavailable(); return; }
    const guide = latest.current.navigation;
    const cities = guide?.cities ?? GLOBE_CITIES;
    let ready = false;
    let w = 1, h = 1, pixel = 1, frame = 0, disposed = false, lastFrame = 0;
    const abort = new AbortController();
    let geography: FeatureCollection | null = null;
    let textureWorker: Worker | null = null, bitmap: ImageBitmap | null = null, busy = false;
    let bitmapPose: GlobeFramePose | null = null;
    let lastTextureRequest = '', lastRenderKey = '', textureVersion = 0;
    const loadedLayers = new Set<string>();
    if ('OffscreenCanvas' in window && 'Worker' in window && 'createImageBitmap' in window) {
      try { textureWorker = new Worker(new URL('../workers/earthTexture.worker.ts', import.meta.url), { type: 'module' }); } catch { /* Draw the vector globe. */ }
    }
    if (textureWorker) {
      textureWorker.onmessage = event => {
        if (disposed) { event.data.bitmap?.close(); return; }
        if (event.data.type === 'loaded') { loadedLayers.add(event.data.layer); setTextureState(old => ({ ...old, [event.data.layer]: 'ready' })); }
        if (event.data.type === 'frame') {
          if (isCurrentGlobeFrame(event.data.pose, generation.current)) { bitmap?.close(); bitmap = event.data.bitmap; bitmapPose = event.data.pose; textureVersion++; }
          else event.data.bitmap.close();
        }
        if (event.data.type === 'failed') { setTextureState(old => ({ ...old, [event.data.layer]: 'failed' })); loadedLayers.delete(event.data.layer); lastTextureRequest = ''; }
        if (event.data.type !== 'loaded') busy = false;
      };
      textureWorker.onerror = () => {
        if (disposed) return;
        textureWorker?.terminate(); textureWorker = null; loadLayer.current = null;
        busy = false; bitmap?.close(); bitmap = null; textureVersion++;
        setTextureState({ day: 'failed', night: 'failed' });
      };
      const requested = new Set<EarthLayer>();
      loadLayer.current = (layer, retry = false) => {
        if (requested.has(layer) && !retry) return;
        if (retry) setTextureState(old => ({ ...old, [layer]: 'loading' }));
        requested.add(layer);
        fetch(EARTH_TEXTURES[layer], { signal: abort.signal }).then(r => { if (!r.ok) throw new Error('Texture unavailable'); return r.blob(); })
          .then(blob => createImageBitmap(blob, {
            resizeWidth: canvasTextureSize.width, resizeHeight: canvasTextureSize.height, resizeQuality: 'high',
          }).catch(() => createImageBitmap(blob)))
          .then(image => { if (disposed || !textureWorker) { image.close(); return; } textureWorker.postMessage({ type: 'texture', layer, bitmap: image }, [image]); })
          .catch(() => { if (!disposed) setTextureState(old => ({ ...old, [layer]: 'failed' })); });
      };
      loadLayer.current(latest.current.layer ?? 'day');
    }
    if (!textureWorker) setTextureState({ day: 'failed', night: 'failed' });
    const projection = geoOrthographic().clipAngle(90).precision(.4);
    const path = geoPath(projection, context);
    const graticule = geoGraticule10();
    const patternCanvas = document.createElement('canvas'); patternCanvas.width = 5; patternCanvas.height = 5;
    const pctx = patternCanvas.getContext('2d')!;
    pctx.fillStyle = '#68b0ae55'; pctx.beginPath(); pctx.arc(2.5, 2.5, .65, 0, Math.PI * 2); pctx.fill();
    const pattern = context.createPattern(patternCanvas, 'repeat')!;
    const pins = Array.from(element.querySelectorAll<HTMLElement>('.globe-pin'));
    const markerLabels = guide ? globeMarkerLabels(element, () => displayed.current.zoom) : undefined;
    const resize = () => {
      w = element.clientWidth; h = element.clientHeight;
      pixel = Math.min(window.devicePixelRatio || 1, 1.7);
    };
    const observer = new ResizeObserver(resize); observer.observe(element); resize();
    fetch('/globe/countries.json', { signal: abort.signal }).then(r => { if (!r.ok) throw new Error('Geography unavailable'); return r.json(); }).then(data => { geography = data; }).catch(() => { /* Graticule and city navigation remain available. */ });
    const fly = (next: typeof target.current) => { generation.current++; target.current = next; if (reduced.current) view.current = { ...next }; };
    props.controlsRef.current = {
      retryImage: () => loadLayer.current?.(latest.current.layer ?? 'day', true),
      zoom: direction => { fly({ ...target.current, zoom: Math.max(.75, Math.min(3.7, target.current.zoom * (direction > 0 ? 1.25 : .8))) }); },
      reset: () => { const { lng, lat, zoom } = guide ? globeHomeView : globeRegionView(SEA_REGION); fly({ lng, lat, zoom }); },
      focus: city => fly({ lng: city.lng, lat: city.lat, zoom: 2.6 }),
      showRegion: name => { const { lng, lat, zoom } = globeRegionView(name); fly({ lng, lat, zoom }); },
      rotate: direction => fly({ ...target.current, lng: target.current.lng + direction * 25 }),
      getView: () => readGlobeView(displayed.current),
    };
    const pointers = new Map<number, { x: number; y: number }>();
    let previousDistance = 0;
    const pointerdown = (event: PointerEvent) => {
      if (pointers.size >= 2) return;
      if (pointers.size === 0) {
        // With reduced motion a region change has already landed. A tap
        // while its bitmap is in flight must not undo the latest zoom.
        const start = reduced.current ? view.current : displayed.current;
        generation.current++;
        view.current = interruptGlobeFlight(start);
        target.current = interruptGlobeFlight(start);
      }
      latest.current.onInteract(); latest.current.onHover(null);
      surface.setPointerCapture(event.pointerId); pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pointers.size === 2) { const [a,b] = [...pointers.values()]; previousDistance = Math.hypot(a.x-b.x,a.y-b.y); }
    };
    const pointermove = (event: PointerEvent) => {
      const previous = pointers.get(event.pointerId); if (!previous) return;
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pointers.size === 2) {
        const [a,b] = [...pointers.values()]; const distance = Math.hypot(a.x-b.x,a.y-b.y);
        target.current = pinchGlobeView(view.current, distance, previousDistance); previousDistance = distance;
      } else {
        target.current = dragGlobeView(view.current, event.clientX - previous.x, event.clientY - previous.y);
      }
      view.current = { ...target.current };
    };
    const pointerup = (event: PointerEvent) => { pointers.delete(event.pointerId); if (surface.hasPointerCapture(event.pointerId)) surface.releasePointerCapture(event.pointerId); };
    const wheel = (event: WheelEvent) => { event.preventDefault(); latest.current.onInteract(); fly({ ...target.current, zoom: Math.max(.75, Math.min(3.7, target.current.zoom * Math.exp(-wheelPixelDelta(event.deltaY, event.deltaMode, h) * .0015))) }); };
    surface.addEventListener('pointerdown', pointerdown); surface.addEventListener('pointermove', pointermove); surface.addEventListener('pointerup', pointerup); surface.addEventListener('pointercancel', pointerup); surface.addEventListener('lostpointercapture', pointerup); surface.addEventListener('wheel', wheel, { passive: false });
    const render = (time: number) => {
      if (disposed) return;
      frame = requestAnimationFrame(render);
      if (document.hidden || !w || !h || time - lastFrame < 1000 / 30) return;
      const delta = Math.min(60, time - lastFrame); lastFrame = time;
      if (latest.current.spinning && !latest.current.selected && !reduced.current && pointers.size === 0) target.current.lng += delta * .0012;
      const lngDiff = ((target.current.lng - view.current.lng + 540) % 360 + 360) % 360 - 180;
      view.current.lng += lngDiff * .095;
      view.current.lat += (target.current.lat - view.current.lat) * .095;
      view.current.zoom += (target.current.zoom - view.current.zoom) * .095;
      const cx = w * .5, cy = h * .46, base = Math.min(w * .365, h * .385), requestRadius = base * view.current.zoom;
      const layer = latest.current.layer || 'day';
      const textureKey = `${generation.current}:${w}:${h}:${view.current.lng.toFixed(2)}:${view.current.lat.toFixed(2)}:${view.current.zoom.toFixed(3)}:${layer}`;
      if (textureWorker && !busy && loadedLayers.has(layer) && textureKey !== lastTextureRequest) {
        lastTextureRequest = textureKey;
        const scale = Math.min(1, 650 / Math.max(w,h));
        busy = true;
        textureWorker.postMessage({ type: 'render', width: Math.round(w*scale), height: Math.round(h*scale), cx: cx*scale, cy: cy*scale, radius: requestRadius*scale, lat: view.current.lat, lng: view.current.lng, layer, pose: { generation: generation.current, view: { ...view.current }, width: w, height: h, layer } });
      }
      const drawView = globeDisplayView(view.current, bitmap ? bitmapPose : null, w, h, layer);
      const useBitmap = !!bitmap && drawView === bitmapPose?.view;
      displayed.current = { ...drawView };
      const radius = base * drawView.zoom;
      projection.translate([cx,cy]).scale(radius).rotate([-drawView.lng,-drawView.lat]);
      const renderKey = `${w}:${h}:${pixel}:${drawView.lng.toFixed(2)}:${drawView.lat.toFixed(2)}:${drawView.zoom.toFixed(3)}:${layer}:${textureVersion}:${latest.current.selected?.id || ''}:${!!geography}:${latest.current.region}`;
      if (renderKey === lastRenderKey) return;
      lastRenderKey = renderKey;
      // Assigning either canvas dimension erases the previous frame, even when
      // the value is unchanged. Resize only alongside its replacement drawing.
      const width = Math.round(w * pixel), height = Math.round(h * pixel);
      if (surface.width !== width) surface.width = width;
      if (surface.height !== height) surface.height = height;
      context.setTransform(pixel, 0, 0, pixel, 0, 0);
      context.clearRect(0,0,w,h);
      const glow = context.createRadialGradient(cx,cy,radius*.91,cx,cy,radius*1.19);
      glow.addColorStop(0,'#4cadbb00');glow.addColorStop(.32,'#55bcd544');glow.addColorStop(.48,'#368caa13');glow.addColorStop(1,'#28788d00');
      context.fillStyle=glow;context.beginPath();context.arc(cx,cy,radius*1.2,0,Math.PI*2);context.fill();
      context.save();context.beginPath();context.arc(cx,cy,radius,0,Math.PI*2);context.clip();
      const ocean=context.createRadialGradient(cx-radius*.35,cy-radius*.4,0,cx,cy,radius*1.2);ocean.addColorStop(0,'#133246');ocean.addColorStop(.6,'#0d2437');ocean.addColorStop(1,'#03101c');
      context.fillStyle=ocean;context.fillRect(0,0,w,h);
      context.beginPath();path(graticule);context.strokeStyle='#466e842b';context.lineWidth=.65;context.stroke();
      if(geography && !useBitmap){
        context.beginPath();path(geography);context.fillStyle='#225568';context.fill();context.strokeStyle='#548b9877';context.lineWidth=.65;context.stroke();
        context.save();context.beginPath();path(geography);context.clip();context.fillStyle=pattern;context.fillRect(0,0,w,h);context.restore();
      }
      if(bitmap && useBitmap) context.drawImage(bitmap,0,0,w,h);
      const shade=context.createLinearGradient(cx-radius,cy-radius,cx+radius,cy+radius*.65);shade.addColorStop(0,'#9ce8e514');shade.addColorStop(.35,'#0b1a2900');shade.addColorStop(.7,'#02091411');shade.addColorStop(1,'#01070e44');context.fillStyle=shade;context.fillRect(0,0,w,h);
      // Shared public-domain country geometry. Singapore is below this dataset's
      // resolution; its city marker is explicit rather than fabricated land.
      if (geography && !guide) {
        for (const feature of geography.features) {
          if (!seaFeature(feature)) continue;
          context.beginPath(); path(feature);
          context.fillStyle = '#54dcac55'; context.fill();
          context.strokeStyle = '#a6ffdd'; context.lineWidth = latest.current.region === SEA_REGION ? 1.6 : 1;
          context.shadowColor = '#53edb8'; context.shadowBlur = latest.current.region === SEA_REGION ? 9 : 3;
          context.stroke(); context.shadowBlur = 0;
        }
      }
      const rim=context.createRadialGradient(cx,cy,radius*.7,cx,cy,radius);rim.addColorStop(0,'#9ddeee00');rim.addColorStop(.86,'#63c9d800');rim.addColorStop(1,'#76e5ee44');context.fillStyle=rim;context.fillRect(0,0,w,h);context.restore();
      context.beginPath();context.arc(cx,cy,radius,0,Math.PI*2);context.strokeStyle='#77d1dd66';context.lineWidth=1;context.stroke();
      const rad=Math.PI/180, lat0=drawView.lat*rad;
      element.classList.toggle('is-close',drawView.zoom>1.8);
      pins.forEach((pin,index)=>{
        const city=cities[index],lat=city.lat*rad;
        const visible=Math.sin(lat)*Math.sin(lat0)+Math.cos(lat)*Math.cos(lat0)*Math.cos((city.lng-drawView.lng)*rad)>.08;
        const xy=projection([city.lng,city.lat]);
        const within=!!xy&&xy[0]>12&&xy[0]<w-12&&xy[1]>12&&xy[1]<h-12;
        const matchesRegion = !guide || globeMarkerMatchesRegion(city, latest.current.region);
        pin.style.display=visible&&(guide || within)&&matchesRegion?'flex':'none';
        if(xy){pin.style.left=`${xy[0]}px`;pin.style.top=`${xy[1]}px`;}
        pin.classList.toggle('is-selected',latest.current.selected?.id===city.id);
        if (!guide) pin.setAttribute('aria-pressed',String(latest.current.selected?.id===city.id));
      });
      if (!ready) { ready = true; guide?.onReady(); }
    };
    frame=requestAnimationFrame(render);
    return()=>{disposed=true;markerLabels?.dispose();loadLayer.current=null;textureWorker?.terminate();bitmap?.close();abort.abort();cancelAnimationFrame(frame);observer.disconnect();props.controlsRef.current=null;surface.removeEventListener('pointerdown',pointerdown);surface.removeEventListener('pointermove',pointermove);surface.removeEventListener('pointerup',pointerup);surface.removeEventListener('pointercancel',pointerup);surface.removeEventListener('lostpointercapture',pointerup);surface.removeEventListener('wheel',wheel);};
  }, [props.controlsRef]);
  useEffect(() => { loadLayer.current?.(props.layer ?? 'day'); }, [props.layer]);
  useEffect(() => {
    const active = props.layer ?? 'day';
    props.navigation?.onImageError(loadLayer.current && textureState[active] === 'failed' ? active : null);
  }, [props.navigation, props.layer, textureState]);
  return <div className="canvas-globe" ref={host} aria-label="Interactive globe in compatibility mode">
    <canvas ref={canvas} aria-hidden="true"/>
    {(props.navigation?.cities ?? GLOBE_CITIES).map(city => {
      const pinProps = {
        'data-city': city.id, 'aria-label': `Explore ${city.name}, ${city.country}`,
        'data-outside': props.navigation ? '' : undefined,
        className: `globe-pin${labels.has(city.id) ? ' has-label' : ''}${seaMarket(city.id) ? ' is-sea' : ''}${seaMarket(city.id)?.depth === 'pilot' ? ' is-pilot' : ''}`,
        onMouseEnter: () => { props.onInteract(); props.onHover(city); }, onMouseLeave: () => props.onHover(null),
        onFocus: () => { props.onInteract(); props.onHover(city); }, onBlur: () => props.onHover(null),
      };
      const label = <><span className="globe-pin-dot" aria-hidden="true"/><span className="globe-pin-label">{city.name}{seaMarket(city.id) && <small>{city.country}</small>}</span></>;
      return props.navigation ? <a key={city.id} href={props.navigation.href(city.id)} {...pinProps}>{label}</a> :
        <button key={city.id} type="button" onClick={() => props.onSelect(city)} {...pinProps}>{label}</button>;
    })}
    {!props.navigation && <span className="world-render-mode">{textureState[props.layer || 'day'] === 'loading' ? 'LOADING EARTH IMAGERY' : textureState[props.layer || 'day'] === 'failed' ? 'SOFTWARE SPHERE · IMAGERY UNAVAILABLE' : 'SOFTWARE SPHERE'}</span>}
  </div>;
}
