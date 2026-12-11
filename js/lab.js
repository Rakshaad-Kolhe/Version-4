// The laboratory: an Erlenmeyer flask on a dark emerald bench, and six sample vials holding the divisions' powder colours.
// The flask's liquid is drawn with the micro-world image in screen space, so the camera can pull straight back out of
// the microbe field and the field turns out to be the liquid in a flask. All custom shaders work in display space
// (no colour-space conversion) so that hand-over is pixel-identical.
import * as THREE from 'three';

const VERT = /* glsl */`
varying vec3 vN; varying vec3 vV; varying vec3 vW; varying vec3 vO;
void main(){
  vO = position;
  vec4 w = modelMatrix * vec4(position, 1.);
  vW = w.xyz;
  vec4 mv = viewMatrix * w;
  vV = mv.xyz;
  vN = normalize(normalMatrix * normal);
  gl_Position = projectionMatrix * mv;
}`;

// glass: fresnel rim + two soft studio reflections (the light the scene is lit by)
const GLASS = /* glsl */`
uniform float uAlpha;
varying vec3 vN; varying vec3 vV;
void main(){
  vec3 n = normalize(vN), v = normalize(-vV);
  if (!gl_FrontFacing) n = -n;
  float f = 1. - abs(dot(n, v));
  float rim = pow(f, 2.6);
  float s1 = exp(-pow((n.x + .62) / .09, 2.)) * smoothstep(-.5, .3, n.y + .2);
  float s2 = exp(-pow((n.x - .78) / .05, 2.)) * .55;
  float spec = (s1 + s2) * step(0., n.z);
  float a = rim * .62 + spec * .5 + .025;
  a *= gl_FrontFacing ? 1. : .45;
  vec3 c = mix(vec3(.80, .90, .82), vec3(.98, .94, .84), spec);
  gl_FragColor = vec4(c, a * uAlpha);
}`;

// liquid: the micro-world, refracted by the curved glass, darkening toward its edges, turning from culture to amber broth
const LIQUID = /* glsl */`
uniform sampler2D uMicro; uniform vec2 uRes; uniform float uRefr, uBroth, uAmber, uEdge, uTime;
varying vec3 vN; varying vec3 vV; varying vec3 vO;
void main(){
  vec3 n = normalize(vN), v = normalize(-vV);
  if (!gl_FrontFacing) n = -n;
  float facing = abs(dot(n, v));
  vec2 uv = gl_FragCoord.xy / uRes;
  uv += n.xy * uRefr * (1. - facing) * .12;
  vec3 micro = texture2D(uMicro, clamp(uv, .002, .998)).rgb;
  // clear broth: lit from behind, deeper colour where the light path through the liquid is longest
  float path = 1. - facing;
  float lightBehind = .55 + .45 * smoothstep(-.2, .8, vO.y);
  vec3 culture = vec3(.04, .15, .10) * lightBehind + vec3(.12, .30, .19) * (1. - path) * lightBehind;
  vec3 amber = mix(vec3(.26, .14, .04), vec3(.70, .47, .19), (1. - path) * lightBehind);
  vec3 broth = mix(culture, amber, uAmber);
  vec3 c = mix(micro, broth, uBroth);
  c *= 1. - uEdge * smoothstep(.25, .95, path) * .65;
  c += uEdge * pow(path, 6.) * vec3(.5, .55, .35) * .35;
  gl_FragColor = vec4(c, 1.);
}`;

// meniscus: the liquid's top surface, catching the light
const SURFACE = /* glsl */`
uniform sampler2D uMicro; uniform vec2 uRes; uniform float uBroth, uAmber, uEdge, uTime;
varying vec3 vO;
void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  vec3 micro = texture2D(uMicro, uv).rgb;
  float r = length(vO.xz);
  vec3 broth = mix(vec3(.10, .28, .18), vec3(.66, .45, .19), uAmber);
  vec3 c = mix(micro, broth * 1.15, uBroth);
  float ripple = .5 + .5 * sin(r * 60. - uTime * 1.4);
  c += uEdge * (smoothstep(.0, .9, r / .5) * .12 + ripple * .02) * vec3(.95, .9, .7);
  gl_FragColor = vec4(c, 1.);
}`;

