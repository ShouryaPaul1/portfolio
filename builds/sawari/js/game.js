// Sawari! The run: driving, passengers, haggling, police, rewards and the screens.
import * as THREE from 'three';
import { Builder, rnd, pick, lerp, clamp, BEND } from './kit.js';
import { World, LANE } from './world.js';
import { Spawner, T, M, SEE } from './spawn.js';
import { loadModels } from './glb.js';
import { loadSurfaces, glowTex } from './art.js';
import { Post } from './post.js';
import { L, PASSENGERS, PLACES, AREAS, ORDER } from './data.js';
import * as A from './audio.js';
const S = A.S, $ = id => document.getElementById(id), say = (a, o = {}) => a.replace(/\{(\w+)\}/g, (_, k) => o[k]), rs = n => '₹' + Math.round(n).toLocaleString('en-IN');

// ---- saved progress (this browser only) --------------------------------------------------
const KEY = 'sawari-v1', D0 = { bank: 0, best: 0, runs: 0, rides: 0, stamps: 2, own: ['lal'], paint: 'lal', letters: [], day: '', tasks: [], pending: null, regular: {}, music: .55, sfx: .8, mute: false, seen: false, q: null };
let save = { ...D0 }; try { save = { ...D0, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { }
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { } };
Object.assign(A.vol, { music: save.music, sfx: save.sfx, mute: save.mute });
const TASKS = [['drops', 4, 'Sawari pahunchao', 60], ['near', 12, 'Baal baal bacho', 50], ['haggle', 3, 'Mol tol jeeto', 70], ['coins', 150, 'Sikke uthao', 50], ['shove', 5, 'Nimbu se dhakka do', 60], ['hop', 25, 'Gaddhe kudao', 40], ['bank', 3, 'QR pe paisa jama karo', 60], ['dist', 5000, 'Metre chalao', 60], ['full', 2, 'Full Volume mode lagao', 70]];
function today() { const d = new Date(), k = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; if (save.day === k) return; const keep = save.tasks.filter(t => !t.done && t.n > 0).slice(0, 2), ids = keep.map(t => t.id); let i = d.getDate() * 7 + d.getMonth(); while (keep.length < 3) { const [id, goal, text, pay] = TASKS[i++ % TASKS.length]; if (!ids.includes(id)) { ids.push(id); keep.push({ id, goal, text, pay, n: 0 }); } } save.tasks = keep; save.day = k; store(); }
today();
function task(id, n = 1) { for (const t of save.tasks) if (t.id === id && !t.done) { t.n = Math.min(t.goal, t.n + n); if (t.n >= t.goal) { t.done = 1; save.bank += t.pay; toast(`Kaam poora: ${t.text}`, '+' + rs(t.pay)); S.power(); } } }
const RANKS = [[0, 'Naya Driver'], [8, 'Gali Ka Gyaani'], [25, 'Stand Ka Ustaad'], [60, 'Chowk Ka Hero'], [120, 'Dilli Ka Raja']];
const rank = () => { let i = RANKS.length; while (RANKS[--i][0] > save.rides); return { name: RANKS[i][1], next: RANKS[i + 1], from: RANKS[i][0] }; };

// ---- scene -----------------------------------------------------------------------------------
let R, scene, cam, W, SP, me, body, riders, cop, coinMesh, aura, bits, post, lampLight, beam, Q = 2;
const G = window.G = { mode: 'load', dist: 0, v: 0, t: 0 };
const mk = (f, mats, sh = true) => { const b = new Builder(); f(b); return b.build(mats, sh); };
async function boot() {
  const bar = p => $('bar').style.width = p + '%'; bar(8);
  try { R = new THREE.WebGLRenderer({ canvas: $('c'), antialias: save.q === 0, powerPreference: 'high-performance' }); Q = save.q ?? guess(R); } catch { $('loadmsg').textContent = 'This game needs 3D graphics (WebGL), which this browser has turned off.'; return; }
  R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.02; R.shadowMap.enabled = Q > 0; R.shadowMap.type = THREE.PCFSoftShadowMap; scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(60, 1, .1, 520);
  const fonts = Promise.all([['800 40px "Baloo 2"', 'चाँदनी ABC'], ['600 40px "Baloo 2"', 'चाँदनी ABC'], ['700 40px Khand', 'चाँदनी ABC'], ['400 40px Modak', 'DILI']].map(([f, t]) => document.fonts.load(f, t))).catch(() => { });
  const [tx] = await Promise.all([loadSurfaces(), Promise.race([fonts, new Promise(r => setTimeout(r, 4000))]), loadModels(['car_hatchback', 'car_sedan', 'car_suv', 'car_taxi', 'scooter'])]); bar(45); await tick();
  Builder.detail = [.6, .8, 1, 1.15][Q]; W = new World(scene, Q, tx, R); W.vmats.glow = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, color: new THREE.Color(1.7, 1.7, 1.7) }); W.onTrain = () => G.mode === 'play' && S.train(); bar(75); await tick();
  SP = new Spawner(scene, W.vmats, s => W.zoneAt(s));
  me = new THREE.Group(); body = new THREE.Group(); riders = new THREE.Group(); me.add(body); scene.add(me); paint();
  cop = mk(b => M.policeBike(b), W.vmats); cop.visible = false; scene.add(cop);
  const cg = new THREE.CylinderGeometry(.36, .36, .09, 18); cg.rotateX(Math.PI / 2); coinMesh = new THREE.InstancedMesh(cg, new THREE.MeshStandardMaterial({ color: '#ffb81c', emissive: '#b86a00', emissiveIntensity: .85, roughness: .25, metalness: .7, envMapIntensity: 1.6 }), 150); coinMesh.frustumCulled = false; scene.add(coinMesh);
  aura = new THREE.Group(); const am = new THREE.MeshBasicMaterial({ color: '#d8ff3e', transparent: true, opacity: .16, depthWrite: false, blending: THREE.AdditiveBlending }); const sp = new THREE.Mesh(new THREE.SphereGeometry(1.75, 20, 14), am); sp.position.y = 1.05; aura.add(sp); for (let i = 0; i < 4; i++) { const n = mk(M.nimbu, W.vmats, false); n.scale.setScalar(.75); aura.add(n); } aura.visible = false; me.add(aura);
  bits = new THREE.InstancedMesh(new THREE.BoxGeometry(.14, .14, .14), new THREE.MeshLambertMaterial({ color: '#fff' }), 90); bits.frustumCulled = false; bits.userData.p = Array.from({ length: 90 }, () => ({ life: 0 })); bits.setColorAt(0, new THREE.Color('#fff')); scene.add(bits);
  if (Q > 1) { lampLight = new THREE.SpotLight('#fff0cc', 0, 46, .42, .7, 1.3); lampLight.position.set(0, 1.05, -1.4); lampLight.target.position.set(0, -.6, -16); me.add(lampLight, lampLight.target); }
  { const g = new THREE.ConeGeometry(2.6, 13, 20, 1, true); g.translate(0, -6.5, 0); g.rotateX(Math.PI / 2 - .05); beam = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 } }, vertexShader: 'varying float a; void main(){ a = clamp(1. + position.z / 13., 0., 1.); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }', fragmentShader: 'varying float a; uniform float k; void main(){ gl_FragColor = vec4(vec3(1.,.93,.76) * k * a * a, 1.); }' })); beam.position.set(0, .9, -1.4); me.add(beam); }
  post = new Post(R, scene, cam, Q); addEventListener('resize', size); size(); bar(100); W.update(0, .01, 0); R.compile(scene, cam); $('load').classList.add('gone'); menu(); last = performance.now(); requestAnimationFrame(frame);
}
// pick a starting picture quality from the graphics chip; it adapts later if frames drop
function guess(r) { let n = ''; try { const g = r.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); n = e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : ''; } catch { } const touch = matchMedia('(pointer:coarse)').matches; if (touch) return /Apple|Adreno \(TM\) [78]|Mali-G7|Xclipse/.test(n) ? 1 : 0; return /RTX|RX [67]\d{3}|RX 9|Apple M|Arc/.test(n) ? 3 : /Intel|UHD|Iris/.test(n) ? 1 : 2; }
const tick = () => new Promise(r => setTimeout(r, 16));
function paint(id = save.paint) { const p = M.PAINTS.find(q => q.id === id) || M.PAINTS[0]; body.clear(); const m = mk(b => { M.eRickshaw(b, p, true); b.place(0, .45, -.74, 0, .96, q => M.person(q, { sit: 1, top: '#5c8fb8', low: '#6d5a48', arms: 'front', mooch: 1, skin: '#a8704a', cap: 'pagdi', capc: '#e53935' })); }, W.vmats); body.add(m, riders); G.hornTune = M.PAINTS.indexOf(p); }
function size() { const w = innerWidth, h = innerHeight; R.setPixelRatio(Math.min(devicePixelRatio, [1, 1.25, 1.5, 2][Q])); R.setSize(w, h, false); cam.aspect = w / h; G.tall = w / h < .8; cam.updateProjectionMatrix(); post && post.size(); }
const load = () => G.pax.reduce((a, p) => a + p.n, 0); // seats in use
function seat() { // show the passengers on their seats
  riders.clear(); G.pax.flatMap(p => p.n > 1 ? [p, { ...p, id: p.id === 'school_kid' ? 'college_student' : p.id, two: 1 }] : [p]).slice(0, 6).forEach((p, i) => { const [x, z, r] = M.SEATS[i]; const m = mk(b => M.person(b, { sit: 1, ...M.LOOKS[p.id], ...(p.two ? { top: pick(M.CLOTH) } : {}), thaila: 0, bag: 0, skin: p.skin, arms: i === 5 ? 'wave' : 'down' }), W.vmats); m.position.set(x, .47, z); m.rotation.y = r; m.userData.y = .47; riders.add(m); });
}

