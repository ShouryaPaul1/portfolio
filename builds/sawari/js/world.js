// The street: areas, sub-zones, buildings, props, light and weather.
// Every stretch is built fresh while you drive, so scenery never loops.
import * as THREE from 'three';
import { Builder, rnd, pick, lerp, clamp, col, dispose, BEND, TIME, surfaceMat, photoMat } from './kit.js';
import * as M from './models.js';
import { makeSigns, glowTex, leafTex, signUV, numUV, facadeUV, signList } from './art.js';
import { AREAS, ORDER } from './data.js';

export const CH = 36, ZONE = 7, VIEW = 7, LANE = 3;
const EDGE = 5; // road half width

const LIGHT = { // sky top, horizon/fog, near, far, sun colour, sun power, sun direction, sky light, ground light, power, shop glow, sign glow, halo, street colour in reflections, picture tint
  chandni: ['#54648f', '#e2a673', 30, 235, '#ffb070', 5.2, [-.62, .5, .42], '#c9b9c4', '#6b4636', 1.0, 1.35, .5, 1, '#8a5a40', '#fff3e4'],
  chandni2: ['#0a0f26', '#352a44', 26, 190, '#8fa6ff', .7, [.4, .8, .3], '#5f6aa8', '#4a3038', .85, 1.7, 1.1, 1.8, '#5a3626', '#eef0ff'],
  metro: ['#5f93c4', '#cfd0c4', 45, 250, '#fff0d8', 4.6, [-.6, .8, .38], '#bcd2e8', '#7d7058', 1.05, 1.1, .25, .1, '#8f897c', '#fffaf0'],
  metro2: ['#232a48', '#a8655f', 32, 210, '#ff8f5c', 1.9, [-.7, .34, .4], '#8a7fa8', '#4c3c40', .95, 1.6, .95, 1.5, '#5f5658', '#fff0ea'],
  fog: ['#aeb1ae', '#bfbfb8', 5, 78, '#fff0d2', .9, [.3, .7, .4], '#d8dbda', '#77766f', 1.55, 1.15, .45, 1, '#8a8c88', '#f4f8fb'],
  fog_predawn: ['#4a5a72', '#6a7a8f', 5, 74, '#9fbbe6', .6, [.3, .8, .4], '#8ea6c4', '#414a55', 1.25, 1.5, .8, 1.9, '#4f5a68', '#e6eefc'],
  fog_sunrise: ['#d9b88c', '#e9c48f', 8, 100, '#ffc070', 3.2, [.22, .3, -.93], '#ecd2ae', '#7d6a52', 1.25, 1.1, .35, .7, '#9a8566', '#fff1dc'],
  fog2: ['#1f2633', '#39424f', 5, 70, '#8ea6d0', .6, [.3, .8, .4], '#66788f', '#2e333c', 1.0, 1.6, 1.0, 2.1, '#39424d', '#e8f0ff'],
};
const preset = (area, zone, lap) => { const [top, hor, near, far, sun, sp, dir, hs, hg, hp, shop, sign, halo, street, tint] = LIGHT[lap % 2 ? area + '2' : area + '_' + zone] || LIGHT[area]; return { top: new THREE.Color(top), hor: new THREE.Color(hor), near, far, sun: new THREE.Color(sun), sp, dir: new THREE.Vector3(...dir).normalize(), hs: new THREE.Color(hs), hg: new THREE.Color(hg), hp, shop, sign, halo, street: new THREE.Color(street), tint: new THREE.Color(tint) }; };

