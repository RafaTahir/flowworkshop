import type { Lens } from './landmarkGrid';

// Camera-local coordinates are right/down/forward. Each point stores a centre,
// the six independent terms of its symmetric covariance and premultiplied-at-
// draw colour. Moving only along Z keeps the offline far-to-near order valid
// for every forward ray, even when looking around. No per-frame CPU sort.
const vertex = `#version 300 es
precision highp float;
layout(location=0) in vec2 corner;
layout(location=1) in vec3 position;
layout(location=2) in vec3 top;
layout(location=3) in vec3 bottom;
layout(location=4) in vec4 tint;
uniform mat3 camera;
uniform vec2 screen;
uniform float focal;
uniform float distanceAlong;
uniform vec2 eyeShift;
uniform vec2 viewportShift;
out vec2 local;
out vec4 rgba;
void main() {
    vec3 centre = position / vec3(1024., 1024., 512.);
    vec3 eye = camera * (centre - vec3(eyeShift, distanceAlong));
    gl_Position = vec4(2.,2.,2.,1.);
    if (centre.z < distanceAlong + .04 || eye.z <= .05) return;
    float zoom = focal / eye.z;
    vec2 px = eye.xy * zoom + viewportShift;
    if (any(greaterThan(abs(px), screen * .63 + 60.))) return;

    // Project the full anisotropic 3D Gaussian with the perspective Jacobian.
    mat3 cov = mat3(top, vec3(top.y, bottom.xy), vec3(top.z, bottom.yz));
    vec2 slope = eye.xy / eye.z;
    vec3 jx = vec3(1.,0.,-slope.x) * camera * (zoom / 16.);
    vec3 jy = vec3(0.,1.,-slope.y) * camera * (zoom / 16.);
    float a = dot(jx, cov * jx) + .30;
    float b = dot(jx, cov * jy);
    float c = dot(jy, cov * jy) + .30;
    // A Cholesky factor maps a unit circle to the screen ellipse. The
    // diagonal floor absorbs half-float rounding at grazing angles.
    float u = sqrt(max(a,.30));
    float shear = b/u;
    float v = sqrt(max(.30, c - shear*shear));
    if (max(u,max(abs(shear),v)) > 180.) return;
    local = corner * min(3., sqrt(max(0., 2. * log(255. * tint.a))));
    vec2 offset = vec2(u * local.x, shear * local.x + v * local.y);
    gl_Position = vec4((px + offset) * vec2(2.,-2.) / screen, 0., 1.);
    rgba = tint;
}`;

const fragment = `#version 300 es
precision mediump float;
in vec2 local;
in vec4 rgba;
out vec4 pixel;
void main() {
    float r2 = dot(local, local);
    if (r2 > 9.) discard;
    float weight = min(.995, rgba.a * exp(-.5 * r2));
    pixel = vec4(rgba.rgb * weight, weight);
}`;

export const routeLength = 5.5;
export const stride = 22;
export type Pose = { progress: number; yaw: number; pitch: number; zoom: number };

export async function fetchScene(small: boolean, signal: AbortSignal) {
  const path = '/earth/scans/artillery-' + (small ? 'mobile' : 'detail') + '-v1.bin';
  const response = await fetch(path + '?earthRev=artillery1', { signal });
  if (!response.ok || !response.body) throw Error('Scan unavailable');
  const data = typeof DecompressionStream === 'function' ?
    new Uint8Array(await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) :
    (await import('fflate')).gunzipSync(new Uint8Array(await response.arrayBuffer()));
  if (data.byteLength !== (small ? 148969 : 355965) * stride) throw Error('Incomplete scan');
  return data;
}