// ---- run state ------------------------------------------------------------------------------------
function start(bot) { G.bot = bot === true;
  A.unlock(); today(); const first = Math.floor(Math.random() * 3); SP.reset(); W.reset(save.runs === 0 ? 0 : first);
  Object.assign(G, { mode: 'play', dist: 0, v: 20, askT: 3.2, dropT: 0, t: 0, lane: 1, x: 0, fromLane: 1, y: 0, vy: 0, duck: 0, air: false, buf: null, tilt: 0, squash: 0, lead: 62, cash: 0, coins: 0, pax: [], offer: null, bat: 100, shield: 0, chai: 0, magnet: 0, disco: 0, meter: 0, mult: 1, multT: 0, near: 0, drops: 0, banked: 0, stumbleT: -9, hornT: -9, chaseT: 0, chatT: 5, best: '', bestV: 0, shake: 0, area: '', flag: false, streak: 0, streakT: 0, over: 0, dead: null, ghost: false, floor: 0, zone: '', wave: 0, nextWave: 24, waves: 0 });
  seat(); cop.visible = true; body.rotation.set(0, 0, 0); me.rotation.set(0, 0, 0); hide(); $('hud').hidden = false; $('offer').className = ''; $('tut').hidden = save.seen; A.duck(1); chips(); S.whistle(); bubble('Traffic Police', pick(L.chase), 'cop'); setTimeout(() => G.mode === 'play' && G.t < 4 && bubble('Aap', pick(L.hawker), 'me'), 1900);
}
G.nextLetter = () => { const w = 'DILLI'; const m = [0, 1, 2, 3, 4].filter(i => !save.letters.includes(i)); return m.length ? pick(m) : Math.floor(rnd(5)); };
const laneX = l => (l - 1) * LANE, sideName = l => l ? 'right' : 'left';
const sides = () => Math.random() < .5 ? [0, 2] : [2, 0];
// someone suddenly waves from the left or right kerb, a few seconds ahead
function hail() {
  if (load() >= 6 || G.offer || SP.stops.some(q => q.o && !q.done)) return false; const v = G.v; let s = 0, lane = 0;
  for (const l of sides()) if (s = SP.spot(l, G.dist + v * 3.7, G.dist + v * 4.7, v)) { lane = l; break; } if (!s) return false;
  const z = W.zoneAt(s); let p, d, back;
  if (save.pending) { p = PASSENGERS.find(q => q.id === save.pending.id); d = 520; back = save.pending; save.pending = null; } else p = pick(PASSENGERS.filter(q => !G.pax.some(r => r.id === q.id)));
  d = d || rnd(600, 1250); const n = !back && load() < 5 && Math.random() < .38 ? 2 : 1, place = pick(PLACES[W.zoneAt(s + d).area]), fair = 20 + Math.round((d - 580) / 135) * 10, fare = Math.max(10, Math.round(fair * (.62 + p.gen * .11) / 10) * 10) * n + (back ? 10 : 0);
  const o = { p, s, d, n, lane, place, fare, back, skin: pick(['#8d5a3a', '#a8704a', '#c08a5e']) }, st = { s, o, lane, done: false, born: G.t }; o.st = st;
  st.man = mk(b => M.person(b, { ...M.LOOKS[p.id], skin: o.skin, arms: 'wave', ...(z.area === 'fog' && p.id !== 'school_kid' ? { wrap: '#8d6e63' } : {}) }), W.vmats); if (n > 1) { const m2 = mk(b => M.person(b, { ...M.LOOKS[p.id], top: pick(M.CLOTH), thaila: 0 }), W.vmats); m2.position.set(-.55, 0, .45); st.man.add(m2); }
  st.man.rotation.y = lane ? -2.2 : 2.2; st.mx = z.zone === 'flyover' ? 4.6 : 5.75; scene.add(st.man); SP.stops.push(st); showOffer(o); return true;
}
// a rider's stop: at the end of the trip, or whenever they suddenly shout for it
function callStop(p, sudden) {
  const v = G.v; for (const l of sides()) { const s = SP.spot(l, G.dist + v * (sudden ? 2.3 : 2.9), G.dist + v * (sudden ? 3.4 : 4.2), v); if (!s) continue;
    p.s = s; p.lane = l; p.called = true; const st = { s, pax: p, lane: l, drop: true, done: false }; st.gate = SP.mesh('gdrop', b => M.stopGate(b, true)); scene.add(st.gate); SP.stops.push(st);
    if (sudden) { bubble(p.name, say(pick(L.stop), { side: sideName(l) }), 'pax'); toast('Yahin rok do!', sideName(l) + ' mein utaaro'); } edge(l, 'drop'); S.bell(); return true; }
  return false;
}
let edT; function edge(l, k) { const e = $('edge'); e.className = ''; void e.offsetWidth; e.className = (l ? 'R ' : 'L ') + k; clearTimeout(edT); edT = setTimeout(() => e.className = '', 2000); }

