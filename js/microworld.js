// The micro-world: one procedural shader that is a backlit leaf, the plant cells inside it, and a microscopic
// field of yeast cells and rod-shaped bacteria, joined by a continuous zoom and microscope-style focus pulls.
// Everything here is a scientifically informed visualisation, not photography or microscopy.
//
// uStage: 0 = whole leaf (veins)  →  1.4 = inside an areole (plant cells, chloroplasts streaming)  →  2.6+ = microbes
// uMode (kingdom explorer only): weights for yeast / rods / red blood cells
import * as THREE from 'three';

export const FRAG = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform vec2 uRes;
uniform float uTime, uStage, uFocus, uSeed;
uniform vec2 uMouse, uPan;
uniform vec3 uMix;        // micro-layer weights: x yeast, y rods, z red blood cells
uniform float uVignette;
uniform float uDefocus;   // extra global blur (a microscope refocusing)
uniform float uOut;       // >1 shrinks the microbe field (camera pulling back from the flask)

// ── utilities
float h11(float n){ return fract(sin(n * 127.1) * 43758.5453); }
vec2 h22(vec2 p){ p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return fract(sin(p) * 43758.5453); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  float a = dot(h22(i), vec2(1.)), b = dot(h22(i+vec2(1,0)), vec2(1.)), c = dot(h22(i+vec2(0,1)), vec2(1.)), d = dot(h22(i+vec2(1,1)), vec2(1.));
  return mix(mix(a,b,f.x), mix(c,d,f.x), f.y) * .5; }
float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++){ s += a * n2(p); p = p * 2.03 + 17.1; a *= .5; } return s; }
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

// voronoi: x = F1, y = F2 - F1 (edge distance), zw = cell id
vec4 voro(vec2 p){
  vec2 i = floor(p), f = fract(p); float d1 = 8., d2 = 8.; vec2 id = vec2(0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){
    vec2 g = vec2(x, y), o = h22(i + g); vec2 r = g + o - f; float d = dot(r, r);
    if (d < d1){ d2 = d1; d1 = d; id = i + g; } else if (d < d2){ d2 = d; }
  }
  return vec4(sqrt(d1), sqrt(d2) - sqrt(d1), id);
}
// exact distance to the voronoi borders (two passes) — no wedge artefacts; z = F1, w = id hash
vec4 voroB(vec2 x){
  vec2 n = floor(x), f = fract(x), mg, mr; float md = 8.;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++){
    vec2 g = vec2(i, j), o = h22(n + g), r = g + o - f; float d = dot(r, r);
    if (d < md){ md = d; mr = r; mg = g; }
  }
  md = 8.;
  for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++){
    vec2 g = mg + vec2(i, j), o = h22(n + g), r = g + o - f;
    if (dot(mr - r, mr - r) > .00001) md = min(md, dot(.5 * (mr + r), normalize(r - mr)));
  }
  return vec4(md, length(mr), h11(dot(n + mg, vec2(7.1, 3.3))), 0.);
}
// voronoi returning the vector to the nearest centre (for things living inside a cell)
vec4 voroC(vec2 p){
  vec2 i = floor(p), f = fract(p); float d1 = 8.; vec2 rv = vec2(0), id = vec2(0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){
    vec2 g = vec2(x, y), o = h22(i + g); vec2 r = g + o - f; float d = dot(r, r);
    if (d < d1){ d1 = d; rv = r; id = i + g; }
  }
  return vec4(rv, id);
}
// a line of half-width w; when out of focus it spreads AND dims (energy is conserved, like real defocus)
float line(float d, float w, float blur){ return (1. - smoothstep(w - blur * .5, w + blur, d)) * (w + .002) / (w + .002 + blur * .9); }

