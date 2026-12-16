import frontages from '../data/earthFrontages.json';
import type { Engine } from './earthCamera';

// All three compilers emit metre-scale glTF in east/up/south coordinates.
// The UV origin sits at the top of a facade, with eight bays per repeat.
// Lighting is calculated in linear RGB before Cesium's display transform.
const surfaces = `
float flowHash(vec2 p) {
    vec3 q = fract(p.xyx * vec3(.1031, .1030, .0973));
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
}

// A 16-pixel wrapped border keeps trilinear samples in their own tile.
// Choose the mip from the continuous coordinates, before wrapping at seams.
vec3 photo(sampler2D sheet, vec2 grid, vec2 tile, vec2 repeats, vec2 bay, vec2 footprint) {
    vec2 pixels = 224.0 * footprint / repeats;
    float lod = clamp(log2(max(max(pixels.x, pixels.y), 1.0)) + u_moving * .35, 0.0, 5.0);
    vec2 uv = (tile + .0625 + .875 * fract(bay / repeats)) / grid;
    vec3 srgb = textureLod(sheet, uv, lod).rgb;
    return pow(srgb, vec3(2.2));
}

void fragmentMain(FragmentInput fsInput, inout czm_modelMaterial material) {
    vec3 p = fsInput.attributes.positionMC;
    vec3 base = fsInput.attributes.color_0.rgb;
    vec2 bay = fsInput.attributes.texCoord_0 * 8.0;
    vec2 footprint = fwidth(bay);
    vec3 ex = dFdx(p), ey = dFdy(p);
    float pixel = max(length(ex), length(ey));
    vec3 face = normalize(cross(ex, ey));
    float scale = 1.0 - smoothstep(2.2, 8.0, pixel);
    if (scale <= 0.0) return;

    if (abs(face.y) > .8) {
        // Preserve photographed NYC roofs. Elsewhere the footprint field
        // traces parapets and roof relief in the tile's local coordinate frame.
        vec3 roof = material.diffuse;
        #ifdef FLOW_ROOF_FIELD
            float relief = textureLod(u_relief, .5 + p.xz / 3200.0, max(0.0, log2(pixel * .64))).r;
            roof *= clamp(relief * (255.0 / 128.0), .38, 1.52);
            if (u_moving > .5) {
                material.diffuse = mix(material.diffuse, roof, scale);
                return;
            }
            vec2 panel = p.xz * .17;
            float fade = 1.0 - smoothstep(.7, 2.8, pixel);
            vec2 edge = abs(fract(panel) - .5);
            float seam = smoothstep(.44 - pixel * .075, .5 + pixel * .075, max(edge.x,edge.y));
            roof *= 1.0 + fade * (.06 * (flowHash(floor(panel)) - .5) - .085 * seam);
        #else
            roof = mix(roof, max(vec3(.0), roof * 1.12 - .018), .6);
        #endif
        material.diffuse = mix(material.diffuse, roof, scale);
        return;
    }
    // Landmark steelwork and other untextured surfaces have no facade UVs.
    if (max(footprint.x, footprint.y) == 0.0) return;

    // Geographic selection stays fixed as the camera moves. Each city file
    // contains the rectified photograph and a local mask of the mapped walls.
    vec2 local = (p.xz - u_rect.xy) / u_rect.zw;
    bool matched = all(greaterThanEqual(local, vec2(0.0))) && all(lessThanEqual(local, vec2(1.0)))
        && p.y >= u_panel.z - .6 && p.y <= u_panel.w + .6 && textureSize(u_local, 0).x > 1;
    #ifndef FLOW_ROOF_FIELD
        // Borough blocks have independent origins. Only test the pilot's ENU frame.
        matched = matched && distance(czm_model[3].xyz, vec3(1334272.4, -4654234., 4138001.4)) < 5.;
    #endif
    vec3 sampleColor;
    if (matched && textureLod(u_local, vec2(.5 + .5 * local.x, local.y), 0.).r > .5) {
        sampleColor = photo(u_local, vec2(2.,1.), vec2(0.), u_panel.xy, bay, footprint);
        #ifndef FLOW_ROOF_FIELD
            // Balance the saturated blue exposure of the WTC source. Light
            // each sloping facet separately, retaining photographed seams.
            float sky = clamp(.48 + .48 * dot(face.xz, vec2(-.4,.92)), .0, 1.);
            sampleColor = mix(sampleColor, vec3(dot(sampleColor, vec3(.2,.52,.28))), .35);
            sampleColor += vec3(.18,.23,.27) * sky * (.4 + .6 * p.y / 417.);
        #endif
    } else {
        // Pick an architectural sample from the original RGB material palette.
        // Chromaticity stays nearly constant from the shaded base to the crown.
        if (textureSize(u_district, 0).x <= 1) return;
        float ratio = base.b / max(.01, base.r);
        bool glass = ratio > 1.02;
        int index = glass ? (ratio > 1.87 ? 0 : ratio > 1.71 ? 3 : ratio > 1.47 ? 2 : 1)
                          : (ratio < .48 ? 4 : ratio < .69 ? 6 : ratio < .82 ? 5 : 7);
        const vec2 counts[8] = vec2[8](${frontages.materials.map(pair => 'vec2(' + pair.join('.,') + '.)').join(',')});
        sampleColor = photo(u_district, vec2(4.,2.), vec2(index % 4, index / 4),
            counts[index], bay, footprint);
        vec3 neutral = vec3(dot(sampleColor, vec3(.25,.63,.12)));
        sampleColor = mix(sampleColor, neutral, glass ? .47 : .21);
        sampleColor *= mix(vec3(1.), base / max(.03, dot(base, vec3(.3,.5,.2))), .13);
    }
    float sun = clamp(dot(face.xz, vec2(.606,.795)), 0., 1.);
    vec3 exposure = mix(vec3(.57,.66,.79), vec3(1.19,1.12,1.03), sun);
    exposure *= mix(.56, 1., smoothstep(0., 64., p.y));
    material.diffuse = mix(material.diffuse, sampleColor * exposure, scale);
}
`;