// ---- offers and haggling ----------------------------------------------------------------------------
const ASK = 2; // seconds an offer stays on screen
function showOffer(o) { G.offer = o; o.state = 'ask'; o.left = ASK; const seen = save.regular[o.p.id] || 0; $('oname').textContent = o.p.name + (o.n > 1 ? ' + 1 (do seat)' : seen >= 3 ? ' (purane grahak)' : ''); $('oline').textContent = o.back ? 'Pichli baar adhoora chhoda tha! Aaj pahuncha dena.' : say(pick(L.offer), { place: o.place, fare: rs(o.fare) }); $('oplace').textContent = o.place; $('ofare').textContent = rs(o.fare); $('oside').textContent = sideName(o.lane) + ' side'; $('odist').textContent = Math.round(o.d) + ' m'; $('offer').className = 'on ask ' + (o.lane ? 'R' : 'L'); edge(o.lane, 'pick'); S.bell(); }
function closeOffer() { $('offer').className = ''; G.offer = null; }
function accept(fare, line) { const o = G.offer; if (!o) return; o.fare = fare ?? o.fare; o.state = 'yes'; o.st.gate = SP.mesh('gpick', b => M.stopGate(b, false)); scene.add(o.st.gate); closeOffer(); bubble(o.p.name, line || pick(['Chalo chalo!', 'Badhiya, yahin rok do!', 'Aa rahi hoon, ek second!'].slice(0, 2)), 'pax'); S.cash(); }
function deny() { const o = G.offer; if (!o) return; o.state = 'no'; o.st.done = true; closeOffer(); bubble('Aap', pick(L.refuse), 'me'); S.no(); }
function haggle() { const o = G.offer; if (!o) return; if (o.state === 'ask') { o.state = 'hag'; o.ask = Math.round(o.fare * 1.6 / 10) * 10; o.mid = Math.max(o.fare + 10, Math.round(o.fare * 1.25 / 10) * 10); if (o.ask <= o.mid) o.ask = o.mid + 10; const g = .07 + o.p.gen * .012, y = g + .1 + o.p.patience * .035; o.g = g; o.yl = y; $('zg').style.cssText = `left:${50 - g * 100}%;width:${g * 200}%`; $('zy').style.cssText = `left:${50 - y * 100}%;width:${y * 200}%`; $('hline').textContent = say(pick(L.counter), { counter: rs(o.ask) }); $('hwin').textContent = rs(o.ask); $('hmid').textContent = rs(o.mid); o.ht = 0; o.left = clamp((o.s - G.dist) / G.v - 1.15, .7, ASK); o.max = o.left; $('offer').className = 'on hag ' + (o.lane ? 'R' : 'L'); S.haggle(); } else if (o.state === 'hag') lock(); }
function lock() { const o = G.offer, d = Math.abs(o.pos - .5); if (d < o.g) { task('haggle'); G.moment(o.ask, 'Mol tol ka badshah: ' + rs(o.ask)); accept(o.ask, say(pick(L.deal), { counter: rs(o.ask) })); } else if (d < o.yl) accept(o.mid, say(pick(L.half), { counter: rs(o.mid) })); else { o.state = 'no'; o.st.done = true; closeOffer(); bubble(o.p.name, pick(L.walk), 'pax'); S.no(); } }
function board(st) { const o = st.o, p = { id: o.p.id, name: o.p.name, gen: o.p.gen, lines: o.p.lines, fare: o.fare, place: o.place, s: st.s + o.d, d: o.d, stars: 5, skin: o.skin, n: o.n, sudden: Math.random() < .5 ? rnd(.25, .7) : 0 }; G.pax.push(p); st.done = st.in = true; pop('Baith gaye!', 'good'); G.lead = Math.max(Math.min(G.lead, 8), G.lead - 7); if (G.wave <= 0 && G.t > 14 && Math.random() < .3) G.nextWave = Math.min(G.nextWave, G.t + 1.5); seat(); chips(); S.bell(); save.regular[p.id] = (save.regular[p.id] || 0) + 1; setTimeout(() => G.mode === 'play' && bubble(p.name, pick(p.lines), 'pax'), 1300); if (load() > 4) { toast('Overload!', 'Zyada kiraya, zyada police'); bubble('Aap', L.overload[1], 'me'); } }
function unboard(st) { const p = st.pax; st.done = true; if (!G.pax.includes(p)) return; const over = load() > 4 ? 1.5 : 1; G.pax.splice(G.pax.indexOf(p), 1); const tip = p.stars >= 5 ? p.gen * 4 : p.stars === 4 ? p.gen * 2 : 0, pay = Math.round((p.fare * over + tip) * (G.disco > 0 ? 2 : 1)); G.cash += pay; G.drops++; save.rides++; save.stamps++; task('drops'); G.lead = Math.max(Math.min(G.lead, 8), G.lead - 5); seat(); chips(); pop('+' + rs(pay), 'good'); bubble(p.name, pick(L.happy), 'pax'); S.cash(); G.moment(pay * 1.2, `${p.name} ko ${p.place} pahunchaya: ${rs(pay)}`); burst('#ffd21f', 14); if (save.stamps >= 10) { save.stamps -= 10; save.bank += 200; toast('Permit card poora!', '+₹200 galle mein'); S.power(); } }
G.moment = (v, t) => { if (v > G.bestV) { G.bestV = v; G.best = t; } };

// ---- driving ------------------------------------------------------------------------------------------
function go(a, human) {
  if (human && G.bot) { G.bot = false; toast('Ab aap chalao!', ''); }
  if (G.mode !== 'play' || G.over) return;
  if (a === 'left' || a === 'right') { const n = clamp(G.lane + (a === 'left' ? -1 : 1), 0, 2); if (n !== G.lane) { G.fromLane = G.lane; G.lane = n; G.laneT = G.t; S.move(); } else { G.shake = .12; } }
  else if (a === 'up') { if (!G.air) { G.vy = 9.3; G.air = true; G.duck = 0; S.hop(); } else G.buf = { a, t: G.t }; }
  else if (a === 'down') { if (G.air) { G.vy = -17; G.buf = { a, t: G.t }; } else { G.duck = .68; S.duck(); } }
  else if (a === 'horn') horn(); if (!$('tut').hidden && G.dist > 30) { $('tut').hidden = true; save.seen = true; }
}
function horn() { if (G.t - G.hornT < 3) return; G.hornT = G.t; S.horn(G.hornTune); $('horn').classList.add('cool'); setTimeout(() => $('horn').classList.remove('cool'), 3000); let moved = 0; for (const e of SP.ents) { const d = pos(e) - G.dist; if (d > 2 && d < 80 && !e.gone) { if (e.k === 'cow' && Math.abs(e.x - G.x) < 1.5) { S.moo(); bubble('Gaay', '...', 'me'); } if (e.t.horn && e.lane !== 1 && !e.off) { e.off = (e.lane === 0 ? -1 : 1) * 3.1; moved++; } if (e.k === 'dog') { e.off = e.cross * 9 || 9; S.bark(); } } } if (moved) toast('Side mil gayi!', ''); }
const pos = e => e.meet + e.r * clamp(e.meet - G.dist, -60, SEE);
function stumble(e, line) { if (G.t - G.stumbleT < .7) return; G.stumbleT = G.t; G.lead -= 34; G.shake = .45; G.mult = 1; G.meter = Math.max(0, G.meter - 2); for (const p of G.pax) p.stars--; S.bump(); if (e) bubble(e.t.soft ? 'Raahgeer' : 'Doosra driver', line || pick(L.crash[e.t.say] || L.crash.generic), 'me'); burst('#c9b79a', 10); G.v *= .72; chips(); }
function shove(e) { e.gone = { vx: (e.x >= G.x ? 1 : -1) * rnd(9, 13), vy: rnd(6, 9), rz: rnd(-6, 6) }; S.shove(); G.cash += 5; pop('+₹5', 'good'); task('shove'); burst('#d8ff3e', 12); if (e.t.big) { G.shield = 0; toast('Nimbu khatam!', 'Badi gaadi thi'); } }
function crash(e) { if (e.t.h !== 'zone' && G.shield > 0 && e.t.push) return shove(e); if (G.ghost) return; G.over = .001; G.dead = e; S.crash(); G.shake = 1; G.v = 0; burst('#ff7a3c', 26); bubble(e.t.say === 'cow' ? 'Raahgeer' : 'Public', pick(L.crash[e.t.say] || L.crash.generic), 'me'); A.duck(.35); closeOffer(); }
function caught() { G.over = .001; G.dead = 'cop'; G.v = 0; S.whistle(); S.siren(); bubble('Traffic Police', pick(L.caught), 'cop'); A.duck(.35); closeOffer(); }

