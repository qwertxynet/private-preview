// Every sound in the instrument, made with Web Audio. No recordings are used.
export let ac, master, wet, dry;
const mtof = m => 440 * 2 ** ((m - 69) / 12);
export const user = {};   // id -> {name, buf}
export function boot() {
  if (ac) { if (ac.state !== 'running') ac.resume(); return; }
  ac = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
  master = ac.createGain(); master.gain.value = .75;
  const lim = ac.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 8; lim.attack.value = .004; lim.release.value = .18;
  dry = ac.createGain(); wet = ac.createConvolver(); const wg = ac.createGain(); wg.gain.value = .22;
  const n = ac.sampleRate * 2, ir = ac.createBuffer(2, n, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { const t = i / n; lp += (Math.random() * 2 - 1 - lp) * (.65 - .5 * t); d[i] = lp * (1 - t) ** 3; } }
  wet.buffer = ir; dry.connect(master); dry.connect(wet); wet.connect(wg); wg.connect(master); master.connect(lim); lim.connect(ac.destination); ac.resume();
}
const buf = (sec, fn) => { const n = Math.round(ac.sampleRate * sec), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); fn(d, ac.sampleRate, n); return b; };
const cache = {};
// a plucked string: a burst of noise going round a delay line, with the exact length tuned by an all pass filter
export function pluckBuf(m) {
  return cache['p' + m] ??= buf(m < 52 ? 3.4 : 2.6, (d, sr, n) => {
    const f = mtof(m), per = sr / f - .5, N = Math.floor(per - .2), fr = per - N, a = (1 - fr) / (1 + fr), line = new Float32Array(N); let lp = 0;
    for (let i = 0; i < N; i++) { const w = Math.random() * 2 - 1; lp += (w - lp) * .55; line[i] = lp; }
    const p = Math.floor(N * .18), src = line.slice(); for (let i = 0; i < N; i++) line[i] = src[i] - src[(i + p) % N] * .85;
    const damp = .5 ** (1 / (f * (m < 52 ? 1.0 : .62))); let z = 0, ap = 0, xp = 0, i = 0;
    for (let k = 0; k < n; k++) { const x = line[i], s = (x + z) * .5 * damp; z = x; const y = a * s + xp - a * ap; xp = s; ap = y; line[i] = y; d[k] = x; i = (i + 1) % N; }
    let mx = 0; for (const v of d) mx = Math.max(mx, Math.abs(v)); for (let k = 0; k < n; k++) d[k] *= .8 / mx * Math.min(1, (n - k) / 2000);
  });
}
const drum = {
  kick: () => buf(.45, (d, sr) => { let ph = 0; for (let i = 0; i < d.length; i++) { const t = i / sr; ph += 2 * Math.PI * (46 + 120 * Math.exp(-t * 34)) / sr; d[i] = Math.sin(ph) * Math.exp(-t * 8.5) + (Math.random() - .5) * .5 * Math.exp(-t * 300); } }),
  snare: () => buf(.32, (d, sr) => { let h = 0; for (let i = 0; i < d.length; i++) { const t = i / sr, w = Math.random() * 2 - 1; h += (w - h) * .3; d[i] = (w - h) * .55 * Math.exp(-t * 15) + Math.sin(2 * Math.PI * 188 * t) * .55 * Math.exp(-t * 26); } }),
  hat: () => buf(.12, (d, sr) => { let h = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; h += (w - h) * .7; d[i] = (w - h) * 1.1 * Math.exp(-i / sr * 55); } }),
  knock: () => buf(.2, (d, sr) => { for (let i = 0; i < d.length; i++) { const t = i / sr; d[i] = (Math.sin(2 * Math.PI * 410 * t) * .7 + Math.sin(2 * Math.PI * 655 * t) * .4) * Math.exp(-t * 38); } }) };