export class World {
  constructor(scene, quality, tx, R) {
    this.scene = scene; this.q = quality; this.R = R; const signs = makeSigns(), B = tx.build; this.signTex = signs; const nm = quality > 0;
    if (!nm) for (const k in tx) tx[k].normal = null;
    const P = (n, sc, o) => photoMat(tx[n], sc, o);
    this.mats = {
      solid: surfaceMat({ dirt: .35 }), conc: P('conc', .25), pave: P('pave', .5, { rough: .8 }), brick: P('brick', .5, { n: 1.4 }), dirt: P('dirt', .5, { n: 1.5 }), plaster: P('plaster', .25), leaf: new THREE.MeshStandardMaterial({ map: leafTex(), alphaTest: .42, side: THREE.DoubleSide, vertexColors: true, roughness: .75 }),
      facade: new THREE.MeshStandardMaterial({ map: B.map, normalMap: B.normal, roughnessMap: B.rough, roughness: 1, vertexColors: true, normalScale: new THREE.Vector2(1.1, 1.1) }),
      shop: new THREE.MeshBasicMaterial({ map: B.map, vertexColors: true }), glow: new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(2.3, 2.3, 2.3) }),
      sign: new THREE.MeshStandardMaterial({ map: signs, emissiveMap: signs, emissive: 0xffffff, emissiveIntensity: .3, roughness: .42 }),
    };
    this.vmats = { ...this.mats, solid: surfaceMat({ dirt: .5, env: 1.25 }) };
    this.roadMats = Object.fromEntries(['chandni', 'metro', 'fog'].map(k => [k, new THREE.MeshStandardMaterial({ map: tx[k].map, normalMap: tx[k].normal, roughnessMap: tx[k].rough, roughness: 1, normalScale: new THREE.Vector2(1, 1), envMapIntensity: k === 'fog' ? 1.5 : 1 })]));
    this.haloMat = new THREE.PointsMaterial({ map: glowTex(), size: 3.2, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true, fog: false }); this.envs = {}; this.pmrem = new THREE.PMREMGenerator(R);
    this.haloMat.userData.base = 1;
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1.6); this.sun = new THREE.DirectionalLight(0xffffff, 2);
    this.sun.castShadow = quality > 0; this.sun.shadow.mapSize.set(quality > 1 ? 2048 : 1024, quality > 1 ? 2048 : 1024);
    Object.assign(this.sun.shadow.camera, { left: -17, right: 17, top: 36, bottom: -14, near: 1, far: 120 }); this.sun.shadow.bias = -.0008; this.sun.shadow.normalBias = .04; this.sun.shadow.intensity = .92; this.sun.shadow.radius = 3.5;
    scene.add(this.hemi, this.sun, this.sun.target); scene.fog = new THREE.Fog(0xffffff, 30, 200);
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(400, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { t: { value: new THREE.Color() }, h: { value: new THREE.Color() }, s: { value: new THREE.Color() }, d: { value: new THREE.Vector3() } },
      vertexShader: 'varying vec3 v; void main(){ v = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `varying vec3 v; uniform vec3 t,h,s,d; float H(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); } float N(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(H(i),H(i+vec2(1,0)),f.x),mix(H(i+vec2(0,1)),H(i+vec2(1,1)),f.x),f.y); } void main(){ vec3 n=normalize(v); float k=pow(clamp(n.y*1.7+.1,0.,1.),.65); vec3 c=mix(h,t,k);
        float a=max(dot(n,normalize(vec3(d.x*.35,.2,-1.))),0.); c+=s*(pow(a,900.)*6.+pow(a,90.)*.5+pow(a,9.)*.16);
        vec2 q=n.xz/(n.y+.16)*1.5; float cl=0.,am=.55; for(int i=0;i<5;i++){ cl+=am*N(q); q=q*2.07+3.1; am*=.5; } c=mix(c, mix(h*1.12,s*.55+t*.5,.45), smoothstep(.48,.86,cl)*smoothstep(.02,.28,n.y)*.62);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        }` }));
    this.sky.renderOrder = -2; scene.add(this.sky);
    this.back = this.backdrop(); scene.add(this.back);
    this.train = this.makeTrain(); scene.add(this.train);
    if (quality > 1) { const g = new THREE.BufferGeometry(), p = [], c = []; for (let i = 0; i < 170; i++) { p.push(rnd(-9, 9), rnd(.3, 7), rnd(-34, 5)); const k = rnd(.15, .5); c.push(k, k * .85, k * .62); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); this.motes = new THREE.Points(g, new THREE.PointsMaterial({ size: .05, map: this.haloMat.map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true, fog: false })); this.motes.frustumCulled = false; scene.add(this.motes); }
    this.chunks = []; this.jobs = []; this.cur = {}; this.reset();
  }
  env(id, p) { // a tiny street scene (sky, walls, road, lamps) used for reflections and soft light
    if (this.envs[id]) return this.envs[id]; const sc = new THREE.Scene(), add = (g, c, k = 1, x = 0, y = 0, z = 0, side = THREE.DoubleSide) => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c.clone().multiplyScalar(k), side, fog: false, toneMapped: false })); m.position.set(x, y, z); sc.add(m); return m; };
    const g = new THREE.SphereGeometry(8, 24, 16), cs = [], P = g.attributes.position; for (let i = 0; i < P.count; i++) { const y = clamp(P.getY(i) / 8 * 1.6, 0, 1), c = p.hor.clone().lerp(p.top, y ** .6).multiplyScalar(1.15); cs.push(c.r, c.g, c.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3)); const s = add(g, new THREE.Color(1, 1, 1)); s.material.vertexColors = true;
    for (const x of [-3, 3]) { add(new THREE.BoxGeometry(.4, 4.6, 14), p.street, .75, x * 1.3, .8); add(new THREE.BoxGeometry(.1, .7, 14), new THREE.Color('#ffc27a'), p.shop * 1.1, x * 1.22, -.7); } add(new THREE.BoxGeometry(14, .1, 14), p.street, .4, 0, -1.4); add(new THREE.SphereGeometry(.55, 12, 8), p.sun, p.sp * 7, p.dir.x * 7, p.dir.y * 7, p.dir.z * 7); for (let i = -2; i < 3; i++) add(new THREE.SphereGeometry(.13, 8, 6), new THREE.Color('#ffd9a0'), p.halo * 9, i % 2 ? 1.6 : -1.6, 2.1, i * 2.2);
    return this.envs[id] = this.pmrem.fromScene(sc, .03, .1, 30).texture;
  }
  zoneAt(s) { // where are we at distance s
    const c = Math.max(0, Math.floor(s / CH)), z = Math.floor(c / ZONE), a = Math.floor(z / 5);
    return { i: c, area: ORDER[(a + this.start) % 3], zone: AREAS[ORDER[(a + this.start) % 3]].zones[z % 5], zi: z % 5, lap: Math.floor((a + this.start) / 3), key: z, areaN: a, first: c % (ZONE * 5) === 0 };
  }
  reset(start = 0) {
    this.start = start; for (const c of this.chunks) this.drop(c); this.chunks = []; this.jobs = []; this.next = -1; this.look = null;
    while (this.next < VIEW - 1) { this.queue(); while (this.jobs.length) this.jobs.shift()(); }
    this.light(0, 1);
  }
  goto(dist) { for (const c of this.chunks) this.drop(c); this.chunks = []; this.jobs = []; this.next = Math.floor(dist / CH) - 1; while (this.next * CH < dist + CH * VIEW) { this.queue(); while (this.jobs.length) this.jobs.shift()(); } this.look = null; this.light(dist, 1); }
  drop(c) { if (c.g) { this.scene.remove(c.g); dispose(c.g); } c.dead = true; }
  queue() {
    const i = this.next++, z = this.zoneAt(i * CH + 1), b = new Builder([.5, .56, .7, .85][this.q]), c = { i, halos: [], b, z }; this.chunks.push(c);
    this.jobs.push(() => this.side(c, -1), () => this.side(c, 1), () => this.across(c), () => this.finish(c));
  }
  finish(c) {
    if (c.dead) return;
    const g = c.g = c.b.build(this.mats, false); c.b = null;
    const gm = new THREE.PlaneGeometry(EDGE * 2, CH, 6, 18); gm.rotateX(-Math.PI / 2); const uv = gm.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * CH / 20 + (c.i * CH / 20) % 1);
    const road = new THREE.Mesh(gm, this.roadMats[c.z.area]); road.position.z = -CH / 2; road.receiveShadow = true; g.add(road);
    if (c.halos.length) { const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(c.halos.flatMap(q => q.slice(0, 3)), 3)); h.setAttribute('color', new THREE.Float32BufferAttribute(c.halos.flatMap(q => { const k = col(q[3]), m = q[4] || 1; return [k.r * m, k.g * m, k.b * m]; }), 3)); g.add(new THREE.Points(h, this.haloMat)); }
    g.children.forEach(m => { m.frustumCulled = false; if (m.isMesh && (m.material === this.mats.solid || m.material === this.mats.plaster || m.material === this.mats.leaf)) (c.cast ||= []).push(m); });
    this.scene.add(g);
  }

  // ---- one side of the street -------------------------------------------------------------
  side(c, s) {
    const b = c.b, { area, zone, zi } = c.z, metroR = area === 'metro' && s === 1, X = metroR ? 19 : 8.4;
    const open = zone === 'flyover', green = zone === 'sector' || zone === 'sunrise' || (zone === 'colony' && s > 0);
    const foot = { chandni: '#9d9690', metro: '#a9a196', fog: '#8f9192' }[area];
    if (metroR) this.jobs.unshift(() => c.b && this.median(c)); else if (!open) {
      // footpath and kerb
      b.box(X - EDGE + 4, .16, CH, s * (EDGE + (X - EDGE + 4) / 2), 0, -CH / 2, { chandni: '#d9cdbf', metro: '#d6cdbd', fog: '#b9bcbc' }[area], { layer: 'pave' });
      for (let i = 0; i < 18; i++) b.box(.24, .2, CH / 18 - .03, s * (EDGE + .12), 0, -(i + .5) * CH / 18, area === 'chandni' ? (i % 2 ? '#b5a493' : '#a1503f') : i % 2 ? '#22252a' : '#f2c21b');
    }
    if (open) return this.flyover(c, s);
    if (green) return this.greenSide(c, s, X, zone);
    // row of buildings
    let z = 0; const list = signList[area];
    while (z < CH - .5) {
      let w = Math.min(rnd(5.6, 8.4), CH - z); if (CH - z - w < 4) w = CH - z;
      const gap = area !== 'chandni' && Math.random() < .13; if (!gap) this.building(c, s, X, -(z + w / 2), w, list); else { this.tree(c, s * (X + 2), -(z + w / 2), rnd(1, 1.4)); b.box(.3, 2.2, w, s * (X + .2), .1, -(z + w / 2), '#d98a6c', { layer: 'brick' }); }
      z += w;
    }
    if (!metroR) this.jobs.unshift(() => c.b && this.props(c, s, X, zone, zi));
    else for (let i = 0; i < 3; i++) { const dz = -rnd(3, CH - 3), f = pick([M.car, M.auto, M.bus, M.car, M.eRickshaw]); b.place(pick([9.6, 12.6, 15.6]), 0, dz, Math.PI, 1, q => f === M.eRickshaw ? f(q, pick(M.PAINTS)) : f(q)); }
  }
  building(c, s, X, z, w, list) {
    const b = c.b, { area, zone } = c.z, ry = s < 0 ? Math.PI / 2 : -Math.PI / 2, old = area === 'chandni';
    const F = old ? pick([0, 1, 2]) : area === 'metro' ? (zone === 'broken' ? pick([5, 5, 7, 4]) : pick([3, 4, 4, 5, 7])) : pick([4, 6, 7, 5]);
    const floors = old ? pick([2, 2, 3, 3, 4]) : pick([2, 3, 4, 4]), g = 3.5, H = g + floors * 3.1, jut = rnd(-.25, .25), x = s * (X + jut);
    const wall = ['#d8b078', '#c9a08a', '#8fc0bb', '#8d979d', '#e4ddcf', '#c07a5c', '#c9a870', '#c98676'][F];
    b.box(9, H, w - .06, s * (X + jut + 4.55), 0, z, wall, { layer: 'plaster' });
    const uv = facadeUV(F), half = [uv[0], (uv[1] + uv[3]) / 2, uv[2], uv[3]];
    for (let f = 0; f < floors;) { const two = floors - f >= 2; b.quad('facade', w - .06, two ? 6.2 : 3.1, x, g + f * 3.1, z, ry, two ? uv : half); f += two ? 2 : 1; }
    // roofline
    b.box(.5, .28, w, x, H, z, old ? '#e6cfa6' : '#d9d4c8'); if (old) for (let i = 0; i < w - .6; i += .9) b.box(.3, .42, .5, x, H + .28, z - w / 2 + .5 + i, '#dcc094');
    if (Math.random() < .6) b.cyl(.6, .66, 1.25, s * (X + rnd(1.5, 3)), H, z + rnd(-1, 1), '#17191c', { seg: 12 }).cyl(.22, .22, .14, s * (X + 2), H + 1.25, z, '#17191c'); if (Math.random() < .4) b.rod([s * (X + .8), H, z + 1], [s * (X + .8), H + 1.6, z + 1], .03, '#888').sph(.42, s * (X + .8), H + 1.6, z + 1, '#cfd3d6', { sz: .3 });
    if (old && Math.random() < .5) { // projecting jharokha balcony
      const y = g + 3.2; b.rbox(1.1, .2, 2.2, .05, x - s * .45, y, z, '#a7694c').rbox(1, 1, 2.1, .06, x - s * .42, y + .2, z, '#c98b5e'); for (const q of [-.95, 0, .95]) b.cyl(.06, .06, 1.2, x - s * .85, y + 1.2, z + q, '#e6cfa6', { seg: 6 }); b.box(1.2, .12, 2.5, x - s * .45, y + 2.4, z, '#a7694c').sph(.72, x - s * .4, y + 2.5, z, '#c98b5e', { half: 1, sy: .9, sz: 1.3 }); }
    else if (!old && Math.random() < .5) b.rbox(1, .16, w * .55, .04, x - s * .5, g + 3.1, z, '#cfc8ba').box(.05, .85, w * .55, x - s * .97, g + 3.2, z, pick(['#7fa9bf', '#d9d4c8', '#7b3f2c']));
    // shop at street level
    const shut = (area === 'fog' && Math.random() < (zone === 'predawn' ? .7 : .35)) || Math.random() < .08 || (zone === 'broken' && Math.random() < .4);
    const kind = shut ? 15 : { boulevard: [8, 9, 12, 14], sweets: [8, 8, 14], sari: [9], spice: [10, 10, 14], wires: [11], coaching: [12, 12, 13], station: [13, 14, 12], broken: [14, 13, 11], market: [9, 13, 8, 14], predawn: [14], bonfire: [14, 14, 9], colony: [12, 14, 13] }[zone];
    const k = shut ? 15 : pick(kind); b.quad(shut ? 'facade' : 'shop', w - .5, 2.75, x - s * .03, .16, z, ry, facadeUV(k)); if (!shut) c.halos.push([x - s * .8, 1.9, z, '#ffc77a', .32]);
    for (const q of [-1, 1]) b.box(.3, 3.4, .28, x - s * .12, 0, z + q * (w / 2 - .14), old ? '#d6b27f' : '#cfc8ba', { layer: 'plaster' });
    b.box(.3, .86, w - .3, x - s * .2, 2.92, z, '#2a2d31').quad('sign', w - .5, .82, x - s * .37, 2.94, z, ry, signUV(pick(list)));
    if (Math.random() < .5) { const ac = pick(['#d84315', '#2e7d32', '#1565c0', '#f9a825', '#ad1457']); const n = Math.round(w / .8); for (let i = 0; i < n; i++) b.box(1.5, .05, w / n, x - s * .95, 2.66, z - w / 2 + (i + .5) * w / n, i % 2 ? ac : '#fff3e0', { rz: s * .28 }); }
    if (Math.random() < .35) { const a = signUV(pick(list)), y = rnd(4.2, 5.4); b.box(1.6, .5, .1, x - s * 1.0, y, z + w * .3, '#222').quad('sign', 1.5, .42, x - s * 1.0, y + .04, z + w * .3 + .06, 0, a); } // sign facing the driver
    if (zone === 'coaching' && Math.random() < .5) { const y = H + .9; for (const q of [-2, 2]) b.rod([s * (X + 1), H, z + q], [s * (X + 1), y + 1, z + q], .07, '#555'); b.box(.15, 1.7, 6.4, s * (X + .9), y, z, '#333').quad('sign', 6.2, 1.55, s * (X + .8), y + .06, z, ry, signUV(pick(list.slice(0, 7)))); }
  }
  // ---- street furniture by sub-zone -------------------------------------------------------
  props(c, s, X, zone, zi) {
    const b = c.b, area = c.z.area, x0 = EDGE + .7, slot = [];
    for (let i = 0; i < 8; i++) slot.push(-(i + .5) * CH / 8 + rnd(-.6, .6));
    slot.sort(() => Math.random() - .5); const at = () => slot.pop() ?? -rnd(CH), px = () => s * rnd(x0 + .2, X - .9);
    const crowd = { sector: 3, predawn: 3, broken: 4 }[zone] || (area === 'chandni' ? 8 : 6);
    this.jobs.unshift(() => { if (!c.b) return; b.birth = TIME.value; const n = crowd * [.5, .7, 1.1, 1.4][this.q]; for (let i = 0; i < n; i++) { const go = Math.random() < .62, d = pick([-1, 1]), look = M.crowdLook(area); if (go) look.walk = d * rnd(.8, 1.5); b.place(go ? s * rnd(EDGE + 1.15, X - 1.9) : s * rnd(X - 1.8, X - .8), .16, -rnd(CH), go ? (d > 0 ? Math.PI : 0) : pick([s * Math.PI / 2, -s * Math.PI / 2, rnd(6)]), rnd(.94, 1.06), q => M.person(q, look)); } });
    // lamps
    for (const z of [-9, -27]) this.lamp(c, s * (EDGE + .55), z, s, area);
    const do_ = {
      boulevard: () => { for (let i = 0; i < 14; i++) b.cyl(.14, .16, .85, s * (EDGE + .4), .16, -i * 2.6 - .8, '#a8503a', { seg: 8 }).sph(.17, s * (EDGE + .4), 1.05, -i * 2.6 - .8, '#b9604a', { seg: 7 }); for (let i = 0; i < 2; i++) this.planter(b, s * (x0 + .8), at()); b.rbox(.55, .45, 1.9, .06, s * (X - 1.4), .16, at(), '#b9afa3'); b.place(s * (x0 + 1), .16, at(), 0, .95, M.cycleRickshaw); this.bins(b, s * (X - .8), at()); },
      sweets: () => { for (let i = 0; i < 2; i++) this.stall(c, s * (X - 1.3), at(), 'kadhai'); this.festoon(c, '#ffc04d'); b.place(s * (x0 + .8), .16, at(), rnd(3), .9, q => M.dog(q)); },
      sari: () => { for (let i = 0; i < 9; i++) { const z = -i * 4 - 1.5, cc = pick(['#c2185b', '#d50000', '#ffb300', '#00897b', '#6a1b9a', '#ff6f00']); b.box(.06, rnd(1.6, 2.4), .95, s * (X - .75), 1.05, z, cc).box(.07, .14, .97, s * (X - .75), 1.05, z, '#ffd54f'); } for (let i = 0; i < 2; i++) { const z = at(); b.cyl(.18, .34, 1.5, s * (X - 1.6), .16, z, pick(['#c2185b', '#ff6f00', '#6a1b9a']), { seg: 10 }).sph(.16, s * (X - 1.6), 1.85, z, '#e8c39e').cyl(.35, .36, .1, s * (X - 1.6), .16, z, '#ffd54f', { seg: 10 }); } },
      spice: () => { for (let i = 0; i < 3; i++) { const z = at(); for (let k = 0; k < 4; k++) { const a = s * (X - 1 - (k % 2) * .85), d = z + (k / 2 | 0) * .9 - .4; b.cyl(.4, .36, .55, a, .16, d, '#c9a66b', { seg: 10 }).cyl(.03, .38, .42, a, .68, d, pick(['#c62828', '#e0a100', '#7b4b2a', '#558b2f', '#f57f17']), { seg: 10 }); } } b.place(s * (x0 + .9), .16, at(), 0, .9, q => M.thela(q, { sacks: 1 })); },
      wires: () => { for (let i = 0; i < 12; i++) b.wire([s * X, rnd(4, 7), -rnd(CH)], [s * X, rnd(4, 7), -rnd(CH)], rnd(.4, 1.2), .03, '#15171a', 4); for (let i = 0; i < 22; i++) { const z = -i * 1.6 - .5; for (let k = 0; k < 6; k++) b.box(.05, .13, .05, s * (X - .55), 2.6 - k * .3, z, ['#ff3d6b', '#ffe23d', '#3dff8b', '#3dc8ff'][(i + k) % 4], { layer: 'glow' }); } for (let i = 0; i < 4; i++) b.torus(rnd(.3, .5), .06, s * (X - .7), rnd(3.8, 5), -rnd(CH), '#15171a', { ry: Math.PI / 2 }); },
      coaching: () => { this.stall(c, s * (X - 1.3), at(), 'chai'); for (let i = 0; i < 3; i++) b.place(s * (x0 + .7), .16, at(), pick([.4, 2.8]), .95, q => M.bike(q, { scooter: i % 2 })); },
      station: () => { this.stairs(b, s * (X - 1.6), -20, s); for (let i = 0; i < 3; i++) b.place(s * (x0 + .8), .16, at(), 0, .92, q => M.eRickshaw(q, pick(M.PAINTS))); this.stall(c, s * (X - 1.2), at(), 'fruit'); },
      broken: () => { for (let i = 0; i < 2; i++) b.place(s * (x0 + 1.2), .1, at(), rnd(3), 1.2, M.malba); for (let i = 0; i < 3; i++) b.cyl(.6, .6, 2.4, s * (X - 1.5), .1, at(), '#a5a096', { rx: Math.PI / 2, seg: 12 }).cyl(.48, .48, 2.44, s * (X - 1.5), .22, at(), '#4b4843', { rx: Math.PI / 2, seg: 12 }); for (let i = 0; i < 7; i++) b.sph(rnd(.6, 1.2), s * (X - 1), .1, -rnd(CH), pick(['#a5744d', '#b98357']), { sy: .7, seg: 13, layer: 'dirt' }); for (let i = 0; i < 5; i++) b.box(rnd(1.4, 2.4), .02, rnd(2, 5), s * rnd(3.9, 4.6), .006, -rnd(3, 33), '#b8976c', { layer: 'dirt' }); },
      market: () => { for (const k of ['fruit', 'chai', 'momo']) this.stall(c, s * (X - 1.3), at(), k); this.festoon(c, '#fff0b8'); },
      predawn: () => { this.papers(b, s * (x0 + .8), at()); b.place(s * (x0 + 1), .16, at(), rnd(3), .95, q => M.dog(q, { coat: 1 })); b.place(s * (x0 + .7), .16, at(), .2, .95, q => M.bike(q, { milk: 1, rider: { wrap: '#6d4c41', cap: 'monkey' } })); },
      bonfire: () => { this.fire(c, s * (X - 1.7), at()); if (s < 0) this.stall(c, s * (X - 1.3), at(), 'chai'); else this.stall(c, s * (X - 1.3), at(), 'moongfali'); },
      colony: () => { b.place(s * (x0 + 1.2), .16, at(), 0, .85, q => M.car(q, { suv: 1, color: '#f4b400' })); this.stall(c, s * (X - 1.3), at(), 'chai'); for (let i = 0; i < 3; i++) b.place(px(), .16, -rnd(CH), 0, .78, q => M.person(q, { ...M.LOOKS.school_kid, wrap: null, cap: 'monkey', capc: '#1a237e' })); },
    }[zone]; do_ && do_();
    if (area !== 'chandni' && Math.random() < .7) this.tree(c, s * (EDGE + 1.3), at(), rnd(.8, 1.1)); if (Math.random() < .25) b.place(s * (x0 + 1.2), .16, at(), rnd(6), .95, q => M.cow(q, { sit: 1 }));
  }
  lamp(c, x, z, s, area) {
    const b = c.b;
    if (area === 'chandni') { b.cyl(.16, .24, .5, x, .1, z, '#22252a', { seg: 8 }).cyl(.06, .08, 4.2, x, .4, z, '#22252a', { seg: 8 }); for (const q of [-.42, .42]) b.rod([x, 4.3, z], [x, 4.5, z + q], .035, '#22252a').cyl(.17, .1, .36, x, 4.42, z + q, '#ffd98a', { layer: 'glow', seg: 6 }).cyl(.02, .2, .18, x, 4.78, z + q, '#22252a', { seg: 6 }), c.halos.push([x, 4.6, z + q, '#ffb95e', .8]); }
    else { b.cyl(.07, .11, 6.6, x, .1, z, '#8b9298', { seg: 8 }).rod([x, 6.6, z], [x - s * 1.7, 7, z], .05, '#8b9298').rbox(.7, .12, .26, .04, x - s * 1.8, 6.9, z, '#6d7479').box(.55, .03, .2, x - s * 1.8, 6.87, z, '#ffd99a', { layer: 'glow' }); c.halos.push([x - s * 1.8, 6.8, z, '#ffb35c', 1]); }
  }
  tree(c, x, z, k, y = 0) { // trunk painted white and red at the foot, as roadside trees are
    const b = c.b, fog = c.z.area === 'fog', g = fog ? ['#7d8a68', '#6d7a58', '#8a9272'] : ['#7fa653', '#6a9544', '#93b662'], bark = '#7a6350', o = { seg: 8 }; let px = x, pz = z;
    b.limb([x, y, z], [x + rnd(-.2, .2), y + 1.7 * k, z], .2 * k, .15 * k, bark, o).cyl(.2 * k, .225 * k, .75, x, y, z, '#ece7dc', { seg: 10 }).cyl(.2 * k, .203 * k, .16, x, y + .75, z, '#a8402e', { seg: 10 });
    for (let i = 0; i < 5; i++) { const a = i * 1.257 + rnd(.6), R = rnd(.9, 1.5) * k, h = rnd(3.1, 4.3) * k; px = x + Math.cos(a) * R; pz = z + Math.sin(a) * R; b.limb([x, y + 1.6 * k, z], [px, y + h, pz], .11 * k, .04 * k, bark, { seg: 6 }); b.leaves(px, y + h + .35, pz, 1.05 * k, [9, 14, 24, 32][this.q], 1.15, pick(g)); } b.leaves(x, y + 4.9 * k, z, 1.15 * k, [10, 16, 28, 36][this.q], 1.2, g[2]);
  }
  planter(b, x, z) { b.cyl(.55, .4, .75, x, .16, z, '#9e3b2c', { seg: 12 }).torus(.54, .07, x, .9, z, '#b04a38', { rx: Math.PI / 2 }); for (let i = 0; i < 6; i++) b.leaves(x + rnd(-.2, .2), 1.2 + rnd(.35), z + rnd(-.2, .2), .4, 5, .5, pick(['#7fa653', '#6a9544'])); for (let i = 0; i < 5; i++) b.sph(.08, x + rnd(-.4, .4), 1.4 + rnd(.3), z + rnd(-.4, .4), '#ff9800', { seg: 5 }); }
  bins(b, x, z) { for (const [q, c] of [[-.28, '#2563a8'], [.28, '#2e8b4a']]) b.rbox(.42, .85, .46, .06, x, .2, z + q, c).rbox(.46, .1, .5, .04, x, 1.02, z + q, '#1d2126'); }
  papers(b, x, z) { for (let i = 0; i < 5; i++) b.box(.6, .18, .45, x + (i % 2) * .65, .16 + (i / 2 | 0) * .18, z, i % 2 ? '#dedbd0' : '#eceae2').box(.62, .02, .1, x + (i % 2) * .65, .3 + (i / 2 | 0) * .18, z, '#777'); b.place(x + .3, .16, z + 1, Math.PI, 1, q => M.person(q, { wrap: '#455a64', cap: 'monkey', arms: 'front' })); }
  stall(c, x, z, kind) {
    const b = c.b, t = { kadhai: ['#e65100', '#fff3e0'], chai: ['#1f66b5', '#1f66b5'], fruit: ['#388e3c', '#fff176'], momo: ['#d32f2f', '#fff'], moongfali: ['#5d4037', '#a1887f'] }[kind], s = Math.sign(x);
    b.box(1.1, .85, 2, x, .16, z, kind === 'chai' ? '#5d7685' : '#8d6239').box(1.2, .06, 2.1, x, 1.0, z, '#c9b38a'); for (const p of [-1, 1]) for (const q of [-.5, .5]) b.cyl(.03, .03, 2.3, x + q, .16, z + p, '#777', { seg: 5 });
    for (let i = 0; i < 6; i++) b.box(1.7, .05, .4, x - s * .1, 2.42, z - 1 + i * .4, t[i % 2], { rz: s * .12 }); c.halos.push([x, 2.15, z, '#ffd08a', .7]); b.sph(.09, x, 2.2, z, '#fff3c0', { layer: 'glow', seg: 6 });
    if (kind === 'kadhai') { b.sph(.45, x, 1.25, z - .4, '#2b2b2b', { sy: .6 }).cyl(.4, .4, .03, x, 1.3, z - .4, '#e0951f', { seg: 12 }); for (let i = 0; i < 14; i++) b.torus(.1, .03, x + rnd(-.3, .3), 1.1 + (i % 4) * .05, z + .5 + rnd(-.25, .25), '#ff8f00', { rx: 1.5 }); }
    if (kind === 'chai') { b.sph(.24, x, 1.3, z - .4, '#b7bdc1').rod([x, 1.3, z - .4], [x - s * .4, 1.5, z - .4], .04, '#b7bdc1'); for (let i = 0; i < 8; i++) b.cyl(.06, .045, .13, x - s * .3 + (i % 2) * .18, 1.06, z + .1 + (i / 2 | 0) * .2, '#c97b4a', { seg: 7 }); }
    if (kind === 'fruit') for (let i = 0; i < 36; i++) b.sph(.12, x + rnd(-.4, .4), 1.14 + (i % 3) * .1, z + rnd(-.85, .85), ['#ff9800', '#e53935', '#8bc34a', '#fdd835'][i / 9 | 0], { seg: 6 });
    if (kind === 'momo') for (let i = 0; i < 3; i++) b.cyl(.3, .3, .16, x, 1.06 + i * .17, z - .3, '#cfd8dc', { seg: 12 });
    if (kind === 'moongfali') { b.cyl(.05, .5, .4, x, 1.06, z - .3, '#c8a26a', { seg: 10 }).cyl(.16, .2, .3, x, 1.3, z - .3, '#4e342e', { seg: 8 }); for (let i = 0; i < 4; i++) b.rbox(.2, .3, .2, .03, x + (i % 2) * .3 - .1, 1.06, z + .4 + (i / 2 | 0) * .3, '#a1662f'); }
    b.place(x + s * .75, .16, z, s < 0 ? -Math.PI / 2 : Math.PI / 2, 1, q => M.person(q, { arms: 'front', mooch: 1, top: '#eceff1', ...(c.z.area === 'fog' ? { wrap: '#6d4c41', cap: 'monkey' } : {}) })); b.place(x - s * .95, .16, z + .5, s < 0 ? Math.PI / 2 : -Math.PI / 2, 1, q => M.person(q, { ...M.crowdLook(c.z.area), arms: 'front' }));
  }
  fire(c, x, z) { const b = c.b; for (let i = 0; i < 5; i++) b.rod([x + Math.cos(i * 1.26) * .4, .2, z + Math.sin(i * 1.26) * .4], [x, .55, z], .06, '#4a2f1d'); b.cyl(.02, .3, .85, x, .25, z, '#ff7a1a', { layer: 'glow', seg: 6 }).cyl(.02, .18, .6, x + .08, .25, z, '#ffd23f', { layer: 'glow', seg: 6 }).cyl(.02, .15, .5, x - .16, .25, z + .1, '#ff5722', { layer: 'glow', seg: 5 }); c.halos.push([x, .8, z, '#ff8a2a', 1.6], [x, .9, z, '#ff7a1a', 1.2]); for (let i = 0; i < 5; i++) { const a = i * 1.2 + .4; b.place(x + Math.cos(a) * 1.05, -.12, z + Math.sin(a) * 1.05, -a + Math.PI / 2, .95, q => M.person(q, { sit: 1, arms: 'front', wrap: pick(['#6d4c41', '#7b1f1f', '#455a64', '#9e9d24']), cap: pick(['monkey', 'monkey', '']) })); } }
  stairs(b, x, z, s) { for (let i = 0; i < 9; i++) b.box(2, .3 + i * .5, .55, x, .1, z - i * .55, '#b9b5ab'); b.rod([x - s, 1.2, z + .3], [x - s, 5.6, z - 4.6], .05, '#cfd8dc').rod([x + s, 1.2, z + .3], [x + s, 5.6, z - 4.6], .05, '#cfd8dc').rbox(2.6, .16, 6, .04, x, 6.2, z - 2, '#1f5fa8'); b.box(1.9, .7, .12, x, 5.4, z + .9, '#1f5fa8').cyl(.5, .5, .08, x, 6.7, z + .9, '#d32f2f', { rx: Math.PI / 2 }); b.box(.8, .16, .1, x, 7.12, z + .95, '#fff'); }
  festoon(c, colr) { const b = c.b; if (c.fest) return; c.fest = 1; for (let i = 0; i < 4; i++) { const z = -4.5 - i * 9; b.wire([-8, 6.4, z], [8, 6.4, z], 1.0, .02, '#222', 6); for (let k = 1; k < 14; k++) { const t = k / 14; b.sph(.085, lerp(-8, 8, t), 6.3 - 4 * t * (1 - t), z, colr, { layer: 'glow', seg: 5 }); } c.halos.push([-3, 5.6, z, colr, .35], [3, 5.6, z, colr, .35]); } }
  greenSide(c, s, X, zone) {
    const b = c.b; for (let i = 0; i < 4; i++) this.tree(c, s * (X + .5), -4.5 - i * 9, rnd(1, 1.35)); b.box(.35, 1.5, CH, s * (X - .9), .1, -CH / 2, zone === 'sunrise' ? '#e0cfa8' : '#d98a6c', { layer: zone === 'sunrise' ? 'plaster' : 'brick' }).box(.5, .14, CH, s * (X - .9), 1.6, -CH / 2, '#e2d6bd'); for (let i = 0; i < 30; i++) b.box(.05, .9, .05, s * (X - .9), 1.7, -i * 1.2 - .6, '#2e5d44'); b.box(.05, .05, CH, s * (X - .9), 2.5, -CH / 2, '#2e5d44'); b.box(14, .1, CH, s * (X + 6.5), .05, -CH / 2, zone === 'sector' ? '#7b9a55' : '#8b9270');
    for (let i = 0; i < 2; i++) { const z = -9 - i * 18, uv = facadeUV(6); b.box(8, 13, 11, s * (X + 11), 0, z, '#d6c398'); for (const f of [0, 1]) b.quad('facade', 11, 6.4, s * (X + 6.98), f * 6.4 + .3, z, s < 0 ? Math.PI / 2 : -Math.PI / 2, uv); b.quad('facade', 8, 12.8, s * (X + 11), .3, z + 5.52, 0, facadeUV(6)); }
    const gz = -18; b.box(.5, 3, .5, s * (X - .9), 0, gz - 2, '#e2d6bd').box(.5, 3, .5, s * (X - .9), 0, gz + 2, '#e2d6bd').box(.3, .7, 4.6, s * (X - .9), 3, gz, '#0b6b3a').quad('sign', 3.8, .6, s * (X - 1.07), 3.05, gz, s < 0 ? Math.PI / 2 : -Math.PI / 2, signUV('visor2'));
    this.lamp(c, s * (EDGE + .55), -9, s, 'x'); this.lamp(c, s * (EDGE + .55), -27, s, 'x'); for (let i = 0; i < 4; i++) b.place(s * rnd(5.8, 7), .16, -rnd(CH), rnd(6), 1, q => M.person(q, M.crowdLook(c.z.area))); if (zone === 'sector') this.stall(c, s * 6.6, -30, 'fruit'); if (Math.random() < .5) b.place(s * 6.6, .16, -rnd(4, 30), rnd(6), .95, q => M.cow(q));
  }
  flyover(c, s) {
    const b = c.b; b.box(.35, .95, CH, s * (EDGE + .2), 0, -CH / 2, '#cfccc2', { layer: 'conc' }).box(.5, .16, CH, s * (EDGE + .2), .95, -CH / 2, '#dedbd0', { layer: 'conc' }); for (let i = 0; i < 9; i++) b.box(.38, .3, 1.2, s * (EDGE + .2), .38, -i * 4 - 2, i % 2 ? '#ffc917' : '#222').sph(.07, s * (EDGE - .02), .75, -i * 4 - 4, '#ff5a3c', { layer: 'glow', seg: 5 });
    for (const z of [-9, -27]) this.lamp(c, s * (EDGE + .5), z, s, 'x'); for (let i = 0; i < 3; i++) this.tree(c, s * rnd(8, 12), -6 - i * 12, 1.3, -2.6); if (s > 0) { b.cyl(.12, .14, 5, s * 5.9, 0, -18, '#7d858b').box(.1, 2, 3.6, s * 5.9, 4.6, -18, '#0b6b3a'); }
    const uv = facadeUV(pick([4, 6])); for (const z of [-10, -27]) b.box(8, 10, 9, s * 20, -3, z, '#c9bfa8').quad('facade', 9, 9, s * 15.95, -2.5, z, s < 0 ? Math.PI / 2 : -Math.PI / 2, uv);
  }
  median(c) { // metro viaduct on the median, with the other carriageway beyond
    const b = c.b, x = 6.7, st = c.z.zone === 'station'; b.box(3, .3, CH, x, 0, -CH / 2, '#c2bcae', { layer: 'pave' }).box(10, .02, CH, 13.4, 0, -CH / 2, '#5c5c60', { layer: 'conc' }).box(5, .16, CH, 20.5, 0, -CH / 2, '#d6cdbd', { layer: 'pave' }); for (let i = 0; i < 18; i++) for (const q of [5.12, 8.25]) b.box(.24, .34, 1.96, q, 0, -i * 2 - 1, i % 2 ? '#22252a' : '#f2c21b'); for (let i = 0; i < 6; i++) b.box(.15, .02, 3, 13.4, .012, -i * 6 - 2, '#e8e4d8', { flat: 1 });
    const pc = st ? '#dfe2e2' : '#dbd6ca', W = st ? 17 : 9.4, co = { layer: 'conc' }; b.box(W, 1.5, CH, x + (st ? 1.5 : .2), 9.4, -CH / 2, pc, co).box(W * .55, .9, CH, x, 8.6, -CH / 2, '#c4bfb3', co); for (const q of [-1, 1]) b.box(.3, 1.1, CH, x + (st ? 1.5 : .2) + q * (W / 2 - .15), 10.9, -CH / 2, '#e2ddd2', co);
    if (st) { b.box(.2, 3, CH, x + 1.5 - W / 2, 12, -CH / 2, '#6fa3bd').box(W + 2, .4, CH, x + 1.5, 15, -CH / 2, '#1f5fa8').box(.3, .8, CH, x + 1.45 - W / 2, 11.4, -CH / 2, '#1f5fa8'); }
    [-9, -27].forEach((z, i) => { b.cyl(.95, .95, 7.4, x, .2, z, pc, { seg: 28, ...co }).cyl(2.6, 1, 1.5, x, 7.2, z, pc, { seg: 4, ry: Math.PI / 4, ez: .5, ...co }); const u = numUV(c.i * 2 + i); b.quad('sign', .8, .8, x, 2.4, z + .97, 0, u).quad('sign', .8, .8, x - .97, 2.4, z, -Math.PI / 2, u); b.cyl(1, 1, .7, x, .3, z, i ? '#f2c21b' : '#22252a', { seg: 16 }); if (Math.random() < .5) { const cc = pick(['#e91e63', '#00acc1', '#ff9800', '#43a047']); b.cyl(.97, .97, 1.4, x, 3.6, z, cc, { seg: 16 }); for (let k = 0; k < 5; k++) b.sph(.24, x + Math.cos(1 + k * .5) * .9, 4.3, z + Math.sin(1 + k * .5) * .9, '#fff176', { sz: .5 }); } });
    for (let i = 0; i < 16; i++) b.box(.05, 1, .05, 5.7, .3, -i * 2.25 - 1, '#3e7d4f'); b.box(.05, .06, CH, 5.7, 1.2, -CH / 2, '#3e7d4f').box(.05, .06, CH, 5.7, .7, -CH / 2, '#3e7d4f'); for (let i = 0; i < 6; i++) b.leaves(x + rnd(-.6, .6), .55, -rnd(CH), .5, 9, .6, pick(['#7fa653', '#6a9544']));
  }
  across(c) { // things that span the street
    const b = c.b, z = c.z;
    if (z.first && c.i > 0 || c.i === 0) { const Z = -20; for (const s of [-1, 1]) b.cyl(.2, .24, 7.4, s * 5.5, 0, Z, '#7d858b', { seg: 10 }); b.box(11.4, .22, .22, 0, 7.2, Z, '#7d858b').box(11.4, .22, .22, 0, 5.6, Z, '#7d858b').rbox(8.4, 2.1, .16, .05, 0, 5.4, Z + .16, '#0b6b3a').quad('sign', 8, 2, 0, 5.45, Z + .26, 0, signUV('g_' + z.area)); c.halos.push([-3, 7.7, Z + .5, '#ffffff', .4], [3, 7.7, Z + .5, '#ffffff', .4]); }
    if (z.zone === 'sari') for (let i = 0; i < 5; i++) { const Z = -3.6 - i * 7.2, cc = ['#c2185b', '#ff8f00', '#00897b', '#6a1b9a', '#d50000'][i % 5]; for (let k = 0; k < 8; k++) { const t = (k + .5) / 8; b.box(2.06, .05, 1.7, lerp(-8, 8, t), 7.4 - 4.4 * t * (1 - t), Z, k % 2 ? cc : '#ffd98a', { rz: (t - .5) * .5 }); } }
    if (z.zone === 'wires') for (let i = 0; i < 11; i++) b.wire([-8, rnd(5.2, 8), -rnd(CH)], [8, rnd(5.2, 8), -rnd(CH)], rnd(.5, 1.3), rnd(.02, .045), '#15171a', 6);
    if (z.zone === 'boulevard' && c.i % 2) for (let k = 0; k < 40; k++) { const t = k / 39; b.sph(.13, lerp(-8, 8, t), 7.4 - 5.4 * t * (1 - t), -30, k % 2 ? '#ff9800' : '#ffc107', { seg: 5 }); }
    if (z.zone === 'market') for (let i = 0; i < 26; i++) b.box(.4, .34, .02, -8 + i * .62, 7 - Math.sin(i / 25 * 3.14) * 1.1, -14, ['#ff1744', '#ffd600', '#00c853', '#2979ff'][i % 4], { rz: .78 });
  }
  backdrop() { // skylines far away, one per area
    const g = new THREE.Group(), mk = (draw) => { const b = new Builder(); draw(b); const m = b.build({ solid: new THREE.MeshBasicMaterial({ fog: false, transparent: true }) }); const mm = m.children[0].material; mm.onBeforeCompile = s => { s.uniforms.uBend = { value: new THREE.Vector2() }; }; mm.customProgramCacheKey = () => 'flat'; m.userData.mat = mm; g.add(m); return m; }, W = '#ffffff';
    this.backs = {
      chandni: mk(b => { b.box(150, 17, 4, 0, 0, 0, W); for (let i = 0; i < 38; i++) b.box(2.2, 2.4, 4, -74 + i * 4, 17, 0, W); for (const x of [-11, 11]) { b.cyl(5, 5.6, 28, x, 0, 2, W, { seg: 12 }).cyl(5.4, 5.4, 1, x, 27, 2, W, { seg: 12 }); for (let k = 0; k < 6; k++) b.cyl(.5, .5, 4, x + Math.cos(k * 1.05) * 3.6, 28, 2 + Math.sin(k * 1.05) * 3.6, W); b.sph(4.4, x, 32, 2, W, { half: 1, sy: 1.1 }).cyl(.05, .4, 4, x, 36, 2, W); } b.box(16, 24, 4, 0, 0, 2, W); for (let i = -3; i <= 3; i++) b.sph(1.1, i * 2.2, 25, 2, W).cyl(.3, .3, 1.5, i * 2.2, 23.6, 2, W); b.cyl(.2, .2, 11, 0, 25, 2, W); for (const x of [-52, 46]) b.sph(8, x, 22, -4, W, { sy: 1.25 }).cyl(.1, .8, 6, x, 31, -4, W).cyl(1.3, 1.6, 40, x - 14, 0, -4, W).sph(2, x - 14, 41, -4, W, { sy: 1.3 }).cyl(1.3, 1.6, 40, x + 14, 0, -4, W).sph(2, x + 14, 41, -4, W, { sy: 1.3 }); }),
      metro: mk(b => { for (let i = 0; i < 34; i++) b.box(rnd(5, 11), rnd(14, 44), 4, -110 + i * 6.6 + rnd(-2, 2), 0, rnd(-4, 4), W); b.cyl(.3, .8, 60, -30, 0, 0, W); }),
      fog: mk(b => { b.box(24, 5, 5, 0, 20, 0, W).box(6.6, 22, 5, -8.6, 0, 0, W).box(6.6, 22, 5, 8.6, 0, 0, W).box(19, 4, 5, 0, 25, 0, W).box(13, 3, 5, 0, 29, 0, W).torus(5.4, 1.2, 0, 14.6, 0, W, { arc: Math.PI }); for (let i = 0; i < 26; i++) b.sph(rnd(5, 9), -110 + i * 9, 3, -5, W, { sy: rnd(.8, 1.3) }); }),
    }; return g;
  }
  makeTrain() { const b = new Builder(); for (let i = 0; i < 4; i++) { const z = i * 22.5; b.rbox(3, 3.3, 22, .3, 0, .4, z, '#d5d9dc').box(3.04, .9, 20.5, 0, 2, z, '#22313a').box(3.05, .28, 21.4, 0, 1.4, z, '#1f5fa8'); for (let k = -3; k <= 3; k++) b.box(3.06, 2.2, 1.3, 0, .8, z + k * 3, '#c3c8cc').box(3.07, .8, .9, 0, 2.05, z + k * 3, '#ffe9b0', { layer: 'glow' }); } b.box(2.4, 1.1, .1, 0, 1.9, -11, '#1b252c').box(2.4, 1.1, .1, 0, 1.9, 78.6, '#1b252c'); const m = b.build(this.mats); m.visible = false; return m; }

  light(dist, k) {
    const z = this.zoneAt(dist + 20), id = z.area + z.zone + z.lap; if (this.look !== id) { this.look = id; this.to = preset(z.area, z.zone, z.lap); this.backA = z.area; this.scene.environment = this.env(id, this.to); this.scene.environmentIntensity = 1; }
    const c = this.cur, t = this.to; if (!c.top) { Object.assign(c, preset(z.area, z.zone, z.lap)); k = 1; }
    for (const n of ['top', 'hor', 'sun', 'hs', 'hg', 'tint']) c[n].lerp(t[n], k); for (const n of ['near', 'far', 'sp', 'hp', 'shop', 'sign', 'halo']) c[n] = lerp(c[n], t[n], k); c.dir.lerp(t.dir, k).normalize();
    this.scene.fog.color.copy(c.hor); this.scene.fog.near = c.near; this.scene.fog.far = c.far; this.hemi.color.copy(c.hs); this.hemi.groundColor.copy(c.hg); this.hemi.intensity = c.hp; this.sun.color.copy(c.sun); this.sun.intensity = c.sp; this.sun.position.copy(c.dir).multiplyScalar(48).add(new THREE.Vector3(0, 0, -10)); this.sun.target.position.set(0, 0, -10);
    const u = this.sky.material.uniforms; u.t.value.copy(c.top); u.h.value.copy(c.hor); u.s.value.copy(c.sun).multiplyScalar(c.far < 120 ? .2 : 1); u.d.value.copy(c.dir);
    this.mats.shop.color.setScalar(c.shop); this.mats.sign.emissiveIntensity = c.sign; this.haloMat.color.setScalar(c.halo * .55);
    for (const a in this.backs) { const m = this.backs[a], on = a === this.backA, mt = m.userData.mat; mt.opacity = lerp(mt.opacity, on ? (a === 'fog' ? .13 : .42) : 0, k * .6 + (k === 1 ? .4 : 0)); m.visible = mt.opacity > .01; mt.color.copy(c.hor).multiplyScalar(.55); }
  }
  update(dist, dt, t) {
    TIME.value += dt; if (this.motes) { const p = this.motes.geometry.attributes.position, v = (dist - (this.pd ?? dist)); for (let i = 0; i < p.count; i++) { let z = p.getZ(i) + v; if (z > 6) z -= 40; p.setZ(i, z); p.setX(i, p.getX(i) + Math.sin(t * .7 + i) * dt * .25); } p.needsUpdate = true; } this.pd = dist;
    while (this.chunks.length && (this.chunks[0].i + 1) * CH < dist - 14) this.drop(this.chunks.shift());
    while (this.next * CH < dist + CH * VIEW) this.queue();
    if (this.jobs.length) { this.jobs.shift()(); if (this.jobs.length > 9) this.jobs.shift()(); }
    for (const c of this.chunks) if (c.g) { const z = c.g.position.z = dist - c.i * CH; if (c.cast) { const on = this.q > 0 && z > -30 && z < 52; for (const m of c.cast) m.castShadow = on && (this.q > 1 || m.material !== this.mats.solid); } }
    this.light(dist, 1 - Math.exp(-dt * .9)); this.back.position.set(0, -16, -205);
    BEND.value.x = Math.sin(dist * .0042) * .00042; BEND.value.y = .0005;
    const z = this.zoneAt(dist + 60), tr = this.train; if (z.area === 'metro' && !tr.visible && Math.random() < dt * .25) { tr.visible = true; tr.userData.z = -260; tr.userData.v = 85; this.onTrain && this.onTrain(); }
    if (tr.visible) { tr.userData.z += tr.userData.v * dt; tr.position.set(5, 10.9, tr.userData.z); if (tr.userData.z > 30) tr.visible = false; if (z.area !== 'metro' && this.zoneAt(dist + 160).area !== 'metro') tr.visible = false; }
  }
}