// ── 1. LEAF ─────────────────────────────────────────────────────────────
vec3 leaf(vec2 q, float blur, out float veinMask){
  q = rot(-.52) * q;
  q += .005 * vec2(n2(q * 3. + uTime * .05), n2(q * 3. - uTime * .04));   // the lamina breathes
  float x = q.x, y = q.y;
  float ym = .06 * sin(x * .7 + uSeed);
  float ay = abs(y - ym);
  float dm = ay;
  float wMid = .022;
  // secondary veins: leave the midrib at an angle and arc toward the margin
  float v = x - ay * 1.15 - .35 * ay * ay;
  float S = .58;
  float dv = abs(fract(v / S + .5) - .5) * S * .93;
  float wSec = .0095 * clamp(1. - ay * .45, .3, 1.);
  // tertiary reticulum + quaternary veinlets (exact borders, gently warped)
  vec2 w = q + .03 * vec2(fbm(q * 5.), fbm(q * 5. + 7.));
  vec4 a3 = voroB(w * 13.);
  float d3 = a3.x / 13.;
  vec4 a4 = voroB(w * 41. + 3.);
  float d4 = a4.x / 41.;
  // freely ending veinlets: short tapered spurs from the areole wall toward its centre
  float spur = 1.;
  { vec2 cc = fract(w * 41. + 3.) - .5; float ang = a4.z * 6.28; vec2 dir = vec2(cos(ang), sin(ang));
    float t = dot(cc, dir); float s2 = abs(dot(cc, vec2(-dir.y, dir.x)));
    if (t > .02 && t < .3) spur = s2 / 41. + (.3 - t) * .0;   }
  float bl = blur;
  float mMid = line(dm, wMid, .003 + bl);
  float mSec = line(dv, wSec, .0025 + bl) * smoothstep(.0, .04, ay);
  float m3 = line(d3, .00095, .0013 + bl * .9);
  float m4 = line(d4, .00065, .0008 + bl * .7) * (1. - smoothstep(.0, .006, bl));
  float mS = line(spur, .00045, .0006 + bl * .5) * (1. - smoothstep(.0, .004, bl)) * step(.35, a4.z);
  veinMask = max(max(mMid, mSec), max(m3, m4 * .7));

  // lamina: each areole is a slightly domed, translucent pane — brighter in its middle, darker near its veins
  float dome = smoothstep(.0, .5, a3.x) * .55 + smoothstep(.0, .5, a4.x) * .25;
  float tex = fbm(q * 60.) * .5 + fbm(q * 9.) * .5;
  vec3 lam = mix(vec3(.015, .09, .035), vec3(.10, .34, .09), clamp(dome * .9 + tex * .45 - .1, 0., 1.));
  vec3 veinHot = vec3(.82, .93, .40);                     // backlit vascular tissue: luminous chartreuse
  vec3 veinWarm = vec3(.90, .84, .58);                    // warming toward champagne in the main veins
  // light travelling outward through the vascular network
  float travel = sin(ay * 8. - x * 1.4 - uTime * 1.1);
  float pulse = smoothstep(.8, 1., travel);
  vec3 col = lam;
  col = mix(col, vec3(.25, .52, .16), max(m4 * .55, mS * .5));
  col = mix(col, mix(vec3(.25, .5, .14), veinHot, .6), m3 * .85);
  col = mix(col, mix(veinHot, veinWarm, .45), max(mSec, mMid));
  col += veinHot * pulse * max(m3, max(mSec, mMid)) * .35;
  return col;
}

// ── 2. PLANT CELLS (inside an areole) ──────────────────────────────────
vec3 cells(vec2 c, float blur){
  vec4 b = voroB(c);                  // x: distance to wall, y: distance to centre, z: cell hash
  vec4 vc = voroC(c);                 // xy: vector pixel→centre
  float wall = line(b.x, .018, .025 + blur * 2.);
  float wallInner = line(b.x, .07, .05 + blur * 2.) - wall;
  vec3 cyto = mix(vec3(.05, .20, .10), vec3(.11, .30, .15), fbm(c * 2.5 + b.z * 9.));
  vec3 col = cyto;
  // chloroplasts: lens-shaped bodies packed in a band along the wall, carried round the cell by
  // cytoplasmic streaming (each cell turns at its own pace and direction)
  float dirn = b.z > .5 ? 1. : -1.;
  vec2 centre = c + vc.xy;
  vec2 rp = rot(dirn * uTime * (.05 + .06 * b.z)) * (-vc.xy);
  vec4 cp = voroC((centre * 3.1 + rp) * 3.4);
  float chl = 1. - smoothstep(.27, .36 + blur * 3., length(cp.xy * vec2(1., 1.4)));
  float band = smoothstep(.03, .05, b.x) * (1. - smoothstep(.2, .34, b.x));
  float g = .5 + .5 * sin(cp.x * 90.) * sin(cp.y * 90.);
  vec3 chlCol = mix(vec3(.14, .48, .14), vec3(.38, .74, .22), g * .5 + h11(dot(cp.zw, vec2(1.3, 2.1))) * .3);
  col = mix(col, chlCol, chl * band);
  // a nucleus pressed against the wall in some cells
  float nuc = 1. - smoothstep(.08, .1 + blur, length(-vc.xy - normalize(vec2(b.z - .5, .3)) * .18));
  col = mix(col, vec3(.26, .36, .24), nuc * step(.6, b.z) * .7);
  // walls: translucent, light pooling where cells meet
  col = mix(col, vec3(.58, .74, .44), wallInner * .25);
  col = mix(col, vec3(.62, .76, .48), wall * .9);
  return col;
}