// powder: fine grain, a heap on top, lit from the front-left
const POWDER = /* glsl */`
uniform vec3 uC1; uniform vec3 uC2; uniform float uFill;
varying vec3 vN; varying vec3 vV; varying vec3 vO;
float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
void main(){
  vec3 n = normalize(vN), v = normalize(-vV);
  float grain = n3(vO * 160.) * .6 + n3(vO * 40.) * .4;
  vec3 base = mix(uC2, uC1, grain);
  float lit = .55 + .45 * max(dot(n, normalize(vec3(-.4, .7, .6))), 0.);
  float rim = pow(1. - abs(dot(n, v)), 3.);
  vec3 c = base * lit * (1. - rim * .35);
  c += (h(floor(vO * 900.)) > .985 ? .12 : 0.);      // the odd bright crystal
  gl_FragColor = vec4(c, 1.);
}`;

// bench: polished dark stone, a pool of light, soft contact shadows
const BENCH = /* glsl */`
uniform vec3 uShadow[7]; uniform float uPool; uniform vec2 uGlowAt; uniform float uGlow;
varying vec3 vW;
void main(){
  vec2 p = vW.xz;
  float pool = exp(-dot(p - vec2(.2, .2), p - vec2(.2, .2)) * .16);
  vec3 c = mix(vec3(.012, .045, .035), vec3(.06, .19, .13), pool * uPool);
  float sh = 1.;
  for (int i = 0; i < 7; i++){ float d = length(p - uShadow[i].xy); sh *= 1. - uShadow[i].z * (1. - smoothstep(.0, uShadow[i].z * 1.4 + .05, d)) * .75; }
  c *= sh;
  c *= smoothstep(16., 4., length(p));
  // the bench sweeps up into the wall (a photographer's cyclorama): at the join it is exactly the wall's colour
  vec2 d = vec2(p.x - uGlowAt.x, -uGlowAt.y);
  float g = exp(-(d.x * d.x * .045 + d.y * d.y * .12));
  vec3 wallC = mix(vec3(.006, .024, .018), vec3(.10, .30, .19), g * uGlow);
  c = mix(c, wallC, pow(smoothstep(-.5, -7., p.y), 1.6));
  gl_FragColor = vec4(c, 1.);
}`;

// back wall: darkness with a single diffuse light behind the flask (seen out of focus)
const WALL = /* glsl */`
uniform vec2 uGlowAt; uniform float uGlow;
varying vec3 vW;
void main(){
  vec2 d = vW.xy - uGlowAt;
  float g = exp(-(d.x * d.x * .045 + d.y * d.y * .12));
  vec3 c = mix(vec3(.006, .024, .018), vec3(.10, .30, .19), g * uGlow);
  c += vec3(.30, .26, .16) * exp(-(d.x * d.x * .6 + (d.y - .3) * (d.y - .3) * 1.2)) * .12 * uGlow;
  gl_FragColor = vec4(c, 1.);
}`;

