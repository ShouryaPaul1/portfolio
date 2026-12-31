// Painted textures: shop signs, number plates, building fronts, shop interiors and roads.
// All drawn here in code; all shop names are invented.
import * as THREE from 'three';
import { SIGNS } from './data.js';

const W = 2048, CW = 512, CH = 128;
const map = {}; let next = 0;
const cell = (k, sq) => { map[k] = sq === undefined ? [next % 4 * CW, (next++ / 4 | 0) * CH, CW, CH] : [sq % 16 * CH, 1920 + 0, CH, CH]; return map[k]; };
export function signUV(k) { const r = map[k] || map.plate || [0, 0, 1, 1], e = 1.5; return [(r[0] + e) / W, 1 - (r[1] + r[3] - e) / W, (r[0] + r[2] - e) / W, 1 - (r[1] + e) / W]; }
export const numUV = i => signUV('n' + (i % 8));
export const facadeUV = i => { const e = 2, x = i % 4 * 512, y = (i / 4 | 0) * 512; return [(x + e) / W, 1 - (y + 512 - e) / W, (x + 512 - e) / W, 1 - (y + e) / W]; };
const canvas = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const HEAD = '"Baloo 2","Noto Sans Devanagari",sans-serif', FAT = 'Modak,"Baloo 2",sans-serif', COND = 'Khand,"Baloo 2",sans-serif';

function fit(g, t, x, y, w, size, font, wt = 800) { do g.font = `${wt} ${size}px ${font}`; while (g.measureText(t).width > w && --size > 9); g.fillText(t, x, y); return size; }
function shopSign(g, [x, y, w, h], s) {
  const [main, sub, bg, fg, ac] = s;
  const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, bg); gr.addColorStop(1, bg); g.fillStyle = gr; g.fillRect(x, y, w, h);
  g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x, y, w, h * .42);
  g.strokeStyle = ac; g.lineWidth = 7; g.strokeRect(x + 7, y + 7, w - 14, h - 14);
  g.fillStyle = ac; g.fillRect(x + 11, y + h - 40, w - 22, 28);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 8; g.lineJoin = 'round'; g.strokeStyle = 'rgba(0,0,0,.35)'; g.fillStyle = fg;
  const sz = fit(g, main, x + w / 2, y + 50, w - 46, 68, HEAD); if ('#ffffff#ffd21f#fff3d6#ff5252#ff7043'.includes(fg)) g.strokeText(main, x + w / 2, y + 53); g.fillText(main, x + w / 2, y + 50);
  g.fillStyle = bg; fit(g, sub, x + w / 2, y + h - 25, w - 50, 26, HEAD, 700);
}
function band(g, r, bg, fg, text, o = {}) {
  const [x, y, w, h] = r; g.fillStyle = bg; g.fillRect(x, y, w, h);
  if (o.border) { g.strokeStyle = o.border; g.lineWidth = o.bw || 8; g.strokeRect(x + 6, y + 6, w - 12, h - 12); }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = fg;
  const lines = [].concat(text), lh = h / (lines.length + .35);
  lines.forEach((t, i) => fit(g, t, x + w / 2, y + lh * (i + .72), w - (o.pad || 34), Math.min(o.size || 86, lh * 1.05), o.font || HEAD));
}
function flower(g, x, y, r, c) { for (let i = 0; i < 7; i++) { g.fillStyle = c; g.beginPath(); g.arc(x + Math.cos(i * .9) * r * .6, y + Math.sin(i * .9) * r * .6, r * .42, 0, 7); g.fill(); } g.fillStyle = '#ffd21f'; g.beginPath(); g.arc(x, y, r * .35, 0, 7); g.fill(); }

