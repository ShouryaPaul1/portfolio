// Vehicles, people, animals and hazards. Forward is -z (away from the camera).
import { rnd, pick, lerp } from './kit.js';
import { signUV } from './art.js';
import { GLB } from './glb.js';

const SKIN = ['#8d5a3a', '#a8704a', '#c08a5e', '#74482d'];
const HAIR = '#1b1512';
export const CLOTH = ['#c62828', '#1565c0', '#2e7d32', '#ad1457', '#ef6c00', '#6a1b9a', '#00838f', '#f9a825', '#eceff1', '#455a64', '#5d4037', '#d81b60'];

// ---- people --------------------------------------------------------------------
export function person(b, o = {}) {
  const skin = o.skin || pick(SKIN), top = o.top || pick(CLOTH), low = o.low || pick(['#263238', '#37474f', '#4e342e', '#1a237e', '#8d8f86']), old = b.surface, sit = o.sit, kind = o.kind || 'shirt', sari = kind === 'sari', trim = o.trim || '#d9a93a';
  const cloth = b.surface = [.92, 0], flesh = { s: [.6, 0] }, wk = o.walk, ph = wk ? rnd(6.28) : 0; if (wk) b.walk = [wk, b.birth || 0];
  const swing = (a, y, p) => { b.swing = wk ? [a, y, ph + p] : null; }, B = sit ? .42 : .9; // hip height
  for (const s of [-1, 1]) {
    const leg = sari ? top : low, shoe = o.shoe || pick(['#2b1d16', '#3e2723', '#1d1d1f', '#5a3b26']);
    if (sit) b.limb([s * .1, B + .02, -.02], [s * .12, B, -.44], .09, .072, leg).limb([s * .12, B, -.44], [s * .12, .03, -.46], .07, .05, leg).rbox(.095, .08, .25, .035, s * .12, -.05, -.52, shoe);
    else if (!sari) { const k = wk ? 0 : (o.step || 0) * s * .13; swing(s * .42, .9, 0); b.limb([s * .09, B, 0], [s * .1, .48, -.02 - k * .6], .092, .066, leg).limb([s * .1, .48, -.02 - k * .6], [s * .1, .1, .02 - k], .064, .047, leg).rbox(.095, .085, .26, .035, s * .1, 0, -.035 - k, shoe); }
    else { swing(s * .2, .9, 0); b.rbox(.09, .06, .24, .03, s * .09, 0, -.09, shoe); }
  }
  b.swing = null;
  if (sari && !sit) { swing(.07, .95, 1); b.lathe([[.3, .03], [.29, .1], [.235, .45], [.185, .8], [.165, .98]], 0, 0, 0, top, { ex: 1, ez: .82, pleat: .1, seg: 21 }).lathe([[.303, .02], [.296, .1]], 0, 0, 0, trim, { ez: .82, pleat: .1, seg: 21 }); }
  if (kind === 'kurta' && !sit) { swing(.08, .95, 1); b.lathe([[.235, .5], [.215, .7], [.19, .95]], 0, 0, 0, top, { ez: .74, pleat: .04, seg: 16 }); }
  b.swing = null;
  // torso with a waist, chest and sloping shoulders
  b.lathe([[.155, -.03], [.16, .08], [.172, .22], [.19, .36], [.175, .46], [.1, .53], [.055, .56]], 0, B, 0, top, { ez: .64, seg: 16 });
  if (!sari && kind !== 'kurta') b.lathe([[.164, -.03], [.164, .02]], 0, B, 0, '#2a1a12', { ez: .66, seg: 16 }).rbox(.045, .04, .02, .008, 0, B - .025, -.108, '#cfd8dc');
  if (kind !== 'sari' && kind !== 'police') { b.rbox(.018, .42, .01, .004, 0, B + .06, -.121, '#ffffff', { rx: .03 }); for (const s of [-1, 1]) b.rbox(.075, .035, .05, .012, s * .045, B + .515, -.055, top, { rz: s * -.55 }); }
  if (sari) { for (let i = 0; i < 5; i++) { const t = i / 4; b.rbox(.12, .16, .035, .015, lerp(.13, -.14, t), B + lerp(.02, .44, t), -.125 + Math.abs(t - .5) * .05, i % 2 ? top : trim, { rz: .62 }); } b.rbox(.17, .72, .03, .015, -.13, B - .2, .135, top, { rx: .06 }).rbox(.18, .05, .035, .01, -.13, B - .2, .155, trim); }
  if (kind === 'police') { b.lathe([[.178, .06], [.186, .22], [.2, .37], [.184, .46]], 0, B, 0, '#c6e32c', { ez: .66, seg: 16 }).lathe([[.183, .15], [.187, .2]], 0, B, 0, '#eeeeee', { ez: .67, seg: 16 }).lathe([[.194, .29], [.199, .34]], 0, B, 0, '#eeeeee', { ez: .67, seg: 16 }); for (const s of [-1, 1]) b.rbox(.1, .03, .07, .01, s * .16, B + .47, 0, '#1f2a44'); }
  if (o.wrap) b.lathe([[.27, .02], [.26, .2], [.235, .38], [.19, .48], [.1, .56], [.1, .62]], 0, B, 0, o.wrap, { ez: .8, seg: 15, pleat: .05 });
  // arms
  const arm = o.arms || 'down', ac = o.wrap || top;
  for (const s of [-1, 1]) {
    const sh = [s * .185, B + .42, 0]; let el, ha;
    if (arm === 'wave' && s === 1) { el = [.37, B + .52, -.04]; ha = [.4, B + .8, -.07]; }
    else if (arm === 'up') { el = [s * .3, B + .62, -.02]; ha = [s * .2, B + .9, -.05]; }
    else if (arm === 'front') { el = [s * .24, B + .19, -.1]; ha = [s * .17, B + .22, -.36]; }
    else { el = [s * .225, B + .16, .02]; ha = [s * .225, B - .08, -.06]; swing(-s * .4, B + .42, 0); }
    b.limb(sh, el, .058, .047, ac); const mid = el.map((v, i) => lerp(v, ha[i], .2)); if (sari || (kind === 'shirt' && !o.wrap && !sit)) b.limb(mid, ha, .04, .03, skin, flesh); else b.limb(el, ha, .047, .034, ac); if (sari) b.torus(.036, .008, ...el.map((v, i) => lerp(v, ha[i], .85)), '#e0b040', { s: [.25, .9] });
    b.sph(.042, ...ha.map((v, i) => v + (v - el[i]) * .12), skin, { ...flesh, seg: 7, sy: 1.25, sx: .8 }); b.swing = null;
  }
  // head
  const h = B + .69; b.cyl(.05, .062, .13, 0, B + .5, .005, skin, { ...flesh, seg: 9 });
  b.sph(.108, 0, h, 0, skin, { ...flesh, seg: 14, sy: 1.18, sz: 1.08 }).sph(.082, 0, h - .062, -.022, skin, { ...flesh, seg: 11, sy: .95 }).limb([0, h + .015, -.108], [0, h - .024, -.128], .012, .019, skin, { ...flesh, seg: 6 });
  for (const s of [-1, 1]) { b.sph(.019, s * .04, h + .018, -.1, '#f2ece4', { s: [.3, 0], seg: 7, sy: .7 }).sph(.011, s * .04, h + .018, -.115, '#160d08', { s: [.15, 0], seg: 6 }).rbox(.042, .009, .012, .004, s * .04, h + .045, -.108, HAIR, { rz: s * -.1 }).sph(.024, s * .11, h + .002, .005, skin, { ...flesh, seg: 6, sx: .45, sy: 1.3 }); }
  b.rbox(.046, .011, .012, .005, 0, h - .062, -.103, '#7d3f36', flesh);
  if (o.mooch) for (const s of [-1, 1]) b.rbox(.044, .015, .016, .006, s * .021, h - .046, -.11, o.hair || HAIR, { rz: s * -.22 });
  if (o.specs) { for (const s of [-1, 1]) b.torus(.027, .004, s * .04, h + .018, -.118, '#1c1c1c', { s: [.2, .3] }); b.rbox(.03, .006, .006, .002, 0, h + .02, -.12, '#1c1c1c'); }
  const hr = o.hair || HAIR, H = { s: [.55, 0] };
  if (sari || o.long) { b.sph(.12, 0, h + .025, .018, hr, { ...H, sy: 1.12, sz: 1.06, seg: 13 }); if (sari) b.sph(.052, 0, h - .02, .125, hr, H).sph(.007, 0, h + .062, -.112, '#c80f1e', { seg: 5 }); else b.limb([0, h, .1], [0, h - .3, .13], .05, .025, hr, H); }
  else if (o.cap === 'police') b.cyl(.118, .112, .05, 0, h + .055, 0, '#1a237e', { seg: 16 }).cyl(.158, .122, .055, 0, h + .1, .004, '#f5f5f5', { seg: 18 }).sph(.155, 0, h + .155, .004, '#f5f5f5', { sy: .17, seg: 16 }).rbox(.15, .012, .08, .006, 0, h + .052, -.135, '#0c0c0e', { rx: .25, s: [.12, 0] }).rbox(.035, .04, .012, .005, 0, h + .09, -.128, '#d9a93a', { s: [.25, .9] });
  else if (o.cap === 'helmet') b.sph(.15, 0, h + .025, .008, o.capc || '#c62828', { sy: 1.05, seg: 15, s: [.12, 0] }).rbox(.19, .085, .06, .03, 0, h - .012, -.118, '#101418');
  else if (o.cap === 'pagdi') { b.sph(.128, 0, h + .075, .012, o.capc || '#ff7043', { sy: .62, seg: 13 }); for (let i = 0; i < 3; i++) b.torus(.108 + i * .006, .026, 0, h + .052 + i * .026, .008, o.capc || '#ff7043', { rx: 1.42 + i * .1, ry: (i - 1) * .16 }); }
  else if (o.cap === 'monkey') b.sph(.126, 0, h + .012, .02, o.capc || '#5d4037', { sy: 1.2, seg: 13 }).torus(.09, .022, 0, h, -.055, o.capc || '#5d4037').sph(.026, 0, h + .165, .01, '#efebe9', { seg: 6 });
  else if (o.cap === 'sehra') { b.sph(.13, 0, h + .08, .01, '#a30f1c', { sy: .75, seg: 13 }).lathe([[.05, 0], [.03, .1], [.005, .17]], 0, h + .13, -.07, trim, { seg: 7, s: [.3, .8] }); for (let i = -3; i <= 3; i++) for (let k = 0; k < 4; k++) b.sph(.011, i * .022, h + .05 - k * .026, -.128, '#fff3d0', { seg: 5 }); }
  else b.sph(.114, 0, h + .03, .014, hr, { ...H, sy: 1.1, sz: 1.06, seg: 13 }).rbox(.15, .035, .05, .016, .012, h + .083, -.082, hr, { ...H, rz: -.1 });
  if (o.bag) { b.rbox(.27, .37, .15, .05, 0, B + .1, .19, o.bag).rbox(.2, .15, .05, .02, 0, B + .13, .275, o.bag); for (const s of [-1, 1]) b.rod([s * .09, B + .48, .08], [s * .11, B + .2, -.125], .014, o.bag); }
  if (o.thaila) { b.lathe([[.1, 0], [.14, .1], [.13, .26]], .27, B - .4, -.04, '#d9c48f', { seg: 10, ez: .6 }).torus(.05, .008, .26, B - .09, -.05, '#8d7a4a'); for (let i = 0; i < 4; i++) b.sph(.045, .22 + i * .035, B - .13, -.04, i % 2 ? '#43a047' : '#c62828', { seg: 6 }); }
  b.surface = old; b.walk = null; b.swing = null; return b;
}
// looks for each passenger type; also reused for the crowd
export const LOOKS = {
  sabzi_aunty: { kind: 'sari', top: '#c2185b', trim: '#ffd54f', thaila: 1 },
  school_kid: { top: '#ffffff', low: '#1a237e', bag: '#e53935' },
  office_goer: { top: '#90caf9', low: '#263238', bag: '#212121', specs: 1 },
  shaadi_shopper: { kind: 'sari', top: '#e65100', trim: '#fff176', thaila: 1 },
  college_student: { top: '#7e57c2', low: '#1e3a5f', bag: '#00897b', long: 1 },
  retired_uncle: { top: '#d7ccc8', low: '#6d4c41', hair: '#e0e0e0', mooch: 1, specs: 1, kind: 'kurta' },
  tourist: { top: '#ffb74d', low: '#c8b38a', skin: '#e3b18c', hair: '#a1662f', bag: '#33691e' },
  dukaandaar: { kind: 'kurta', top: '#fafafa', low: '#eeeeee', mooch: 1 },
  metro_catcher: { top: '#00acc1', low: '#311b92', bag: '#fdd835', long: 1 },
  foodie: { top: '#8bc34a', low: '#4e342e', mooch: 1 },
};
export function crowdLook(area) {
  const o = { ...pick(Object.values(LOOKS)), top: pick(CLOTH), step: pick([-1, 0, 1, 0]) };
  if (area === 'fog') { o.wrap = pick(['#6d4c41', '#455a64', '#8d6e63', '#7b1f1f', '#37474f', '#9e9d24']); if (Math.random() < .6 && o.kind !== 'sari') { o.cap = 'monkey'; o.capc = pick(['#5d4037', '#1b5e20', '#263238', '#b71c1c']); } }
  else if (o.kind === 'kurta' && Math.random() < .5) { o.cap = 'pagdi'; o.capc = pick(['#ff7043', '#1565c0', '#fbc02d', '#c62828']); }
  return o;
}

