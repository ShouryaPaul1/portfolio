// What stands on the road. Every pattern keeps one lane passable (or hoppable / duckable).
import * as THREE from 'three';
import { glowTex } from './art.js';
import { Builder, rnd, pick, lerp, clamp } from './kit.js';
import * as M from './models.js';
import { LANE } from './world.js';

// h: full = change lane, low = hop, high = duck, zone = slows you, ride = drive over the top
// push: the nimbu-mirchi shield can shove it. big: shoving it uses up the shield.
// r: movement. Positive comes at you, negative moves with traffic, 0 stands still.
const P = M.PAINTS;
export const T = {
  cow: { h: 'full', w: 1.1, len: 2.7, make: b => M.cow(b, { sit: Math.random() < .35 }), turn: 1, say: 'cow' },
  dog: { h: 'low', w: .9, len: 1.1, make: M.dog, cross: 1, say: 'generic', soft: 1 },
  pothole: { h: 'low', w: 1.7, len: 1.5, make: M.pothole, say: 'pothole', soft: 1 },
  manhole: { h: 'low', w: 1.5, len: 1.4, make: M.manhole, say: 'pothole', soft: 1 },
  breaker: { h: 'low', w: 10, len: .6, make: M.breaker, say: 'pothole', soft: 1, all: 1 },
  malba: { h: 'low', w: 1.9, len: 1.3, make: M.malba, say: 'barricade' },
  divider: { h: 'low', w: 2, len: .8, make: M.divider, say: 'barricade' },
  barricade: { h: 'full', w: 2.05, len: .8, make: M.barricade, say: 'barricade' },
  boards: { h: 'full', w: 2.9, len: 1.1, make: M.metroBoards, say: 'barricade' },
  trench: { h: 'full', w: 2.2, len: 3.6, make: M.trench, say: 'barricade' },
  rough: { h: 'zone', w: 2.6, len: 26, make: b => M.roughPatch(b, 26) },
  water: { h: 'zone', w: 2.6, len: 16, make: b => M.water(b, 16), wet: 1 },
  wires: { h: 'high', w: 10, len: .7, make: b => M.wires(b), say: 'wires', all: 1 },
  shaadi: { h: 'high', w: 10, len: .5, make: b => M.shaadiGate(b), say: 'baraat', all: 1 },
  baraat: { h: 'full', w: 4.3, len: 5.4, make: b => M.baraat(b, 2), say: 'baraat', two: 1, r: -.1 },
  bike: { h: 'full', w: .9, len: 2.1, make: b => M.bike(b), push: 1, r: .55, say: 'bike', horn: 1 },
  momo: { h: 'full', w: .95, len: 2, make: b => M.bike(b, { scooter: 1, box: '#e53935' }), push: 1, r: -.35, say: 'bike', horn: 1 },
  milk: { h: 'full', w: 1.15, len: 2, make: b => M.bike(b, { milk: 1, rider: { wrap: '#6d4c41', cap: 'monkey' } }), push: 1, r: -.3, say: 'bike', horn: 1 },
  cylinder: { h: 'full', w: 1.1, len: 2, make: b => M.bike(b, { scooter: 1, cyl: 1 }), push: 1, r: -.3, say: 'bike', horn: 1 },
  car: { h: 'full', w: 1.75, len: 4, make: b => M.car(b), push: 1, r: [-.35, -.3, 0], say: 'car' },
  suv: { h: 'full', w: 1.8, len: 4.1, make: b => M.car(b, { suv: 1 }), push: 1, r: [-.35, 0], say: 'car' },
  taxi: { h: 'full', w: 1.7, len: 4, make: b => M.car(b, { taxi: 1 }), push: 1, r: [-.3, 0], say: 'car' },
  auto: { h: 'full', w: 1.4, len: 2.7, make: M.auto, push: 1, r: [-.3, -.3, 0], say: 'car' },
  erick: { h: 'full', w: 1.4, len: 2.9, make: b => { M.eRickshaw(b, pick(P)); b.place(0, .45, -.72, 0, .95, q => M.person(q, { sit: 1, top: '#8d6e63', arms: 'front' })); }, push: 1, r: [.45, -.25], say: 'car' },
  bus: { h: 'full', w: 2.35, len: 8.6, make: b => M.bus(b), push: 1, big: 1, r: [-.3, -.3, 0], say: 'bus' },
  truck: { h: 'full', w: 2.3, len: 7, make: b => M.truck(b), push: 1, big: 1, r: [-.25, 0], say: 'bus' },
  tanker: { h: 'full', w: 2.2, len: 6.6, make: M.tanker, push: 1, big: 1, r: -.25, say: 'bus' },
  tractor: { h: 'full', w: 2.1, len: 6.8, make: M.tractor, push: 1, big: 1, r: -.2, say: 'bus' },
  cycle: { h: 'full', w: 1.2, len: 2.6, make: M.cycleRickshaw, push: 1, r: -.2, say: 'cart', horn: 1 },
  thela: { h: 'full', w: 1.5, len: 2.9, make: b => M.thela(b), push: 1, r: [0, -.1], say: 'cart' },
  sacks: { h: 'full', w: 1.5, len: 2.9, make: b => M.thela(b, { sacks: 1 }), push: 1, r: -.1, say: 'cart' },
  trolla: { h: 'ride', w: 2.3, len: M.TROLLA.len, make: M.trolla, say: 'bus' },
};
const POOL = {
  chandni: { cow: 5, dog: 3, manhole: 4, barricade: 4, trench: 2, malba: 3, wires: 5, shaadi: 2, baraat: 3, bike: 7, momo: 5, cylinder: 4, cycle: 8, thela: 7, sacks: 6, erick: 6, auto: 3, rough: 1, trolla: 2 },
  metro: { cow: 3, dog: 2, pothole: 6, breaker: 4, divider: 4, barricade: 4, boards: 5, trench: 4, rough: 4, water: 3, car: 8, suv: 5, taxi: 4, auto: 7, bus: 6, truck: 4, tanker: 3, bike: 6, momo: 4, erick: 5, thela: 2, shaadi: 1, trolla: 4 },
  fog: { cow: 5, dog: 4, pothole: 4, breaker: 4, divider: 4, barricade: 5, car: 7, suv: 4, bus: 5, truck: 5, tractor: 6, tanker: 3, milk: 6, bike: 5, erick: 4, auto: 4, malba: 2, trolla: 3 },
};
const EXTRA = { broken: { rough: 16, water: 9, trench: 7, boards: 6, pothole: 10, malba: 7 }, wires: { wires: 14 }, sari: { sacks: 5, cycle: 6 }, station: { erick: 14, auto: 8 }, colony: { breaker: 7, dog: 5 }, coaching: { bike: 7, momo: 5 }, market: { shaadi: 5, thela: 6 }, flyover: { cow: -5, dog: -4, tractor: 4, bus: 4 } };

