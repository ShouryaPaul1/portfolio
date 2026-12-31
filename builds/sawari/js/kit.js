// Small modelling kit: everything in the game is assembled from these shapes
// and merged into a few meshes, so a whole street costs only a few draw calls.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const LAYERS = ['solid', 'conc', 'pave', 'brick', 'dirt', 'plaster', 'leaf', 'facade', 'shop', 'sign', 'glow'];
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
const V = new THREE.Vector3(), S = new THREE.Vector3(), P = new THREE.Vector3(), N3 = new THREE.Matrix3();
const cols = new Map();
export function col(hex) {
  let c = cols.get(hex);
  if (!c) cols.set(hex, c = new THREE.Color(hex));
  return c;
}
export const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const pick = a => a[Math.floor(Math.random() * a.length)];
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;

// how each colour behaves in light: [roughness, metalness]
const METAL = new Set(['#dfe4e8', '#cfd8dc', '#b0bec5', '#9aa1a6', '#b0b6ba', '#90a4ae', '#eceff1', '#b7bdc1', '#999', '#777', '#888', '#8b9298', '#7d858b', '#7c8288', '#9aa1a6', '#6d7479', '#7d8286']);
const GLASS = new Set(['#1c262d', '#22313a', '#24343d', '#1d2930', '#23292e', '#a5d3e2', '#9fd0e2', '#9fd3e6', '#1b252c', '#101418', '#6fa3bd']);
const RUBBER = new Set(['#17181a', '#111', '#222', '#1b1b1b', '#222222', '#15171a']);
const surf = (c, d) => METAL.has(c) ? [.28, .85] : GLASS.has(c) ? [.06, .55] : RUBBER.has(c) ? [.75, 0] : d;
const cache = new Map();
function geo(key, make) {
  let g = cache.get(key);
  if (!g) {
    g = make();
    if (g.index) g = g.toNonIndexed();
    cache.set(key, g = { p: g.attributes.position.array, n: g.attributes.normal.array, u: g.attributes.uv && g.attributes.uv.array });
  }
  return g;
}
const r2 = v => Math.round(v * 100) / 100;