function collide(dt) {
  G.floor = 0; let rough = 0; const px = G.x, front = G.dist + 1.25, back = G.dist - 1.25;
  for (const e of SP.ents) {
    if (e.gone || e.done) continue; const s = pos(e), en = s + e.len; if (back > en) { e.done = 1; if (e.threat && !e.hit && !G.over) nearMiss(e); continue; }
    const lat = Math.abs(px - e.x - (e.dx || 0)), over = lat < (1.36 * .74 + e.w * .84) / 2; if (!e.threat && over && s > front && (s - front) / Math.max(6, G.v * (1 + e.r)) < .42 && e.t.h !== 'zone' && e.t.h !== 'ride') e.threat = 1;
    if (front < s || !over) continue; const h = e.t.h;
    if (h === 'zone') { rough = Math.max(rough, G.air ? 0 : e.t.wet ? 2 : 1); continue; }
    if (h === 'ride') { const q = M.TROLLA, a = G.dist + .2 - s, top = a > q.len - .1 || back > en - .4 ? 0 : clamp(a / q.ramp, 0, 1) * q.h; if (G.y >= top - (a < q.ramp + .6 ? 1.15 : .62)) G.floor = Math.max(G.floor, top); else if (!e.hit) { e.hit = 1; side(e); } continue; }
    if (e.hit) continue; if (h === 'low' && G.y > (e.t.len > 1.2 ? .32 : .26)) { e.threat = 1; continue; } if (h === 'high' && G.duck > 0) { e.threat = 1; continue; } if (h !== 'high' && G.y > 1.9 && e.w < 1.3) continue;
    e.hit = 1; if (h === 'high') { if (G.shield > 0) { G.shield = 0; toast('Nimbu ne bacha liya!', ''); S.zap(); } else { S.zap(); crash(e); } } else if (e.t.soft) stumble(e); else if (front - s > 1.3 + G.v * dt * 1.5 && G.t - (G.laneT || -9) < .35 && !(e.t.push && G.shield > 0)) side(e); else crash(e); if (G.over) return;
  }
  G.rough = rough; if (rough && !G.over) { G.lead -= dt * (rough === 1 ? 7 : 4); G.shake = Math.max(G.shake, rough === 1 ? .2 : .06); if (Math.random() < dt * 22) burst(rough === 1 ? '#b99b70' : '#a9c6cc', 2); }
}
function side(e) { G.lane = G.fromLane; e.hit = 0; e.side = 1; stumble(e); }
function nearMiss(e) { G.near++; task(e.t.h === 'low' ? 'hop' : 'near'); G.mult = Math.min(5, G.mult + 1); G.multT = 5; G.lead = Math.min(100, G.lead + 3); const v = 2 * G.mult; G.cash += v; S.near(); pop(`${e.t.h === 'low' ? 'Kya kudaya!' : e.t.h === 'high' ? 'Jhuk gaya!' : 'Bach gaya!'} ×${G.mult}`, 'near'); if (e.t.h === 'full' && Math.random() < .35) bubble('Doosra driver', pick(L.near), 'me'); if (G.disco <= 0 && ++G.meter >= 8) { G.meter = 0; G.disco = 9; task('full'); toast('FULL VOLUME!', 'Sab kuch ×2'); bubble('Sawari', L.disco[0], 'pax'); S.power(); G.moment(80, 'Full Volume mode chalu kiya'); } }
function take(i) {
  const k = i.k; if (k === 'chai') { G.chai = 6; G.lead = Math.min(100, G.lead + 24); toast('Adrak wali chai!', 'Tez raftaar'); S.power(); } else if (k === 'battery') { G.bat = Math.min(100, G.bat + 55); toast('Battery charge!', '+55%'); S.power(); } else if (k === 'nimbu') { G.shield = 11; toast('Nimbu mirchi ON', 'Gaadiyon ko dhakka do'); S.power(); } else if (k === 'magnet') { G.magnet = 9; toast('Chumbak!', 'Sikke khinche aayenge'); S.power(); }
  else if (k === 'upi') { if (G.cash > 0) { const c = Math.round(G.cash); save.bank += c; G.banked += c; G.cash = 0; toast(rs(c) + ' prapt hue', pick(L.bank)); } else toast('QR scan hua', 'Par paisa toh kamao!'); task('bank'); S.upi(); store(); }
  else { const n = +k[1]; if (!save.letters.includes(n)) save.letters.push(n); S.letter(); letters(); if (save.letters.length === 5) { save.letters = []; G.cash += 100; G.shield = 14; toast('D-I-L-L-I poora!', '+₹100 aur nimbu mirchi'); S.power(); G.moment(110, 'D-I-L-L-I poora kiya'); setTimeout(letters, 1500); } else toast('Akshar mila', `${save.letters.length}/5`); }
  burst(k === 'chai' ? '#e39a63' : '#ffd21f', 10);
}

function step(dt) { // one simulation step
  // offers flash for two seconds and never slow the ride
  const d = dt, o = G.offer; if (o && !G.over) { o.left -= dt; $('oleft').style.width = clamp(o.left / (o.max || ASK), 0, 1) * 100 + '%'; if (o.state === 'hag') { o.ht += dt; o.pos = .5 + .5 * Math.sin(o.ht * (4.2 + (5 - o.p.patience) * .4) - 1.57); $('needle').style.left = o.pos * 100 + '%'; } if (o.left <= 0) { if (o.state === 'hag') accept(o.fare, 'Achha chhodo, ' + rs(o.fare) + ' hi de dunga.'); else { o.state = 'no'; o.st.done = true; closeOffer(); } } }
  G.t += d; if (G.bot) drive(d);
  if (G.over) { G.over += dt; cam.userData.o = Math.min(1, G.over / 1.4); if (G.over > 1.9 && G.mode === 'play') finish(); G.lead = Math.max(0, G.lead - dt * 60); return; }
  // speed, battery and boosts
  G.bat = Math.max(0, G.bat - d * 1.05); for (const k of ['shield', 'chai', 'magnet', 'disco', 'multT']) G[k] = Math.max(0, G[k] - d); if (!G.multT) G.mult = 1;
  let top = 25 + 15 * (1 - Math.exp(-G.t / 95)); if (G.chai > 0) top *= 1.24; if (G.rough) top *= G.rough === 1 ? .68 : .8; if (G.bat <= 0) top *= .5; if (load() > 4) top *= .95; G.v = lerp(G.v, top, 1 - Math.exp(-d * 2.2)); G.dist += G.v * d;
  // sideways, hop and duck
  const tx = (G.lane - 1) * LANE, dx = tx - G.x, wob = Math.max(0, load() - 2) * .03; G.x += clamp(dx * (1 - Math.exp(-d * 19)), -38 * d, 38 * d); G.tilt = lerp(G.tilt, clamp(-dx * .09, -.2, .2) + Math.sin(G.t * 5.3) * wob, 1 - Math.exp(-d * 12));
  if (G.air) { G.vy -= 29 * d; G.y += G.vy * d; if (G.y <= G.floor && G.vy < 0) { G.y = G.floor; G.air = false; G.squash = 1; S.land(); burst('#bfae93', 5); if (G.buf && G.t - G.buf.t < .17) { const a = G.buf.a; G.buf = null; go(a); } } } else if (G.floor < G.y - .35) { G.air = true; G.vy = 0; } else G.y = lerp(G.y, G.floor, 1 - Math.exp(-d * (G.floor > G.y ? 70 : 26)));
  G.duck = Math.max(0, G.duck - d); G.squash = Math.max(0, G.squash - d * 5);
  SP.fill(G.dist, G.v, G); collide(d); if (G.over) return;
  // coins and pickups
  const mag = G.magnet > 0; for (const c of SP.coins) { const z = c.s - G.dist; if (mag && z < 30 && z > -2) { c.x = lerp(c.x, G.x, d * 10); c.s = lerp(c.s, G.dist, d * 9); c.y = lerp(c.y, G.y + .8, d * 7); } if (Math.abs(z) < 1.3 && Math.abs(c.x - G.x) < 1.15 && Math.abs(c.y - G.y - .75) < 1.25) { c.got = 1; G.coins++; const v = (G.chai > 0 ? 2 : 1) * (G.disco > 0 ? 2 : 1); G.cash += v; G.streak = G.t - G.streakT < .5 ? G.streak + 1 : 0; G.streakT = G.t; S.coin(G.streak); task('coins'); } } SP.coins = SP.coins.filter(c => !c.got && c.s > G.dist - 6);
  for (const i of SP.items) if (!i.got && Math.abs(i.s - G.dist) < 1.7 && Math.abs(i.x - G.x) < 1.6 && G.y < 2.6) { i.got = 1; take(i); }
  // passengers
  if ((G.askT -= d) < 0) G.askT = hail() ? rnd(5.5, 9) : .25;
  if ((G.dropT -= d) < 0) { G.dropT = .2; for (const p of G.pax) { if (p.called) continue; const m = p.s - G.dist; if (p.sudden && m < p.d * p.sudden && m > G.v * 5) { if (callStop(p, true)) break; } else if (m < G.v * 3.8 && callStop(p, false)) break; if (m < G.v * 2.5) p.s = G.dist + G.v * 3; } }
  for (const st of SP.stops) { const z = st.s - G.dist; if (!st.done && Math.abs(z) < 1.6 && Math.abs(G.x - laneX(st.lane)) < 1.55 && G.y < 1.6) { if (st.drop) unboard(st); else if (st.o.state === 'yes') board(st); }
    if (!st.done && z < -3) { st.done = true; if (st.drop) { const p = st.pax; if (G.pax.includes(p)) { p.stars--; S.no(); if (!p.miss) { p.miss = 1; p.called = false; p.sudden = 0; p.d = G.v * 8; p.s = G.dist + p.d; bubble(p.name, pick(L.again), 'pax'); chips(); } else { G.pax.splice(G.pax.indexOf(p), 1); seat(); chips(); bubble(p.name, pick(L.missed), 'pax'); toast('Stop nikal gaya!', 'Kiraya gaya'); } } } else if (st.o.state === 'yes') { bubble(st.o.p.name, pick(L.missedPick), 'pax'); S.no(); } } }
  // police
  // chases: every so often the constable closes in and stays on your tail while you work
  if (G.wave > 0) { G.wave -= d; if (G.lead > 24) G.lead = Math.max(24, G.lead - d * 26); if (G.wave <= 0 && G.lead > 0) { G.lead = 62; G.nextWave = G.t + rnd(22, 32); G.cash += 25; pop('+₹25', 'good'); toast('Chakma de diya!', 'Police peeche reh gayi'); bubble('Aap', pick(L.escape), 'me'); S.power(); G.moment(60 + G.waves * 5, 'Police ko chakma diya'); G.hot = false; } }
  else if (G.t > G.nextWave) { G.wave = 11 + Math.min(6, G.waves++ * 1.2); toast('Police peeche hai!', 'Sambhal ke, ek bhi galti nahi'); S.siren(); S.whistle(); }
  const ov = Math.max(0, load() - 4); G.lead = Math.min(100, G.lead + d * (lerp(2.6, 1.1, clamp(G.t / 150, 0, 1)) * (G.wave > 0 ? .35 : 1) - ov * 2.2 - (G.bat <= 0 ? 9 : 0))); if (G.lead < 30) { if ((G.chaseT -= d) < 0) { G.chaseT = 5.5; bubble('Traffic Police', pick(L.chase), 'cop'); pick([S.whistle, S.siren])(); } G.hot = true; } else if (G.hot && G.lead > 48 && G.wave <= 0) { G.hot = false; bubble('Aap', pick(L.escape), 'me'); G.moment(60, 'Police ko chakma diya'); } if (G.lead <= 0 && !G.ghost) return caught(); G.lead = Math.max(0, G.lead);
  if ((G.chatT -= d) < 0) { G.chatT = rnd(8, 13); const z = W.zoneAt(G.dist); if (z.area === 'fog' && Math.random() < .5) bubble(G.pax.length ? pick(G.pax).name : 'Aap', pick(L.fog), 'pax'); else if (G.pax.length) { const p = pick(G.pax); bubble(p.name, pick([...L.chat, ...p.lines]), 'pax'); } else if (Math.random() < .5) bubble('Aap', pick(L.hawker), 'me'); if (Math.random() < .6) S.car(); }
  const z = W.zoneAt(G.dist); if (z.area !== G.area) { G.area = z.area; banner(AREAS[z.area].hi, AREAS[z.area].name); G.zone = z.zone; } else if (z.zone !== G.zone) { G.zone = z.zone; toast(AREAS[z.area].zn[z.zi], ''); }
  if (!G.flag && save.best > 200 && G.dist > save.best) { G.flag = true; toast('Naya record!', Math.round(save.best) + ' m paar'); S.power(); G.moment(150, 'Apna purana record toda'); burst('#ff3d6b', 26); } if (G.tm !== (G.dist / 100 | 0)) { G.tm = G.dist / 100 | 0; if (G.tm) task('dist', 100); }
}