const ease = (t) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t));
const easeIO = (t) => { t = Math.min(1, Math.max(0, t)); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const lerp = (a, b, t) => a + (b - a) * t;
const range = (p, a, b) => Math.min(1, Math.max(0, (p - a) / (b - a)));

// Erlenmeyer flask profile, outer glass (r, y)
const FLASK = [[0, 0], [.6, 0], [.69, .02], [.74, .08], [.735, .13], [.2, 1.04], [.185, 1.1], [.185, 1.52], [.215, 1.55], [.215, 1.6], [.17, 1.6]];
const coneR = (y) => (y < .12 ? .72 : lerp(.715, .18, (y - .12) / (1.04 - .12)));

export function createLab(renderer, micro, { divisions }) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.02, 60);
  const res = new THREE.Vector2(1, 1);
  const common = { uRes: { value: res }, uMicro: { value: micro.rt.texture }, uTime: { value: 0 } };

  // bench + wall
  const benchU = { uShadow: { value: Array.from({ length: 7 }, () => new THREE.Vector3(99, 99, 0)) }, uPool: { value: 1 } };
  const bench = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: BENCH, uniforms: benchU }));
  bench.rotation.x = -Math.PI / 2; scene.add(bench);
  const wallU = { uGlowAt: { value: new THREE.Vector2(0, 1.4) }, uGlow: { value: 1 } };
  Object.assign(benchU, wallU);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: WALL, uniforms: wallU }));
  wall.position.set(0, 10, -7); scene.add(wall);

  // flask
  const flask = new THREE.Group(); scene.add(flask);
  const glassMat = (alpha = 1) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: GLASS, uniforms: { uAlpha: { value: alpha } },
    transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const flaskGlass = new THREE.Mesh(new THREE.LatheGeometry(FLASK.map(([r, y]) => new THREE.Vector2(r, y)), 96), glassMat());
  flaskGlass.renderOrder = 3; flask.add(flaskGlass);

  const liqU = { ...common, uRefr: { value: 0 }, uBroth: { value: 0 }, uAmber: { value: 0 }, uEdge: { value: 0 } };
  const liqMat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: LIQUID, uniforms: liqU, side: THREE.DoubleSide });
  const surfMat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: SURFACE, uniforms: liqU, side: THREE.DoubleSide });
  const liquid = new THREE.Mesh(new THREE.BufferGeometry(), liqMat); liquid.renderOrder = 1; flask.add(liquid);
  const surface = new THREE.Mesh(new THREE.CircleGeometry(1, 72), surfMat); surface.rotation.x = -Math.PI / 2; surface.renderOrder = 1; flask.add(surface);
  let level = -1;
  function setLevel(H) {
    if (Math.abs(H - level) < .004) return;
    level = H;
    const rTop = coneR(H) - .025;
    const pts = [[0, .025], [.6, .025], [.69, .045], [.715, .1], [.712, .13]].filter(([, y]) => y < H).map(([r, y]) => new THREE.Vector2(r, y));
    pts.push(new THREE.Vector2(rTop, H));
    liquid.geometry.dispose(); liquid.geometry = new THREE.LatheGeometry(pts, 96);
    surface.position.y = H; surface.scale.setScalar(rTop);
  }
  setLevel(.66);

  // vials: glass tube + powder in the division's colours
  const tube = (() => {
    const pts = []; for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI / 2; pts.push(new THREE.Vector2(Math.sin(a) * .13, .13 - Math.cos(a) * .13)); }
    pts.push(new THREE.Vector2(.13, .66), new THREE.Vector2(.142, .68), new THREE.Vector2(.128, .685));
    return new THREE.LatheGeometry(pts, 48);
  })();
  const heap = (() => {   // unit-height powder column with a rounded bottom and a low heap on top
    const pts = [new THREE.Vector2(0, .006)];
    for (let i = 1; i <= 6; i++) { const a = (i / 6) * Math.PI / 2; pts.push(new THREE.Vector2(Math.sin(a) * .116, .12 - Math.cos(a) * .114)); }
    pts.push(new THREE.Vector2(.116, 1), new THREE.Vector2(.08, 1.05), new THREE.Vector2(0, 1.075));
    return new THREE.LatheGeometry(pts, 48);
  })();
  const vials = divisions.map((d) => {
    const g = new THREE.Group();
    const glass = new THREE.Mesh(tube, glassMat(0)); glass.renderOrder = 3;
    const pw = new THREE.Mesh(heap, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: POWDER,
      uniforms: { uC1: { value: new THREE.Color(d.powder[0]) }, uC2: { value: new THREE.Color(d.powder[1]) }, uFill: { value: 0 } } }));
    pw.renderOrder = 2;
    g.add(pw, glass); g.visible = false; scene.add(g);
    return { g, glass, pw, d };
  });

  let W = 1, H = 1, aspect = 1;
  const tmp = new THREE.Vector3();
  const look = new THREE.Vector3();
  const state = { labels: vials.map(() => ({ x: 0, y: 0, a: 0 })), flaskLabel: { x: 0, y: 0, a: 0 } };

  function layout() {
    // positions for the innovation shot, by screen shape
    const portrait = aspect < .85;
    return portrait
      ? { flask: [0, 0, -1.3], vial: (i) => [(i - 2.5) * .3, 0, .8], cam: [0, 2.3, 9.6], at: [0, .72, 0], s: 1 }
      : { flask: [-1.4, 0, -.5], vial: (i) => [-.2 + i * .42, 0, .38], cam: [.3, 1.55, 5.5], at: [.3, .95, 0], s: 1 };
  }

  return {
    scene, camera, state,
    setSize(w, h) { W = w; H = h; aspect = w / h; camera.aspect = aspect; camera.updateProjectionMatrix(); },
    // sp: 0..1 science (pull out of the liquid), ip: 0..1 innovation (the bench, the vials). t: seconds. m: mouse -1..1
    update(sp, ip, t, m, reduced) {
      const L = layout();
      common.uTime.value = t;
      const buf = renderer.getDrawingBufferSize(tmp); res.set(buf.x, buf.y);

      // ── science: camera pulls back out of the liquid
      const k = easeIO(sp);
      const tall = aspect < .85;
      const camS = tall
        ? new THREE.Vector3(0, lerp(.38, 1.05, k), lerp(.2, 7.4, Math.pow(k, 1.35)))
        : new THREE.Vector3(lerp(0, .3, k), lerp(.38, .78, k), lerp(.2, 4.7, Math.pow(k, 1.35)));
      const atS = tall ? new THREE.Vector3(0, lerp(.38, .05, k), 0) : new THREE.Vector3(lerp(0, .36, k), lerp(.38, .7, k), 0);
      micro.uniforms.uOut.value = lerp(1, 7, Math.pow(k, 1.2));
      liqU.uRefr.value = ease(range(sp, .2, .7));
      liqU.uEdge.value = ease(range(sp, .25, .75));
      liqU.uBroth.value = ease(range(sp, .45, .95));
      liqU.uAmber.value = ease(range(ip, .05, .45));

      // ── innovation: the flask steps back, vials fill as the flask's level drops (liquid → powder)
      const j = easeIO(ip);
      flask.position.set(lerp(0, L.flask[0], j), 0, lerp(0, L.flask[2], j));
      setLevel(lerp(.66, .4, ease(range(ip, .15, .75))));
      const cam = camS.clone().lerp(new THREE.Vector3(...L.cam), j);
      look.copy(atS).lerp(new THREE.Vector3(...L.at), j);
      if (!reduced) { cam.x += m.x * .12 * k; cam.y += m.y * .06 * k; }
      camera.position.copy(cam); camera.lookAt(look);
      wallU.uGlowAt.value.set(lerp(0, .2, j), lerp(1.4, 1.2, j));
      const shadows = benchU.uShadow.value;
      shadows[0].set(flask.position.x, flask.position.z, .72 * ease(range(sp, .3, .8)));
      vials.forEach((v, i) => {
        const [x, , z] = L.vial(i);
        const a = ease(range(ip, .42 + i * .05, .64 + i * .05));
        const fill = ease(range(ip, .48 + i * .05, .86 + i * .025));
        v.g.visible = a > .001;
        v.g.position.set(x, lerp(-.35, 0, a), z);
        v.g.scale.setScalar(L.s);
        v.glass.material.uniforms.uAlpha.value = a;
        v.pw.scale.set(1, Math.max(.001, fill * (.42 + ((i * 37) % 11) / 100)), 1);
        v.pw.visible = fill > .002;
        shadows[i + 1].set(x, z, .14 * a * L.s);
      });

      // screen positions for the DOM labels
      camera.updateMatrixWorld();
      vials.forEach((v, i) => {
        tmp.set(v.g.position.x, -.12, v.g.position.z).project(camera);
        const lb = state.labels[i];
        lb.x = (tmp.x * .5 + .5) * W; lb.y = (-tmp.y * .5 + .5) * H; lb.a = ease(range(ip, .6 + i * .05, .8 + i * .04));
      });
      tmp.set(flask.position.x, 1.72, flask.position.z).project(camera);
      Object.assign(state.flaskLabel, { x: (tmp.x * .5 + .5) * W, y: (-tmp.y * .5 + .5) * H, a: ease(range(ip, .5, .8)) });
      return liqU.uBroth.value < .999;   // true while the liquid still shows the micro-world
    },
    render() { renderer.render(scene, camera); },
  };
}
