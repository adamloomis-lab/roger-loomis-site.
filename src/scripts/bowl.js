// The bowl from the cover of Healing Our Broken Places, modelled in code: a thrown
// stoneware tea bowl, broken into shards, set back together, and mended with gold.
// One number drives it: how far you have scrolled through the section.
import {
  ACESFilmicToneMapping, BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, DirectionalLight, DoubleSide,
  Group, Matrix4, Mesh, MeshPhysicalMaterial, PerspectiveCamera, PlaneGeometry, PMREMGenerator,
  Quaternion, Scene, ShaderMaterial, SRGBColorSpace, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
let seed = 20140907;
const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// Small value noise, used to make the breaks wander like real clay.
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
function noise(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
  const f = (t) => t * t * (3 - 2 * t);
  const u = f(x - X), v = f(y - Y), w = f(z - Z);
  const m = (a, b, t) => a + (b - a) * t;
  return m(m(m(hash(X, Y, Z), hash(X + 1, Y, Z), u), m(hash(X, Y + 1, Z), hash(X + 1, Y + 1, Z), u), v), m(m(hash(X, Y, Z + 1), hash(X + 1, Y, Z + 1), u), m(hash(X, Y + 1, Z + 1), hash(X + 1, Y + 1, Z + 1), u), v), w) * 2 - 1;
}

const SHARDS = 15;

// Hands the page back between steps, so a slow phone keeps scrolling while the bowl is made.
const breathe = () => new Promise((r) => setTimeout(r));

async function buildBowl(NU, NV) {
  const curve = (pts) => new CatmullRomCurve3(pts.map(([r, y]) => new Vector3(r, y, 0)), false, 'centripetal');
  const outer = curve([[0.001, 0.05], [0.2, 0.05], [0.31, 0.04], [0.335, 0.0], [0.375, 0.0], [0.392, 0.05], [0.41, 0.105], [0.56, 0.15], [0.74, 0.27], [0.87, 0.45], [0.95, 0.66], [0.992, 0.86], [1.0, 0.93]]);
  const inner = curve([[0.001, 0.13], [0.16, 0.135], [0.34, 0.16], [0.52, 0.22], [0.69, 0.33], [0.815, 0.49], [0.892, 0.68], [0.935, 0.86], [0.95, 0.93]]);
  const O = [], I = [];
  for (let j = 0; j <= NV; j++) {
    const v = j / NV;
    const o = outer.getPointAt(v), n = inner.getPointAt(clamp(v * 1.0));
    O.push(o); I.push(n);
  }
  const wob = (a, y) => 1 + 0.012 * Math.sin(a * 2 + 0.6) * y + 0.007 * Math.sin(a * 5 + 2.1 + y * 3) + 0.004 * Math.sin(y * 34);
  const lift = (a, y) => 0.012 * Math.sin(a * 3 + 1) * smooth(0.6, 0.93, y);
  const at = (P, i, j) => {
    const a = (i / NU) * Math.PI * 2;
    const p = P[j], k = wob(a, p.y);
    return new Vector3(Math.sin(a) * p.x * k, p.y + lift(a, p.y), Math.cos(a) * p.x * k);
  };
  const Pout = [], Pin = [];
  for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { Pout.push(at(O, i % NU, j)); Pin.push(at(I, i % NU, j)); }
  const id = (i, j) => j * (NU + 1) + i;
  const mid = Pout.map((p, k) => p.clone().add(Pin[k]).multiplyScalar(0.5));

  // Where it was struck: small pieces near the blow, long ones farther away.
  const hit = new Vector3(Math.sin(-0.42) * 0.88, 0.5, Math.cos(-0.42) * 0.88);
  const sites = [];
  let tries = 0;
  while (sites.length < SHARDS && tries++ < 9000) {
    const p = mid[Math.floor(rnd() * mid.length)];
    const near = p.distanceTo(hit);
    const want = 0.2 + near * 0.32;
    if (p.y < 0.1 && rnd() < 0.8) continue;
    if (sites.every((s) => s.distanceTo(p) > want)) sites.push(p.clone());
  }
  while (sites.length < SHARDS) sites.push(mid[Math.floor(rnd() * mid.length)].clone());

  const warp = (p) => {
    const q = p.clone();
    for (const [f, a] of [[3.1, 0.075], [9, 0.022], [23, 0.008]]) {
      q.x += noise(p.x * f + 11, p.y * f, p.z * f) * a; q.y += noise(p.x * f, p.y * f + 37, p.z * f) * a; q.z += noise(p.x * f, p.y * f, p.z * f + 71) * a;
    }
    return q;
  };
  await breathe();
  const D = [];
  for (let k = 0; k < mid.length; k++) { const w = warp(mid[k]); D.push(sites.map((s) => w.distanceTo(s))); if (k % 1500 === 1499) await breathe(); }
  const own = D.map((d) => d.indexOf(Math.min(...d)));
  const edge = (k) => { let m = 1e9; for (let s = 0; s < SHARDS; s++) if (s !== own[k]) m = Math.min(m, D[k][s]); return m - D[k][own[k]]; };

  // Smooth normals for each surface.
  const normals = (P, flip) => {
    const N = P.map(() => new Vector3());
    const ab = new Vector3(), ac = new Vector3();
    for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) {
      const a = id(i, j), b = id(i + 1, j), c = id(i + 1, j + 1), d = id(i, j + 1);
      for (const [x, y, z] of [[a, b, c], [a, c, d]]) {
        ab.subVectors(P[y], P[x]); ac.subVectors(P[z], P[x]); ab.cross(ac); if (flip) ab.negate();
        N[x].add(ab); N[y].add(ab); N[z].add(ab);
      }
    }
    for (let j = 0; j <= NV; j++) { N[id(0, j)].add(N[id(NU, j)]); N[id(NU, j)].copy(N[id(0, j)]); }
    return N.map((n) => n.normalize());
  };
  const Nout = normals(Pout, false);
  await breathe();
  const Nin = normals(Pin, true);
  await breathe();

  const pos = [], nor = [], sh = [], ed = [], fl = [], ao = [];
  const far = Math.max(...mid.map((p) => p.distanceTo(hit)));
  const push = (p, n, c, e, f, shade) => { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); sh.push(c); ed.push(e); fl.push(f); ao.push(shade); };
  // A point on both surfaces at once: outside, inside, and how far it is from a crack.
  const grid = Pout.map((_, k) => ({ o: Pout[k], i: Pin[k], no: Nout[k], ni: Nin[k], e: edge(k), f: mid[k].distanceTo(hit) / far }));
  const mix = (a, b, t, e) => ({ o: a.o.clone().lerp(b.o, t), i: a.i.clone().lerp(b.i, t), no: a.no.clone().lerp(b.no, t).normalize(), ni: a.ni.clone().lerp(b.ni, t).normalize(), e, f: a.f + (b.f - a.f) * t });
  const shade = (p) => 0.42 + 0.58 * smooth(0.12, 0.92, p.y);
  const tri = (a, b, c, s) => {
    for (const q of [a, b, c]) push(q.o, q.no, s, q.e, q.f, 1);
    for (const q of [a, c, b]) push(q.i, q.ni, s, q.e, q.f, shade(q.i));
  };
  // The broken face between the two surfaces, so every shard has real thickness.
  const e1 = new Vector3(), e2 = new Vector3();
  const wall = (a, b, s, to) => {
    // Light the face as one worn surface that looks toward its neighbour.
    const n = (q) => { e2.subVectors(q.o, q.i).normalize(); e1.subVectors(sites[to], sites[s]).normalize(); return e1.addScaledVector(e2, -e1.dot(e2)).normalize().clone(); };
    // Wind it so the front of the triangle and the light agree.
    const front = new Vector3().subVectors(b.o, a.o).cross(new Vector3().subVectors(b.i, a.o)).dot(n(a)) > 0;
    const [A, B] = front ? [a, b] : [b, a];
    const na = n(A), nb = n(B);
    for (const [p, m, q] of [[A.o, na, A], [B.o, nb, B], [B.i, nb, B], [A.o, na, A], [B.i, nb, B], [A.i, na, A]]) push(p, m, s, 9, q.f, 0.8);
  };
  // Cut each triangle exactly where the crack crosses it.
  const cut = (k1, k2) => {
    const a = own[k1], b = own[k2];
    const d1 = D[k1][b] - D[k1][a], d2 = D[k2][a] - D[k2][b];
    return mix(grid[k1], grid[k2], clamp(d1 / (d1 + d2 || 1), 0.02, 0.98), 0);
  };
  const face = (A, B, C) => {
    const [a, b, c] = [own[A], own[B], own[C]];
    if (a === b && b === c) return tri(grid[A], grid[B], grid[C], a);
    if (a !== b && b !== c && a !== c) {
      const ab = cut(A, B), bc = cut(B, C), ca = cut(C, A);
      const m = mix(mix(ab, bc, 0.5, 0), ca, 1 / 3, 0);
      for (const [K, s, x, y] of [[A, a, ab, ca], [B, b, bc, ab], [C, c, ca, bc]]) { tri(grid[K], x, m, s); tri(grid[K], m, y, s); }
      for (const [x, s, t] of [[ab, a, b], [bc, b, c], [ca, c, a]]) { wall(x, m, s, t); wall(x, m, t, s); }
      return;
    }
    const [P, Q, R] = b === c ? [A, B, C] : a === c ? [B, C, A] : [C, A, B];
    const x = cut(P, Q), y = cut(P, R);
    tri(grid[P], x, y, own[P]); tri(x, grid[Q], grid[R], own[Q]); tri(x, grid[R], y, own[Q]);
    wall(x, y, own[P], own[Q]); wall(x, y, own[Q], own[P]);
  };
  const up1 = new Vector3(0, 1, 0);
  const lip = (a, b, s) => {
    const top = (q) => q.o.clone().add(q.i).multiplyScalar(0.5).add(new Vector3(0, 0.02, 0));
    const ta = top(a), tb = top(b);
    for (const [p, n, q] of [[a.o, a.no, a], [b.o, b.no, b], [tb, up1, b], [a.o, a.no, a], [tb, up1, b], [ta, up1, a], [ta, up1, a], [tb, up1, b], [b.i, b.ni, b], [ta, up1, a], [b.i, b.ni, b], [a.i, a.ni, a]]) push(p, n, s, q.e, q.f, 1);
  };
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) {
    if (i === 0 && j % 10 === 9) await breathe();
    const a = id(i, j), b = id(i + 1, j), c = id(i + 1, j + 1), d = id(i, j + 1);
    face(a, b, c); face(a, c, d);
    if (j === NV - 1) {
      if (own[d] === own[c]) lip(grid[d], grid[c], own[d]);
      else { const x = cut(d, c); lip(grid[d], x, own[d]); lip(x, grid[c], own[c]); }
    }
  }
  const g = new BufferGeometry();
  const A = (n, a, s) => g.setAttribute(n, new BufferAttribute(new Float32Array(a), s));
  A('position', pos, 3); A('normal', nor, 3); A('aShard', sh, 1); A('aEdge', ed, 1); A('aFlow', fl, 1); A('aAo', ao, 1);
  return { geometry: g, sites, hit };
}

