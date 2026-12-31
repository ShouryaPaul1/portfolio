// Loads the downloaded models (see credits.json) and stamps them into merged meshes.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
export const GLB = {};
export async function loadModels(names) {
  const l = new GLTFLoader();
  await Promise.all(names.map(async n => { try { GLB[n] = bake((await l.loadAsync('models/' + n + '.glb')).scene); } catch (e) { console.info('Using the built-in shape for', n); } }));
}
function bake(root) {
  const p = [], nn = [], c = [], count = {}; root.updateMatrixWorld(true); const v = new THREE.Vector3(), nm = new THREE.Matrix3();
  root.traverse(o => {
    if (!o.isMesh) return; const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color; nm.getNormalMatrix(o.matrixWorld);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nn.push(v.x, v.y, v.z);
      const q = C ? [C.getX(i), C.getY(i), C.getZ(i)] : [.7, .7, .7]; c.push(...q);
    }
  });
  // the body paint is the colour covering the most area: remember it so cars can be repainted
  const key = i => (c[i] * 24 | 0) + '_' + (c[i + 1] * 24 | 0) + '_' + (c[i + 2] * 24 | 0), a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3();
  for (let i = 0; i < p.length; i += 9) { a.fromArray(p, i); b.fromArray(p, i + 3).sub(a); d.fromArray(p, i + 6).sub(a); const k = key(i); count[k] = (count[k] || 0) + b.cross(d).length(); }
  const main = Object.keys(count).sort((x, y) => count[y] - count[x])[0].split('_').map(x => (+x + .5) / 24), lum = main[0] + main[1] + main[2];
  const near = i => { const l = c[i] + c[i + 1] + c[i + 2]; if (l < .05) return 0; const k = l / lum; return Math.abs(c[i] / k - main[0]) + Math.abs(c[i + 1] / k - main[1]) + Math.abs(c[i + 2] / k - main[2]) < lum * .16 && k > .35 ? k : 0; };
  let front = 0, back = 0; for (let i = 2; i < p.length; i += 3) { front = Math.max(front, p[i]); back = Math.max(back, -p[i]); }
  const paint = [], rm = []; for (let i = 0; i < c.length; i += 3) { const k = near(i), l = c[i] + c[i + 1] + c[i + 2]; paint.push(k); rm.push(...(k ? [.24, .12] : c[i + 2] > c[i] * 1.12 && l < 1.6 ? [.07, .5] : l < .35 ? [.7, 0] : [.38, .25])); }
  return { front, back, stamp(B, x, y, z, ry, s, tint, dim = 1, matte) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(s, s, s)); if (B.base) m.premultiply(B.base); const q = new THREE.Matrix3().getNormalMatrix(m), l = B.layer('solid'), t = tint && new THREE.Color(tint);
    for (let i = 0; i < p.length; i += 3) { v.fromArray(p, i).applyMatrix4(m); l.p.push(v.x, v.y, v.z); v.fromArray(nn, i).applyMatrix3(q).normalize(); l.n.push(v.x, v.y, v.z); const k = t && paint[i / 3]; if (k) l.c.push(Math.min(1, t.r * k), Math.min(1, t.g * k), Math.min(1, t.b * k)); else l.c.push(c[i] * dim, c[i + 1] * dim, c[i + 2] * dim); l.u.push(0, 0); l.m.push(matte ? .9 : rm[i / 3 * 2], matte ? 0 : rm[i / 3 * 2 + 1]); l.w.push(0, 0, 0, 0); l.k.push(0, 0); }
    return B; } };
}