export const DRUMS = { kick: 'Kick', snare: 'Snare', hat: 'Hat', knock: 'Wood knock' };
const bufOf = id => user[id]?.buf || (cache[id] ??= drum[id]?.());
function shot(b, at, g, rate = 1) { const s = ac.createBufferSource(), v = ac.createGain(); s.buffer = b; s.playbackRate.value = rate; v.gain.value = g; s.connect(v); v.connect(dry); s.start(at); return { s, v }; }
export function hit(id, at = ac.currentTime, g = .9) { const b = bufOf(id); if (b) shot(b, at, g); }
export function tick(at, hi) { const o = ac.createOscillator(), v = ac.createGain(); o.frequency.value = hi ? 1600 : 1100; v.gain.setValueAtTime(.16, at); v.gain.exponentialRampToValueAtTime(.001, at + .05); o.connect(v); v.connect(master); o.start(at); o.stop(at + .06); }
/** Starts a note. Returns {bend(cents, at), stop(at)}. */
export function note(kind, m, at = ac.currentTime, g = 1) {
  const v = ac.createGain(), all = []; v.connect(dry);
  const end = (at2, rel) => { const t = Math.max(at2 ?? ac.currentTime, at + .02); v.gain.cancelScheduledValues(t); v.gain.setTargetAtTime(0, t, rel); all.forEach(o => { try { o.stop(t + rel * 7) } catch { } }); };
  const bend = (c, t = ac.currentTime) => all.forEach(o => o.detune?.setTargetAtTime((o.base || 0) + c, t, .012));
  if (kind === 'Guitar' || user[kind]) {
    const u = user[kind], s = ac.createBufferSource(); s.buffer = u ? u.buf : pluckBuf(m); if (u) s.playbackRate.value = 2 ** ((m - 60) / 12); v.gain.value = (u ? .8 : .62) * g; s.connect(v); s.start(at); all.push(s);
    return { bend, stop: t => end(t, u ? .05 : .16) };
  }
  const f = mtof(m);
  if (kind === 'Cello') {
    const lp = ac.createBiquadFilter(), p1 = ac.createBiquadFilter(), p2 = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.min(6000, f * 5 + 700); lp.Q.value = .4; p1.type = p2.type = 'peaking'; p1.frequency.value = 260; p1.gain.value = 5; p1.Q.value = 1.2; p2.frequency.value = 620; p2.gain.value = 4; p2.Q.value = 1.4;
    for (const c of [-4, 4]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = c; o.base = c; o.connect(lp); o.start(at); all.push(o); }
    lp.connect(p1); p1.connect(p2); p2.connect(v); v.gain.setValueAtTime(0, at); v.gain.linearRampToValueAtTime(.17 * g, at + .11); return { bend, stop: t => end(t, .09), level: x => v.gain.setTargetAtTime(.2 * x, ac.currentTime, .05) };
  }
  // Piano: a warm electric piano, one sine bending another
  const o = ac.createOscillator(), mo = ac.createOscillator(), mg = ac.createGain(), hm = ac.createOscillator(), hg = ac.createGain(); o.frequency.value = f; mo.frequency.value = f; hm.frequency.value = f * 7; mg.gain.setValueAtTime(f * 1.5, at); mg.gain.exponentialRampToValueAtTime(f * .12, at + 1.2); hg.gain.setValueAtTime(.12, at); hg.gain.exponentialRampToValueAtTime(.0005, at + .22);
  mo.connect(mg); mg.connect(o.frequency); o.connect(v); hm.connect(hg); hg.connect(v); [o, mo, hm].forEach(x => { x.start(at); all.push(x); });
  v.gain.setValueAtTime(0, at); v.gain.linearRampToValueAtTime(.36 * g, at + .004); v.gain.setTargetAtTime(.05 * g, at + .01, .8); return { bend, stop: t => end(t, .1) };
}
// drones: free reeds that sound only while there is air
const reeds = {}; let wave;
export function reed(n, on) {
  if (on && !reeds[n]) {
    wave ??= ac.createPeriodicWave(new Float32Array(20), new Float32Array([0, 1, .72, .62, .4, .36, .3, .2, .17, .15, .1, .09, .07, .06, .05, .04, .03, .03, .02, .02]));
    const g = ac.createGain(), lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1500; g.gain.value = 0; lp.connect(g); g.connect(dry);
    const os = [-3.2, 2.6].map(c => { const o = ac.createOscillator(); o.setPeriodicWave(wave); o.frequency.value = mtof(48 + n); o.detune.value = c; o.connect(lp); o.start(); return o; }); reeds[n] = { g, lp, os };
  } else if (!on && reeds[n]) { const r = reeds[n]; delete reeds[n]; r.g.gain.setTargetAtTime(0, ac.currentTime, .05); r.os.forEach(o => o.stop(ac.currentTime + .4)); }
}
export function breath(a) { const k = Object.values(reeds), t = ac?.currentTime; for (const r of k) { r.g.gain.setTargetAtTime(.11 * a / Math.sqrt(Math.max(1, k.length)), t, .06); r.lp.frequency.setTargetAtTime(500 + 1900 * a, t, .06); r.os.forEach((o, i) => o.detune.setTargetAtTime((i ? 2.6 : -3.2) - 9 * (1 - Math.min(1, a * 2)), t, .1)); } }
let lead; export const auxOn = () => !!lead;
export function aux(b, on, done) { if (lead) { lead.s.onended = null; lead.s.stop(); lead = null; } if (on && b) { lead = { ...shot(b, ac.currentTime, .8), at: ac.currentTime, b }; lead.s.onended = () => { lead = null; done(); }; } }
export function slice(b, from, sec) { const sr = b.sampleRate, a = Math.floor(from * sr), n = Math.min(b.length - a, Math.floor(sec * sr)); if (n < 200) return null; const o = ac.createBuffer(b.numberOfChannels, n, sr); for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c).slice(a, a + n); for (let i = 0; i < 200; i++) { d[i] *= i / 200; d[n - 1 - i] *= i / 200; } o.copyToChannel(d, c); } return o; }
export const auxPos = () => lead ? ac.currentTime - lead.at : 0;
