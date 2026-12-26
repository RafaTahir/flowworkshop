import type { Pose } from './passageRenderer';

const prefix = '/earth/scans/shibuya/';
const revision = '?earthRev=shibuya1';

// FTM1 stores local positions in centimetres, normalized UVs, 4-byte
// alignment before the index buffer, and triangle indices in source order.
export function readCrossing(bytes: ArrayBuffer) {
  const header = new DataView(bytes);
  if (bytes.byteLength < 12 || header.getUint32(0) !== 0x46544d31) throw Error('Invalid model header');
  const vertices = header.getUint32(4, true), count = header.getUint32(8, true);
  const start = (12 + vertices * 10 + 3) & ~3;
  if (vertices !== 98291 || count !== 302211 || start + count * 4 !== bytes.byteLength)
    throw Error('Incomplete Shibuya model');
  return { attributes: new Uint8Array(bytes, 12, vertices * 10), indices: new Uint32Array(bytes, start, count) };
}

async function geometry(signal: AbortSignal) {
  const res = await fetch(prefix + 'crossing-v1.bin' + revision, { signal });
  if (!res.ok || !res.body) throw Error('Missing Shibuya geometry');
  if (typeof DecompressionStream !== 'undefined') {
    const decoded = res.body.pipeThrough(new DecompressionStream('gzip'));
    return readCrossing(await new Response(decoded).arrayBuffer());
  }
  const { gunzipSync } = await import('fflate');
  return readCrossing(gunzipSync(new Uint8Array(await res.arrayBuffer())).slice().buffer);
}

async function colour(small: boolean, signal: AbortSignal) {
  const name = small ? 'mobile-v1.webp' : 'detail-v1.webp';
  const res = await fetch(prefix + name + revision, { signal });
  if (!res.ok) throw Error('Missing Shibuya photography');
  return res.blob();
}

const vertex = `#version 300 es
precision highp float;
layout(location=0) in vec3 position;
layout(location=1) in vec2 uv;
uniform mat3 view;
uniform vec2 scale;
uniform float range;
out vec2 ground;
out vec2 texCoord;
void main() {
  vec3 point = position * .01;
  vec3 eye = view * (point - vec3(0., 0., 4.));
  float z = range + eye.z;
  gl_Position = vec4(eye.xy * scale, 1.004008 * z - 2.004008, z);
  ground = point.xy;
  texCoord = uv;
}`;
const fragment = `#version 300 es
precision highp float;
in vec2 texCoord;
in vec2 ground;
uniform sampler2D atlas;
out vec4 pixel;
void main() {
  vec3 rgb = texture(atlas, texCoord).rgb;
  float edge = smoothstep(145., 181., length(ground));
  pixel = vec4(mix(rgb,vec3(.024,.09,.081),edge),1.);
}`;

export function crossingView(progress: number, yaw: number, pitch: number) {
  const azimuth = yaw - .45;
  const elevation = Math.max(1.02 + .12 * progress, Math.min(1.48, 1.21 - .05 * progress + pitch));
  const ca = Math.cos(azimuth), sa = Math.sin(azimuth);
  const ce = Math.cos(elevation), se = Math.sin(elevation);
  return {
    azimuth, range: 228 * Math.pow(.46, progress),
    basis: [ca, -sa * se, -sa * ce, sa, ca * se, ca * ce, 0, ce, -se],
  };
}

export async function createShibuya(canvas: HTMLCanvasElement, small: boolean, signal: AbortSignal) {
  const [mesh, photo] = await Promise.all([geometry(signal), colour(small, signal)]);
  signal.throwIfAborted();
  const bitmap = await createImageBitmap(photo);
  try {
    signal.throwIfAborted();
    if (bitmap.width !== (small ? 2048 : 4096) || bitmap.width !== bitmap.height)
      throw Error('Incomplete Shibuya photography');
    return upload(canvas, small, mesh, bitmap);
  } finally { bitmap.close(); }
}

function upload(canvas: HTMLCanvasElement, small: boolean, mesh: ReturnType<typeof readCrossing>, bitmap: ImageBitmap) {
  const gl = canvas.getContext('webgl2', {
    alpha: false, antialias: false, stencil: false, depth: true, preserveDrawingBuffer: false,
  });
  if (!gl) throw Error('WebGL 2 required');
  const program = gl.createProgram(), vertices = gl.createBuffer(), elements = gl.createBuffer(), atlas = gl.createTexture();
  let fence: WebGLSync | null = null;
  const dispose = () => {
    gl.deleteSync(fence);
    gl.deleteProgram(program);
    gl.deleteBuffer(vertices);
    gl.deleteBuffer(elements);
    gl.deleteTexture(atlas);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
  try {
    if (!program || !vertices || !elements || !atlas) throw Error('Graphics resources unavailable');
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(type);
      if (!shader) throw Error('Shader unavailable');
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.attributes, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.SHORT, false, 10, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 2, gl.UNSIGNED_SHORT, true, 10, 6);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, elements);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);
    gl.bindTexture(gl.TEXTURE_2D, atlas);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bitmap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS) || gl.getError() !== gl.NO_ERROR)
      throw Error('Model upload failed');
    gl.useProgram(program);
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(.024, .09, .081, 1);
    const count = mesh.indices.length;
    const view = gl.getUniformLocation(program, 'view');
    const range = gl.getUniformLocation(program, 'range');
    const scale = gl.getUniformLocation(program, 'scale');
    return {
      resize() {
        const w = Math.max(1, canvas.clientWidth), h = Math.max(1, canvas.clientHeight);
        const ratio = Math.min(devicePixelRatio || 1, Math.sqrt((small ? 380000 : 1250000) / (w*h)));
        canvas.width = Math.round(w * ratio);
        canvas.height = Math.round(h * ratio);
        gl.viewport(0, 0, canvas.width, canvas.height);
        const focal = Math.max(w, h) * 1.91;
        gl.uniform2f(scale, focal / w, focal / h);
      },
      available() {
        if (!fence) return true;
        if (gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED) return false;
        gl.deleteSync(fence);
        fence = null;
        return true;
      },
      draw({ progress, yaw, pitch }: Pose) {
        const camera = crossingView(progress, yaw, pitch);
        gl.uniformMatrix3fv(view, false, camera.basis);
        gl.uniform1f(range, camera.range);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, 0);
        fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        canvas.dataset.azimuth = camera.azimuth.toFixed(4);
      },
      dispose,
    };
  } catch (error) {
    dispose();
    throw error;
  }
}
