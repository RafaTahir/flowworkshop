import type { Engine } from './earthCamera';

// Our building shaders use photographed materials and baked daylight. In
// Cesium 1.148.1 even a zero IBL factor starts a GPU lookup in update().
// Keep this adapter local to Flow's models. No global renderer patch.
export function earthLighting(C: Engine, signal: AbortSignal) {
  class StaticLighting extends C.ImageBasedLighting {
    // The pinned engine exposes cleanup at runtime only.
    declare destroy: () => void;
    update() { /* No environment or BRDF textures to regenerate. */ }
  }
  const imageBasedLighting = new StaticLighting({ imageBasedLightingFactor: new C.Cartesian2(0, 0) });
  signal.addEventListener('abort', () => imageBasedLighting.destroy(), { once: true });
  return { imageBasedLighting, environmentMapOptions: { enabled: false } };
}

// Cesium 1.148.1 waits synchronously on LINK_STATUS on the first draw.
// When KHR_parallel_shader_compile is available, let the driver populate its
// program cache first. Read only the pinned version's generated GLSL. Never
// replace Cesium's shader handles or change the global WebGL prototype.
interface Program {
  _program?: WebGLProgram;
  _vertexShaderText?: string;
  _fragmentShaderText?: string;
  _attributeLocations?: Record<string, number>;
}
interface Draw {
  shaderProgram?: Program;
  derivedCommands?: { logDepth?: { command: Draw } };
}

export function parallelMaterials(scene: import('cesium').Scene, signal: AbortSignal) {
  const gl = scene.canvas.getContext('webgl2');
  const parallel = gl?.getExtension('KHR_parallel_shader_compile');
  if (!gl || !parallel || scene.debugCommandFilter) return;
  const jobs = new Map<Program, { program: WebGLProgram; start: number }>();
  const complete = new WeakSet<Program>();
  const poll = scene.preUpdate.addEventListener(() => {
    if (!jobs.size) return;
    const now = performance.now();
    for (const [source, { program, start }] of jobs) {
      if (now - start < 2000 && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) continue;
      gl.deleteProgram(program);
      jobs.delete(source);
      complete.add(source);
    }
    scene.requestRender();
  });
  scene.debugCommandFilter = (command: Draw) => {
    const source = (command.derivedCommands?.logDepth?.command ?? command).shaderProgram;
    if (!source || source._program || complete.has(source)) return true;
    if (jobs.has(source)) return false;
    const vs = source._vertexShaderText;
    const fs = source._fragmentShaderText;
    // Only defer new model commands. Earth and already-visible scenery
    // continue rendering even if a driver cannot warm a shader this way.
    if (!vs || !fs?.includes('czm_modelMaterial')) return true;
    const program = gl.createProgram();
    if (!program) return true;
    const stage = (type: number, code: string) => {
      const shader = gl.createShader(type);
      if (!shader) return false;
      gl.shaderSource(shader, code);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
      return true;
    };
    if (!stage(gl.VERTEX_SHADER, vs) || !stage(gl.FRAGMENT_SHADER, fs)) {
      gl.deleteProgram(program);
      return true;
    }
    for (const [key, value] of Object.entries(source._attributeLocations ?? {}))
      gl.bindAttribLocation(program, value, key);
    gl.linkProgram(program);
    jobs.set(source, { program, start: performance.now() });
    scene.requestRender();
    return false;
  };
  signal.addEventListener('abort', () => {
    poll();
    scene.debugCommandFilter = undefined;
    for (const { program } of jobs.values()) gl.deleteProgram(program);
    jobs.clear();
  }, { once: true });
}

// Perspective silhouette of the WGS84 sphere at the same field of view as
// earthCamera. Above the horizon the rim can be drawn in one composited layer.
export function atmosphere(host: HTMLElement) {
  const rim = document.createElement('div');
  rim.className = 'earth-rim';
  host.prepend(rim);
  const radius = 6371000;
  let last = -1;
  return (range: number, scale: number) => {
    const diameter = range < 6500000 ? 0 : radius / (scale * Math.sqrt(range * (2 * radius + range)));
    if (diameter === last) return;
    last = diameter;
    rim.style.transform = 'translate(-50%,-50%) scale(' + diameter.toFixed(4) + ')';
  };
}
