import { useEffect, useRef, type MutableRefObject } from 'react';
import { globeMarkerMatchesRegion } from '../lib/globeLandingState';
import type { EarthLayer } from '../lib/globeProjection';
import { cityScenes, homeRange, homeView, type EarthView } from '../lib/earthView';
import { globeMarkerLabels } from './globeMarkerLabels';
import type { GlobeHandle, GlobeNavigation } from './GlobeScene';
import { captureFirstDrag, earthCamera, type Engine } from './earthCamera';
import { earthLayers } from './earthLayers';
import { EarthPerformanceProfile } from '../lib/earthPerformance';
import { atmosphere, parallelMaterials } from './earthLighting';
import { engineBase, engineEntry } from '../lib/earthAssets';
import { earthLens, type SplatReadout } from '../features/street/earthLens';

type Props = {
  controlsRef: MutableRefObject<GlobeHandle | null>;
  navigation: GlobeNavigation;
  initial?: EarthView;
  layer: EarthLayer;
  region: string;
  fallback: () => void;
  onMove: (view: EarthView, manual: boolean) => void;
  onDetailError: (failed: boolean) => void;
  onSplat: (info?: SplatReadout) => void;
};

function markers(C: Engine, scene: import('cesium').Scene, host: HTMLElement, props: MutableRefObject<Props>, profile: EarthPerformanceProfile) {
  const { navigation } = props.current;
  const pins = navigation.cities.map(city => {
    const link = document.createElement('a');
    link.href = navigation.href(city.id);
    link.className = 'globe-pin';
    link.dataset.city = city.id;
    link.setAttribute('aria-label', 'Fly to ' + city.name);
    link.draggable = false;
    const dot = document.createElement('span');
    dot.className = 'globe-pin-dot';
    const label = document.createElement('span');
    label.className = 'globe-pin-label';
    label.textContent = city.name;
    link.append(dot, label);
    host.append(link);
    const point = city.id === 'new-york' ? city : cityScenes.find(item => item.id === city.id)!.arrival;
    const xyz = C.Cartesian3.fromDegrees(point.lng, point.lat);
    const normal = C.Ellipsoid.WGS84.geodeticSurfaceNormal(xyz);
    return { id: city.id, city, xyz, normal, point, dot, link, x: NaN, y: NaN };
  });
  const labels = globeMarkerLabels(host, () => homeRange / (props.current.controlsRef.current?.getEarthView?.().range ?? homeRange), pins, profile);
  const vector = new C.Cartesian3();
  const pixel = new C.Cartesian2();
  let pinsHidden = false;
  let dirty = true;
  function project() {
    if (!dirty) return;
    dirty = false;
    const { region, controlsRef } = props.current;
    const range = controlsRef.current?.getEarthView?.().range ?? homeRange;
    if (range <= 10000) {
      if (!pinsHidden) {
        for (const pin of pins) pin.x = NaN;
        labels.project();
      }
      pinsHidden = true;
      return;
    }
    pinsHidden = false;
    for (const pin of pins) {
      const { normal, xyz, city } = pin;
      const front = C.Cartesian3.dot(normal, C.Cartesian3.subtract(scene.camera.positionWC, xyz, vector)) > 0;
      const pos = front && globeMarkerMatchesRegion(city, region) &&
        C.SceneTransforms.worldToWindowCoordinates(scene, xyz, pixel);
      pin.x = pos ? pos.x : NaN;
      pin.y = pos ? pos.y : NaN;
    }
    labels.project();
  }
  const remove = scene.postRender.addEventListener(project);
  // WheelEvent rounds coordinates to whole pixels, each covering tens
  // of kilometres from orbit. Only use the exact projected centre when
  // scrolling directly on the painted 7px dot, never the wider tap area.
  function wheelFocus(target: EventTarget | null, x: number, y: number) {
    if (pinsHidden || target === scene.canvas) return;
    const pin = pins.find(p => p.dot === target && Math.hypot(p.x - x, p.y - y) <= 3.5);
    if (pin) return { x: pin.x, y: pin.y, point: pin.point };
  }
  return { wheelFocus, invalidate() { dirty = true; }, dispose() { remove(); labels.dispose(); } };
}