// ---- a simple computer driver: used for testing and for the "AI chalayega" button ------------
let botT = 0; G.bot = false;
function drive(dt) {
  if ((botT -= dt) > 0 || G.over) return; botT = .05; const v = Math.max(8, G.v), near = [250, 250, 250], beside = [0, 0, 0];
  for (const e of SP.ents) { if (e.gone || e.done || e.off) continue; const a = pos(e) - G.dist, m = e.meet - G.dist, h = e.t.h, lanes = e.t.all ? [] : e.t.two ? [e.lane, e.lane + 1] : [e.lane]; if (h === 'ride') { for (const l of lanes) if (a < 2 && a + e.len > -2 && l !== G.lane) beside[l] = 1; continue; } for (const l of lanes) { if (a < 1.9 + v * .1 && a + e.len > -1.9) beside[l] = 1; const c = h === 'full' ? Math.min(a, m) : h === 'zone' ? 60 + a : 250; if (a + e.len > -1.5) near[l] = Math.min(near[l], Math.max(0, c)); } if ((e.t.all || lanes.includes(G.lane)) && a > -1) { const t = (a - 1.2) / (v * (1 + e.r)); if (h === 'low' && t < .15 && !G.air) go('up'); if (h === 'high' && t < .16 && G.duck <= 0) go('down'); } }
  const stop = SP.stops.find(q => !q.done && (q.drop || q.o.state === 'yes') && q.s > G.dist && q.s - G.dist < v * 3.5); let best = G.lane, bs = -1e9;
  for (const l of [0, 1, 2]) { if (l !== G.lane && (beside[l] || (Math.abs(l - G.lane) === 2 && (beside[1] || near[1] < v * .3)))) continue; let q = Math.min(near[l], v * 2.4) * 2 - Math.abs(l - G.lane) * 3; if (stop) q += l === stop.lane ? v * 1.4 : 0; for (const i of SP.items) if (i.lane === l && i.s > G.dist && i.s - G.dist < v * 1.6) q += 9; for (const c of SP.coins) if (Math.abs(c.x - (l - 1) * LANE) < .5 && c.s > G.dist && c.s - G.dist < v) q += .6; if (near[l] < v * .5) q -= 80; if (q > bs) { bs = q; best = l; } }
  if (best !== G.lane && Math.abs(G.x - (G.lane - 1) * LANE) < .5) go(best < G.lane ? 'left' : 'right');
  const o = G.offer; if (o) { if (o.state === 'ask' && o.left < ASK - .5) load() > 4 && Math.random() < .5 ? deny() : Math.random() < .5 ? haggle() : accept(); else if (o.state === 'hag' && Math.abs(o.pos - .5) < o.g * .6) lock(); }
}