// ---- wheels and lights ------------------------------------------------------------
const wheel = (b, r, w, x, y, z, hub = '#cfd8dc') => b.cyl(r, r, w, x, y - w / 2, z, '#17181a', { seg: 14, rz: Math.PI / 2 }).cyl(r * .55, r * .55, w + .03, x, y - w / 2 - .015, z, hub, { seg: 10, rz: Math.PI / 2 });
const lamp = (b, x, y, z, c, r = .08) => b.sph(r, x, y, z, c, { layer: 'glow', seg: 7, sz: .5 });
const plate = (b, x, y, z, ry = 0) => b.quad('sign', .5, .125, x, y, z, ry, signUV('plate'));

// ---- the player's e-rickshaw ---------------------------------------------------------
export const PAINTS = [
  { id: 'lal', name: 'Lal Pari', body: '#d32f2f', trim: '#ffd21f', roof: '#1e88e5', price: 0 },
  { id: 'neeli', name: 'Neeli Rani', body: '#1565c0', trim: '#ff7043', roof: '#e53935', price: 600 },
  { id: 'hari', name: 'Hara Bhara', body: '#2e9e4f', trim: '#ffe082', roof: '#f4511e', price: 1500 },
  { id: 'gulabi', name: 'Shaadi Special', body: '#d81b60', trim: '#ffd700', roof: '#8e24aa', price: 3000 },
  { id: 'kaala', name: 'Raat Ka Raja', body: '#23272e', trim: '#00e5ff', roof: '#c6ff00', price: 6000 },
];
export function eRickshaw(b, p, player) { b.surface = [.3, .05];
  const C = '#dfe4e8', w = 1.36, L = 2.9; // width, length
  // floor, side skirts
  b.rbox(w, .16, 2.35, .05, 0, .34, .22, p.body).box(w + .02, .05, 2.3, 0, .47, .22, p.trim).box(w - .12, .03, 1.2, 0, .5, .1, '#30343a');
  // rear body
  b.rbox(w, .5, .3, .08, 0, .38, 1.28, p.body).box(w + .01, .06, .31, 0, .62, 1.28, p.trim);
  b.quad('sign', 1.06, .265, 0, .66, 1.437, 0, signUV(player ? 'back0' : pick(['back1', 'back2', 'back3', 'back4'])));
  plate(b, 0, .47, 1.437);
  for (const s of [-1, 1]) { b.rbox(.16, .16, .05, .03, s * .56, .5, 1.43, '#7f0000'); lamp(b, s * .56, .58, 1.46, '#ff2a1a', .06); b.box(.12, .05, .02, s * .56, .69, 1.44, '#ff9800', { layer: 'glow' }); }
  b.box(1.2, .05, .02, 0, .4, 1.44, '#ffe94a');
  // rear seat with back
  b.rbox(w - .1, .14, .46, .05, 0, .78, .95, '#7b1fa2').rbox(w - .08, .5, .13, .05, 0, .86, 1.22, '#8e24aa');
  for (let i = -2; i <= 2; i++) b.sph(.022, i * .24, 1.12, 1.29, '#ffd54f', { seg: 5 });
  // front-facing bench (people here look at the camera)
  b.rbox(w - .1, .3, .42, .05, 0, .5, -.28, p.body).rbox(w - .1, .14, .44, .05, 0, .78, -.28, '#7b1fa2').rbox(w - .08, .34, .1, .04, 0, .9, -.52, '#8e24aa');
  // steel frame
  const top = 2.02;
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - .03);
    b.rod([x, .5, 1.3], [x, top, 1.22], .028, C).rod([x, .5, -.52], [x, top, -.5], .028, C).rod([x * .92, .95, -1.12], [x, top, -.95], .028, C)
      .rod([x, 1.02, 1.28], [x, 1.02, .5], .022, C).rod([x, 1.02, .5], [x, .5, .5], .022, C).rod([x, top, -1], [x, top, 1.24], .028, C);
    // mirrors with ribbons
    b.rod([x, 1.35, -1.05], [x + s * .22, 1.5, -1.1], .014, C).rbox(.05, .17, .13, .02, x + s * .25, 1.42, -1.1, '#263238').box(.015, .22, .05, x + s * .25, 1.18, -1.08, p.trim);
    wheel(b, .27, .13, s * (w / 2 - .02), .27, .92, p.trim);
    b.rbox(.2, .09, .72, .04, s * (w / 2 - .02), .56, .92, p.trim);
  }
  b.rod([-.65, 1.3, 1.24], [.65, 1.3, 1.24], .02, C);
  // roof: rounded canopy, frill, visor, LED strip
  b.rbox(w + .2, .17, 2.6, .08, 0, top, .1, p.roof).rbox(w - .1, .08, 2.2, .04, 0, top + .14, .1, p.roof);
  b.quad('sign', 1.2, .25, 0, top - .19, 1.415, 0, signUV(player ? 'visor' : 'visor2'));
  for (let i = 0; i < 9; i++) b.cyl(.075, .01, .12, -.68 + i * .17, top - .1, 1.41, i % 2 ? p.trim : '#ffffff', { seg: 3 });
  for (const s of [-1, 1]) for (let i = 0; i < 12; i++) b.cyl(.09, .01, .13, s * .78, top - .11, -1.05 + i * .21, i % 2 ? p.trim : p.body, { seg: 3 });
  for (let i = 0; i < 11; i++) b.sph(.028, -.72 + i * .144, top + .02, 1.43, ['#ff3d6b', '#3dff8b', '#ffe23d', '#3dc8ff'][i % 4], { layer: 'glow', seg: 5 });
  // cowl, windscreen, headlamp
  b.rbox(w * .84, .62, .3, .13, 0, .42, -1.2, p.body).rbox(w * .8, .07, .34, .03, 0, 1.0, -1.18, p.trim).rbox(w * .84, .06, .05, .02, 0, 1.68, -.99, C).rod([-.52, 1.05, -1.1], [-.56, 1.7, -.99], .025, C).rod([.52, 1.05, -1.1], [.56, 1.7, -.99], .025, C).rod([-.1, 1.06, -1.12], [.3, 1.4, -1.06], .012, '#222');
  b.sph(.14, 0, .86, -1.36, '#fff3c4', { layer: 'glow', sz: .5 });
  wheel(b, .27, .12, 0, .27, -1.3, p.trim); b.rbox(.18, .1, .6, .04, 0, .54, -1.3, p.trim);
  // roof luggage: speaker horn and garland
  b.rbox(.4, .24, .3, .04, -.36, top + .2, .75, '#1d1f24').cyl(.1, .1, .02, -.47, top + .31, .9, '#90a4ae', { rx: Math.PI / 2, seg: 10 }).cyl(.1, .1, .02, -.25, top + .31, .9, '#90a4ae', { rx: Math.PI / 2, seg: 10 });
  b.cyl(.16, .03, .3, .38, top + .2, .8, '#cfd8dc', { rx: Math.PI / 2, seg: 10 });
  for (let i = 0; i < 9; i++) b.sph(.045, -.5 + i * .125, 1.02 - Math.sin(i / 8 * Math.PI) * .13, -1.38, i % 2 ? '#ff9800' : '#ffc107', { seg: 5 });
  // nimbu-mirchi on the back rail
  b.rod([.58, 1.3, 1.27], [.58, 1.02, 1.29], .006, '#222').sph(.04, .58, 1.13, 1.29, '#fdd835', { seg: 6 });
  for (let i = 0; i < 3; i++) b.cyl(.005, .016, .13, .55 + i * .03, .98, 1.3, '#43a047', { seg: 4, rz: (i - 1) * .3 });
  return b;
}
export const SEATS = [ // where passengers sit: x, z, turned
  [.32, .92, 0], [-.32, -.26, Math.PI], [-.32, .92, 0], [.32, -.26, Math.PI], [0, .3, Math.PI], [.72, .45, -Math.PI / 2]];