export function createPassage(canvas: HTMLCanvasElement, data: Uint8Array, small: boolean, lens?: Lens) {
  const gl = canvas.getContext('webgl2', {
    alpha: false, depth: false, antialias: false, stencil: false, preserveDrawingBuffer: false,
  });
  if (!gl) throw Error('WebGL2 required');
  const program = gl.createProgram();
  if (!program) throw Error('Graphics unavailable');
  const quad = gl.createBuffer(), points = gl.createBuffer();
  // Avoid queuing frames behind a busy integrated GPU. The next submitted
  // frame always draws the latest input, skipping stale intermediate poses.
  let fence: WebGLSync | null = null;
  function available() {
    if (!fence) return true;
    if (gl!.clientWaitSync(fence, 0, 0) === gl!.TIMEOUT_EXPIRED) return false;
    gl!.deleteSync(fence);
    fence = null;
    return true;
  }
  function dispose() {
    gl!.deleteSync(fence);
    gl!.deleteBuffer(points);
    gl!.deleteBuffer(quad);
    gl!.deleteProgram(program);
    gl!.getExtension('WEBGL_lose_context')?.loseContext();
  }
  try {
    for (const [type, code] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(type);
      if (!shader) throw Error('Graphics unavailable');
      gl.shaderSource(shader, code);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error('Shader failed');
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Int8Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.BYTE, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, points);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    for (const [index, type, offset] of [[1, gl.SHORT, 0], [2, gl.HALF_FLOAT, 6],
      [3, gl.HALF_FLOAT, 12], [4, gl.UNSIGNED_BYTE, 18]]) {
      gl.enableVertexAttribArray(index);
      gl.vertexAttribDivisor(index, 1);
      gl.vertexAttribPointer(index, index === 4 ? 4 : 3, type, index === 4, stride, offset);
    }
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    // Neutral overcast sky shows through distant gaps at the scan boundary.
    gl.clearColor(.84, .85, .86, 1);
    const uniforms = ['screen', 'focal', 'distanceAlong', 'camera', 'eyeShift', 'viewportShift']
      .map(key => gl.getUniformLocation(program, key));
    const count = data.byteLength / stride;
    const aspect = () => canvas.width / canvas.height;
    const draw = ({ progress, yaw, pitch, zoom }: Pose) => {
      if (lens) {
        // Keep every edge inside the photographed field. Shift the lens
        // and move the eye slightly so nearer surfaces move more than sky.
        const scale = Math.max(canvas.width / lens.width, canvas.height / lens.height) * zoom;
        const focal = scale * lens.focal;
        const travel = progress * .58;
        const x = yaw * Math.max(0, lens.width * scale / (1 - travel / 9) - canvas.width) * .48;
        const y = pitch * Math.max(0, lens.height * scale / (1 - travel / 9) - canvas.height) * .48;
        const dx = Math.min(.045, Math.max(-.045, x / focal * .42));
        const dy = Math.min(.045, Math.max(-.045, y / focal * .42));
        gl.uniformMatrix3fv(uniforms[3], false, [1,0,0, 0,1,0, 0,0,1]);
        gl.uniform2f(uniforms[4], dx, dy);
        gl.uniform2f(uniforms[5], -x + dx * focal / 5, -y + dy * focal / 5);
        gl.uniform1f(uniforms[2], travel);
        gl.uniform1f(uniforms[1], focal);
      } else {
        const sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch);
        gl.uniformMatrix3fv(uniforms[3], false, [cy, -sy*sp, sy*cp, 0, cp, sp, -sy, -cy*sp, cy*cp]);
        gl.uniform1f(uniforms[2], progress * routeLength);
        gl.uniform1f(uniforms[1], canvas.height * Math.max(.67, aspect() * .56) * zoom);
      }
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
      fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    };
    const resize = () => {
      if (lens && canvas.parentElement) {
        const { clientWidth: width, clientHeight: height } = canvas.parentElement;
        const aspect = lens.width / lens.height;
        const portrait = width <= 520 && height >= width;
        // Reserve space above and below the photo for the caption and controls.
        // Allow a shallower crop for tall images so their roofs stay in view.
        const room = portrait ? Math.max(height * .48, height - 298) : height;
        const frameWidth = Math.min(width, room * aspect * (portrait ? 1.08 : 1.86));
        const frameHeight = Math.min(room, width / aspect * 1.86);
        canvas.style.width = frameWidth + 'px';
        canvas.style.height = frameHeight + 'px';
        canvas.dataset.fit = frameWidth < width ? (portrait ? 'portrait' : 'pillar') :
          frameHeight < height ? 'wide' : 'full';
      }
      const width = canvas.clientWidth, height = canvas.clientHeight;
      const ratio = Math.min(window.devicePixelRatio || 1, Math.sqrt((small ? 380000 : 1250000) / Math.max(1, width*height)));
      canvas.width = Math.max(1, Math.round(width*ratio));
      canvas.height = Math.max(1, Math.round(height*ratio));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uniforms[0], canvas.width, canvas.height);
    };
    return { draw, dispose, resize, available };
  } catch (error) {
    dispose();
    throw error;
  }
}