export class Builder {
  constructor(lod = Builder.detail) { this.L = {}; this.base = null; this.lod = lod; this.surface = [.82, 0]; this.swing = null; this.walk = null; }
  // place(x,y,z,ry,scale,fn): draw a sub-model at a position
  place(x, y, z, ry, s, fn) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(s, s, s));
    const old = this.base;
    this.base = old ? old.clone().multiply(m) : m;
    fn(this); this.base = old;
    return this;
  }
  layer(n) { return this.L[n] || (this.L[n] = { p: [], n: [], c: [], u: [], m: [], w: [], k: [] }); }
  put(g, x, y, z, sx, sy, sz, color, o) {
    const l = this.layer(o.layer || 'solid');
    E.set(o.rx || 0, o.ry || 0, o.rz || 0); Q.setFromEuler(E);
    M.compose(P.set(x, y, z), Q, S.set(sx, sy, sz));
    if (this.base) M.premultiply(this.base);
    N3.getNormalMatrix(M);
    const c = col(color), glow = o.layer === 'glow', flat = glow || o.flat, n = g.p.length / 3;
    const sf = surf(color, o.s || this.surface), sw = this.swing; let w0 = 0, w1 = 0, w2 = 0, w3 = 0;
    if (sw) { P.set(0, sw[1], 0); V.set(0, 0, -1); if (this.base) { P.applyMatrix4(this.base); V.transformDirection(this.base); } w0 = V.x * sw[0]; w1 = V.z * sw[0]; w2 = P.y; w3 = sw[2]; }
    const k0 = this.walk ? this.walk[0] : 0, k1 = this.walk ? this.walk[1] : 0;
    for (let i = 0; i < n; i++) {
      l.m.push(sf[0], sf[1]); l.w.push(w0, w1, w2, w3); l.k.push(k0, k1);
      const j = i * 3, ly = g.p[j + 1];
      V.set(g.p[j], ly, g.p[j + 2]).applyMatrix4(M); l.p.push(V.x, V.y, V.z);
      V.set(g.n[j], g.n[j + 1], g.n[j + 2]).applyMatrix3(N3).normalize(); l.n.push(V.x, V.y, V.z);
      // baked soft shading: undersides and lower edges are darker
      const k = flat ? 1 : (V.y < -0.5 ? 0.62 : 0.82 + 0.18 * clamp(ly + 0.5, 0, 1)) + (V.y > 0.6 ? 0.04 : 0);
      l.c.push(c.r * k, c.g * k, c.b * k);
      l.u.push(g.u ? g.u[i * 2] : 0, g.u ? g.u[i * 2 + 1] : 0);
    }
    return this;
  }
  // y is the bottom of boxes and cylinders, the centre of spheres
  box(w, h, d, x, y, z, c, o = {}) { return this.put(geo('b', () => new THREE.BoxGeometry(1, 1, 1)), x, y + h / 2, z, w, h, d, c, o); }
  rbox(w, h, d, r, x, y, z, c, o = {}) {
    w = r2(w); h = r2(h); d = r2(d); const m = Math.max(w, h, d); if ((this.lod < .9 && m < .12) || (this.lod < .55 && m < .5)) return this.box(w, h, d, x, y, z, c, o); const sg = this.lod > .95 ? 2 : 1;
    const g = geo(`r${w}_${h}_${d}_${r}_${sg}`, () => { const q = new RoundedBoxGeometry(w, h, d, sg, Math.min(r, w / 2.01, h / 2.01, d / 2.01)); q.scale(1 / w, 1 / h, 1 / d); return q; });
    return this.put(g, x, y + h / 2, z, w, h, d, c, o);
  }
  cyl(rt, rb, h, x, y, z, c, o = {}) {
    const m = Math.max(rt, rb), s = Math.max(Math.min(o.seg || 10, 5), Math.round((o.seg || 10) * this.lod));
    const g = geo(`c${r2(rt / m)}_${r2(rb / m)}_${s}`, () => new THREE.CylinderGeometry(rt / m, rb / m, 1, s));
    return this.put(g, x, y + h / 2, z, m * (o.ex || 1), h, m * (o.ez || 1), c, o);
  }
  sph(r, x, y, z, c, o = {}) {
    const s = Math.max(5, Math.round((o.seg || 10) * this.lod));
    return this.put(geo('s' + s + (o.half || ''), () => { const q = new THREE.SphereGeometry(1, s, Math.max(5, s * 0.7 | 0), 0, 7, 0, o.half ? Math.PI / 2 : Math.PI); q.scale(.5, .5, .5); return q; }), x, y, z, 2 * r * (o.sx || 1), 2 * r * (o.sy || 1), 2 * r * (o.sz || 1), c, o);
  }
  // turned shape from a profile of [radius, height] points; ex/ez squash it, pleat ripples it like cloth
  lathe(pts, x, y, z, c, o = {}) {
    const s = Math.max(7, Math.round((o.seg || 14) * this.lod)), key = 'l' + s + pts.join() + (o.pleat || '');
    const g = geo(key, () => { const q = new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), s); if (o.pleat) { const p = q.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + Math.sin(a * 7) * o.pleat * (1 - clamp(p.getY(i) / pts[pts.length - 1][1], 0, 1)); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } q.computeVertexNormals(); } return q; });
    return this.put(g, x, y, z, o.ex || 1, 1, o.ez || 1, c, o);
  }
  // tapered limb with rounded ends
  limb(a, b, ra, rb, c, o = {}) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], len = Math.hypot(dx, dy, dz) || .001;
    Q.setFromUnitVectors(V.set(0, 1, 0), S.set(dx / len, dy / len, dz / len)); const e = new THREE.Euler().setFromQuaternion(Q);
    this.cyl(rb, ra, len, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - len / 2, (a[2] + b[2]) / 2, c, { seg: 8, ...o, rx: e.x, ry: e.y, rz: e.z });
    return this.sph(ra, ...a, c, { seg: 8, ...o }).sph(rb, ...b, c, { seg: 7, ...o });
  }
  torus(R, t, x, y, z, c, o = {}) {
    return this.put(geo(`t${r2(t / R)}_${o.arc || 7}`, () => new THREE.TorusGeometry(1, t / R, 6, 16, o.arc || Math.PI * 2)), x, y, z, R, R, R, c, o);
  }
  // straight rod between two points
  rod(a, b, r, c, o = {}) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], len = Math.hypot(dx, dy, dz) || 0.001;
    Q.setFromUnitVectors(V.set(0, 1, 0), S.set(dx / len, dy / len, dz / len));
    const e = new THREE.Euler().setFromQuaternion(Q);
    return this.cyl(r, r, len, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - len / 2, (a[2] + b[2]) / 2, c, { seg: 4, ...o, rx: e.x, ry: e.y, rz: e.z });
  }
  // cloud of leaf cards around a centre; normals point outward so the crown shades like a volume
  leaves(x, y, z, r, n, size, tint) {
    const l = this.layer('leaf'), c = col(tint), old = this.base;
    for (let i = 0; i < n; i++) {
      const u = Math.random() * 2 - 1, a = Math.random() * 6.283, q = Math.sqrt(1 - u * u), k = r * (.55 + .5 * Math.random()), nx = q * Math.cos(a), ny = u, nz = q * Math.sin(a), s = size * (.75 + Math.random() * .5), sh = .55 + .45 * clamp(ny * .6 + .55, 0, 1) + Math.random() * .12;
      E.set(rnd(-.9, .9), rnd(6.28), rnd(6.28)); Q.setFromEuler(E); M.compose(P.set(x + nx * k, y + ny * k * .72, z + nz * k), Q, S.set(s, s, s)); if (old) M.premultiply(old);
      for (const [p, t] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { V.set(p - .5, t - .5, 0).applyMatrix4(M); l.p.push(V.x, V.y, V.z); l.n.push(nx, ny * .8 + .35, nz); l.c.push(c.r * sh, c.g * sh, c.b * sh); l.u.push(p, t); l.m.push(.8, 0); l.w.push(0, 0, 0, 0); l.k.push(0, 0); }
    } return this;
  }
  // sagging wire
  wire(a, b, sag, r, c, n = 5) {
    let p = a;
    for (let i = 1; i <= n; i++) {
      const t = i / n, q = [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - sag * 4 * t * (1 - t), lerp(a[2], b[2], t)];
      this.rod(p, q, r, c, { seg: 3, flat: true }); p = q;
    }
    return this;
  }
  // textured rectangle; uv = [u0,v0,u1,v1]; ry turns it (0 faces +z)
  quad(layer, w, h, x, y, z, ry, uv, tint = '#ffffff', rx = 0) {
    const l = this.layer(layer), c = col(tint);
    E.set(rx, ry, 0, 'YXZ'); Q.setFromEuler(E); E.order = 'XYZ';
    M.compose(P.set(x, y + h / 2, z), Q, S.set(w, h, 1));
    if (this.base) M.premultiply(this.base);
    N3.getNormalMatrix(M);
    V.set(0, 0, 1).applyMatrix3(N3).normalize(); const nx = V.x, ny = V.y, nz = V.z;
    for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
      V.set(a - .5, b - .5, 0).applyMatrix4(M); l.p.push(V.x, V.y, V.z); l.n.push(nx, ny, nz);
      l.m.push(.7, 0); l.w.push(0, 0, 0, 0); l.k.push(0, 0); l.c.push(c.r, c.g, c.b); l.u.push(lerp(uv[0], uv[2], a), lerp(uv[1], uv[3], b));
    }
    return this;
  }
  build(mats, shadows = false) {
    const g = new THREE.Group();
    for (const n of LAYERS) {
      const l = this.L[n]; if (!l) continue;
      const b = new THREE.BufferGeometry();
      b.setAttribute('position', new THREE.Float32BufferAttribute(l.p, 3));
      b.setAttribute('normal', new THREE.Float32BufferAttribute(l.n, 3));
      b.setAttribute('color', new THREE.Float32BufferAttribute(l.c, 3));
      b.setAttribute('uv', new THREE.Float32BufferAttribute(l.u, 2));
      if (n === 'solid') { b.setAttribute('rm', new THREE.Float32BufferAttribute(l.m, 2)); if (l.w.some(v => v)) { b.setAttribute('sw', new THREE.Float32BufferAttribute(l.w, 4)); b.setAttribute('wk', new THREE.Float32BufferAttribute(l.k, 2)); } }
      const m = new THREE.Mesh(b, mats[n]);
      m.castShadow = shadows && n === 'solid'; m.receiveShadow = n !== 'glow' && n !== 'shop';
      g.add(m);
    }
    return g;
  }
}
Builder.detail = 1;
export function dispose(group) { group.traverse(o => o.geometry && o.geometry.dispose()); }