export async function start(section) {
  const holder = section.querySelector('[data-bowl-art]');
  let renderer;
  try { renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch { return; }
  const small = innerWidth < 861;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.outputColorSpace = SRGBColorSpace;
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');

  const scene = new Scene();
  const pm = new PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture;
  scene.environmentIntensity = 0.55;
  const key = new DirectionalLight(0xffecd2, 2.1); key.position.set(-2.6, 3.4, 2.8); scene.add(key);
  const rim = new DirectionalLight(0xbfd4ff, 1.5); rim.position.set(3, 1.6, -2.6); scene.add(rim);
  const cam = new PerspectiveCamera(27, 1, 0.1, 30);

  const { geometry, sites } = await buildBowl(small ? 150 : 232, small ? 62 : 92);
  const uni = {
    uM: { value: sites.map(() => new Matrix4()) }, uMend: { value: 0 }, uApart: { value: 0 },
    uGold: { value: new Color('#f0b340') }, uClay: { value: new Color('#cbbfa9') }, uClay2: { value: new Color('#8f8168') },
  };
  const mat = new MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.55, metalness: 0, clearcoat: 0.28, clearcoatRoughness: 0.42, side: DoubleSide });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uni);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float aShard, aEdge, aFlow, aAo; uniform mat4 uM[${SHARDS}]; uniform float uApart;
        varying float vEdge, vFlow, vAo; varying vec3 vP;`)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nmat4 sm = uM[int(aShard + .5)]; objectNormal = mat3(sm) * objectNormal;')
      .replace('#include <begin_vertex>', 'vec3 transformed = (sm * vec4(position, 1.)).xyz; if (aEdge > 5. && uApart < .002) transformed = vec3(0.); vEdge = aEdge; vFlow = aFlow; vAo = aAo; vP = position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        varying float vEdge, vFlow, vAo; varying vec3 vP; uniform float uMend; uniform vec3 uGold, uClay, uClay2;
        float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7))) * 43758.5453); }
        float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
          return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
        float gGold, gH;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float e = abs(vEdge);
        float wide = .018 + .05 * pow(n3(vP * 3.4 + 4.), 2.) + .02 * smoothstep(.35, 0., vFlow);
        float poured = smoothstep(0., .07, uMend * 1.16 - vFlow - .05 * n3(vP * 11.));
        float w = wide * poured;
        float aa = fwidth(e) + .0015;
        gGold = poured * (1. - smoothstep(w - aa, w + aa, e)) * step(vEdge, 5.);
        float dome = max(0., 1. - pow(e / max(w * 1.25, .0005), 2.)); gH = poured * dome * dome * .013 * step(vEdge, 5.) * smoothstep(6., 14., w / aa);
        float cloud = n3(vP * vec3(2.2, 5., 2.2)) * .6 + n3(vP * 9.) * .4;
        vec3 clay = mix(uClay, uClay2, smoothstep(.42, .95, cloud) * .62 + smoothstep(.22, .0, vP.y) * .5);
        clay *= 1. - .3 * smoothstep(.7, .95, n3(vP * 74.)) - .1 * n3(vP * 150.);
        clay = mix(clay, uClay2 * .82, step(5., vEdge) * .55);
        float hair = (1. - smoothstep(.0, .009 + aa, e)) * (1. - poured);
        clay *= 1. - .72 * hair;
        diffuseColor.rgb = mix(clay * vAo, uGold, gGold);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness + .16 * n3(vP * 24.), .23 + .12 * n3(vP * 30.), gGold);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = gGold * .94;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += uGold * .13 * gGold;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 sp = -vViewPosition; vec3 sx = dFdx(sp), sy = dFdy(sp);
          float hh = gH + .0009 * n3(vP * 34.) * smoothstep(2.5, 7., .02 / fwidth(vP.y + vP.x));
          vec2 dh = vec2(dFdx(hh), dFdy(hh)); vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
          float det = dot(sx, r1) * faceDirection; vec3 gr = sign(det) * (dh.x * r1 + dh.y * r2);
          normal = normalize(abs(det) * normal - gr); }`)
      .replace('#include <clearcoat_normal_fragment_maps>', '#include <clearcoat_normal_fragment_maps>\nclearcoatNormal = mix(clearcoatNormal, normal, gGold);');
  };
  const spin = new Group();
  const body = new Mesh(geometry, mat);
  body.position.y = -0.47;
  body.frustumCulled = false;
  spin.add(body);
  const shadow = new Mesh(new PlaneGeometry(3.6, 3.6), new ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { a: { value: 1 } },
    vertexShader: 'varying vec2 v; void main(){ v = uv - .5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: 'varying vec2 v; uniform float a; void main(){ float d = length(v) * 2.; gl_FragColor = vec4(.02,.03,.035, a * .72 * pow(max(0., 1. - d), 1.7)); }',
  }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = -0.485;
  const stage = new Group(); stage.add(shadow, spin); scene.add(stage);

  // Each shard gets its own way of coming apart.
  const mids = new Vector3(0, 0.45, 0);
  const parts = sites.map((s, i) => {
    const dir = s.clone().sub(mids); dir.y = dir.y * 1.1 + 0.12; dir.normalize();
    return { c: s, dir, far: 0.34 + rnd() * 0.5, axis: new Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(), ang: (rnd() - 0.5) * 1.7, late: i / SHARDS * 0.32 + rnd() * 0.08, ph: rnd() * 6.28 };
  });
  const q = new Quaternion(), T1 = new Matrix4(), T2 = new Matrix4(), R = new Matrix4(), v = new Vector3();
  const pose = (apart, t) => {
    parts.forEach((p, i) => {
      const k = smooth(0, 1, clamp((apart - p.late * (1 - apart)) / (1 - p.late * 0.5)));
      const f = p.far * k, bob = Math.sin(t * 0.55 + p.ph) * 0.028 * k;
      q.setFromAxisAngle(p.axis, p.ang * k + Math.sin(t * 0.4 + p.ph) * 0.05 * k);
      T1.makeTranslation(-p.c.x, -p.c.y, -p.c.z);
      R.makeRotationFromQuaternion(q);
      v.copy(p.c).addScaledVector(p.dir, f); v.y += bob;
      T2.makeTranslation(v.x, v.y, v.z);
      uni.uM.value[i].copy(T2).multiply(R).multiply(T1);
    });
  };

  const lines = [...section.querySelectorAll('[data-line]')];
  const book = section.querySelector('[data-bowl-book]');
  const fade = (el, o, y) => { el.style.opacity = o.toFixed(3); el.style.transform = `translateY(calc(${el.dataset.base || '0%'} + ${y.toFixed(1)}px))`; el.style.visibility = o < 0.01 ? 'hidden' : 'visible'; };

  const size = new Vector2();
  const fit = () => {
    const w = holder.clientWidth, h = holder.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.6 : 1.75));
    renderer.setSize(w, h, false);
    canvas.style.width = '100%'; canvas.style.height = '100%';
    size.set(w, h);
    cam.aspect = w / h;
    const wide = w > 860;
    const need = wide ? Math.max(5.5, 9.1 / (w / h)) : Math.max(h < 700 ? 7 : 5.4, 4.75 / Math.max(0.4, w / h));
    cam.position.set(0, need * 0.36, need); cam.lookAt(0, 0, 0);
    if (wide) cam.setViewOffset(w, h, -w * 0.245, 0, w, h); else cam.setViewOffset(w, h, 0, h * (h < 700 ? 0.23 : 0.17), w, h);
    cam.updateProjectionMatrix();
    lines.concat(book).forEach((el) => { el.dataset.base = wide ? '-50%' : '0%'; });
  };

  if (location.hash === '#bowl-poster') {
    holder.append(canvas);
    window.bowlPoster = () => {
      renderer.setPixelRatio(2); renderer.setSize(1600, 1100, false); shadow.visible = false;
      cam.clearViewOffset(); cam.aspect = 1600 / 1100; cam.position.set(0, 1.27, 3.5); cam.lookAt(0, -0.03, 0); cam.updateProjectionMatrix();
      uni.uMend.value = 1; pose(0, 0); spin.rotation.y = 0.32;
      renderer.render(scene, cam); return canvas.toDataURL('image/png');
    };
    return;
  }

  // Let the graphics card get ready in the background, then swap the picture for the real thing.
  pose(1, 0); fit();
  await renderer.compileAsync(scene, cam);
  // Going live makes this section taller, so only do it while it is still below the screen.
  const below = () => section.getBoundingClientRect().top > innerHeight;
  if (!below()) await new Promise((r) => { const look = () => { if (below()) { removeEventListener('scroll', look); r(); } }; addEventListener('scroll', look, { passive: true }); });
  section.classList.add('is-live');
  holder.append(canvas);
  fit();
  let progress = 0, eased = null, on = false, lastT = 0, turn = 0, px = 0, py = 0;
  const measure = () => { const r = section.getBoundingClientRect(); progress = clamp(-r.top / (r.height - innerHeight)); };
  const draw = (ms) => {
    if (!on) return;
    const t = ms / 1000, dt = Math.min(0.05, t - lastT); lastT = t;
    measure();
    eased = eased == null ? progress : eased + (progress - eased) * (1 - Math.exp(-dt * 7));
    const p = eased;
    const apart = 1 - smooth(0.16, 0.5, p);
    const mend = smooth(0.46, 0.74, p);
    turn += dt * 0.09;
    pose(apart, t);
    uni.uMend.value = mend; uni.uApart.value = apart;
    px += (pointer.x - px) * 0.05; py += (pointer.y - py) * 0.05;
    spin.rotation.y = 0.32 + Math.sin(turn * 1.4) * 0.22 - (1 - p) * 0.9 + px * 0.25;
    spin.rotation.x = py * 0.08;
    stage.scale.setScalar(0.94 + 0.08 * smooth(0.4, 0.8, p));
    shadow.material.uniforms.a.value = 1 - apart * 0.6;
    const s1 = 1 - smooth(0.2, 0.28, p), s2 = smooth(0.31, 0.39, p) * (1 - smooth(0.68, 0.74, p)), s3 = smooth(0.77, 0.85, p);
    fade(lines[0], s1, -40 * smooth(0.2, 0.28, p));
    fade(lines[1], s2, 40 * (1 - smooth(0.31, 0.39, p)) - 40 * smooth(0.68, 0.74, p));
    fade(book, s3, 40 * (1 - s3));
    renderer.render(scene, cam);
    requestAnimationFrame(draw);
  };
  const pointer = { x: 0, y: 0 };
  if (matchMedia('(hover: hover)').matches) section.addEventListener('pointermove', (e) => { pointer.x = e.clientX / innerWidth - 0.5; pointer.y = e.clientY / innerHeight - 0.5; }, { passive: true });
  new IntersectionObserver(([e]) => { const was = on; on = e.isIntersecting && !document.hidden; if (on && !was) requestAnimationFrame((t) => { lastT = t / 1000; draw(t); }); }, { rootMargin: '10% 0px' }).observe(section);
  document.addEventListener('visibilitychange', () => { if (document.hidden) on = false; else { const r = section.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight && !on) { on = true; requestAnimationFrame((t) => { lastT = t / 1000; draw(t); }); } } });
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(fit, 120); });
  // Tabbing to the book's buttons brings the book into view.
  book.addEventListener('focusin', () => { if (progress < 0.85) scrollTo({ top: section.offsetTop + (section.offsetHeight - innerHeight) * 0.95 }); });
}