// ---- drawing ---------------------------------------------------------------------------------------------
const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e3 = new THREE.Euler(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(), look = new THREE.Vector3(0, 1.2, -10);
function burst(c, n) { if (!bits) return; const cc = new THREE.Color(c); for (const p of bits.userData.p) if (p.life <= 0 && n-- > 0) Object.assign(p, { life: rnd(.4, .9), x: G.x + rnd(-.7, .7), y: G.y + rnd(.2, 1.2), z: rnd(-1.5, 1.2), vx: rnd(-4, 4), vy: rnd(2, 7), vz: rnd(1, 6), c: cc }); }
function draw(dt) {
  const t = performance.now() / 1000, dist = G.dist; W.update(dist, dt, t);
  for (const e of SP.ents) { if (e.gone) { e.gx = (e.gx || 0) + e.gone.vx * dt; e.gone.vy -= 22 * dt; e.y = Math.max(0, e.y + e.gone.vy * dt); e.m.rotation.z += e.gone.rz * dt * (e.y > 0 ? 1 : 0); e.m.rotation.y += e.gone.rz * dt * .5; } if (e.off) e.dx = lerp(e.dx || 0, e.off, dt * 4); if (e.cross && !e.off) e.dx = e.cross * clamp((e.meet - dist) * .1, -3, 3); e.m.position.set(e.x + (e.dx || 0) + (e.gx || 0), e.y, dist - pos(e) - e.len / 2); if (e.t.r && !e.gone) e.m.position.y = Math.abs(Math.sin(t * 9 + e.meet)) * .025; if (e.t.h === 'high') e.m.visible = dist - pos(e) < 2.6; if (e.k === 'cow') e.m.rotation.z = Math.sin(t * 2 + e.meet) * .012; if (e.k === 'dog') e.m.position.y = Math.abs(Math.sin(t * 13)) * .1; if (e.k === 'baraat') e.m.position.y = Math.abs(Math.sin(t * 7)) * .09; }
  SP.ents = SP.ents.filter(e => { const k = dist - pos(e) - e.len < 14; if (!k) scene.remove(e.m); return k; });
  for (const i of SP.items) { i.m.position.set(i.x, i.y + Math.sin(t * 4 + i.s) * .12, dist - i.s); i.m.rotation.y = i.k === 'upi' || i.k[0] === 'L' ? Math.sin(t * 2) * .5 : t * 2.2; i.m.scale.setScalar(1.25); } SP.items = SP.items.filter(i => { const k = !i.got && dist - i.s < 8; if (!k) scene.remove(i.m); return k; });
  for (const s of SP.stops) { const z = dist - s.s; if (s.gate) { s.gate.position.set(laneX(s.lane), 0, z); s.gate.scale.setScalar(1 + Math.sin(t * 7) * .015); if (s.done && !s.drop) s.gate.visible = z < 3; } if (s.man) { s.man.scale.setScalar(clamp((G.t - s.born) * 5, .01, 1)); s.man.position.set(s.lane ? s.mx : -s.mx, .16 + (s.done ? 0 : Math.abs(Math.sin(t * 7)) * .07), z); if (s.in) s.man.visible = false; } } SP.stops = SP.stops.filter(s => { const k = dist - s.s < 14; if (!k) SP.dropStop(s); return k; });
  let n = 0; for (const c of SP.coins) { if (n >= 150) break; const z = dist - c.s; if (z < -135) continue; e3.set(0, t * 3.2 + c.s * .22, 0); m4.compose(v3.set(c.x, c.y, z), q4.setFromEuler(e3), s3.setScalar(1)); coinMesh.setMatrixAt(n++, m4); } coinMesh.count = n; coinMesh.instanceMatrix.needsUpdate = true;
  let k = 0; for (const p of bits.userData.p) { if (p.life > 0) { p.life -= dt; p.vy -= 16 * dt; p.x += p.vx * dt; p.y = Math.max(.05, p.y + p.vy * dt); p.z += (p.vz + G.v * .5) * dt; m4.compose(v3.set(p.x, p.y, p.z), q4.setFromEuler(e3.set(p.x * 3, p.y * 4, 0)), s3.setScalar(clamp(p.life * 2, 0, 1.2))); bits.setMatrixAt(k, m4); bits.setColorAt(k++, p.c); } } bits.count = k; bits.instanceMatrix.needsUpdate = true; bits.instanceColor.needsUpdate = true;
  // the rickshaw
  const run = G.mode === 'play' && !G.over, j = run ? Math.sin(t * 31) * .008 + (G.rough ? Math.sin(t * 47) * .05 : 0) : 0, dk = clamp(G.duck * 7, 0, 1), sq = 1 - dk * .4 - (G.squash || 0) * .12 + (G.air ? .05 : 0);
  me.position.set(G.x || 0, (G.y || 0) + j, 0); body.scale.set(1 + dk * .1, sq, 1 + dk * .05); if (!G.over) { body.rotation.z = G.tilt || 0; body.rotation.x = G.air ? clamp(G.vy * .018, -.16, .2) : (G.floor > 0 && G.floor < 1.45 ? .3 : 0); body.rotation.y = -(G.tilt || 0) * 1.1; } else if (G.dead && G.dead !== 'cop') { const u = Math.min(1, G.over * 3); body.rotation.x = -Math.sin(u * 3.14) * .3; body.rotation.y = u * .55; body.rotation.z = Math.sin(u * 2) * .13; me.position.z = u * 1.1; } if (!G.over) me.position.z = 0;
  riders.children.forEach((r, i) => { r.position.y = r.userData.y + Math.abs(Math.sin(t * 6 + i * 1.7)) * (G.disco > 0 ? .12 : .02) * (run ? 1 : .3); r.rotation.z = Math.sin(t * 5 + i) * (G.disco > 0 ? .16 : .02) + (G.tilt || 0) * .7; });
  aura.visible = G.shield > 0 && (G.shield > 2 || Math.sin(t * 18) > 0); if (aura.visible) aura.children.forEach((c, i) => { if (i) { const a = t * 3 + i * 1.57; c.position.set(Math.cos(a) * 1.65, .5, Math.sin(a) * 1.65); } });
  if (cop.visible) { const z = 3.0 + (G.lead || 0) * .075; cop.userData.x = lerp(cop.userData.x || 0, G.over ? G.x + 1.7 : clamp(G.x + (G.x > 1 ? -1.55 : 1.55), -4, 4), 1 - Math.exp(-dt * 3.4)); cop.userData.z = lerp(cop.userData.z ?? 12, G.over ? 2.2 : z, 1 - Math.exp(-dt * 3)); cop.position.set(cop.userData.x, Math.abs(Math.sin(t * 15)) * .03, cop.userData.z); cop.rotation.z = clamp((G.x + 1.5 - cop.userData.x) * -.08, -.25, .25); }
  // camera
  if (G.mode === 'menu' || G.mode === 'load') { const a = Math.sin(t * .22) * .5 + (G.tall ? 2.62 : 2.75), r = G.tall ? 9 : 6.6; cam.fov = G.tall ? 58 : 46; cam.position.set(Math.sin(a) * r + (G.tall ? 0 : 0), G.tall ? 3.3 : 2.1, Math.cos(a) * r); cam.lookAt(G.tall ? 0 : Math.cos(a) * 1.9, G.tall ? .2 : 1.05, G.tall ? 0 : -Math.sin(a) * 1.9); cam.updateProjectionMatrix(); }
  else { const close = clamp((50 - G.lead) / 34, 0, 1); G.close = lerp(G.close || 0, G.over ? .5 : close, 1 - Math.exp(-dt * 2.4)); const o = G.over ? Math.min(1, G.over / 1.6) : 0, sh = (G.shake = Math.max(0, G.shake - dt * 1.6)); const by = (G.tall ? 5.9 : 4.7) + G.close * .7 - o * 1.6, bz = (G.tall ? 9.3 : 7.2) + G.close * 2.1 - o * 1.5; cam.position.set(G.x * .76 + o * 3.4 + rnd(-sh, sh) * .22, by + G.y * .42 + rnd(-sh, sh) * .2, bz); look.set(G.x * .84, (G.tall ? .2 : -.15) + G.y * .3 + o * .6, -9 + o * 9); cam.lookAt(look); cam.rotation.z += -G.tilt * .1; cam.fov = lerp(cam.fov, (G.tall ? 70 : 61) + (G.v - 24) * .55 + (G.chai > 0 ? 6 : 0), 1 - Math.exp(-dt * 4)); cam.updateProjectionMatrix(); }
  if (G.disco > 0) { W.hemi.color.setHSL((t * .7) % 1, .7, .72); W.haloMat.color.setHSL((t * .9) % 1, .9, .6); }
  const hl = W.cur.halo; if (lampLight) lampLight.intensity = hl > 1.2 || W.cur.far < 90 ? 45 * hl : 0; beam.visible = W.cur.far < 110 && G.mode !== 'menu'; beam.material.uniforms.k.value = .16; A.engine((G.v || 0) * .55, run, G.bat < 15 ? 1.4 : 0); post.render(t, clamp((G.v - 24) / 16, 0, 1) * .35 + (G.chai > 0 ? .9 : 0), W.cur.tint);
}

// ---- heads-up display ------------------------------------------------------------------------------------------
let hudT = 0; const txt = (id, v) => { const e = $(id); if (e.textContent !== v) e.textContent = v; };
function hud() {
  txt('cash', rs(G.cash)); txt('bank', rs(save.bank)); txt('dist', Math.round(G.dist) + ' m'); txt('kmh', Math.round(G.v * 1.05 + 4) + ''); $('batf').style.width = G.bat + '%'; $('bat').classList.toggle('low', G.bat < 22); const l = G.lead / 100; $('copface').style.transform = `translate(-50%,-50%) scale(${lerp(1.5, .32, l)})`; $('mirror').classList.toggle('hot', G.lead < 30); txt('mirt', G.lead < 12 ? 'PAKDA!' : G.lead < 30 ? 'Peeche hai!' : G.lead < 60 ? 'Nazar rakho' : 'Door hai'); $('disco').style.width = (G.disco > 0 ? G.disco / 9 : G.meter / 8) * 100 + '%'; $('discobox').classList.toggle('on', G.disco > 0);
  $('pow').innerHTML = [['shield', 11, 'Nimbu'], ['chai', 6, 'Chai'], ['magnet', 9, 'Chumbak']].filter(([k]) => G[k] > 0).map(([k, m, n]) => `<div class="${k}"><b style="width:${Math.min(100, G[k] / m * 100)}%"></b><span>${n}</span></div>`).join('');
  G.pax.forEach((p, i) => { const e = $('chips').children[i]; if (e) { const m = Math.max(0, Math.round(p.s - G.dist)); e.querySelector('b').textContent = p.called ? sideName(p.lane) : m + ' m'; e.querySelector('i').style.width = clamp(100 - m / p.d * 100, 0, 100) + '%'; e.classList.toggle('soon', !!p.called); } });
  const st = SP.stops.filter(q => !q.done && q.s > G.dist && (q.drop || q.o.state === 'yes')).sort((a, b) => a.s - b.s)[0], ar = $('arrow'); ar.className = st ? 'on ' + (Math.abs(G.lane - st.lane) < 1 ? 'ok' : st.lane ? 'R' : 'L') : ''; if (st) txt('arrowt', `${st.drop ? 'Utaaro' : 'Bithao'}: ${sideName(st.lane)}`);
}
function chips() { $('chips').innerHTML = G.pax.map(p => `<div><span>${p.name.split(' ')[0]}${p.n > 1 ? ' ×2' : ''} <em>${p.place}</em></span><b></b><u><i></i></u></div>`).join(''); $('chips').classList.toggle('over', load() > 4); }
const letters = () => $('letters').innerHTML = 'DILLI'.split('').map((c, i) => `<b class="${save.letters.includes(i) ? 'on' : ''}">${c}</b>`).join('');
let bt, tt, ban; function bubble(who, line, kind) { const b = $('bubble'); b.className = 'on ' + kind; $('bwho').textContent = who; $('bline').textContent = line; clearTimeout(bt); bt = setTimeout(() => b.className = '', 2900); }
function toast(a, b) { $('toast').innerHTML = ''; const h = document.createElement('b'), s = document.createElement('span'); h.textContent = a; s.textContent = b; $('toast').append(h, s); $('toast').className = ''; void $('toast').offsetWidth; $('toast').className = 'on'; clearTimeout(tt); tt = setTimeout(() => $('toast').className = '', 1900); }
function pop(t, c) { const e = document.createElement('div'); e.className = 'pop ' + c; e.textContent = t; e.style.left = 50 + G.x * 4 + rnd(-3, 3) + '%'; $('pops').append(e); setTimeout(() => e.remove(), 900); }
function banner(a, b) { $('ban1').textContent = a; $('ban2').textContent = b; $('banner').className = 'on'; clearTimeout(ban); ban = setTimeout(() => $('banner').className = '', 2400); }

// ---- screens -------------------------------------------------------------------------------------------------------
const hide = () => { for (const s of ['menu', 'end', 'garage', 'music', 'pause', 'help']) $(s).hidden = true; };
function menu() { G.mode = 'menu'; G.over = 0; G.dead = null; G.x = G.y = G.v = G.duck = G.tilt = 0; G.shield = G.disco = 0; G.pax = []; seat(); cop.visible = false; SP.reset(); if (G.dist) { G.dist = 0; W.reset(0); } paint(); hide(); $('hud').hidden = true; $('menu').hidden = false; A.duck(.8); const r = rank(); txt('mbank', rs(save.bank)); txt('mbest', Math.round(save.best) + ' m'); txt('mrank', r.name); $('mstamps').innerHTML = Array.from({ length: 10 }, (_, i) => `<i class="${i < save.stamps ? 'on' : ''}"></i>`).join(''); $('mtasks').innerHTML = save.tasks.map(t => `<li class="${t.done ? 'done' : ''}"><span>${t.text}</span><b>${t.done ? 'Ho gaya' : t.n + '/' + t.goal}</b><em>+${rs(t.pay)}</em><u style="width:${t.n / t.goal * 100}%"></u></li>`).join(''); txt('mpend', save.pending ? `${save.pending.name} ab bhi stand pe wait kar rahe hain (${save.pending.left} m baaki tha).` : ''); }
function finish() {
  G.mode = 'end'; const cop1 = G.dead === 'cop', lost = Math.round(G.cash * (cop1 ? .4 : .3)), kept = Math.round(G.cash) - lost, best = G.dist > save.best; save.bank += kept; save.runs++; const near = Math.max(0, save.best - G.dist), old = save.best; if (best) save.best = Math.round(G.dist);
  const p = [...G.pax].sort((a, b) => a.s - b.s)[0]; if (p) save.pending = { id: p.id, name: p.name, left: Math.max(1, Math.round(p.s - G.dist)) }; store();
  hide(); $('hud').hidden = true; $('end').hidden = false; txt('etitle', cop1 ? 'चालान कट गया!' : 'ठुक गयी!'); txt('esub', cop1 ? pick(L.caught) : pick(L.crash[G.dead.t.say] || L.crash.generic)); txt('ebest', G.best || 'Chalo, shuruaat toh hui'); txt('edist', Math.round(G.dist) + ' m'); txt('edrops', G.drops + ''); txt('enear', G.near + ''); txt('ekept', rs(G.banked + kept)); txt('elost', '-' + rs(lost)); txt('elostl', cop1 ? 'Challan' : 'Mistri ka kharcha'); txt('ebank', rs(save.bank)); txt('eno', 'No. ' + String(420 + save.runs));
  const nx = M.PAINTS.find(q => !save.own.includes(q.id)), msg = best && old > 0 ? 'Naya record!' : p ? `${p.name} ka stop ${save.pending.left < 150 ? 'bas ' : ''}${save.pending.left} m door tha. Agli baar wahi milenge.` : old > 0 && near < 250 ? `Record se bas ${Math.ceil(near)} m kam!` : ''; txt('enext', msg); if (nx) { txt('egoal', `${nx.name} paint: ${rs(Math.min(save.bank, nx.price))} / ${rs(nx.price)}`); $('egoalf').style.width = Math.min(100, save.bank / nx.price * 100) + '%'; } else { txt('egoal', 'Saare paint aapke!'); $('egoalf').style.width = '100%'; } txt('ebreak', save.runs % 5 === 0 ? 'Shift khatam! Paisa galle mein safe hai. Ek chai break toh banta hai.' : '');
}
function garage() { if (G.mode === 'end') menu(); hide(); $('garage').hidden = false; $('gbank').textContent = rs(save.bank); $('glist').innerHTML = M.PAINTS.map(p => { const own = save.own.includes(p.id), on = save.paint === p.id; return `<button data-p="${p.id}" class="${on ? 'on' : ''}" ${!own && save.bank < p.price ? 'data-poor' : ''}><i style="background:linear-gradient(${p.roof} 0 34%,${p.trim} 34% 44%,${p.body} 44%)"></i><b>${p.name}</b><span>${on ? 'Laga hua hai' : own ? 'Lagao' : rs(p.price)}</span></button>`; }).join(''); }
function songs() { hide(); $('music').hidden = false; $('slist').innerHTML = ''; A.radio.list.forEach((t, i) => { const b = document.createElement('button'); b.textContent = t.name; if (i === A.radio.i) b.className = 'on'; b.onclick = () => { A.unlock(); A.play(i); songs(); }; $('slist').append(b); }); $('vm').value = save.music; $('vs').value = save.sfx; }
function pause(p) { if (p && G.mode === 'play' && !G.over) { G.mode = 'pause'; $('pause').hidden = false; A.pauseMusic(true); A.engine(0, false, 0); } else if (!p && G.mode === 'pause') { G.mode = 'play'; $('pause').hidden = true; A.pauseMusic(false); last = performance.now(); } }

// ---- input ------------------------------------------------------------------------------------------------------------
const KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', Space: 'up', ArrowDown: 'down', KeyS: 'down', KeyH: 'horn' };
addEventListener('keydown', e => { if (e.repeat || e.target.matches('input')) return; const c = e.code; if (G.mode === 'play') { if (G.offer) { if (c === 'Digit1' || c === 'Numpad1' || c === 'Enter') { e.preventDefault(); return accept(); } if (c === 'Digit2' || c === 'Numpad2' || (c === 'Space' && G.offer.state === 'hag')) { e.preventDefault(); return haggle(); } if (c === 'Digit3' || c === 'Numpad3') return deny(); } if (KEYS[c]) { e.preventDefault(); go(KEYS[c], 1); } if (c === 'KeyM') mute(); if (c === 'KeyN') A.next(); if (c === 'Escape' || c === 'KeyP') pause(true); } else if (G.mode === 'pause' && (c === 'Escape' || c === 'KeyP')) pause(false); else if ((G.mode === 'menu' && !$('menu').hidden || G.mode === 'end' && !$('end').hidden) && (c === 'Enter' || c === 'Space') && !e.target.matches('button')) { e.preventDefault(); start(); } });
let sw = null; const cv = $('c'); cv.addEventListener('pointerdown', e => { sw = { x: e.clientX, y: e.clientY, id: e.pointerId }; }); addEventListener('pointermove', e => { if (!sw || e.pointerId !== sw.id) return; const dx = e.clientX - sw.x, dy = e.clientY - sw.y; if (Math.max(Math.abs(dx), Math.abs(dy)) > 26) { go(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down', 1); sw = null; } }); addEventListener('pointerup', () => sw = null); addEventListener('pointercancel', () => sw = null);
const mute = () => { save.mute = A.vol.mute = !A.vol.mute; A.levels(); store(); for (const e of document.querySelectorAll('.mute')) e.classList.toggle('off', save.mute); };
const on = (id, f) => $(id).addEventListener('click', e => { A.unlock(); f(e); });
on('play', () => start()); on('again', () => start()); on('bai', () => start(true)); on('home', menu); on('bgarage', garage); on('egarage', garage); on('bmusic', songs); on('gback', menu); on('sback', menu); on('bhelp', () => { hide(); $('help').hidden = false; }); on('hback', menu); on('bpause', () => pause(true)); on('resume', () => pause(false)); on('quit', () => { $('pause').hidden = true; A.pauseMusic(false); save.bank += Math.round(G.cash); store(); menu(); }); on('yes', () => accept()); on('hag', haggle); on('no', deny); on('lock', haggle); on('snext', () => { A.next(); songs(); }); on('radio', A.next); on('now', A.next);
$('horn').addEventListener('pointerdown', e => { e.preventDefault(); go('horn'); }); for (const e of document.querySelectorAll('.mute')) { e.addEventListener('click', mute); e.classList.toggle('off', save.mute); }
$('glist').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const p = M.PAINTS.find(q => q.id === b.dataset.p); if (!save.own.includes(p.id)) { if (save.bank < p.price) { S.no(); paint(p.id); txt('gmsg', `${rs(p.price - save.bank)} aur kamao, phir ${p.name} aapki.`); return; } save.bank -= p.price; save.own.push(p.id); S.power(); } save.paint = p.id; store(); paint(); txt('gmsg', p.name + ' taiyaar!'); garage(); S.horn(M.PAINTS.indexOf(p)); });
$('own').addEventListener('change', e => { A.unlock(); const n = A.addSongs(e.target.files); songs(); txt('smsg', n ? n + ' gaana jud gaya. Sirf is baar ke liye, aapke device pe.' : 'Ye audio file nahi lagi.'); }); $('vm').addEventListener('input', e => { save.music = A.vol.music = +e.target.value; A.levels(); store(); }); $('vs').addEventListener('input', e => { save.sfx = A.vol.sfx = +e.target.value; A.levels(); store(); });
A.radio.onchange = t => { for (const e of document.querySelectorAll('.song')) e.textContent = t.name; }; for (const e of document.querySelectorAll('.song')) e.textContent = A.radio.list[A.radio.i].name;
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(true); }); letters(); setTimeout(gq);

// ---- loop ---------------------------------------------------------------------------------------------------------------
let last = 0, acc = 0, slowF = 0, fN = 0, manual = false;
function setQ(q) { const was = Q; Q = q; slowF = 0; fN = 0; W.q = q; if ((was > 0) !== (q > 0)) { W.sun.castShadow = q > 0; R.shadowMap.enabled = q > 0; scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => m.needsUpdate = true); }); } R.setPixelRatio(Math.min(devicePixelRatio, [1, 1.25, 1.5, 2][Q])); post.make(q); size(); }
function gq() { for (const d of document.querySelectorAll('.gq')) { d.innerHTML = ''; ['Auto', 'Halka', 'Theek', 'Badhiya', 'Ultra'].forEach((n, i) => { const b = document.createElement('button'); b.textContent = n; b.setAttribute('aria-pressed', (save.q === null ? 0 : save.q + 1) === i); if ((save.q === null ? 0 : save.q + 1) === i) b.className = 'on'; b.onclick = () => { save.q = i ? i - 1 : null; store(); setQ(i ? i - 1 : guess(R)); gq(); }; d.append(b); }); } }
function sim(dt) { acc = Math.min(acc + dt, .12); while (acc >= 1 / 120) { if (G.mode === 'play') step(1 / 120); acc -= 1 / 120; } }
function frame(now) { if (!manual) { const dt = Math.min(.06, (now - last) / 1000); last = now; G.fps = lerp(G.fps || 60, 1 / Math.max(dt, .001), .05); if (G.mode !== 'pause') { sim(dt); if (G.mode === 'play' && (hudT -= dt) < 0) { hudT = .06; hud(); } draw(dt); } if (G.mode === 'play' && ++fN > 150 && save.q === null) { slowF = G.fps < 42 ? slowF + 1 : 0; if (slowF > 90 && Q > 0) setQ(Q - 1); } } requestAnimationFrame(frame); }