export const SEE = 95; // how far ahead moving traffic starts to move
const BLOB = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
export class Spawner {
  constructor(scene, mats, zoneAt) { this.scene = scene; this.mats = mats; this.zoneAt = zoneAt; this.proto = {}; this.blob = new THREE.MeshBasicMaterial({ color: '#000', alphaMap: glowTex(1), transparent: true, opacity: .75, depthWrite: false }); this.ents = []; this.items = []; this.stops = []; this.last = []; this.reset(); }
  reset() { for (const e of [...this.ents, ...this.items]) this.scene.remove(e.m); this.ents = []; this.items = []; for (const s of this.stops) this.dropStop(s); this.stops = []; this.coins = []; this.cur = 95; this.safe = 1; this.busy = [0, 0, 0]; this.nextUpi = 560; this.nextBat = 800; this.nextPow = 280; this.nextLet = 420; this.row = 0; this.last = []; }
  mesh(k, make) { const l = this.proto[k] || (this.proto[k] = []); let g; if (l.length < (k === 'car' ? 5 : k in T && T[k].len < 5 ? 3 : 2)) { const b = new Builder(); make(b); g = b.build(this.mats, true); const t = T[k]; if (t && t.h === 'full' && !t.two) { const m = new THREE.Mesh(BLOB, this.blob); m.scale.set(t.w * 1.5, 1, t.len * 1.22); m.position.y = .035; m.renderOrder = 1; g.add(m); } l.push(g); } else g = pick(l); const c = g.clone(); c.children.forEach((m, i) => { m.castShadow = g.children[i].castShadow; }); return c; }
  add(k, lane, s, o = {}) {
    const t = T[k], e = { k, t, lane, meet: s, len: t.len, w: t.w, r: 0, x: t.all ? 0 : t.two ? (lane + .5 - 1) * LANE : (lane - 1) * LANE, y: 0, off: 0 };
    let r = Array.isArray(t.r) ? pick(t.r) : t.r || 0; if (r < 0 && this.busy[lane] > s + r * SEE - 5) r = 0; if (r > 0 && k === 'erick' && o.calm) r = -.25; if (o.still) r = 0; e.r = r;
    const m = this.mesh(k, t.make); if (r > 0) m.rotation.y = Math.PI; if (t.turn) m.rotation.y = rnd(6); if (t.cross) { e.cross = pick([-1, 1]); m.rotation.y = e.cross < 0 ? Math.PI / 2 : -Math.PI / 2; } e.m = m; this.scene.add(m); this.ents.push(e);
    const end = r > 0 ? s + r * SEE + 5 : r < 0 ? s + t.len / (1 + r) : s + t.len; for (const l of t.all ? [0, 1, 2] : t.two ? [lane, lane + 1] : [lane]) this.busy[l] = Math.max(this.busy[l], end); return s + (r < 0 ? t.len / (1 + r) : t.len);
  }
  choose(area, zone, f) { const p = { ...POOL[area] }, x = EXTRA[zone] || {}; for (const k in x) p[k] = (p[k] || 0) + x[k]; let sum = 0; const l = Object.entries(p).filter(([k, w]) => w > 0 && f(T[k], k)).map(([k, w]) => { if (this.last.includes(k)) w *= .25; sum += w; return [k, w]; }); if (!l.length) return 'barricade'; let q = rnd(sum); for (const [k, w] of l) if ((q -= w) <= 0) { this.last.push(k); if (this.last.length > 4) this.last.shift(); return k; } return l[0][0]; }
  item(k, lane, s, y = .5) { const mk = { chai: M.chai, battery: M.battery, nimbu: M.nimbu, magnet: M.magnet, upi: M.upi }[k] || (b => M.letter(b, +k[1])); const m = this.mesh('i_' + k, mk); this.scene.add(m); this.items.push({ k, lane, s, x: (lane - 1) * LANE, y, m }); }
  line(lane, a, n, step = 2.6, y = () => .75) { for (let i = 0; i < n; i++) this.coins.push({ x: (lane - 1) * LANE, s: a + i * step, y: y(i / (n - 1 || 1)) }); }
  fill(dist, speed, G) { while (this.cur < dist + 225) this.make(speed, G); }
  make(speed, G) {
    const s = this.cur, z = this.zoneAt(s), d = clamp((s - 250) / 5200, 0, 1), gap = speed * lerp(1.62, .98, d) + 2; this.row++;
    let safe = clamp(this.safe + pick([-1, 0, 1, pick([-1, 1])]), 0, 2); if (this.busy[safe] > s) { const f = [0, 1, 2].filter(l => this.busy[l] <= s && Math.abs(l - this.safe) < 2); if (f.length) safe = pick(f); else { this.cur += 8; return; } }
    const oth = [0, 1, 2].filter(l => l !== safe), roll = Math.random(); let end = s; const free = l => this.busy[l] <= s;
    const full = (t, k) => t.h === 'full' && !t.two;
    if (this.row < 4) { end = this.add(this.choose(z.area, z.zone, (t, k) => full(t) && !t.big), pick(oth), s, { calm: 1 }); this.line(safe, s - 6, 8); }
    else if (roll < .13 && [0, 1, 2].every(free)) { const k = this.choose(z.area, z.zone, t => t.all); if (T[k].all) { end = this.add(k, 1, s); if (T[k].h === 'low') this.arc(safe, s, speed); else this.line(safe, s - 6, 9, 1.6, () => .4); } }
    else if (roll < .2 && oth.length && s > 420) { const k = this.choose(z.area, z.zone, t => t.two), a = safe === 0 ? 1 : 0; if (T[k].two && safe !== 1 && free(a) && free(a + 1)) end = this.add(k, a, s); this.line(safe, s - 4, 8); }
    else if (roll < .29 && free(safe) && s > 350) { end = this.add('trolla', safe, s); const q = M.TROLLA; this.line(safe, s - 3, 3); this.line(safe, s + 1, 9, 1.55, i => .75 + q.h * clamp((i * 12.4 + 1) / q.ramp, 0, 1)); const o = pick(oth); if (free(o)) this.add(this.choose(z.area, z.zone, (t, k) => full(t) && t.len < 5), o, s + 3); }
    else if (roll < .42) { const k = this.choose(z.area, z.zone, t => t.h === 'low' && !t.all); end = this.add(k, safe, s); this.arc(safe, s, speed); for (const l of oth) if (free(l) && Math.random() < lerp(.5, .95, d)) end = Math.max(end, this.add(this.choose(z.area, z.zone, full), l, s + rnd(1))); }
    else if (roll < .53) { const k = this.choose(z.area, z.zone, t => t.h === 'zone'); if (T[k].h === 'zone') { const l = pick(oth); if (free(l)) end = this.add(k, l, s); const m = oth.find(q => q !== l); if (free(m)) this.add(this.choose(z.area, z.zone, full), m, s + 2); this.line(safe, s, 8); } }
    else { let n = Math.random() < lerp(.45, .88, d) ? 2 : 1; for (const l of oth.sort(() => Math.random() - .5)) if (n-- > 0 && free(l)) end = Math.max(end, this.add(this.choose(z.area, z.zone, full), l, s + rnd(1.5))); this.line(safe, s - 5, 7 + (Math.random() * 4 | 0)); }
    // pickups sit in the safe lane, between rows
    const p = end + gap * .45; const put = k => this.item(k, safe, p); let put1 = false;
    if (s > this.nextBat || (G.bat < 38 && s > this.nextBat - 620)) { put('battery'); this.nextBat = s + rnd(820, 1050); put1 = 1; } else if (s > this.nextUpi) { put('upi'); this.nextUpi = s + rnd(700, 950); put1 = 1; } else if (s > this.nextPow) { put(pick(['nimbu', 'nimbu', 'chai', 'chai', 'magnet'])); this.nextPow = s + rnd(360, 520); put1 = 1; } else if (s > this.nextLet) { put('L' + G.nextLetter()); this.nextLet = s + rnd(800, 1250); }
    this.safe = safe; this.cur = end + gap; if (this.row % 9 === 0) this.cur += speed * .9; // a breather
  }
  // a clear bit of kerb for a stop: nothing in that lane just before or after it
  spot(lane, from, to, v) {
    for (let s = from; s <= to; s += 3) { const a = s - v * .45 - 4, b = s + 7; if (!this.ents.some(e => !e.gone && !e.done && (e.t.all || e.lane === lane || (e.t.two && e.lane + 1 === lane)) && e.meet < b && e.meet + e.len / (1 + Math.min(0, e.r)) > a) && !this.stops.some(q => !q.done && Math.abs(q.s - s) < v * .8)) return s; }
    return 0;
  }
  arc(l, s, v) { const L = v * .62; for (let i = 0; i < 7; i++) { const t = i / 6; this.coins.push({ x: (l - 1) * LANE, s: s + .5 - L / 2 + L * t, y: .75 + 4 * 1.45 * t * (1 - t) }); } }
  dropStop(s) { for (const m of [s.gate, s.man]) m && this.scene.remove(m); s.gate = s.man = null; }
}
export { M };