// ── 3. MICROBES ─────────────────────────────────────────────────────────
// capsule (rod-shaped bacterium) distance
float sdCapsule(vec2 p, float l, float r){ p.x = abs(p.x); p.x = max(p.x - l, 0.); return length(p) - r; }

vec4 microLayer(vec2 m, float scale, float blur, float seed){
  // returns rgb + alpha (coverage) for one depth layer
  m *= scale;
  vec2 g = floor(m), f = fract(m) - .5;
  vec3 col = vec3(0.); float alpha = 0.;
  for (int yy = -1; yy <= 1; yy++) for (int xx = -1; xx <= 1; xx++){
    vec2 o = vec2(xx, yy), id = g + o;
    vec2 hh = h22(id + seed);
    float kind = h11(dot(id, vec2(5.3, 1.7)) + seed);
    vec2 drift = .18 * vec2(sin(uTime * .11 + hh.x * 9.), cos(uTime * .09 + hh.y * 9.));
    vec2 p = f - o - (hh - .5) * .5 - drift;
    float ang = hh.x * 6.28 + uTime * .05 * (hh.y - .5);
    p = rot(ang) * p;
    float d = 9.; vec3 body = vec3(0.); float hair = 0.;
    if (kind < uMix.x) {
      // yeast: ellipsoid cell, often with a bud
      float e = length(p / vec2(.26, .21)) - 1.;
      float bud = hh.y > .45 ? length((p - vec2(.27, .05)) / vec2(.11, .1)) - 1. : 9.;
      d = min(e, bud) * .21;
      float rr = clamp(1. + d / .21, 0., 1.);
      float vac = 1. - smoothstep(.06, .09, length(p - vec2(-.05, .03)));
      body = mix(vec3(.07, .20, .14), vec3(.16, .34, .22), fbm(p * 18. + id)) + vac * vec3(.08, .12, .08);
    } else if (kind < uMix.x + uMix.y) {
      // rod-shaped bacterium with fine pili, gliding along its axis
      vec2 pp = p + vec2(sin(uTime * .4 + hh.x * 6.) * .03, 0.);
      d = sdCapsule(pp, .2, .075);
      float th = atan(pp.y, pp.x);
      float shell = smoothstep(.0, .015, d) * (1. - smoothstep(.0, .07, d));
      hair = shell * smoothstep(.82, .98, sin(th * 46. + hh.y * 20. + d * 30.)) * .9;
      body = mix(vec3(.10, .22, .18), vec3(.30, .40, .32), fbm(pp * 30. + id));
      body += smoothstep(.6, .9, n2(pp * 60. + id)) * vec3(.18, .16, .10);   // granular cytoplasm
    } else if (kind < uMix.x + uMix.y + uMix.z) {
      // red blood cell: biconcave disc (pale centre)
      float rr = length(p);
      d = rr - .22;
      float dimple = 1. - smoothstep(.0, .13, rr);
      // central pallor: the thin middle of the disc transmits more light than the thick rim
      body = mix(vec3(.46, .11, .07), vec3(.66, .30, .22), dimple * .75);
      body *= .85 + .3 * smoothstep(.12, .2, rr) * (1. - smoothstep(.2, .22, rr));
    } else continue;
    float inside = 1. - smoothstep(-.004 - blur, .004 + blur, d);
    float rim = (1. - smoothstep(.0, .025 + blur * 2., abs(d))) ;
    vec3 c = body * inside + vec3(.75, .86, .62) * rim * .55 + vec3(.85, .80, .62) * hair;
    float a = max(inside, max(rim * .6, hair));
    col = mix(col, c, a); alpha = max(alpha, a);
  }
  return vec4(col, alpha);
}