// ---- a door for AI players ---------------------------------------------------------------------------------------------------
// observe() describes the road as plain data, act() takes a move, step(ms) advances a paused game.
window.sawari = {
  start(auto) { start(auto === true); }, stepMode(on = true) { manual = on; last = performance.now(); },
  observe() { return { mode: G.mode, distance: Math.round(G.dist), speed: +G.v.toFixed(1), lane: G.lane, airborne: G.air, policeLead: Math.round(G.lead), battery: Math.round(G.bat), cash: Math.round(G.cash), shieldSeconds: +G.shield.toFixed(1), passengers: G.pax.map(p => ({ name: p.name, seats: p.n, dropIn: Math.round(p.s - G.dist), lane: p.called ? p.lane : null })), offer: G.offer && { name: G.offer.p.name, place: G.offer.place, fare: G.offer.fare, lane: G.offer.lane, secondsLeft: +G.offer.left.toFixed(1), state: G.offer.state, needle: G.offer.pos }, stops: SP.stops.filter(s => !s.done && s.s > G.dist && (s.drop || s.o.state === 'yes')).map(s => ({ in: Math.round(s.s - G.dist), lane: s.lane, type: s.drop ? 'drop' : 'pickup' })), road: SP.ents.filter(e => !e.gone && pos(e) + e.len > G.dist - 1 && pos(e) < G.dist + 160).map(e => ({ what: e.k, lanes: e.t.all ? [0, 1, 2] : e.t.two ? [e.lane, e.lane + 1] : [e.lane], from: +(pos(e) - G.dist).toFixed(1), meet: +(e.meet - G.dist).toFixed(1), length: e.len, avoid: { full: 'change lane', low: 'hop', high: 'duck', zone: 'slows you', ride: 'drive over' }[e.t.h], shieldPushes: !!e.t.push })).sort((a, b) => a.meet - b.meet) }; },
  act(a) { if (a === 'accept') accept(); else if (a === 'haggle') haggle(); else if (a === 'deny') deny(); else go(a); }, step(ms = 200) { for (let i = 0; i < ms / 1000 * 120; i++) if (G.mode === 'play') step(1 / 120); hud(); draw(ms / 1000); return this.observe(); },
};
window.__dbg = { get post() { return post; }, setQ: q => setQ(q), get W() { return W; }, get SP() { return SP; }, get R() { return R; }, save, draw, hud, cam: () => cam };
boot();
