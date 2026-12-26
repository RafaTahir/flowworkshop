import type { Pose } from './passageRenderer';

type Orbit = { azimuth: number; basis: number[]; range: number; height: number };
type Mesh = { attributes: Uint8Array; indices: Uint32Array };
type Model = {
  geometry: string; texture: string; size: number; read: (bytes: ArrayBuffer) => Mesh;
  orbit: (progress: number, yaw: number, pitch: number, aspect: number, viewportHeight: number) => Orbit;
  isolated: boolean;
};

// FTM1 interleaves local positions in hundredths of a model unit and UVs.
// The index buffer begins on a four-byte boundary.
export function readMesh(bytes: ArrayBuffer, vertexCount: number, indexCount: number) {
  const header = new DataView(bytes);
  if (bytes.byteLength < 12 || header.getUint32(0) !== 0x46544d31) throw Error('Invalid model header');
  const vertices = header.getUint32(4, true), count = header.getUint32(8, true);
  const start = (12 + vertices * 10 + 3) & ~3;
  if (vertices !== vertexCount || count !== indexCount || start + count * 4 !== bytes.byteLength)
    throw Error('Incomplete textured model');
  return { attributes: new Uint8Array(bytes, 12, vertices * 10), indices: new Uint32Array(bytes, start, count) };
}

async function geometry(model: Model, signal: AbortSignal) {
  const res = await fetch(model.geometry, { signal });
  if (!res.ok || !res.body) throw Error('Missing geometry');
  if (typeof DecompressionStream !== 'undefined') {
    const decoded = res.body.pipeThrough(new DecompressionStream('gzip'));
    return model.read(await new Response(decoded).arrayBuffer());
  }
  const { gunzipSync } = await import('fflate');
  return model.read(gunzipSync(new Uint8Array(await res.arrayBuffer())).slice().buffer);
}

async function colour(model: Model, signal: AbortSignal) {
  const res = await fetch(model.texture, { signal });
  if (!res.ok) throw Error('Missing photography');
  return res.blob();
}

const vertex = `#version 300 es
precision highp float;
layout(location=0) in vec3 position;
layout(location=1) in vec2 uv;
uniform mat3 view;
uniform vec2 scale;
uniform float range;
uniform float height;
uniform vec2 offset;
out vec2 ground;
out vec2 texCoord;
void main() {
  vec3 point = position * .01;
  vec3 eye = view * (point - vec3(0., 0., height));
  float z = range + eye.z;
  gl_Position = vec4(eye.xy * scale + offset * z, 1.004008 * z - 2.004008, z);
  ground = point.xy;
  texCoord = uv;
}`;
const fragment = (isolated: boolean) => `#version 300 es
precision highp float;
in vec2 texCoord;
in vec2 ground;
uniform sampler2D atlas;
out vec4 pixel;
void main() {
  vec3 rgb = texture(atlas, texCoord).rgb;
  ${isolated ? `
  float alpha = 1. - smoothstep(12., 16., length(ground));
  pixel = vec4(rgb * alpha, alpha);` : `
  float edge = smoothstep(145., 181., length(ground));
  pixel = vec4(mix(rgb,vec3(.024,.09,.081),edge),1.);`}
}`;

export function orbit(azimuth: number, elevation: number, range: number, height: number): Orbit {
  const ca = Math.cos(azimuth), sa = Math.sin(azimuth);
  const ce = Math.cos(elevation), se = Math.sin(elevation);
  return { azimuth, range, height, basis: [ca, -sa * se, -sa * ce, sa, ca * se, ca * ce, 0, ce, -se] };
}

export async function createPhotoMesh(canvas: HTMLCanvasElement, small: boolean, signal: AbortSignal, model: Model) {
  const [mesh, photo] = await Promise.all([geometry(model, signal), colour(model, signal)]);
  signal.throwIfAborted();
  const bitmap = await createImageBitmap(photo);
  try {
    signal.throwIfAborted();
    if (bitmap.width !== model.size || bitmap.width !== bitmap.height)
      throw Error('Incomplete photography');
    return upload(canvas, small, mesh, bitmap, model);
  } finally { bitmap.close(); }
}

function upload(canvas: HTMLCanvasElement, small: boolean, mesh: Mesh, bitmap: ImageBitmap, model: Model) {
  const gl = canvas.getContext('webgl2', {
    alpha: model.isolated, antialias: false, stencil: false, depth: true, preserveDrawingBuffer: false,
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
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment(model.isolated)]] as const) {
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
    // Fine UV islands on the isolated model already carry baked lighting.
    // Avoid mip bleeding across its many adjacent fragments.
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, model.isolated ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR);
    if (!model.isolated) gl.generateMipmap(gl.TEXTURE_2D);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS) || gl.getError() !== gl.NO_ERROR)
      throw Error('Model upload failed');
    gl.useProgram(program);
    gl.enable(gl.DEPTH_TEST);
    if (model.isolated) gl.clearColor(0, 0, 0, 0);
    else gl.clearColor(.024, .09, .081, 1);
    const count = mesh.indices.length;
    const view = gl.getUniformLocation(program, 'view');
    const range = gl.getUniformLocation(program, 'range');
    const scale = gl.getUniformLocation(program, 'scale');
    const height = gl.getUniformLocation(program, 'height');
    const offset = gl.getUniformLocation(program, 'offset');
    let aspect = 1, viewportHeight = 1;
    return {
      resize() {
        const w = Math.max(1, canvas.clientWidth), h = Math.max(1, canvas.clientHeight);
        const ratio = Math.min(devicePixelRatio || 1, Math.sqrt((small ? 380000 : 1250000) / (w*h)));
        canvas.width = Math.round(w * ratio);
        canvas.height = Math.round(h * ratio);
        gl.viewport(0, 0, canvas.width, canvas.height);
        aspect = w / h;
        viewportHeight = h;
        const focal = model.isolated ? h * 2.85 : Math.max(w, h) * 1.91;
        gl.uniform2f(offset, model.isolated && aspect >= 1.15 ? .23 : 0, 0);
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
        const camera = model.orbit(progress, yaw, pitch, aspect, viewportHeight);
        gl.uniform1f(height, camera.height);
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