vec3 microbes(vec2 m, float blur){
  vec3 bg = mix(vec3(.010, .045, .032), vec3(.03, .10, .07), fbm(m * .6 + uTime * .01));
  // three depth layers: far (soft, dim), mid, near (sharp)
  vec4 far = microLayer(m + uMouse * .02, 1.7, .03 + blur, 11.);
  vec4 mid = microLayer(m + uMouse * .05 + 4.2, 1.05, .006 + blur * .5, 37.);
  vec4 nea = microLayer(m + uMouse * .1 + 9.1, .62, .002 + blur * .3, 71.);
  vec3 col = bg;
  col = mix(col, far.rgb * .45, far.a * .6);
  col = mix(col, mid.rgb * .85, mid.a);
  col = mix(col, nea.rgb, nea.a);
  return col;
}

void main(){
  // normalised by the shorter side (with a little allowance), so a phone in portrait sees the same scale of detail
  vec2 p = (vUv - .5) * uRes / min(uRes.x * 1.25, uRes.y);
  float s = uStage;
  // scroll-driven dive: zoom grows exponentially with stage
  float zoom = exp(min(s, 1.6) * 2.2);
  vec2 pan = uPan + vec2(.05 * sin(uTime * .03), .04 * cos(uTime * .025));
  vec2 q = p / zoom + pan + uMouse * .01 / zoom;

  // depth of field: the leaf plane is tilted; focus distance is pulled by scroll (uFocus)
  float tilt = p.y * .9 + p.x * .25;
  float dof = pow(abs(tilt - uFocus), 1.5) * .05 / zoom;
  // microscope focus pulls between scales (whole frame defocuses, then resolves)
  float pull1 = exp(-pow((s - 1.25) / .14, 2.));
  float pull2 = exp(-pow((s - 2.3) / .14, 2.));

  vec3 col = vec3(0.);
  float leafW = 1. - smoothstep(1.1, 1.45, s);
  float cellW = smoothstep(1.1, 1.45, s) * (1. - smoothstep(2.15, 2.45, s));
  float micW = smoothstep(2.15, 2.45, s);
  float vm = 0.;
  if (leafW > 0.) col += leaf(q, dof + (pull1 * .02 + uDefocus * .03) / zoom, vm) * leafW;
  if (cellW > 0.) col += cells(q * 125. + vec2(uTime * .02, 0.), pull1 * .25 + pull2 * .25 + abs(p.y) * .02 + uDefocus * .3) * cellW;
  if (micW > 0.) col += microbes(p * (2.6 - clamp(s - 2.4, 0., 1.) * .5) * uOut + uPan * 4. + vec2(uTime * .01, 0.), pull2 * .05 + uDefocus * .06) * micW;

  // backlight: brighter centre, falling off to the edges (like light through a leaf / a microscope field)
  vec2 lp = p - uMouse * .25;
  float glow = 1.15 - dot(lp, lp) * .55;
  col *= mix(1., glow, .8);
  // vignette
  float vig = 1. - smoothstep(.45, 1.25, length(p * vec2(.85, 1.)));
  col *= mix(1., vig, uVignette);
  // gentle filmic curve + grain
  col = col / (1. + col * .35);
  col += (h22(vUv * uRes + uTime).x - .5) * .018;
  gl_FragColor = vec4(pow(col, vec3(.95)), 1.);
}`;

const VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;

export function createMicroWorld(renderer, { scale = 0.7 } = {}) {
  const uniforms = {
    uRes: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 }, uStage: { value: 0 }, uFocus: { value: 0 }, uSeed: { value: 1.3 },
    uMouse: { value: new THREE.Vector2() }, uPan: { value: new THREE.Vector2(0.15, 0.05) }, uMix: { value: new THREE.Vector3(0.55, 0.35, 0) }, uVignette: { value: 1 }, uDefocus: { value: 0 }, uOut: { value: 1 },
  };
  const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms, depthTest: false, depthWrite: false });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  const scene = new THREE.Scene(); scene.add(quad);
  const cam = new THREE.Camera();
  // display-space values throughout (no colour-space conversion), so sampling it back is pixel-identical to drawing it on screen
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.UnsignedByteType, depthBuffer: false });
  let W = 4, H = 4;
  return {
    uniforms, rt,
    setSize(w, h) {
      W = Math.max(64, Math.round(w * scale)); H = Math.max(64, Math.round(h * scale));
      rt.setSize(W, H); uniforms.uRes.value.set(W, H);
    },
    render(toScreen = false) {
      if (toScreen) renderer.render(scene, cam);
      else { renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(null); }
    },
  };
}
