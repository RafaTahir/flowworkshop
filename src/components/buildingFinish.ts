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

float flowBand(float x, float center, float radius, float aa) {
    return 1.0 - smoothstep(radius - aa, radius + aa, abs(x - center));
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

    vec2 aa = clamp(footprint * .48, .012, .48);
    vec2 pane = fract(bay);
    float near = 1.0 - smoothstep(.42, 1.15, max(footprint.x, footprint.y));
    float glass = smoothstep(.01, .046, base.b - base.r);
    float sun = clamp(dot(face.xz, vec2(.606, .795)), 0.0, 1.0);
    float air = smoothstep(1.0, 70.0, p.y);
    vec3 exposure = mix(vec3(.55,.63,.73), vec3(1.16,1.09,.98), sun);
    exposure *= mix(.56, 1.0, air);

    // A distant skyline reflected across each wall. Reflection changes
    // continuously in model space, while each pane and blind stays fixed.
    vec3 ray = normalize(mat3(czm_inverseModelView) * fsInput.attributes.positionEC);
    vec3 reflection = reflect(ray, face);
    float grazing = 1.0 - abs(dot(ray,face));
    float bearing = dot(p.xz + reflection.xz * 72.0, vec2(.71,.91));
    float horizon = p.y + reflection.y * 67.0;
    float offset = floor(bearing / 15.0);
    float silhouette = flowHash(vec2(offset, 19.0));
    float height = 12.0 + silhouette * 95.0;
    float openSky = smoothstep(height - 14.0, height + 12.0, horizon);
    float veil = .5 + .5 * sin(.035 * bearing + .064 * horizon);
    vec3 sky = mix(vec3(.20,.305,.39), vec3(.48,.615,.7), veil);
    vec3 reflected = mix(vec3(.043,.071,.095) * (.8 + silhouette), sky, openSky);
    reflected += vec3(.16,.18,.20) * grazing * grazing;
    // Estimate the cornice height from the bays remaining above a pane.
    // Use the same low-frequency finish for adjacent sides of one tower.
    float finish = .5 + .5 * sin(.174 * (p.y + 3.55 * bay.y));
    vec3 coating = mix(vec3(.51,.64,.72), vec3(1.03,1.0,.91), finish);
    reflected *= coating * mix(vec3(.66,.74,.82), vec3(1.18,1.09,.98), sun);
    vec3 tint = base / max(.055, dot(base, vec3(.3,.5,.2)));
    vec3 distant = mix(material.diffuse * exposure, reflected * tint * .73, glass * .60);
    // At subpixel scale the mipmapped facade is smoother and cheaper.
    if (near <= 0.0 || (u_moving > .5 && near < .82)) {
        material.diffuse = mix(material.diffuse, distant, scale);
        return;
    }
    float room = flowHash(floor(bay) + vec2(3.0, 17.0));
    float shade = flowHash(vec2(floor(bay.x * .33), floor(bay.y)));
    float blind = step(.74, shade) * (1.0 - smoothstep(shade - .56 - aa.y, shade - .56 + aa.y, pane.y));
    vec3 window = reflected * mix(vec3(.67,.76,.82), tint, .32 * glass);
    window *= .69 + .37 * room + .13 * shade;
    window = mix(window, vec3(.38,.37,.32) * exposure, .57 * blind);
    window += vec3(.42,.24,.085) * step(.984, room) * step(.52, shade) * (1.0 - openSky);
    window *= .76 + .24 * smoothstep(.0, .25, pane.y);

    // Window reveals, transoms, floor edges and individual metal mullions.
    float width = mix(.265, .47, glass);
    float frameX = flowBand(pane.x, .5, width, aa.x);
    float frameY = flowBand(pane.y, .46, mix(.32, .375, glass), aa.y);
    float glazing = frameX * frameY;
    float divider = flowBand(pane.y, .32, .024, aa.y) * (1.0 - glass);
    float sill = flowBand(pane.y, mix(.804,.862,glass), .034, aa.y) * frameX;
    float slab = flowBand(pane.y, .96, .035, aa.y);
    vec3 stone = base * exposure;
    vec3 mullion = mix(vec3(.085,.112,.13), base * .68, .48) * exposure;
    vec3 structure = mix(stone, mullion, glass);
    vec3 surface = mix(structure, window, glazing * (1.0 - .79 * divider));
    float pier = 1.0 - smoothstep(.02, .07 + aa.x * .33, abs(fract(bay.x / 3.0 + .5) - .5));
    surface = mix(surface, mullion * 1.75, glass * pier * smoothstep(.62,.9,finish) * .82);
    surface = mix(surface, vec3(.49,.49,.47) * exposure, sill * mix(.56,.32,glass));
    surface *= 1.0 - slab * .26;
    float coping = 1.0 - smoothstep(.025, .09 + aa.y, bay.y);
    surface = mix(surface, vec3(.58,.60,.59) * (.64 + sun * .36), coping);
    material.diffuse = mix(material.diffuse, mix(distant, surface, near), scale);
}
`;

// Only the visible district needs a relief texture. One channel keeps a
// 2048² district to 4 MiB before mipmaps. Cancellation leaves the base roofs.
export function buildingFinish(C: Engine, city: string, render: () => void) {
  const hasField = city !== 'new-york';
  const size = 2048;
  const texture = (typedArray: Uint8Array, width: number) => new C.TextureUniform({
    typedArray, width, height: width, repeat: false, pixelFormat: C.PixelFormat.RED,
    minificationFilter: C.TextureMinificationFilter.LINEAR_MIPMAP_LINEAR,
  });
  const shader = new C.CustomShader({
    mode: C.CustomShaderMode.MODIFY_MATERIAL,
    lightingModel: C.LightingModel.UNLIT,
    uniforms: {
      u_moving: { type: C.UniformType.FLOAT, value: 0 },
      ...(hasField && { u_relief: { type: C.UniformType.SAMPLER_2D, value: texture(new Uint8Array([128]), 1) } }),
    },
    fragmentShaderText: (hasField ? '#define FLOW_ROOF_FIELD\n' : '') + surfaces,
  });
  let request: AbortController | undefined;
  async function detail() {
    if (!hasField || request) return;
    request = new AbortController();
    const { signal } = request;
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
    shader.destroy();
  }
  return { shader, detail, destroy };
}