// ---- traffic -----------------------------------------------------------------------
export function car(b, o = {}) { b.surface = [.32, .05];
  const f = o.taxi ? 'car_taxi' : o.suv ? 'car_suv' : pick(['car_hatchback', 'car_sedan']);
  if (GLB[f]) {
    GLB[f].stamp(b, 0, 0, 0, Math.PI, .96, o.taxi ? null : o.color || pick(['#f4f4f2', '#c9ced3', '#9c1f1f', '#30506e', '#e8e3d6', '#4a4f56', '#b35a1f']));
    plate(b, 0, .52, GLB[f].back * .96 + .02); for (const s of [-1, 1]) { lamp(b, s * .66, .72, GLB[f].back * .96 - .02, '#ff3322', .07); lamp(b, s * .62, .68, -GLB[f].front * .96 + .02, '#fff2c8', .1); }
    if (o.taxi) b.box(1.5, .05, 1.2, 0, 1.36, .1, '#ffc107'); return;
  }
  const c = o.color || pick(['#f4f4f2', '#c9ced3', '#8c1c1c', '#30506e', '#e8e3d6', '#3b3f45', '#b35a1f']), suv = o.suv, h = suv ? .22 : 0;
  b.rbox(1.72, .55 + h, 3.8, .18, 0, .3, 0, c).rbox(1.5, .56, suv ? 2.5 : 2, .2, 0, .78 + h, suv ? .4 : .25, c).rbox(1.53, .36, suv ? 2.2 : 1.7, .1, 0, .87 + h, suv ? .4 : .25, '#1c262d').rbox(1.3, .36, suv ? 2.54 : 2.06, .1, 0, .87 + h, suv ? .4 : .25, '#22313a');
  if (suv) b.rbox(.7, .64, .2, .08, 0, .6, 1.95, '#2a2d30');
  if (o.taxi) b.box(1.74, .1, 3.7, 0, .56, 0, '#ffc107').rbox(.5, .14, .2, .03, 0, 1.33, .2, '#ffc107');
  b.rbox(1.74, .2, .2, .05, 0, .3, 1.86, '#2b2e31').rbox(1.74, .2, .2, .05, 0, .3, -1.86, '#2b2e31');
  for (const s of [-1, 1]) {
    wheel(b, .33, .2, s * .78, .33, 1.2); wheel(b, .33, .2, s * .78, .33, -1.2);
    b.rbox(.3, .14, .05, .03, s * .64, .62, 1.89, '#8e0000'); lamp(b, s * .64, .69, 1.92, '#ff3322', .07); lamp(b, s * .6, .62, -1.9, '#fff2c8', .1);
    b.rbox(.16, .12, .1, .03, s * .92, .85, -.62, c);
  }
  plate(b, 0, .42, 1.97);
  if (o.dent) b.rbox(.5, .2, .05, .05, .4, .5, 1.89, '#7d8286').rbox(.02, .05, .5, .01, -.87, .6, .2, '#9e9e9e');
}
export function auto(b) { b.surface = [.32, .05]; // CNG auto: green body, yellow roof
  const g = '#1f8a45', y = '#fbc916';
  b.rbox(1.36, .62, 1.7, .14, 0, .32, .42, g).rbox(1.1, .7, .8, .22, 0, .32, -.75, g).box(1.38, .06, 1.6, 0, .82, .42, y);
  b.rbox(1.42, .75, .32, .1, 0, .9, 1.12, y).rbox(1.44, .22, 2.3, .1, 0, 1.62, .15, y).rbox(1.3, .12, 2, .06, 0, 1.78, .2, '#e9b60d');
  b.box(.62, .3, .02, 0, 1.2, 1.29, '#23292e').box(1.05, .5, .02, 0, 1.1, -.98, '#a5d3e2', { rx: -.2 });
  for (const s of [-1, 1]) { b.rod([s * .62, .9, -.9], [s * .66, 1.65, -.75], .03, '#1b1b1b').rod([s * .67, .9, .3], [s * .67, 1.65, .3], .025, '#1b1b1b'); wheel(b, .24, .13, s * .62, .24, .95); lamp(b, s * .54, .72, 1.3, '#ff3322', .06); }
  b.rbox(1.1, .12, .4, .04, 0, .85, .75, '#222'); wheel(b, .24, .12, 0, .24, -1.05); lamp(b, 0, .82, -1.16, '#fff2c8', .11);
  b.quad('sign', 1.08, .26, 0, .52, 1.285, 0, signUV(pick(['back1', 'back2', 'back3', 'back4']))); plate(b, 0, .36, 1.29);
  b.place(0, .52, -.35, 0, .92, q => person(q, { sit: 1, top: '#8d9296', low: '#6d7276', mooch: 1, arms: 'front' }));
}
export function bus(b, o = {}) { b.surface = [.32, .05]; // city bus, original livery
  const c = o.color || pick(['#2f8f3e', '#c22b27', '#1c74c9']), L = 8.6;
  b.rbox(2.3, 2.35, L, .14, 0, .5, 0, c).box(2.32, .7, L - 1, 0, 1.55, 0, '#1d2930').box(2.33, .12, L - .2, 0, 1.3, 0, '#f3efe2');
  b.rbox(2.02, .75, .04, .02, 0, 1.55, L / 2, '#24343d').rbox(2.02, 1, .04, .02, 0, 1.35, -L / 2, '#9fd0e2').rbox(2.1, .16, 5, .06, 0, 2.83, .4, '#dadfe0');
  for (let i = -3; i <= 3; i++) b.box(2.34, .72, .08, 0, 1.54, i * 1.05, c);
  b.quad('sign', 1.7, .3, 0, 2.38, L / 2 + .03, 0, signUV(pick(['bus1', 'bus2', 'bus3']))).quad('sign', 1.7, .3, 0, 2.38, -L / 2 - .03, Math.PI, signUV('bus1'));
  b.quad('sign', 1.55, .38, 0, .85, L / 2 + .03, 0, signUV('busback')); plate(b, 0, .6, L / 2 + .04);
  for (const s of [-1, 1]) { for (const z of [2.6, -2.7]) wheel(b, .46, .26, s * 1.04, .46, z); b.rbox(.22, .34, .06, .03, s * .98, .78, L / 2, '#7f0000'); lamp(b, s * .98, 1.02, L / 2 + .05, '#ff3322', .09); lamp(b, s * .85, .8, -L / 2 - .02, '#fff2c8', .13); }
  for (let i = 0; i < 4; i++) b.sph(.13, -.8 + i * .52, 1.88, L / 2 - .15, SKIN[i], { seg: 7 });
}
export function truck(b) { b.surface = [.32, .05]; // painted truck
  const L = 6.4, H = 1.9;
  b.rbox(2.2, .3, L, .05, 0, .55, .4, '#2c2f33').box(2.24, H - .85, L - 1.6, 0, .85, 1.15, '#e8641b');
  for (let i = 0; i < 6; i++) b.box(2.28, H - .8, .09, 0, .84, -1.1 + i * .9, i % 2 ? '#ffd21f' : '#1f9bd1');
  for (let i = 0; i < 12; i++) b.rbox(.95, .5, 1.1, .16, (i % 2 - .5) * 1, H - .05 + (i / 8 | 0) * .42, -.8 + (i / 2 | 0) % 4 * 1.2, pick(['#d7c49e', '#c8b07f', '#e4d6b4']));
  b.rbox(2.2, 1.9, 1.5, .14, 0, .6, -2.6, '#1f7ac2').rbox(2.26, .5, 1.5, .1, 0, 2.3, -2.65, '#ffd21f').box(1.9, .7, .02, 0, 1.55, -3.37, '#a5d3e2').cyl(.02, .1, .5, 0, 2.8, -3, '#e91e63');
  b.quad('sign', 2, .5, 0, 1.15, 3.57, 0, signUV('truck')).box(2.2, .9, .05, 0, .95, 3.53, '#1f9bd1'); plate(b, 0, .62, 3.58);
  for (const s of [-1, 1]) { for (const z of [2.4, 1.3, -2.4]) wheel(b, .46, .28, s * .98, .46, z, '#e53935'); lamp(b, s * .95, .72, 3.6, '#ff3322', .08); lamp(b, s * .8, .95, -3.37, '#fff2c8', .13); b.box(.14, .4, .03, s * .9, .16, 3.5, '#111'); b.rod([s * 1.1, 1.8, -3.2], [s * 1.35, 1.75, -3.2], .03, '#222').rbox(.06, .4, .2, .02, s * 1.38, 1.5, -3.2, '#222'); }
}
export const TROLLA = { len: 14.4, ramp: 3.5, h: 1.5 };
export function trolla(b) { b.surface = [.32, .05]; // parked trailer with a plank ramp: drive over the top
  const H = 1.5, Z = -1.75; b.rbox(2.3, .3, 10.8, .05, 0, .6, Z, '#2c2f33').box(2.36, .55, 10.9, 0, .9, Z, '#e8641b').box(2.3, .06, 10.9, 0, H - .06, Z, '#a77a47');
  for (let i = 0; i < 18; i++) b.box(2.3, .015, .05, 0, H, Z - 5.2 + i * .61, '#7a5a32'); for (let i = 0; i < 13; i++) for (const s of [-1, 1]) b.box(.03, .5, .4, s * 1.19, .92, Z - 5 + i * .83, i % 2 ? '#ffd21f' : '#1f9bd1');
  for (const s of [-1, 1]) for (const z of [2, 1, -5, -6]) wheel(b, .42, .28, s * .95, .42, z, '#e53935');
  b.quad('sign', 2, .46, 0, .96, 3.73, 0, signUV('truck')).box(1.9, .09, 3.75, 0, .7, 5.42, '#b98b52', { rx: .412 }); for (let i = 0; i < 8; i++) b.box(1.9, .05, .09, 0, .12 + i * .18, 6.98 - i * .43, '#7a5a32', { rx: .412 });
}
export function tanker(b) { b.surface = [.32, .05];
  b.rbox(2.1, .3, 6, .05, 0, .55, .2, '#2c2f33').cyl(1.02, 1.02, 4.2, 0, -.4, 1.05, '#4f9fc9', { rx: Math.PI / 2, seg: 16 });
  for (const z of [-.8, 1, 2.8]) b.cyl(1.05, 1.05, .1, 0, 1.65, z, '#e8eef0', { rx: Math.PI / 2, seg: 16 });
  b.cyl(.6, .6, .04, 0, 1.68, 3.17, '#e8eef0', { rx: Math.PI / 2 }).quad('sign', 1.5, .37, 0, 1.52, 3.2, 0, signUV('pani')).rbox(2.1, 1.75, 1.4, .14, 0, .6, -2.2, '#d9b23a').box(1.8, .65, .02, 0, 1.45, -2.92, '#a5d3e2').cyl(.05, .05, .4, .3, .4, 3.25, '#455a64');
  for (const s of [-1, 1]) { for (const z of [2.2, -2]) wheel(b, .46, .28, s * .95, .46, z); lamp(b, s * .9, .75, 3.22, '#ff3322', .08); lamp(b, s * .8, .9, -2.93, '#fff2c8', .12); }
  b.box(.05, .7, .05, .3, -.05, 3.42, '#a8dcf2');
}
export function tractor(b) { b.surface = [.32, .05]; // tractor with a loaded trolley
  const r = '#c62828';
  b.box(2.05, .12, 3.6, 0, .75, 1.3, '#6d4c41'); for (const s of [-1, 1]) b.box(.08, .6, 3.6, s * 1, .8, 1.3, '#2f7d5a');
  b.box(2.05, .6, .08, 0, .8, 3.1, '#2f7d5a').quad('sign', 1.7, .42, 0, .9, 3.15, 0, signUV('truck2'));
  for (let i = 0; i < 7; i++) b.sph(.55, rnd(-.55, .55), 1.5 + rnd(.3), .1 + i * .42, i % 2 ? '#d8b56a' : '#c9a254', { sx: 1.25, sy: .75, seg: 7 });
  for (const s of [-1, 1]) { wheel(b, .42, .24, s * .95, .42, 2); wheel(b, .66, .34, s * .72, .66, -1.6, '#fbc02d'); wheel(b, .36, .2, s * .55, .36, -3.1, '#fbc02d'); b.rbox(.4, .1, 1.2, .04, s * .72, 1.35, -1.6, r); }
  b.rbox(.75, .6, 1.6, .1, 0, .7, -2.6, r).cyl(.05, .05, .7, .22, 1.3, -2.9, '#222').rod([0, .7, -.5], [0, .7, -1.2], .05, '#333').rbox(.5, .1, .5, .04, 0, 1.05, -1.45, '#222');
  b.place(0, .75, -1.4, 0, 1, q => person(q, { sit: 1, top: '#eee', cap: 'pagdi', capc: '#fbc02d', arms: 'front', mooch: 1 }));
}
export function bike(b, o = {}) { b.surface = [.32, .05];
  const c = o.color || pick(['#c62828', '#1a237e', '#212121', '#e65100']), sc = o.scooter;
  if (!sc || !GLB.scooter) { wheel(b, .3, .1, 0, .3, .62); wheel(b, .3, .1, 0, .3, -.72); }
  if (sc && GLB.scooter) GLB.scooter.stamp(b, 0, 0, 0, Math.PI, 1.02, c);
  else if (sc) b.rbox(.42, .42, .9, .14, 0, .42, .45, c).rbox(.4, .12, .5, .04, 0, .32, -.1, c).rbox(.46, .7, .12, .05, 0, .36, -.45, c, { rx: .12 }).rbox(.36, .12, .8, .05, 0, .84, .4, '#1b1b1b');
  else b.rbox(.3, .3, .62, .1, 0, .68, -.22, c).rbox(.3, .12, .85, .05, 0, .84, .42, '#1b1b1b').rbox(.28, .34, .4, .05, 0, .34, -.08, '#5b6166').rod([.16, .34, .1], [.18, .4, .95], .05, '#b0b6ba').rbox(.22, .16, .3, .05, 0, .8, .82, c);
  b.rod([0, .35, -.72], [0, 1.08, -.45], .035, '#9aa1a6').rod([-.36, 1.12, -.42], [.36, 1.12, -.42], .022, '#222').sph(.12, 0, .96, -.6, '#333'); lamp(b, 0, .96, -.69, '#fff2c8', .1); lamp(b, 0, .78, .98, '#ff3322', .06);
  plate(b, 0, .56, .99);
  b.place(0, .52, .22, 0, 1, q => person(q, { sit: 1, cap: 'helmet', capc: pick(['#e53935', '#111', '#1e88e5', '#ffca28']), arms: 'front', ...o.rider }));
  if (o.box) b.rbox(.62, .6, .55, .06, 0, .95, .92, o.box).quad('sign', .56, .14, 0, 1.18, 1.2, 0, signUV('momo'));
  if (o.cyl) for (const s of [-1, 1]) b.cyl(.17, .17, .55, s * .36, .4, .6, '#d32f2f').cyl(.09, .09, .1, s * .36, .95, .6, '#b71c1c');
  if (o.milk) for (const s of [-1, 1]) b.cyl(.13, .2, .5, s * .38, .4, .6, '#cfd8dc').cyl(.12, .12, .08, s * .38, .9, .6, '#90a4ae');
}
export function policeBike(b) {
  bike(b, { color: '#f7f7f7', rider: { kind: 'police', top: '#ffffff', low: '#1f2a44', cap: 'police', mooch: 1, skin: '#a8704a' } });
  b.rbox(.4, .34, .3, .05, 0, .95, .95, '#ffffff').quad('sign', .38, .095, 0, 1.08, 1.11, 0, signUV('police')).rbox(.5, .5, .06, .05, 0, 1.0, -.72, '#e3f2fd', { rx: .2 });
  for (const s of [-1, 1]) b.rbox(.2, .3, .5, .05, s * .28, .5, .6, '#1f3a93').sph(.075, s * .22, 1.34, -.5, s < 0 ? '#ff1744' : '#2979ff', { layer: 'glow', seg: 7 });
}
export function cycleRickshaw(b) { b.surface = [.6, 0];
  const c = pick(['#c2185b', '#1976d2', '#00897b']);
  for (const s of [-1, 1]) b.torus(.4, .035, s * .56, .4, .5, '#1b1b1b', { ry: Math.PI / 2 }); b.torus(.4, .035, 0, .4, -1.2, '#1b1b1b', { ry: Math.PI / 2 });
  b.rbox(1, .14, .6, .05, 0, .8, .5, c).rbox(1, .55, .1, .04, 0, .92, .82, c).box(.95, .06, 1, 0, .45, .1, '#6d4c41');
  for (let i = 0; i < 5; i++) { const a = i * .42 - .1; b.rbox(1.12, .05, .42, .02, 0, 1.5 + Math.sin(a) * .42, .85 - Math.cos(a - .5) * .1 - i * .24, i % 2 ? c : '#ffd54f', { rx: .9 - i * .42 }); }
  b.rod([0, .45, .2], [0, .75, -.7], .03, '#444').rod([0, .75, -.7], [0, .4, -1.2], .03, '#444').rod([-.3, 1.05, -.98], [.3, 1.05, -.98], .02, '#999').rbox(.2, .08, .28, .03, 0, .82, -.45, '#222');
  b.place(0, .45, -.45, 0, 1, q => person(q, { sit: 1, top: '#d7ccc8', arms: 'front', cap: 'pagdi', capc: '#e53935' }));
  b.place(.2, .42, .5, 0, .9, q => person(q, { sit: 1, ...LOOKS.shaadi_shopper }));
}
export function thela(b, o = {}) { b.surface = [.6, 0]; // handcart with vegetables, or sacks
  for (const s of [-1, 1]) for (const z of [-.6, .6]) b.torus(.32, .04, s * .62, .32, z, '#222', { ry: Math.PI / 2 });
  b.box(1.4, .1, 2, 0, .72, 0, '#8d6239').box(1.5, .14, .06, 0, .78, 1, '#2f7d5a').box(1.5, .14, .06, 0, .78, -1, '#2f7d5a').box(.06, .14, 2, .72, .78, 0, '#2f7d5a').box(.06, .14, 2, -.72, .78, 0, '#2f7d5a');
  if (o.sacks) { for (let i = 0; i < 9; i++) b.rbox(.62, .34, .85, .13, (i % 2 - .5) * .66, .82 + (i / 4 | 0) * .33, (i % 4 < 2 ? -.45 : .45), pick(['#d7c49e', '#c8b07f', '#e4d6b4'])); }
  else {
    const v = [['#e53935', .09], ['#43a047', .1], ['#fb8c00', .1], ['#6a1b9a', .1], ['#fdd835', .09], ['#8bc34a', .11]];
    v.forEach(([c, r], i) => { for (let k = 0; k < 10; k++) b.sph(r, (i % 2 - .5) * .7 + rnd(-.25, .25), .88 + rnd(.14), ((i / 2 | 0) - 1) * .62 + rnd(-.22, .22), c, { seg: 6 }); });
    b.rod([0, .8, 0], [0, 2.2, 0], .025, '#777').cyl(.05, 1.05, .34, 0, 2.1, 0, '#e65100', { seg: 8 }).cyl(.3, .66, .12, 0, 2.23, 0, '#fff3e0', { seg: 8 });
  }
  if (!o.noman) b.place(0, 0, 1.45, 0, 1, q => person(q, { top: '#eceff1', low: '#5d4037', arms: 'front', cap: 'pagdi', capc: '#d84315', walk: 1e-6 }));
}