// Decode only at district scale. Hand Cesium tightly packed, top-first RGBA
// so the photo, mask and model all use the same UV origin on Safari and Chrome.
async function sheet(key: string, signal: AbortSignal, whenStill: () => Promise<void>) {
  const response = await fetch('/earth/frontages/' + key + '.webp', { signal });
  if (!response.ok || signal.aborted) return;
  const bitmap = await createImageBitmap(await response.blob());
  try {
    // Downloads can overlap the descent. Keep the readback and GPU upload
    // off pinch and held-zoom frames, especially with WebKit's fixed buffer.
    if (!signal.aborted) await whenStill();
    const { width, height } = bitmap;
    if (signal.aborted || width !== height * 2 || height !== (key === 'district' ? 512 : 256)) return;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) return;
    context.drawImage(bitmap, 0, 0);
    const typedArray = new Uint8Array(context.getImageData(0, 0, width, height).data.buffer);
    canvas.width = 0;
    return { typedArray, width, height };
  } finally {
    bitmap.close();
  }
}

// Only the visible district needs a relief texture. One channel keeps a
// 2048² district to 4 MiB before mipmaps. Cancellation leaves the base roofs.
export function buildingFinish(C: Engine, city: string, render: () => void) {
  const hasField = city !== 'new-york';
  const target = frontages.cities[city as keyof typeof frontages.cities];
  const size = 2048;
  const empty = () => new C.TextureUniform({ typedArray: new Uint8Array(4), width: 1, height: 1 });
  const texture = (typedArray: Uint8Array, width: number) => new C.TextureUniform({
    typedArray, width, height: width, repeat: false, pixelFormat: C.PixelFormat.RED,
    minificationFilter: C.TextureMinificationFilter.LINEAR_MIPMAP_LINEAR,
  });
  const shader = new C.CustomShader({
    mode: C.CustomShaderMode.MODIFY_MATERIAL,
    lightingModel: C.LightingModel.UNLIT,
    uniforms: {
      u_rect: { type: C.UniformType.VEC4, value: C.Cartesian4.fromArray(target.rect) },
      u_panel: { type: C.UniformType.VEC4, value: C.Cartesian4.fromArray(target.panel) },
      u_district: { type: C.UniformType.SAMPLER_2D, value: empty() },
      u_local: { type: C.UniformType.SAMPLER_2D, value: empty() },
      u_moving: { type: C.UniformType.FLOAT, value: 0 },
      ...(hasField && { u_relief: { type: C.UniformType.SAMPLER_2D, value: texture(new Uint8Array([128]), 1) } }),
    },
    fragmentShaderText: (hasField ? '#define FLOW_ROOF_FIELD\n' : '') + surfaces,
  });
  let request: AbortController | undefined;
  let moving = false;
  const waiting = new Set<() => void>();
  const whenStill = () => moving ? new Promise<void>(resolve => waiting.add(resolve)) : Promise.resolve();
  function motion(next: boolean) {
    moving = next;
    shader.setUniform('u_moving', moving ? 1 : 0);
    if (!moving) {
      for (const resume of waiting) resume();
      waiting.clear();
    }
  }
  async function loadPhoto(key: string, uniform: string, signal: AbortSignal) {
    try {
      const pixels = await sheet(key, signal, whenStill);
      if (!pixels || signal.aborted) return;
      shader.setUniform(uniform, new C.TextureUniform({
        ...pixels, repeat: false, minificationFilter: C.TextureMinificationFilter.LINEAR_MIPMAP_LINEAR,
      }));
      render();
    } catch { /* A missing photo never blocks model or roof loading. */ }
  }
  async function detail() {
    if (request) return;
    request = new AbortController();
    const { signal } = request;
    void loadPhoto(city, 'u_local', signal);
    void loadPhoto('district', 'u_district', signal);
    if (!hasField) return;
    try {
      const response = await fetch('/earth/roof-detail/' + city + '.bin', { signal });
      if (!response.ok || !response.body || signal.aborted) return;
      let field: Uint8Array;
      if (typeof DecompressionStream !== 'undefined') {
        const stream = response.body.pipeThrough(new DecompressionStream('gzip'));
        field = new Uint8Array(await new Response(stream).arrayBuffer());
      } else {
        const { gunzip } = await import('fflate');
        const bytes = new Uint8Array(await response.arrayBuffer());
        field = await new Promise<Uint8Array>((resolve, reject) =>
          gunzip(bytes, (error, data) => error ? reject(error) : resolve(data)));
      }
      if (signal.aborted || field.length !== size * size) return;
      shader.setUniform('u_relief', texture(field, size));
      render();
    } catch { /* Preserve the city's model and base material on slow or failed requests. */ }
  }
  function destroy() {
    request?.abort();
    motion(false);
    shader.destroy();
  }
  return { shader, detail, destroy, motion };
}
