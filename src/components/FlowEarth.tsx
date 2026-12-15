import { useEffect, useRef, type MutableRefObject } from 'react';
import { globeMarkerMatchesRegion } from '../lib/globeLandingState';
import type { EarthLayer } from '../lib/globeProjection';
import { cityScenes, homeRange, homeView, type EarthView } from '../lib/earthView';
import { globeMarkerLabels } from './globeMarkerLabels';
import type { GlobeHandle, GlobeNavigation } from './GlobeScene';
import { earthCamera, type Engine } from './earthCamera';
import { earthLayers } from './earthLayers';

type Props = {
  controlsRef: MutableRefObject<GlobeHandle | null>;
  navigation: GlobeNavigation;
  initial?: EarthView;
  layer: EarthLayer;
  region: string;
  fallback: () => void;
  onMove: (view: EarthView, manual: boolean) => void;
  onDetailError: (failed: boolean) => void;
};

function markers(C: Engine, scene: import('cesium').Scene, host: HTMLElement, props: MutableRefObject<Props>) {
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
    return { city, xyz, normal, link };
  });
  const labels = globeMarkerLabels(host, () => homeRange / (props.current.controlsRef.current?.getEarthView?.().range ?? homeRange));
  const vector = new C.Cartesian3();
  let pinsHidden = false;
  function project() {
    const { region, controlsRef } = props.current;
    const range = controlsRef.current?.getEarthView?.().range ?? homeRange;
    if (range <= 10000) {
      if (!pinsHidden) for (const { link } of pins) link.style.display = 'none';
      pinsHidden = true;
      return;
    }
    pinsHidden = false;
    for (const { city, link, normal, xyz } of pins) {
      const front = C.Cartesian3.dot(normal, C.Cartesian3.subtract(scene.camera.positionWC, xyz, vector)) > 0;
      const pos = front && globeMarkerMatchesRegion(city, region) &&
        C.SceneTransforms.worldToWindowCoordinates(scene, xyz);
      const display = pos ? '' : 'none';
      if (link.style.display !== display) link.style.display = display;
      if (pos) {
        const x = pos.x.toFixed(2) + 'px', y = pos.y.toFixed(2) + 'px';
        if (link.style.left !== x) link.style.left = x;
        if (link.style.top !== y) link.style.top = y;
      }
    }
  }
  const remove = scene.postRender.addEventListener(project);
  return () => { remove(); labels.dispose(); };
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
    let dispose: (() => void) | undefined;
    let widget: import('cesium').CesiumWidget | undefined;
    const fail = () => { if (!signal.aborted) fallback(); };
    async function init() {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return fail();
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      const base = '/earth/cesium/';
      Object.assign(window, { CESIUM_BASE_URL: base });
      const url = base + 'index.js';
      const C: Engine = await import(/* @vite-ignore */ url);
      if (signal.aborted) return;
      C.CreditDisplay.cesiumCredit = new C.Credit('<a href="https://cesium.com/platform/cesiumjs/" target="_blank" rel="noreferrer">CesiumJS</a>', true);
      const mobile = matchMedia('(max-width: 700px), (pointer: coarse)').matches || navigator.hardwareConcurrency <= 4;
      widget = new C.CesiumWidget(element, {
        baseLayer: false, terrainProvider: new C.EllipsoidTerrainProvider(), skyBox: false,
        skyAtmosphere: new C.SkyAtmosphere(), shouldAnimate: false,
        showRenderLoopErrors: false, requestRenderMode: true, maximumRenderTimeChange: Infinity,
        contextOptions: { webgl: { alpha: true, antialias: false, powerPreference: 'high-performance' } },
      });
      const { scene } = widget;
      scene.renderError.addEventListener((_scene, error) => { console.warn('Flow Earth renderer', error); fail(); });
      scene.canvas.addEventListener('webglcontextlost', fail, { signal });
      scene.screenSpaceCameraController.enableInputs = false;
      scene.backgroundColor = C.Color.TRANSPARENT;
      scene.globe.baseColor = C.Color.fromCssColorString('#163b50');
      scene.globe.maximumScreenSpaceError = mobile ? 2.8 : 1.65;
      scene.globe.tileCacheSize = mobile ? 62 : 145;
      scene.globe.showGroundAtmosphere = false;
      scene.globe.enableLighting = false;
      scene.fog.enabled = false;
      if (scene.sun) scene.sun.show = false;
      if (scene.moon) scene.moon.show = false;
      const layers = earthLayers(C, widget, mobile, signal, navigation.onImageError, navigationError => latest.current.onDetailError(navigationError));
      // During sustained movement draw fewer pixels. The viewport and CSS hit
      // coordinates stay fixed, and the stationary frame uses full detail.
      const earthWidget = widget;
      let restoreQuality: number | undefined;
      let lastMove = -Infinity;
      function moving() {
        if (!mobile) return;
        const now = performance.now();
        const continuous = now - lastMove < 130;
        lastMove = now;
        if (!continuous && restoreQuality === undefined) return;
        if (restoreQuality === undefined) {
          earthWidget.resolutionScale = .8;
          scene.globe.maximumScreenSpaceError = 4;
        }
        clearTimeout(restoreQuality);
        restoreQuality = window.setTimeout(() => {
          restoreQuality = undefined;
          if (signal.aborted) return;
          earthWidget.resolutionScale = 1;
          scene.globe.maximumScreenSpaceError = 2.8;
          scene.requestRender();
        }, 230);
      }
      signal.addEventListener('abort', () => clearTimeout(restoreQuality), { once: true });
      request.current = layers.setLayer;
      refresh.current = () => scene.requestRender();
      void layers.setLayer(latest.current.layer);
      const { lat, lng, zoom } = navigation.initialView;
      const controls = earthCamera(C, widget, element, initial ?? { ...homeView(), lat, lng, range: homeRange / zoom },
        (view, manual) => {
          if (controlsRef.current) moving();
          element.dataset.range = String(Math.round(view.range));
          element.dataset.lat = view.lat.toFixed(7);
          element.dataset.lng = view.lng.toFixed(7);
          element.dataset.bearing = view.bearing.toFixed(2);
          layers.update(view);
          latest.current.onMove(view, manual);
        }, signal, layers.prepare);
      controls.retryImage = () => layers.retry(latest.current.layer);
      controlsRef.current = controls;
      dispose = markers(C, scene, element, latest);
      navigation.onReady();
    }
    void init().catch(error => { console.warn('Flow Earth could not start', error); fail(); });
    return () => {
      abort.abort();
      request.current = refresh.current = undefined;
      controlsRef.current = null;
      dispose?.();
      if (widget && !widget.isDestroyed()) widget.destroy();
      element.replaceChildren();
    };
  }, []);
  useEffect(() => { request.current?.(props.layer); }, [props.layer]);
  useEffect(() => { refresh.current?.(); }, [props.region]);
  return <div className="globe-canvas earth-canvas" ref={host}/>;
}