export default function FlowEarth(props: Props) {
  const host = useRef<HTMLDivElement>(null);
  const latest = useRef(props);
  latest.current = props;
  const request = useRef<(mode: EarthLayer) => void>();
  const refresh = useRef<() => void>();
  useEffect(() => {
    const element = host.current!;
    const abort = new AbortController();
    const { signal } = abort;
    const { controlsRef, fallback, navigation, initial } = latest.current;
    const takeDrag = captureFirstDrag(element, signal);
    let labels: ReturnType<typeof markers> | undefined;
    let widget: import('cesium').CesiumWidget | undefined;
    const fail = () => { if (!signal.aborted) fallback(); };
    async function init() {
      if (typeof WebGL2RenderingContext === 'undefined') return fail();
      Object.assign(window, { CESIUM_BASE_URL: engineBase });
      const C: Engine = await import(/* @vite-ignore */ engineEntry);
      if (signal.aborted) return;
      C.CreditDisplay.cesiumCredit = new C.Credit('<a href="https://cesium.com/platform/cesiumjs/" target="_blank" rel="noreferrer">CesiumJS</a>', true);
      const profile = new EarthPerformanceProfile({
        threads: navigator.hardwareConcurrency || 4,
        memory: (navigator as Navigator & { deviceMemory?: number }).deviceMemory,
        small: matchMedia('(max-width: 700px), (pointer: coarse)').matches,
        userAgent: navigator.userAgent, touchPoints: navigator.maxTouchPoints,
      });
      widget = new C.CesiumWidget(element, {
        baseLayer: false, terrainProvider: new C.EllipsoidTerrainProvider(), skyBox: false,
        skyAtmosphere: profile.efficient ? false : new C.SkyAtmosphere(), shouldAnimate: false,
        scene3DOnly: true, orderIndependentTranslucency: false, msaaSamples: 1,
        showRenderLoopErrors: false, requestRenderMode: true, maximumRenderTimeChange: Infinity,
        contextOptions: { webgl: { alpha: true, antialias: false, powerPreference: 'high-performance' } },
      });
      const { scene } = widget;
      parallelMaterials(scene, signal);
      const rim = profile.efficient ? atmosphere(element) : undefined;
      scene.renderError.addEventListener((_scene, error) => { console.warn('Flow Earth renderer', error); fail(); });
      scene.canvas.addEventListener('webglcontextlost', fail, { signal });
      scene.screenSpaceCameraController.enableInputs = false;
      scene.backgroundColor = C.Color.TRANSPARENT;
      scene.globe.baseColor = C.Color.fromCssColorString('#163b50');
      // Cesium opts into nearest-neighbor upscaling. Let the compositor
      // smooth the reduced buffer without a second GPU antialiasing pass.
      scene.canvas.style.imageRendering = 'auto';
      widget.resolutionScale = profile.scale;
      scene.globe.maximumScreenSpaceError = profile.groundError(false);
      scene.globe.tileCacheSize = profile.tileCount;
      scene.globe.showGroundAtmosphere = false;
      scene.globe.enableLighting = false;
      scene.globe.showWaterEffect = false;
      scene.fog.enabled = false;
      if (scene.sun) scene.sun.show = false;
      if (scene.moon) scene.moon.show = false;
      const layers = earthLayers(C, widget, profile, signal, navigation.onImageError, navigationError => latest.current.onDetailError(navigationError));
      const earthWidget = widget;
      let timer: number | undefined;
      let lastMove = -Infinity;
      let lastFrame = 0;
      let moving = false;
      let changed = false;
      function sampling() {
        // A slow WebKit compositor can spend longer resampling the canvas
        // than drawing the globe. Keep its buffer intact during gestures.
        const fast = moving && profile.fastPan;
        if (element.hasAttribute('data-fast-pan') === fast) return;
        element.toggleAttribute('data-fast-pan', fast);
        scene.canvas.style.imageRendering = fast ? 'pixelated' : 'auto';
      }
      function tune() {
        sampling();
        if (earthWidget.resolutionScale !== profile.scale) earthWidget.resolutionScale = profile.scale;
        scene.globe.maximumScreenSpaceError = profile.groundError(moving);
        scene.globe.tileCacheSize = profile.tileCount;
        element.dataset.quality = profile.settings.tier;
        layers.tune();
      }
      tune();
      const removeSample = scene.postRender.addEventListener(() => {
        if (!changed) { lastFrame = 0; return; }
        changed = false;
        const now = performance.now();
        if (lastFrame && profile.sample(now - lastFrame)) tune();
        lastFrame = now;
      });
      function rest() {
        if (signal.aborted) return;
        const since = performance.now() - lastMove;
        if (since < 180) {
          timer = window.setTimeout(rest, 185 - since);
          return;
        }
        moving = false;
        sampling();
        lastFrame = 0;
        scene.globe.maximumScreenSpaceError = profile.groundError(false);
        layers.motion(false);
        scene.requestRender();
      }
      function adapt() {
        lastMove = performance.now();
        changed = true;
        if (moving) return;
        moving = true;
        sampling();
        scene.globe.maximumScreenSpaceError = profile.groundError(true);
        layers.motion(true);
        timer = window.setTimeout(rest, 185);
      }
      signal.addEventListener('abort', () => { clearTimeout(timer); removeSample(); }, { once: true });
      request.current = layers.setLayer;
      refresh.current = () => { labels?.invalidate(); scene.requestRender(); };
      void layers.setLayer(latest.current.layer);
      const { lat, lng, zoom } = navigation.initialView;
      const lens = earthLens(C, scene, element, profile, signal, info => {
        // Keep the underlying scene and its camera tick alive while letting
        // the ready landmark take priority over background detail.
        layers.cover(info?.state === 'ready');
        if (info?.state === 'error') controlsRef.current?.stop?.();
        latest.current.onSplat(info);
      }, (focus, pointer) => {
        if (pointer && controlsRef.current?.wasDragged?.()) return;
        element.closest<HTMLElement>('#gl-world')?.focus({ preventScroll: true });
        controlsRef.current?.closeUp?.(focus);
      });
      const controls = earthCamera(C, widget, element, initial ?? { ...homeView(), lat, lng, range: homeRange / zoom },
        (view, manual, projectionScale) => {
          labels?.invalidate();
          rim?.(view.range, projectionScale);
          if (controlsRef.current) adapt();
          const data = element.dataset;
          const range = String(Math.round(view.range)), lat = view.lat.toFixed(7), lng = view.lng.toFixed(7);
          const heading = view.bearing.toFixed(2);
          if (data.range !== range) data.range = range;
          if (data.lat !== lat) data.lat = lat;
          if (data.lng !== lng) data.lng = lng;
          if (data.bearing !== heading) data.bearing = heading;
          layers.update(view);
          lens.moved(view);
          latest.current.onMove(view, manual);
        }, signal, layers.prepare, takeDrag(), profile, (target, x, y) => labels?.wheelFocus(target, x, y), lens.controls);
      controls.retryImage = () => layers.retry(latest.current.layer);
      controlsRef.current = controls;
      labels = markers(C, scene, element, latest, profile);
      let baseFrames = 0;
      const ready = scene.postRender.addEventListener(() => {
        if (signal.aborted || !layers.hasBase()) return;
        // Wait for the first textured frame, never for the whole city.
        if (!scene.globe.tilesLoaded && ++baseFrames < 4) {
          scene.requestRender();
          return;
        }
        ready();
        element.dataset.textured = 'true';
        navigation.onReady();
      });
      signal.addEventListener('abort', ready, { once: true });
    }
    void init().catch(error => { console.warn('Flow Earth could not start', error); fail(); });
    return () => {
      abort.abort();
      request.current = refresh.current = undefined;
      controlsRef.current = null;
      labels?.dispose();
      if (widget && !widget.isDestroyed()) widget.destroy();
      delete element.dataset.textured;
      delete element.dataset.fastPan;
      element.replaceChildren();
    };
  }, []);
  useEffect(() => { request.current?.(props.layer); }, [props.layer]);
  useEffect(() => { refresh.current?.(); }, [props.region]);
  return <div className="globe-canvas earth-canvas" ref={host}/>;
}