// ---- animals ------------------------------------------------------------------------
export function cow(b, o = {}) {
  const c = o.color || pick(['#efe6d8', '#d9b48c', '#f6f1e8']), p = '#7b5236', sit = o.sit, y = sit ? -.42 : 0;
  b.sph(.44, 0, .95 + y, .15, c, { sz: 1.75, sy: .95, seg: 12 }).sph(.34, 0, 1.12 + y, -.42, c, { sy: 1.1 }).sph(.2, 0, 1.42 + y, -.32, c, { sz: 1.2 });
  b.sph(.26, .3, 1.02 + y, .3, p, { sx: .5, sz: 1.2 }).sph(.2, -.36, .95 + y, .6, p, { sx: .4 });
  b.sph(.22, 0, 1.42 + y, -.98, c, { sz: 1.25, sy: .95 }).sph(.15, 0, 1.32 + y, -1.22, '#c9a08a', { sy: .85 }).rod([0, 1.2 + y, -.55], [0, 1.4 + y, -.9], .17, c, { seg: 8 });
  for (const s of [-1, 1]) {
    b.rod([s * .13, 1.58 + y, -.9], [s * .26, 1.82 + y, -.93], .035, '#4a3a2c').rod([s * .26, 1.82 + y, -.93], [s * .17, 1.99 + y, -.96], .02, '#3a2d22').sph(.1, s * .28, 1.46 + y, -.86, c, { sx: 1.4, sy: .5 }).sph(.03, s * .16, 1.48 + y, -1.14, '#111', { seg: 5 });
    if (sit) b.rbox(.2, .16, .75, .07, s * .36, 0, -.35, c).rbox(.2, .2, .7, .08, s * .42, 0, .65, c);
    else for (const z of [-.45, .75]) b.cyl(.09, .07, .72, s * .22, .08, z, c, { seg: 7 }).cyl(.08, .08, .1, s * .22, 0, z, '#3a2d22', { seg: 7 });
  }
  b.torus(.24, .03, 0, 1.24 + y, -.68, '#e53935', { rx: .5 }).sph(.06, 0, 1.0 + y, -.84, '#ffc107', { seg: 6 }).rod([0, 1.15 + y, .92], [.08, .55 + y * .5, 1.05], .025, c).sph(.06, .08, .5 + y * .5, 1.05, '#3a2d22', { seg: 6 });
}
export function dog(b, o = {}) {
  const c = pick(['#b98650', '#8a5a35', '#e0cda9', '#3b332c']);
  b.sph(.16, 0, .46, .05, c, { sz: 2 }).sph(.14, 0, .64, -.4, c, { sz: 1.15 }).sph(.07, 0, .6, -.56, c).sph(.03, 0, .62, -.63, '#111', { seg: 5 });
  for (const s of [-1, 1]) { b.cyl(.01, .05, .13, s * .08, .72, -.36, c, { seg: 4 }); for (const z of [-.2, .28]) { b.swing = [.7 * s * (z > 0 ? 1 : -1), .36, 0]; b.cyl(.035, .03, .36, s * .09, 0, z, c, { seg: 5 }); b.swing = null; } }
  b.rod([0, .54, .34], [.03, .78, .5], .025, c); if (o.coat) b.sph(.18, 0, .47, .06, '#a1887f', { sz: 1.3, sx: 1.1 });
}