// ---- curved world: the road dips and bends in the distance --------------------
export const BEND = { value: new THREE.Vector2(0, 0.0005) };
THREE.ShaderChunk.project_vertex = THREE.ShaderChunk.project_vertex.replace(
  'gl_Position = projectionMatrix * mvPosition;',
  `if (projectionMatrix[2][3] < -0.5) { float bz = max(0., -mvPosition.z - 9.); mvPosition.xy += vec2(uBend.x, -uBend.y) * bz * bz; }
  gl_Position = projectionMatrix * mvPosition;`);
THREE.ShaderChunk.common = 'uniform vec2 uBend;\n' + THREE.ShaderChunk.common;
export const TIME = { value: 0 };
// every material bends with the road and swings limbs / moves walkers
function common(s) {
  s.uniforms.uBend = BEND; s.uniforms.uT = TIME;
  if (s.vertexShader.includes('#include <begin_vertex>')) s.vertexShader = 'attribute vec4 sw; attribute vec2 wk; uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    transformed.xz += sw.xy * sin(uT * 6.4 + sw.w) * max(0., sw.z - position.y); transformed.z += wk.x * (uT - wk.y);`);
}
THREE.Material.prototype.onBeforeCompile = common;
const NOISE = `float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
// painted / metal / cloth surfaces: roughness and metalness per part, plus fine wear and dust
export function surfaceMat(o = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, envMapIntensity: o.env || 1 }), dirt = o.dirt ?? .5;
  m.onBeforeCompile = s => { common(s); s.vertexShader = 'attribute vec2 rm; varying vec2 vRM; varying vec3 vLP;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vRM = rm; vLP = position;\n#include <begin_vertex>');
    s.fragmentShader = 'varying vec2 vRM; varying vec3 vLP;\n' + NOISE + '\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float nz = vn(vLP * 3.1) * .6 + vn(vLP * 17.) * .4; float dust = smoothstep(.75, .0, vLP.y) * ${dirt.toFixed(2)};
      diffuseColor.rgb *= .88 + .24 * nz; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.30,.24,.17), dust * (.25 + .5 * nz));`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(vRM.x + (nz - .5) * .28 + dust * .4, .04, 1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vRM.y * (1. - dust * .6);'); };
  m.customProgramCacheKey = () => 'surf' + dirt; return m;
}
// photographed surfaces, wrapped around boxes by position (no UVs needed)
export function photoMat(tex, scale, o = {}) {
  const m = new THREE.MeshStandardMaterial({ map: tex.map, normalMap: tex.normal || null, roughnessMap: tex.rough || null, vertexColors: true, roughness: o.rough ?? 1, metalness: 0, normalScale: new THREE.Vector2(o.n ?? 1, o.n ?? 1) });
  m.onBeforeCompile = s => { common(s); s.vertexShader = s.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
      vec3 an = abs(normal), bp = position * ${scale.toFixed(4)}; vec2 bu = an.y > .7 ? bp.xz : an.x > an.z ? bp.zy : bp.xy;
      #ifdef USE_MAP
        vMapUv = bu;
      #endif
      #ifdef USE_NORMALMAP
        vNormalMapUv = bu;
      #endif
      #ifdef USE_ROUGHNESSMAP
        vRoughnessMapUv = bu;
      #endif`); };
  m.customProgramCacheKey = () => 'photo' + scale; return m;
}