export const signList = {};
export function makeSigns() {
  const [c, g] = canvas(W); g.fillStyle = '#888'; g.fillRect(0, 0, W, W);
  for (const a in SIGNS) signList[a] = SIGNS[a].map((s, i) => { const k = a + i; shopSign(g, cell(k), s); return k; });
  const backs = [['Speed kam, izzat zyada'], ['Dheere chalo,', 'EMI baaki hai'], ['Dil reserve hai,', 'seat khaali hai'], ['Chipak mat pagle,', 'current hai'], ['Overtake karega?', 'Laal batti pe milenge']];
  backs.forEach((t, i) => { const r = cell('back' + i); band(g, r, ['#0d47a1', '#b71c1c', '#1b5e20', '#4a148c', '#bf360c'][i], '#ffe14d', t, { border: '#ff5fa2', pad: 110 }); flower(g, r[0] + 38, r[1] + 64, 26, '#ff4f79'); flower(g, r[0] + r[2] - 38, r[1] + 64, 26, '#ff4f79'); });
  band(g, cell('visor'), '#ffd21f', '#b71c1c', 'दिल्ली एक्सप्रेस', { border: '#b71c1c' });
  band(g, cell('visor2'), '#1565c0', '#fff', 'शुभ यात्रा', { border: '#ffd21f' });
  band(g, cell('plate'), '#fdd835', '#111', 'DL 0E 0420', { border: '#111', bw: 5, font: COND, size: 110 });
  band(g, cell('busback'), '#fdd835', '#111', ['कृपया दूरी बनाए रखें', 'KEEP DISTANCE'], { font: COND });
  band(g, cell('bus1'), '#111', '#ffab00', '420  लाल क़िला', { font: COND }); band(g, cell('bus2'), '#111', '#ffab00', '729  चाँदनी चौक', { font: COND }); band(g, cell('bus3'), '#111', '#ffab00', 'EXPRESS  उत्तम नगर', { font: COND });
  let r = cell('truck'); band(g, r, '#ffd21f', '#c62828', ['HORN  OK  PLEASE', 'फिर मिलेंगे'], { border: '#1565c0', font: HEAD, pad: 120 }); flower(g, r[0] + 40, r[1] + 64, 30, '#e91e63'); flower(g, r[0] + r[2] - 40, r[1] + 64, 30, '#e91e63');
  band(g, cell('truck2'), '#2f7d5a', '#fff176', 'जय किसान', { border: '#ffd21f' });
  band(g, cell('pani'), '#e8eef0', '#01579b', ['पीने का पानी', 'WATER TANKER']);
  band(g, cell('police'), '#1e3a8a', '#fff', 'यातायात पुलिस', { font: COND, size: 110 });
  band(g, cell('momo'), '#e53935', '#fff', 'MOMO EXPRESS');
  band(g, cell('kaam'), '#fff', '#0d47a1', ['काम चालू है', 'METRO WORK IN PROGRESS'], { font: COND });
  band(g, cell('asuvidha'), '#1565c0', '#fff', 'असुविधा के लिए खेद है', { font: COND });
  band(g, cell('shaadi'), '#c2185b', '#fff59d', ['पिंकी ❤ बंटी', 'शुभ विवाह'], { border: '#ffd54f', font: HEAD });
  band(g, cell('drop'), '#0a7a35', '#fff', 'उतरो · DROP'); band(g, cell('pick'), '#c62828', '#fff', 'सवारी · PICKUP');
  band(g, cell('g_chandni'), '#0b6b3a', '#fff', ['चाँदनी चौक ↑', 'CHANDNI CHOWK'], { border: '#fff', bw: 5, font: COND });
  band(g, cell('g_metro'), '#0b6b3a', '#fff', ['मेट्रो पिलर रोड ↑', 'METRO PILLAR ROAD'], { border: '#fff', bw: 5, font: COND });
  band(g, cell('g_fog'), '#0b6b3a', '#fff', ['सर्दी का कोहरा ↑', 'KOHRA ZONE · DHEERE CHALEIN'], { border: '#fff', bw: 5, font: COND });
  // square cells along the bottom row
  'DILLI'.split('').forEach((ch, i) => band(g, cell('L' + i, i), '#d81b60', '#fff', ch, { font: FAT, size: 130, pad: 10 }));
  r = cell('qr', 5); g.fillStyle = '#fff'; g.fillRect(...r); g.fillStyle = '#111'; for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) if (Math.random() < .5) g.fillRect(r[0] + 10 + i * 9, r[1] + 10 + j * 9, 9, 9);
  for (const [a, b] of [[10, 10], [82, 10], [10, 82]]) { g.fillStyle = '#fff'; g.fillRect(r[0] + a, r[1] + b, 36, 36); g.strokeStyle = '#111'; g.lineWidth = 7; g.strokeRect(r[0] + a + 5, r[1] + b + 5, 27, 27); g.fillStyle = '#111'; g.fillRect(r[0] + a + 13, r[1] + b + 13, 11, 11); }
  [626, 627, 428, 753, 420, 101, 302, 555].forEach((n, i) => band(g, cell('n' + i, 6 + i), '#fdd835', '#111', ['P', '' + n], { font: COND, size: 80, pad: 14, border: '#111', bw: 4 }));
  return tex(c);
}
function tex(c, rep) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }

// photographed surfaces (Poly Haven, CC0) and building fronts baked from 3D scenes
export async function loadSurfaces() {
  const l = new THREE.TextureLoader(), get = async (f, c) => { const t = await l.loadAsync('tex/' + f + '.jpg'); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (c) t.colorSpace = THREE.SRGBColorSpace; return t; }, o = {};
  await Promise.all(['chandni', 'metro', 'fog', 'build'].map(async n => { const [map, normal, rough] = await Promise.all([get(n + '_c', 1), get(n + '_n'), get(n + '_r')]); o[n] = { map, normal, rough }; }));
  await Promise.all(['conc', 'pave', 'brick', 'dirt', 'plaster'].map(async n => { const [map, normal] = await Promise.all([get(n + '_c', 1), get(n + '_n')]); o[n] = { map, normal }; }));
  for (const t of Object.values(o.build)) t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return o;
}
export function leafTex() { // a spray of neem-like leaves on thin twigs
  const [c, g] = canvas(256); g.clearRect(0, 0, 256, 256); g.lineCap = 'round';
  for (let t = 0; t < 7; t++) { let x = 128, y = 128; const a0 = t / 7 * 6.283 + Math.random() * .6; let a = a0; for (let i = 0; i < 8; i++) { const nx = x + Math.cos(a) * 15, ny = y + Math.sin(a) * 15; g.strokeStyle = '#5b4a30'; g.lineWidth = 3 - i * .3; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke(); x = nx; y = ny; a += (Math.random() - .5) * .5; for (const s of [-1, 1]) for (let k = 0; k < 2; k++) { const la = a + s * (.7 + Math.random() * .6), L = 13 + Math.random() * 10, v = 150 + Math.random() * 100; g.save(); g.translate(x, y); g.rotate(la); g.fillStyle = `rgb(${v * .82 | 0},${v | 0},${v * .6 | 0})`; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(L * .5, -L * .34, L, 0); g.quadraticCurveTo(L * .5, L * .34, 0, 0); g.fill(); g.strokeStyle = 'rgba(40,60,20,.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, 0); g.lineTo(L * .9, 0); g.stroke(); g.restore(); } } }
  return tex(c);
}
export function glowTex(soft) { const [c, g] = canvas(64); g.fillStyle = '#000'; if (soft) g.fillRect(0, 0, 64, 64); const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(soft ? .55 : .25, `rgba(255,255,255,${soft ? .62 : .45})`); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return tex(c); }
