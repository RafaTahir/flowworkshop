import frontages from '../data/earthFrontages.json';
import { earthAsset } from '../lib/earthAssets';
import type { Pixels, PhotoJob } from '../lib/earthPhotos';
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
            #ifdef FLOW_LIGHT
                float relief = textureLod(u_relief, .5 + p.xz / 3200.0, max(0.0, log2(pixel * .32))).r;
            #else
                float relief = textureLod(u_relief, .5 + p.xz / 3200.0, max(0.0, log2(pixel * .64))).r;
            #endif
            roof *= clamp(relief * (255.0 / 128.0), .38, 1.52);
            #ifndef FLOW_LIGHT
            if (u_moving > .5) {
                material.diffuse = mix(material.diffuse, roof, scale);
                return;
            }
            vec2 panel = p.xz * .17;
            float fade = 1.0 - smoothstep(.7, 2.8, pixel);
            vec2 edge = abs(fract(panel) - .5);
            float seam = smoothstep(.44 - pixel * .075, .5 + pixel * .075, max(edge.x,edge.y));
            roof *= 1.0 + fade * (.06 * (flowHash(floor(panel)) - .5) - .085 * seam);
            #endif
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

export function buildingFinish(C: Engine, city: string, render: () => void, efficient: boolean) {
  const hasField = city !== 'new-york';
  const target = frontages.cities[city as keyof typeof frontages.cities];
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
    fragmentShaderText: (hasField ? '#define FLOW_ROOF_FIELD\n' : '') + (efficient ? '#define FLOW_LIGHT\n' : '') + surfaces,
  });
  let request: AbortController | undefined;
  let decoder: Worker | undefined;
  let downloaded = false;
  let moving = false;
  let covered = false;
  let frame = 0;
  type Name = PhotoJob['name'];
  const jobs = new Map<Name, PhotoJob>();
  const waiting = new Map<Name, PhotoJob>();
  const uploads = new Map<Name, Pixels>();

  // Upload one texture per idle frame. Keep decoded pixels queued during
  // gestures and while a landmark covers these façades.
  function schedule() {
    if (moving || covered || frame || !uploads.size || request?.signal.aborted) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (moving || covered || request?.signal.aborted) return;
      const [name, data] = uploads.entries().next().value!;
      uploads.delete(name);
      shader.setUniform(name, name === 'u_relief' ? texture(data.typedArray, data.width) :
        new C.TextureUniform({
          ...data, repeat: false, minificationFilter: C.TextureMinificationFilter.LINEAR_MIPMAP_LINEAR,
        }));
      render();
      schedule();
    });
  }
  function motion(next: boolean) {
    moving = next;
    shader.setUniform('u_moving', moving ? 1 : 0);
    schedule();
  }
  function cover(value: boolean) {
    covered = value;
    if (covered) return;
    for (const job of waiting.values()) decode(job);
    waiting.clear();
    schedule();
  }
  function receive(name: Name, result?: Pixels) {
    if (!jobs.delete(name)) return;
    if (downloaded && !jobs.size && !waiting.size) stopDecoder();
    if (request?.signal.aborted || !result) return;
    uploads.set(name, result);
    schedule();
  }
  async function local(job: PhotoJob) {
    try {
      const { pixels } = await import('../lib/earthPhotos');
      if (!request?.signal.aborted) receive(job.name, await pixels(job));
    } catch { receive(job.name); }
  }
  function stopDecoder() {
    decoder?.terminate();
    decoder = undefined;
  }
  function decode(job: PhotoJob) {
    jobs.set(job.name, job);
    if (decoder) {
      try { decoder.postMessage(job); return; } catch { /* Decode on the page if posting fails. */ }
    }
    void local(job);
  }
  async function load(name: Name, path: string, signal: AbortSignal) {
    try {
      const response = await fetch(earthAsset(path), { signal });
      if (!response.ok || signal.aborted) return;
      const blob = await response.blob();
      if (signal.aborted) return;
      const job = { name, blob, efficient };
      if (covered) waiting.set(name, job);
      else decode(job);
    } catch { receive(name); }
  }
  function detail() {
    if (request) return;
    request = new AbortController();
    const { signal } = request;
    if (typeof OffscreenCanvas !== 'undefined' && typeof Worker !== 'undefined') {
      try {
        decoder = new Worker(new URL('./buildingPhotos.worker.ts', import.meta.url), { type: 'module' });
        decoder.onmessage = ({ data }) => {
          if (!data.result && jobs.has(data.name)) void local(jobs.get(data.name)!);
          else receive(data.name, data.result);
        };
        decoder.onerror = () => {
          stopDecoder();
          for (const job of jobs.values()) void local(job);
        };
      } catch { stopDecoder(); }
    }
    // Each city has a finite set of photo sheets. The decoded pixels are
    // transferred to this thread, so the decoder needn't stay resident.
    const batch = [
      load('u_local', '/earth/frontages/' + city + '.webp', signal),
      load('u_district', '/earth/frontages/district.webp', signal),
    ];
    if (hasField) batch.push(load('u_relief', '/earth/roof-detail/' + city + '.bin', signal));
    void Promise.all(batch).then(() => {
      downloaded = true;
      if (!jobs.size && !waiting.size) stopDecoder();
    });
  }
  function destroy() {
    request?.abort();
    stopDecoder();
    cancelAnimationFrame(frame);
    jobs.clear();
    waiting.clear();
    uploads.clear();
    shader.destroy();
  }
  return { shader, detail, destroy, motion, cover };
}
