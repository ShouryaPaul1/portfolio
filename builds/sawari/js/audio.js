// Sound: synthesised horns and street noises, a few CC0 effects, and the radio.
import { TRACKS } from './data.js';
import { rnd, pick } from './kit.js';
let ctx, out, sfx, mus, hum, humG, amb, buf = {};
export const radio = { list: [...TRACKS], i: Math.floor(Math.random() * TRACKS.length), el: null, onchange: null };
export const vol = { music: .55, sfx: .8, mute: false };
export function unlock() {
  if (ctx) { ctx.resume(); return; }
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  out = ctx.createDynamicsCompressor(); out.connect(ctx.destination); sfx = ctx.createGain(); mus = ctx.createGain(); sfx.connect(out); mus.connect(out);
  hum = ctx.createOscillator(); hum.type = 'sawtooth'; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = 1.4; humG = ctx.createGain(); humG.gain.value = 0; hum.connect(f).connect(humG).connect(sfx); hum.start();
  const n = ctx.createBufferSource(); n.buffer = noise(3); n.loop = true; const nf = ctx.createBiquadFilter(); nf.type = 'lowpass'; nf.frequency.value = 420; amb = ctx.createGain(); amb.gain.value = .05; n.connect(nf).connect(amb).connect(sfx); n.start();
  for (const k of ['crash_1', 'crash_2', 'tire_screech', 'siren_police', 'coin_bag', 'horn_car_1', 'horn_car_2', 'horn_car_3', 'horn_car_4', 'metal_hit_1']) fetch('sfx/' + k + '.mp3').then(r => r.arrayBuffer()).then(b => ctx.decodeAudioData(b)).then(b => buf[k] = b).catch(() => { });
  levels(); play(radio.i);
}
export function levels() { if (!ctx) return; sfx.gain.value = vol.mute ? 0 : vol.sfx; if (radio.el) radio.el.volume = vol.mute ? 0 : vol.music * radio.duck; }
radio.duck = 1;
export function duck(v) { radio.duck = v; levels(); }
export function play(i) {
  radio.i = (i + radio.list.length) % radio.list.length; const t = radio.list[radio.i];
  if (!radio.el) { radio.el = new Audio(); radio.el.addEventListener('ended', () => play(radio.i + 1)); radio.el.addEventListener('error', () => { if ((radio.fail = (radio.fail || 0) + 1) < 6) setTimeout(() => play(radio.i + 1), 800); }); radio.el.addEventListener('playing', () => radio.fail = 0); }
  radio.el.src = t.file; levels(); radio.el.play().catch(() => { }); radio.onchange && radio.onchange(t);
}
export const next = () => play(radio.i + 1);
export function pauseMusic(p) { if (radio.el) p ? radio.el.pause() : radio.el.play().catch(() => { }); }
export function addSongs(files) { // the player's own files stay on their device
  const add = [...files].filter(f => f.type.startsWith('audio')).map(f => ({ file: URL.createObjectURL(f), name: f.name.replace(/\.[^.]+$/, ''), own: true })); if (!add.length) return 0;
  const at = radio.list.length; radio.list.push(...add); play(at); return add.length;
}
function noise(s) { const b = ctx.createBuffer(1, ctx.sampleRate * s, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; }
function tone(f, t, d, g, type = 'sine', f2) { const o = ctx.createOscillator(), a = ctx.createGain(), n = ctx.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, n); if (f2) o.frequency.exponentialRampToValueAtTime(f2, n + d); a.gain.setValueAtTime(0, n); a.gain.linearRampToValueAtTime(g, n + .012); a.gain.setValueAtTime(g, n + d * .7); a.gain.linearRampToValueAtTime(0, n + d); o.connect(a).connect(sfx); o.start(n); o.stop(n + d + .02); }
function hiss(t, d, g, f, f2) { const s = ctx.createBufferSource(), q = ctx.createBiquadFilter(), a = ctx.createGain(), n = ctx.currentTime + t; s.buffer = noise(d + .05); q.type = 'bandpass'; q.frequency.setValueAtTime(f, n); if (f2) q.frequency.exponentialRampToValueAtTime(f2, n + d); a.gain.setValueAtTime(g, n); a.gain.exponentialRampToValueAtTime(.001, n + d); s.connect(q).connect(a).connect(sfx); s.start(n); }
const sample = (k, g = .6, r = 1) => { if (!buf[k]) return; const s = ctx.createBufferSource(), a = ctx.createGain(); s.buffer = buf[k]; s.playbackRate.value = r; a.gain.value = g; s.connect(a).connect(sfx); s.start(); };
// multi-tone pressure horns in the style of highway trucks
const HORNS = [[[0, .16], [4, .12], [7, .12], [12, .3]], [[7, .1], [4, .1], [7, .1], [4, .1], [0, .34]], [[0, .1], [0, .1], [5, .2], [9, .12], [5, .3]], [[12, .1], [11, .1], [12, .1], [7, .1], [9, .1], [12, .32]], [[0, .09], [3, .09], [7, .09], [10, .09], [12, .09], [10, .09], [7, .3]]];
export const S = {
  horn(i = 0) { let t = 0; for (const [n, d] of HORNS[i % 5]) { const f = 349 * 2 ** (n / 12); tone(f, t, d * .95, .13, 'sawtooth'); tone(f * 1.26, t, d * .95, .08, 'sawtooth'); tone(f * .5, t, d * .95, .07, 'square'); t += d; } },
  coin(n = 0) { tone(1040 * 2 ** (Math.min(n, 12) / 12), 0, .07, .07, 'triangle'); tone(1560 * 2 ** (Math.min(n, 12) / 12), .05, .14, .06, 'triangle'); },
  cash() { sample('coin_bag', .7); tone(880, 0, .1, .08, 'triangle'); tone(1320, .1, .22, .08, 'triangle'); }, upi() { [659, 880, 1318].forEach((f, i) => tone(f, i * .09, .2, .1, 'sine')); },
  hop() { tone(260, 0, .2, .1, 'triangle', 620); }, land() { hiss(0, .12, .25, 240); sample('metal_hit_1', .12, .8); }, duck() { tone(420, 0, .2, .07, 'triangle', 170); }, move() { hiss(0, .13, .09, 1500, 600); },
  bump() { sample('metal_hit_1', .5, .7); hiss(0, .2, .4, 200); }, crash() { sample(pick(['crash_1', 'crash_2']), .9); sample('tire_screech', .3); }, shove() { sample('metal_hit_1', .6); tone(200, 0, .25, .12, 'square', 700); },
  near() { hiss(0, .22, .2, 900, 3200); tone(740, .02, .09, .07, 'triangle'); tone(1110, .1, .12, .07, 'triangle'); }, power() { [523, 659, 784, 1046].forEach((f, i) => tone(f, i * .06, .14, .09, 'square')); }, letter() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, i * .07, .2, .08, 'triangle')); },
  whistle() { for (let i = 0; i < 14; i++) tone(i % 2 ? 2700 : 2450, i * .035, .036, .06, 'square'); }, siren() { sample('siren_police', .3); }, moo() { tone(150, 0, .9, .12, 'sawtooth', 112); tone(300, .05, .8, .04, 'sawtooth', 210); }, bark() { for (const t of [0, .2]) { tone(520, t, .09, .14, 'square', 260); hiss(t, .08, .2, 900); } },
  car() { sample('horn_car_' + (1 + Math.floor(rnd(4))), rnd(.08, .2), rnd(.9, 1.2)); }, bell() { for (const t of [0, .12]) tone(2100, t, .16, .04, 'sine'); }, train() { hiss(0, 2.6, .22, 140, 260); hiss(.6, 1.6, .06, 2200, 1200); }, haggle() { tone(620, 0, .05, .06, 'square'); }, no() { tone(300, 0, .14, .1, 'square', 200); tone(200, .14, .22, .1, 'square', 130); }, zap() { for (let i = 0; i < 7; i++) hiss(i * .05, .04, .4, 3000); },
};
for (const k in S) { const f = S[k]; S[k] = (...a) => { if (ctx && !vol.mute) try { f(...a); } catch { } }; }
export function engine(speed, on, battery) { if (!ctx) return; const n = ctx.currentTime; hum.frequency.setTargetAtTime(70 + speed * 11, n, .08); humG.gain.setTargetAtTime(on ? .022 + battery * .012 : 0, n, .1); amb.gain.setTargetAtTime(on ? .09 : .04, n, .4); }