// ---- road hazards ----------------------------------------------------------------------
const disc = (b, r, x, y, z, c, ex = 1, ez = 1) => b.cyl(r, r, .02, x, y, z, c, { seg: 12, ex, ez, flat: 1 });
export function pothole(b) {
  disc(b, .95, 0, .012, 0, '#85796a', 1, .85); disc(b, .78, 0, .02, 0, '#3a3530', 1, .85); disc(b, .56, .05, .028, .03, '#6b5b45', 1, .8); disc(b, .24, .16, .036, -.05, '#a7b4b8', 1.4, .5);
  for (let i = 0; i < 11; i++) { const a = i * .57; b.rbox(rnd(.14, .26), rnd(.06, .13), rnd(.12, .2), .03, Math.cos(a) * .9, .01, Math.sin(a) * .76, pick(['#55504a', '#6f685f', '#928778']), { ry: a }); }
}
export function manhole(b) {
  disc(b, .8, 0, .012, 0, '#8c8782'); disc(b, .55, 0, .02, 0, '#050505'); b.torus(.56, .05, 0, .04, 0, '#6f6a64', { rx: Math.PI / 2 }).rbox(.9, .07, .8, .03, .95, .02, .35, '#5b5751', { rz: .12 });
  b.rod([-.1, 0, 0], [.1, 1.25, 0], .035, '#6d4c41').rod([.05, .8, 0], [.42, 1.15, .1], .02, '#6d4c41').rod([.03, .6, 0], [-.3, 1.0, -.1], .02, '#6d4c41').box(.36, .24, .02, .28, 1.02, 0, '#e53935');
  for (let i = 0; i < 7; i++) b.sph(.13, .1 + rnd(-.35, .35), 1.15 + rnd(.3), rnd(-.2, .2), '#4b7f34', { seg: 5, sy: .6 });
}
export function breaker(b, w = 9.4) { const n = 14; for (let i = 0; i < n; i++) b.cyl(.3, .3, w / n, (i + .5) * w / n - w / 2, -.17 - w / n / 2 + .12, 0, i % 2 ? '#222222' : '#ffc917', { rz: Math.PI / 2, seg: 10 }); }
export function barricade(b) { b.surface = [.32, .05];
  b.rbox(2.05, .62, .08, .03, 0, .52, 0, '#f6c714').box(2.0, .13, .1, 0, .6, 0, '#d32f2f').box(2.0, .13, .1, 0, .94, 0, '#1e3a8a').quad('sign', 1.5, .19, 0, .74, .055, 0, signUV('police'));
  for (const s of [-1, 1]) { b.rod([s * .92, 0, .34], [s * .92, 1.16, 0], .035, '#f6c714').rod([s * .92, 0, -.34], [s * .92, 1.16, 0], .035, '#f6c714'); b.sph(.08, s * .9, 1.22, 0, '#ff9100', { layer: 'glow', seg: 7 }); b.cyl(.09, .09, .06, s * .92, 0, .34, '#222'); }
}
export function divider(b) { b.cyl(.2, .5, .75, 0, .1, 0, '#f0ebdd', { seg: 4, ex: 1.9, ez: .85, ry: 0 }); b.rbox(2, .3, .65, .06, 0, 0, 0, '#d8d3c5').rbox(1.7, .5, .3, .07, 0, .28, 0, '#d8d3c5'); for (let i = 0; i < 4; i++) b.box(.24, .3, .32, -.6 + i * .4, .42, 0, i % 2 ? '#222' : '#ffc917'); }
export function metroBoards(b) { b.surface = [.6, 0];
  for (const x of [-.78, .78]) b.rbox(1.5, 2, .08, .02, x, .1, 0, '#1565c0').box(1.5, .4, .1, x, 1.2, 0, '#ffffff').box(1.5, .1, .1, x, .3, 0, '#ffca28');
  b.quad('sign', 2.7, .36, 0, 1.22, .06, 0, signUV('kaam')).quad('sign', 1.6, .4, 0, .55, .06, 0, signUV('asuvidha'));
  for (const x of [-1.5, 0, 1.5]) { b.rod([x, 0, -.6], [x, 1.6, -.05], .04, '#888'); b.sph(.09, x, 2.2, 0, '#ff3d00', { layer: 'glow', seg: 7 }); }
}
export function trench(b) {
  b.box(2.2, .02, 3.4, 0, .012, 0, '#2a211a').cyl(.25, .25, 3.2, .3, -1.5, 0, '#c96a3a', { rx: Math.PI / 2, seg: 10 });
  for (let i = 0; i < 9; i++) b.sph(rnd(.4, .7), -.5 + rnd(-.5, .5), .12, -1.3 + i * .32, pick(['#a5744d', '#b98357', '#8a6240']), { seg: 9, sy: .95, layer: 'dirt' });
  b.sph(.8, .1, .3, -.2, '#b07a4e', { seg: 11, sy: 1.1, layer: 'dirt' });
  for (const s of [-1, 1]) for (const z of [-1.7, 1.7]) b.cyl(.03, .03, 1.05, s * 1.05, 0, z, '#d32f2f').cyl(.034, .034, .18, s * 1.05, .7, z, '#fff'); b.box(2.1, .1, .02, 0, .82, 1.7, '#ffd600').box(2.1, .1, .02, 0, .5, 1.7, '#ffd600');
  b.rod([.6, .1, .9], [.9, 1.5, .6], .03, '#8d6239').rbox(.3, .4, .04, .02, .55, 0, .95, '#78909c');
}
export function malba(b) { // rubble: low, can be hopped
  for (let i = 0; i < 26; i++) b.rbox(rnd(.15, .4), rnd(.1, .25), rnd(.15, .35), .03, rnd(-.85, .85), rnd(.18), rnd(-.5, .5), pick(['#b5533c', '#a34a34', '#9e978c', '#c9bfae', '#7f786e']), { ry: rnd(3), rx: rnd(.5) });
  b.sph(.8, 0, .02, 0, '#c9bda8', { sy: .45, seg: 11, layer: 'dirt' });
}
export function roughPatch(b, L) { // broken, unpaved stretch
  b.box(2.7, .03, L, 0, .008, 0, '#c2a27a', { layer: 'dirt', flat: 1 });
  for (let i = 0; i < L * 2.2; i++) b.cyl(rnd(.2, .6), rnd(.3, .7), .03, rnd(-1, 1), .02, rnd(-L / 2 + .6, L / 2 - .6), pick(['#8d6f4a', '#a98a62', '#6d5838']), { seg: 9, layer: 'dirt' }), i % 3 || disc(b, rnd(.15, .4), rnd(-1, 1), .045 + (i % 5) * .002, rnd(-L / 2 + .6, L / 2 - .6), pick(['#8d6f4a', '#b99b70', '#77603f', '#5f5142']), rnd(.7, 1.3), rnd(.7, 1.2));
  for (let i = 0; i < L * 5; i++) b.rbox(rnd(.06, .2), rnd(.04, .12), rnd(.06, .2), .02, rnd(-1.25, 1.25), .02, rnd(-L / 2, L / 2), pick(['#7d7468', '#9b9184', '#5c554c']), { ry: rnd(3) });
  for (const z of [-L / 2, L / 2]) for (let i = 0; i < 9; i++) b.rbox(rnd(.25, .4), .05, rnd(.2, .5), .02, -1.2 + i * .3, .01, z + rnd(-.15, .15), '#4b4b4e', { ry: rnd(1) });
}
export function water(b, L) {
  b.cyl(1.3, 1.3, .02, 0, .02, 0, '#7c7a63', { seg: 18, ez: L / 2.6, flat: 1 }).cyl(1.12, 1.12, .02, 0, .028, 0, '#93a09c', { seg: 18, ez: L / 2.7, flat: 1 });
  for (let i = 0; i < 9; i++) disc(b, rnd(.15, .4), rnd(-.7, .7), .045, rnd(-L / 2 + 1, L / 2 - 1), '#c3d3d8', rnd(1, 1.6), .35);
  b.rbox(.3, .05, .2, .02, .4, .05, .8, '#e53935', { ry: .5 }).rbox(.2, .06, .12, .02, -.5, .05, -1, '#fff', { ry: 1 });
}
export function wires(b, w = 9.6) { // low tangle: duck
  for (const s of [-1, 1]) b.cyl(.09, .12, 5.6, s * w / 2, 0, 0, '#7c8288').rbox(.5, .7, .3, .04, s * w / 2, 2.6, .1, '#56616a').rod([s * w / 2 - s * .1, 4.9, 0], [s * w / 2 - s * 1.2, 5, 0], .04, '#7c8288');
  for (let i = 0; i < 15; i++) { const y = rnd(3.2, 4.6), sag = y - rnd(1.62, 2.35); b.wire([-w / 2, y, rnd(-.25, .25)], [w / 2, y + rnd(-.4, .4), rnd(-.25, .25)], sag, rnd(.018, .04), pick(['#111', '#1b1b1b', '#26211f', '#3a1f1f']), 10); }
  for (let i = 0; i < 9; i++) b.torus(rnd(.14, .28), .025, rnd(-w / 2 + 1, w / 2 - 1), rnd(1.95, 2.4), 0, '#151515');
  for (let i = 0; i < 13; i++) { const t = i / 12, x = lerp(-w / 2, w / 2, t); b.box(.34, .3, .02, x, 3.55 - 5.6 * t * (1 - t) - .15, .32, i % 2 ? '#ffd600' : '#ff1744', { layer: 'glow', rz: .785 }); }
}
export function shaadiGate(b, w = 9.6) { // low banner on a wedding gate: duck
  for (const s of [-1, 1]) { b.cyl(.2, .24, 4.4, s * w / 2, 0, 0, '#ad1457').sph(.34, s * w / 2, 4.6, 0, '#ffd54f'); for (let i = 0; i < 9; i++) b.sph(.13, s * w / 2, .5 + i * .45, .22, i % 2 ? '#ff9800' : '#ffc107', { seg: 6 }); }
  b.box(w, 1.5, .1, 0, 2.95, 0, '#c2185b').box(w, .12, .13, 0, 2.95, 0, '#ffd54f').box(w, .12, .13, 0, 4.35, 0, '#ffd54f').quad('sign', 5.6, 1.1, 0, 3.15, .07, 0, signUV('shaadi'));
  for (let i = 0; i < 25; i++) { const x = -w / 2 + .3 + i * (w - .6) / 24, n = 3 + (i % 3); for (let k = 0; k < n; k++) b.sph(.085, x, 2.85 - k * .19, .02, (i + k) % 2 ? '#ff9800' : '#ffd54f', { seg: 5 }); }
}
export function baraat(b, w = 2) { b.surface = [.6, 0]; // wedding procession
  b.place(0, 0, -.8, 0, 1.12, q => { q.sph(.42, 0, 1.12, .1, '#f5f2ec', { sz: 1.7 }).rod([0, 1.25, -.5], [0, 1.85, -.95], .17, '#f5f2ec', { seg: 8 }).sph(.17, 0, 1.92, -1.1, '#f5f2ec', { sz: 1.6 }).rbox(.7, .5, .8, .1, 0, 1.12, .1, '#c2185b').box(.72, .06, .82, 0, 1.12, .1, '#ffd54f').cyl(.01, .06, .4, 0, 2.05, -.95, '#e53935'); for (const s of [-1, 1]) for (const z of [-.4, .6]) q.cyl(.07, .06, .95, s * .2, 0, z, '#f5f2ec'); q.place(0, 1.05, .1, 0, 1, r => person(r, { sit: 1, kind: 'kurta', top: '#fff3d6', low: '#fff3d6', cap: 'sehra', arms: 'front' })); });
  const spots = [[-1.1, .6], [1.1, .4], [-1.2, -1.4], [1.2, -1.5], [-.5, 1.9], [.6, 1.7], [0, 2.5]];
  spots.forEach(([x, z], i) => b.place(x * w / 2, 0, z, i > 3 ? Math.PI * (i % 2) : 0, 1, q => { person(q, i < 4 ? { top: '#c62828', low: '#fff', cap: 'pagdi', capc: '#ffd54f', arms: 'front' } : { ...(i % 2 ? LOOKS.shaadi_shopper : {}), top: CLOTH[i], arms: 'up' }); if (i < 2) q.cyl(.26, .26, .3, 0, 1, -.42, '#ffd54f', { rx: Math.PI / 2 }).cyl(.27, .27, .05, 0, 1.12, -.42, '#d32f2f', { rx: Math.PI / 2 }); else if (i < 4) q.cyl(.17, .03, .5, 0, 1.2, -.6, '#ffc107', { rx: Math.PI / 2 }); }));
  for (const s of [-1, 1]) { b.rod([s * w * .72, 0, -.2], [s * w * .72, 2.5, -.2], .03, '#b0bec5'); for (let k = 0; k < 5; k++) b.sph(.1, s * w * .72 + Math.cos(k * 1.26) * .22, 2.55, -.2 + Math.sin(k * 1.26) * .22, '#fff3b0', { layer: 'glow', seg: 6 }); }
}

