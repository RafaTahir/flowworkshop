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
      // WebKit can clear the canvas during a drawing-buffer resize without
      // reporting a context loss. Keep it fixed there, including iOS Chrome.
      const fixedBuffer = /AppleWebKit/.test(navigator.userAgent) &&
        (!/Chrome\//.test(navigator.userAgent) || /iPhone|iPad|iPod/.test(navigator.userAgent));
      const earthWidget = widget;
      let restoreQuality: number | undefined;
      let lastMove = -Infinity;
      let slowFrames = 0;
      let moving = false;
      function quality(scale: number, error: number) {
        if (!fixedBuffer && earthWidget.resolutionScale !== scale) earthWidget.resolutionScale = scale;
        scene.globe.maximumScreenSpaceError = error;
        layers.motion(scale !== 1);
      }
      function rest() {
        restoreQuality = undefined;
        if (signal.aborted) return;
        const since = performance.now() - lastMove;
        if (since < 260) {
          restoreQuality = window.setTimeout(rest, 265 - since);
          return;
        }
        moving = false;
        slowFrames = 0;
        quality(1, 2.8);
        scene.requestRender();
      }
      function adapt() {
        if (!mobile) return;
        const now = performance.now();
        const delta = now - lastMove;
        lastMove = now;
        if (!moving && delta < 140) {
          moving = true;
          quality(.82, 4);
        } else if (moving && slowFrames < 5) {
          slowFrames = delta > 32 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
          if (slowFrames === 5) quality(.68, 4.8);
        }
        if (restoreQuality === undefined) restoreQuality = window.setTimeout(rest, 265);
      }
      signal.addEventListener('abort', () => clearTimeout(restoreQuality), { once: true });
      request.current = layers.setLayer;
      refresh.current = () => scene.requestRender();
      void layers.setLayer(latest.current.layer);
      const { lat, lng, zoom } = navigation.initialView;
      const controls = earthCamera(C, widget, element, initial ?? { ...homeView(), lat, lng, range: homeRange / zoom },
        (view, manual) => {
          if (controlsRef.current) adapt();
          const data = element.dataset;
          const range = String(Math.round(view.range)), lat = view.lat.toFixed(7), lng = view.lng.toFixed(7);
          const heading = view.bearing.toFixed(2);
          if (data.range !== range) data.range = range;
          if (data.lat !== lat) data.lat = lat;
          if (data.lng !== lng) data.lng = lng;
          if (data.bearing !== heading) data.bearing = heading;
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