// ---- pickups --------------------------------------------------------------------------------
export function chai(b) { b.cyl(.34, .24, .62, 0, 0, 0, '#c97b4a', { seg: 14 }).cyl(.3, .3, .04, 0, .58, 0, '#8d4a22', { seg: 14 }).torus(.33, .04, 0, .62, 0, '#dd9562', { rx: Math.PI / 2 }).torus(.3, .025, 0, .3, 0, '#a85f33', { rx: Math.PI / 2 }); }
export function battery(b) { b.rbox(.62, .6, .42, .06, 0, .05, 0, '#26a65b').rbox(.64, .2, .44, .05, 0, .5, 0, '#1b1f23').cyl(.06, .06, .12, -.18, .68, 0, '#e53935').cyl(.06, .06, .12, .18, .68, 0, '#90a4ae').box(.12, .24, .02, .05, .28, .22, '#fff176', { layer: 'glow', rz: -.5 }).box(.12, .24, .02, -.04, .14, .22, '#fff176', { layer: 'glow', rz: -.5 }); }
export function nimbu(b) { b.rod([0, 0, 0], [0, 1.25, 0], .015, '#222').sph(.25, 0, .5, 0, '#fdd835', { sy: 1.15 }).sph(.06, 0, .2, 0, '#fdd835'); for (let i = 0; i < 7; i++) b.cyl(.015, .055, .5, (i - 3) * .09, .72 + (i % 2) * .05, 0, i % 3 ? '#43a047' : '#d32f2f', { rz: (i - 3) * .17 + Math.PI, seg: 6 }); }
export function magnet(b) { b.torus(.3, .1, 0, .55, 0, '#e53935', { arc: Math.PI }).cyl(.1, .1, .3, -.3, .25, 0, '#e53935').cyl(.1, .1, .3, .3, .25, 0, '#e53935').cyl(.105, .105, .13, -.3, .12, 0, '#eceff1').cyl(.105, .105, .13, .3, .12, 0, '#eceff1'); }
export function upi(b) { b.rbox(.95, 1.15, .12, .05, 0, 0, 0, '#5e35b1').quad('sign', .74, .74, 0, .28, .065, 0, signUV('qr')).box(.8, .13, .13, 0, .07, 0, '#ffd54f').box(.95, .04, .14, 0, 1.11, 0, '#fff', { layer: 'glow' }); }
export function letter(b, i) { b.cyl(.48, .48, .1, 0, .45, 0, '#d81b60', { rx: Math.PI / 2, seg: 20 }).torus(.48, .06, 0, .5, 0, '#ffd54f').quad('sign', .62, .62, 0, .19, .06, 0, signUV('L' + i)); }
export function stopGate(b, drop) { // kerbside marker for picking up or dropping
  const c = drop ? '#2ef06f' : '#ffd21f';
  b.torus(1.15, .06, 0, .06, 0, c, { rx: Math.PI / 2, layer: 'glow' }).torus(.8, .035, 0, .06, 0, c, { rx: Math.PI / 2, layer: 'glow' });
  for (const s of [-1, 1]) b.cyl(.05, .05, 3, s * 1.25, 0, 0, '#eceff1').box(.1, .5, .1, s * 1.25, 2.4, 0, c, { layer: 'glow' });
  b.rbox(2.6, .62, .1, .05, 0, 2.75, 0, drop ? '#0a7a35' : '#c62828').quad('sign', 2.3, .56, 0, 2.78, .06, 0, signUV(drop ? 'drop' : 'pick'));
}
