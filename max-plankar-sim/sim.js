import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import * as S from './sound.js';
const $ = i => document.getElementById(i), say = t => { $('say').textContent = t; }, NAME = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'], nm = m => NAME[m % 12] + (Math.floor(m / 12) - 1), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rad = THREE.MathUtils.degToRad;

// ---- scene
const cv = $('c'), rn = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); rn.setPixelRatio(Math.min(devicePixelRatio, 1.75)); rn.toneMapping = THREE.ACESFilmicToneMapping; rn.toneMappingExposure = .82; rn.shadowMap.enabled = true; rn.shadowMap.type = THREE.PCFSoftShadowMap; rn.shadowMap.autoUpdate = false;
const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, .1, 60); sc.environment = new THREE.PMREMGenerator(rn).fromScene(new RoomEnvironment(), .03).texture; sc.environmentIntensity = .42;
const sun = new THREE.DirectionalLight('#ffe0b8', 3.1); sun.position.set(-4.4, 5.6, -1.2); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -3.2, right: 3.2, top: 3.2, bottom: -3.2, near: 1, far: 14 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .012; sun.shadow.radius = 5; sc.add(sun);
const fill = new THREE.DirectionalLight('#dfeaff', .9); fill.position.set(3.4, 3.2, 4.4); sc.add(fill);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: .2, color: '#3a2413' })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; sc.add(floor);
const VIEW = { front: [15, 36, 9.5, 0, .92, -.2], top: [0, 66, 7.4, 0, .45, 0], play: [0, 72, 5.4, 0, .4, .1], back: [150, 20, 8.6, 0, 1, -.6], ports: [62, 18, 5, 1.2, .4, -.35] };
const oc = new OrbitControls(cam, cv); oc.enableDamping = true; oc.dampingFactor = .12; oc.minDistance = 2.4; oc.maxDistance = 18; oc.maxPolarAngle = 1.54; oc.enablePan = false; oc.addEventListener('change', () => { dirty = 2; });
let dirty = 2, shadow = true, fly = null;
function pose(v) { const [a, e, d, x, y, z] = VIEW[v], k = Math.max(1, { front: 4, top: 3.35, play: 3.15, back: 4.3, ports: 2.7 }[v] / (.462 * cam.aspect) / d), t = new THREE.Vector3(x, y, z); return { t, p: t.clone().add(new THREE.Vector3(Math.sin(rad(a)) * Math.cos(rad(e)), Math.sin(rad(e)), Math.cos(rad(a)) * Math.cos(rad(e))).multiplyScalar(d * k)) }; }
let vname = 'front';
function look(v, now) { vname = v; const g = pose(v); if (now || matchMedia('(prefers-reduced-motion: reduce)').matches) { cam.position.copy(g.p); oc.target.copy(g.t); oc.update(); } else fly = { a: cam.position.clone(), b: oc.target.clone(), ...g, u: 0 }; dirty = 2; }
new ResizeObserver(() => { const r = $('stage').getBoundingClientRect(); rn.setSize(r.width, r.height, false); const first = !cam.userData.ok; cam.aspect = r.width / r.height; cam.updateProjectionMatrix(); if (first) { cam.userData.ok = 1; look('front', true); } dirty = 2; }).observe($('stage'));

// ---- materials, matched by name to the Blender model
const tx = new THREE.TextureLoader(), wal = tx.load('walnut.jpg', () => { dirty = 2; }), pap = tx.load('paper.jpg', () => { dirty = 2; }); for (const t of [wal, pap]) { t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; }
const M = (c, r = .5, m = 0, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: r, metalness: m, ...o }), wood = (c, r = .42) => M(c, r, 0, { map: wal, clearcoat: .25, clearcoatRoughness: .3 });
const MAT = { Brass: M('#d8a23f', .26, 1), 'Steel string': M('#d3d2cf', .28, 1), 'Wound string': M('#c9a878', .34, 1), 'Ivory colored plastic': M('#efe4cb', .34, 0, { clearcoat: .3 }), Tabs: M('#e2d5b4', .45), 'X blue': M('#1a56b8', .28, 0, { clearcoat: .5 }), Ebony: M('#15110f', .3, 0, { clearcoat: .3 }), 'Red felt': M('#7a1820', 1), 'Paper cone': M('#262320', .8), Black: M('#0c0b0a', .6), 'White inside': M('#dfe9e8', .5), Leather: M('#5b2c1a', .58), 'Gold inlay': M('#e3bb6a', .38, .7), Ink: M('#3a291c', .6), 'Cream ink': M('#f3e7cc', .5), 'Port ink': M('#f3e7cc', .5), 'Step key': M('#2a2320', .48, 0, { clearcoat: .15 }), 'Soft rubber': M('#3b302b', .75), Unlit: M('#6d5a48', .6), 'Record red': M('#b8322a', .4), 'Amber line': M('#ff9d3a', .5, 0, { emissive: '#ff8a1c', emissiveIntensity: 1.3 }), Amber: M('#ff9d3a', .5, 0, { emissive: '#ff9d2e', emissiveIntensity: 2 }),
  'Clear Bondi blue': M('#046a7d', .06, 0, { transparent: true, opacity: .84, clearcoat: 1, clearcoatRoughness: .03, depthWrite: true }), 'Printed paper': M('#ffffff', .75, 0, { map: pap, side: THREE.DoubleSide }), Walnut: wood('#ffffff'), 'Walnut lengthwise': wood('#ffffff'), Rosewood: wood('#8a5644', .4), 'Rosewood neck': wood('#8a5644', .4), 'Sharp key': wood('#7d5342', .36) };
for (const k of ['Walnut', 'Walnut lengthwise']) MAT[k].color.setScalar(1.75); MAT.Rosewood.color.multiplyScalar(1.5); MAT['Rosewood neck'].color.multiplyScalar(1.9);
const DYN = {}, dynBase = { hole: '#120c08', gap: '#2a1608', fgap: '#2a1608', step: '#4a3a2c', track: '#4a3a2c', rec: '#b8322a', bow: '#6a3a10', spot: '#1a1310', pad: '#5a4a3a' };
const glow = (k, v) => { const m = DYN[k]; v *= 1.7; if (m && m.emissiveIntensity !== v) { m.emissiveIntensity = v; if (/gap/.test(k)) m.visible = v > 0; dirty = Math.max(dirty, 1); } };
function boxUV(g, turn) { const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2), s = .3; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)); let u, v; if (ay >= ax && ay >= az) { u = x; v = z; } else if (az >= ax) { u = x; v = y; } else { u = z; v = y; } if (turn) [u, v] = [v, u]; uv[i * 2] = u * s + .31; uv[i * 2 + 1] = v * s + .17; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); }

// ---- load the model and find its moving parts
const N = {}; let root, lidG, foldBase, strBase = {}, front = true;
const orig = o => (o.userData.name || o.name).replace(/\.\d+$/, '');
async function load() {
  $('lt').textContent = 'Getting the instrument ready. It is about 9 MB.';
  const txt = atob((await import('./model.js')).default), by = new Uint8Array(txt.length); for (let i = 0; i < by.length; i++) by[i] = txt.charCodeAt(i);
  const g = await new GLTFLoader().parseAsync(by.buffer, ''); sc.add(g.scene);
  g.scene.traverse(o => {
    const k = orig(o); if (!o.isMesh) { N[k] = o; o.userData.rest = o.position.clone(); return; }
    let m = k.replace(/^m:/, ''); if (m.startsWith('d ')) { const id = m.slice(2); m = DYN[id] ??= M(dynBase[id.replace(/[\d_]+$/, '')] || '#333', .5, 0, { emissive: id === 'rec' ? '#ff3a28' : id === 'bow' ? '#ff8a1c' : '#ff9d2e', emissiveIntensity: 0 }); if (/gap/.test(id)) DYN[id].visible = false; }
    else { if (m.startsWith('Walnut') || m.startsWith('Rosewood') || m === 'Sharp key') boxUV(o.geometry, m === 'Walnut lengthwise' || m === 'Rosewood neck'); if (!MAT[m]) console.warn('no material', m); m = MAT[m] || MAT.Unlit; }
    o.material = m; o.castShadow = !/ink|Ink/.test(k); o.receiveShadow = true;
  });
  root = N['Max Plankar edition']; lidG = N.lid; let q = lidG; while (!root && q.parent !== g.scene) q = q.parent; root ??= q;
  const f = N.fold.children[0].geometry; foldBase = f.attributes.position.array.slice();
  for (let i = 0; i < 6; i++) { const m = N['string_' + i].children[0]; strBase[i] = m.geometry.attributes.position.array.slice(); }
  // keep each open note's light in step, and make a little USB stick that shows up when sounds are loaded
  const st = new THREE.Group(), b = new THREE.Mesh(new THREE.BoxGeometry(.3, .085, .16), MAT['X blue']), c = new THREE.Mesh(new THREE.BoxGeometry(.12, .045, .12), MAT['Steel string']); b.position.x = .19; st.add(b, c); st.position.set(1.48, .185, -.23); st.visible = false; b.castShadow = true; root.add(st); N.stick = st;
  $('load').remove(); shadow = true; dirty = 2; lit(); window.__ready = true;
}
const press = (k, d) => { const o = N[k]; if (o) { o.position.y = o.userData.rest.y - d; dirty = 2; } }, tilt = (k, x, z = 0) => { const o = N[k]; if (o) { o.position.x = o.userData.rest.x + x; o.position.z = o.userData.rest.z + z; dirty = 2; } };

// ---- state
const held = new Map(), recNow = new Map(), snd = { key: 'Piano', neck: 'Guitar' }; let oct = 0, area = 'key', last = { k: 'pad', id: 'kick' }, pads = ['kick', 'snare', 'hat', 'knock'], sel = 0, bars = 1, bpm = 100, snap = true, metro = false, playing = false, recording = false, t0 = 0, upto = 0, tracks = [[], [], [], []], muted = [0, 0, 0, 0], hist = [], files = [], lidOpen = 1, lidNow = 1, lidMoved = false;
const drones = new Set(); let air = 0, squeeze = 0, fold = 1;
const stepSec = () => 60 / bpm * 4 * bars / 16, posAt = t => (t - t0) / stepSec();
const KSEL = () => ['Guitar', 'Cello', 'Piano', ...files.map(f => f.id)];
const sname = k => S.user[k]?.name || S.DRUMS[k] || k;

// ---- notes. a key is its number, 48 to 71. a fret is 'string_fret', counted from the high E and the nut
const OPEN = [64, 59, 55, 50, 45, 40];
const ring = {}, flashes = new Map(); const flash = (k, v, sec) => flashes.set(k, { v, end: performance.now() + sec * 1000, sec });
function down(id, key, fret) {
  S.boot(); up(id); area = fret ? 'neck' : 'key'; const [r, c] = fret ? key.split('_').map(Number) : [], m = fret ? OPEN[r] + c + 1 : key + 12 * oct, s = snd[area], node = (fret ? 'fret_' : 'key_') + key, gap = (fret ? 'fgap' : 'gap') + key;
  held.set(id, { node, gap, key, r, c1: c, m, v: S.note(s, m), c: 0 }); if (fret) ring[r] = performance.now(); press(node, fret ? .022 : .028); glow(gap, 2.6);
  say(fret ? `${sname(s)}, ${nm(m)}. ${['High E', 'B', 'G', 'D', 'A', 'Low E'][r]} string, fret ${c + 1}` : `${sname(s)}, ${nm(m)}`); last = { k: 'note', s, n: m, g: gap, r }; capture(id, { ...last, b: [] }); needle(0);
}
function bendTo(id, c, side = 0) { const h = held.get(id); if (!h) return; h.c = c; h.v.bend(c + pbNow); tilt(h.node, clamp(c, -75, 75) / 70 * .012, side); needle(clamp(c + pbNow, -100, 100)); recBend(id, c + pbNow); if (h.r !== undefined && sv[h.r] === h.v) { sb[h.r] = c; recBend('s' + h.r, c + pbNow); } }
// pitch bend keys: left and right arrows bend every sounding note down or up, and it glides back when you let go
let pbNow = 0, pbGoal = 0, pbRange = 200; const pbKeys = new Set();
function pbApply() { for (const [id, h] of held) { h.v.bend((h.c || 0) + pbNow); recBend(id, (h.c || 0) + pbNow); } for (const r in sv) if (sv[r] && ![...held.values()].some(h => h.v === sv[r])) { sv[r].bend((sb[r] || 0) + pbNow); recBend('s' + r, (sb[r] || 0) + pbNow); } needle(clamp(pbNow, -100, 100)); }
function recBend(id, c) { const e = recNow.get(id); if (e && S.ac) { const at = posAt(S.ac.currentTime) - e.raw; if (!e.b.length || at - e.b.at(-1)[0] > .12) e.b.push([+at.toFixed(2), Math.round(c)]); } }
const sb = {}; function bendString(r, c) { const v = sv[r]; if (!v) return; v.bend(c + pbNow); sb[r] = c; needle(clamp(c + pbNow, -100, 100)); recBend('s' + r, c + pbNow); }
function up(id) { const h = held.get(id); if (!h) return; h.v.stop(); held.delete(id); if (![...held.values()].some(x => x.node === h.node)) { press(h.node, 0); tilt(h.node, 0); glow(h.gap, 0); } release(id); }
const needle = c => { if (N.needle) { N.needle.userData.to = -rad(c * .7); dirty = 2; } };
function pad(i) { S.boot(); S.hit(pads[i]); last = { k: 'pad', id: pads[i], p: i }; press('pad_' + i, .03); glow('pad' + i, 2.4); setTimeout(() => { press('pad_' + i, 0); glow('pad' + i, 0); }, 130); say(sname(pads[i])); capture(null, { ...last }); }
const sv = {}, sr = {};
function pluck(r, quiet) { S.boot(); let m = OPEN[r]; let f; for (const h of held.values()) if (h.r === r && h.m > m) { m = h.m; f = h; } area = 'neck'; sv[r]?.stop(); if (f) f.v.stop(); sv[r] = S.note(snd.neck, m); sb[r] = 0; if (f) f.v = sv[r];   // a held fret and its string are one note, so wiggling either one bends it
  ring[r] = performance.now(); last = { k: 'note', s: snd.neck, n: m, r }; if (!quiet) say(`String, ${nm(m)}`); release('s' + r); capture('s' + r, { ...last, b: [] }); clearTimeout(sr[r]); sr[r] = setTimeout(() => release('s' + r), 2600); }

// ---- the looper
const save = () => { try { localStorage.setItem('max-song-2', JSON.stringify({ tracks, bpm, bars, muted })); } catch { } };
const snapSh = () => { hist.push(JSON.stringify(tracks)); if (hist.length > 60) hist.shift(); };
const L = 16;
let holdStep = null;
function capture(id, e) {
  if (holdStep !== null) { snapSh(); tracks[sel].push({ ...e, t: holdStep, d: e.d || .9 }); holdUsed = true; save(); lit(); say(`${e.k === 'note' ? nm(e.n) : sname(e.id)} on step ${holdStep + 1}`); return; }
  if (!recording || !playing) return; const raw = posAt(S.ac.currentTime); let t = ((snap ? Math.round(raw) : raw) % L + L) % L; const ev = { ...e, t: +t.toFixed(3), d: e.d || .9, raw, skip: (snap ? Math.round(raw) : raw) + .02 }; snapSh(); tracks[sel].push(ev); if (id !== null) recNow.set(id, ev); lit(); save();
}
let holdUsed = false;
function release(id) { const e = recNow.get(id); if (!e) return; recNow.delete(id); e.d = clamp(posAt(S.ac.currentTime) - e.raw, .4, L * .98); save(); }
function fire(e, at) {
  const ms = Math.max(0, (at - S.ac.currentTime) * 1000), sec = e.d * stepSec();
  if (e.k === 'pad') S.hit(e.id, at); else { if (S.user[e.s] || ['Guitar', 'Cello', 'Piano'].includes(e.s)) { const v = S.note(e.s, e.n, at, .85); live.add(v); for (const [dt, c] of e.b || []) v.bend(c, at + dt * stepSec()); v.stop(at + sec); setTimeout(() => live.delete(v), ms + sec * 1000 + 50); } }
  setTimeout(() => { if (!playing) return; if (e.k === 'pad') { if (e.p !== undefined) flash('pad' + e.p, 2, .12); } else { if (e.r !== undefined) ring[e.r] = performance.now(); if (e.g) flash(e.g, 1.7, sec); } }, ms);
}
const live = new Set();
function pump() { if (!playing) return; const to = posAt(S.ac.currentTime + .13); for (let i = 0; i < 4; i++) if (!muted[i]) for (const e of tracks[i]) { let k = Math.ceil((upto - e.t) / L - 1e-9) * L + e.t; for (; k < to; k += L) { if (k < 0 || (e.skip !== undefined && k <= e.skip)) continue; fire(e, Math.max(S.ac.currentTime, t0 + k * stepSec())); } } if (metro || recording) for (let k = Math.ceil(upto - 1e-9); k < to; k++) { const b = 4 / bars; if (k % b === 0) S.tick(t0 + k * stepSec(), k % L === 0); } upto = to; }
setInterval(pump, 25);
function start() { S.boot(); if (playing) return; playing = true; t0 = S.ac.currentTime + .08; upto = 0; pump(); ui(); }
function stop() { playing = false; recording = false; for (const v of live) v.stop(); live.clear(); tracks.flat().forEach(e => { delete e.skip; delete e.raw; }); recNow.clear(); ui(); }
function toggleRec() { if (recording) { recording = false; for (const id of [...recNow.keys()]) release(id); } else { recording = true; start(); say(`Recording on track ${sel + 1}. Play anything.`); } ui(); }
function setTempo(v) { if (playing) { const p = posAt(S.ac.currentTime); bpm = v; t0 = S.ac.currentTime - p * stepSec(); upto = Math.max(upto, p); } else bpm = v; $('bpm').value = v; $('obpm').value = v; }
const atStep = k => tracks[sel].filter(e => Math.round(e.t) % L === k);
function tapStep(k) { snapSh(); const h = atStep(k); if (h.length) { tracks[sel] = tracks[sel].filter(e => !h.includes(e)); say(`Step ${k + 1} off`); } else { tracks[sel].push({ ...last, t: k, d: last.d || .9 }); say(`${last.k === 'note' ? nm(last.n) : sname(last.id)} on step ${k + 1}`); if (!playing) { S.boot(); fire({ ...last, d: .9 }, S.ac.currentTime); } } lit(); save(); }
function undo() { if (!hist.length) return say('Nothing to undo'); tracks = JSON.parse(hist.pop()); tracks.flat().forEach(e => { delete e.skip; delete e.raw; }); recNow.clear(); lit(); save(); say('Undone'); }
function starter() { snapSh(); const n = (t, m, d, s = 'Guitar') => ({ k: 'note', s, n: m, t, d, ...(m < 48 || s !== 'Piano' ? {} : { g: 'gap' + m }) }), p = (t, i) => ({ k: 'pad', id: ['kick', 'snare', 'hat', 'knock'][i], p: i, t, d: .5 }); tracks = [[p(0, 0), p(7, 0), p(10, 0), p(4, 1), p(12, 1), ...[2, 6, 10, 14, 15].map(t => p(t, 2)), p(11, 3)], [n(0, 52, 3, 'Cello'), n(6, 52, 1.5, 'Cello'), n(8, 48, 3, 'Cello'), n(14, 47, 1.6, 'Cello')], [n(2, 64, 2, 'Piano'), n(3, 67, 2, 'Piano'), n(5, 71, 3, 'Piano'), n(9, 64, 2, 'Piano'), n(11, 67, 2, 'Piano'), n(13, 66, 2, 'Piano')], []]; muted = [0, 0, 0, 0]; bars = 2; setTempo(100); sel = 3; lit(); save(); ui(); say('Starter loop ready. Track 4 is empty for you.'); }
function lit() { if (!N.lid) return; const p = playing ? Math.floor(posAt(S.ac.currentTime) + 1e-6) % L : -1; for (let k = 0; k < 16; k++) glow('step' + k, k === p ? 4.5 : atStep(k).length ? 1.5 : 0); const beat = playing ? 1 - (posAt(S.ac.currentTime) / (4 / bars)) % 1 : 1; for (let i = 0; i < 4; i++) glow('track' + i, muted[i] ? 0 : tracks[i].length ? .7 + 1.3 * beat * (playing ? 1 : .3) : i === sel ? .35 : 0); glow('rec', recording && beat > .45 ? 2.6 : 0); }

// ---- controls beside the model
function ui() { $('play').textContent = playing ? 'Stop' : 'Play'; $('play').ariaPressed = playing; $('rec').ariaPressed = recording; $('bars').textContent = bars + ' bar loop'; $('snap').ariaPressed = snap; $('click').ariaPressed = metro; $('mute').textContent = muted[sel] ? 'Unmute track' : 'Mute track'; $('arr').textContent = front ? 'Move the piano to the back' : 'Move the piano to the front'; $('lid').textContent = lidOpen ? 'Close lid' : 'Open lid'; $('trk').innerHTML = [0, 1, 2, 3].map(i => `<button data-t="${i}" aria-pressed="${i === sel}">Track ${i + 1}</button>`).join(''); for (const [a, el] of [['key', 'snd'], ['neck', 'snd2']]) { $(el).innerHTML = ''; for (const k of KSEL()) { const b = document.createElement('button'); b.textContent = sname(k).slice(0, 18); b.ariaPressed = k === snd[a]; b.onclick = () => { setSound(k, a); ui(); }; $(el).append(b); } } $('files').innerHTML = ''; for (const f of files) { const d = document.createElement('div'), s = document.createElement('span'), a = document.createElement('button'), p = document.createElement('button'); s.textContent = f.name; a.textContent = 'Use'; p.textContent = 'Pad ' + (f.next + 1); a.ariaLabel = `Use ${f.name} for steps and keys`; p.ariaLabel = `Put ${f.name} on pad ${f.next + 1}`; a.onclick = () => { S.boot(); S.hit(f.id); snd.key = f.id; last = { k: 'pad', id: f.id }; ui(); say(`${f.name}: tap a step to add it, or play it on the keys`); }; p.onclick = () => { S.boot(); pads[f.next] = f.id; S.hit(f.id); say(`${f.name} is on pad ${f.next + 1}`); f.next = (f.next + 1) % 4; ui(); }; d.append(s, a, p); $('files').append(d); } if (N.stick) N.stick.visible = files.some(f => f.from === 'usb'); shadow = true; lit(); dirty = 2; }
const setSound = (k, a = area) => { snd[a] = k; area = a; say(`${a === 'key' ? 'Piano rows play' : 'Neck and strings play'} ${sname(k)}`); };
let fid = 0; function addSound(name, b, from) { const id = 'u' + (++fid); S.user[id] = { name, buf: b }; files.push({ id, name, from, next: (files.length) % 4 }); return id; }
async function take(list, from) { S.boot(); let bad = 0, n = 0; for (const f of list) { try { const b = await S.ac.decodeAudioData(await f.arrayBuffer()), nameOf = f.name.replace(/\.[^.]+$/, '') || 'Sound'; if (from === 'aux') { auxBuf = b; auxName = nameOf; } else { const id = addSound(nameOf, b, from); if (from === 'usb' && n < 4) pads[n] = id; if (from === 'mic') { snd.key = id; last = { k: 'pad', id }; } } n++; } catch { bad++; } } $('auxbar').hidden = !auxBuf; ui(); say(n ? (from === 'usb' ? `${n} sound${n > 1 ? 's' : ''} loaded from the drive${n ? '. Try the drum pads in the lid' : ''}` : from === 'mic' ? 'Recording loaded onto the keys' : `Aux: ${auxName}`) + (bad ? `. ${bad} couldn't be opened` : '') : "That file couldn't be opened. Try WAV or MP3."); }
let auxBuf = null, auxName = ''; const framed = self !== top;
$('usb').onclick = () => $('fusb').click(); $('aux').onclick = () => $('faux').click(); for (const [i, k] of [['fusb', 'usb'], ['fmic', 'mic'], ['faux', 'aux']]) $(i).onchange = e => { take([...e.target.files], k); e.target.value = ''; };
let mr = null; $('mic').onclick = async () => { if (mr) { mr.stop(); return; } if (framed || !navigator.mediaDevices?.getUserMedia) return $('fmic').click(); try { const st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }), ch = []; mr = new MediaRecorder(st); mr.ondataavailable = e => ch.push(e.data); mr.onstop = () => { st.getTracks().forEach(t => t.stop()); mr = null; $('mic').textContent = 'Mic, 1/4 inch'; $('mic').ariaPressed = false; take([new File(ch, `Mic take ${files.filter(f => f.from === 'mic').length + 1}.webm`)], 'mic'); }; mr.start(); $('mic').textContent = 'Stop recording'; $('mic').ariaPressed = true; say('Recording from the mic'); } catch { say("The mic wasn't allowed, so pick a recording instead"); $('fmic').click(); } };
if (framed) $('inhelp').textContent += " Pages here can't listen to your mic directly, so Mic asks for a recording. Some phones open their recorder for this.";
$('auxplay').onclick = () => { S.boot(); const on = !S.auxOn(); S.aux(auxBuf, on, () => { $('auxplay').textContent = 'Play aux'; }); $('auxplay').textContent = on ? 'Stop aux' : 'Play aux'; };
$('auxgrab').onclick = () => { S.boot(); const b = S.slice(auxBuf, S.auxPos(), stepSec() * L); if (!b) return say('Play the aux song first, then sample it'); const id = addSound(`${auxName} loop ${files.length + 1}`, b, 'aux'); snd.key = id; last = { k: 'pad', id }; ui(); say('One loop sampled. Tap step 1 to add it.'); };
for (const e of ['dragover', 'drop', 'dragleave']) addEventListener(e, v => { v.preventDefault(); document.body.classList.toggle('drop', e === 'dragover'); if (e === 'drop' && v.dataTransfer.files.length) take([...v.dataTransfer.files], 'usb'); });
$('play').onclick = () => playing ? stop() : start(); $('rec').onclick = toggleRec; $('undo').onclick = undo; $('lid').onclick = () => { lidOpen = lidOpen ? 0 : 1; if (!lidOpen) for (const id of [...held.keys()]) up(id); ui(); }; $('trk').onclick = e => { const t = e.target.dataset.t; if (t !== undefined) { sel = +t; ui(); } };
$('bpm').oninput = e => { setTempo(+e.target.value); save(); }; $('vol').oninput = e => { S.boot(); S.master.gain.value = (e.target.value / 100) ** 1.5 * 1.15; $('ovol').value = e.target.value; };
$('bars').onclick = () => { const p = playing; if (p) stop(); bars = bars === 1 ? 2 : bars === 2 ? 4 : 1; if (p) start(); save(); ui(); }; $('snap').onclick = () => { snap = !snap; ui(); }; $('click').onclick = () => { metro = !metro; ui(); }; $('mute').onclick = () => { muted[sel] ^= 1; save(); ui(); }; $('clr').onclick = () => { snapSh(); tracks[sel] = []; save(); ui(); }; $('empty').onclick = () => { snapSh(); tracks = [[], [], [], []]; save(); ui(); say('Empty song. Undo brings it back.'); }; $('start').onclick = starter;
$('views').onclick = e => { if (e.target.dataset.v) look(e.target.dataset.v); }; $('arr').onclick = () => { front = !front; moveT = performance.now(); ui(); if (S.ac) setTimeout(() => S.hit('knock'), 480); say(front ? 'Piano in front, steps at the back' : 'Steps in front, piano at the back'); };
$('big').onclick = () => { const b = document.body.classList.toggle('big'); $('big').textContent = b ? 'Show panel' : 'Hide panel'; setTimeout(() => look(b ? 'play' : 'front'), 60); };
const pb = $('pump'); pb.onpointerdown = e => { pb.setPointerCapture(e.pointerId); S.boot(); squeeze = 1; }; pb.onpointerup = pb.onpointercancel = pb.onlostpointercapture = () => { squeeze = 0; }; pb.onkeydown = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); S.boot(); squeeze = 1; } }; pb.onkeyup = e => { squeeze = 0; e.stopPropagation(); }; pb.oncontextmenu = e => e.preventDefault();

// ---- touching the model
const ray = new THREE.Raycaster(), v2 = new THREE.Vector2(), ptr = new Map();
const aim = e => { const r = cv.getBoundingClientRect(); v2.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(v2, cam); };
const tagOf = o => { for (; o && o !== sc; o = o.parent) { const n = orig(o); if (/^(key|fret|step|track|btn|pad|oct|port|tongue)_|^part_?\d|^(bowstrip|wheel|spot|lid|bellows|cone)$/.test(n)) return [n, o]; } return ['']; };
const plane = new THREE.Plane(), pt = new THREE.Vector3(); function onTop(e, h) { aim(e); const q = root.getWorldQuaternion(new THREE.Quaternion()); plane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0).applyQuaternion(q), root.localToWorld(new THREE.Vector3(0, h, 0))); return ray.ray.intersectPlane(plane, pt) ? root.worldToLocal(pt.clone()) : null; }
const strRow = p => { const g = N.part2.position; return (p.z - g.z + .124) / .126 + 2.5; }, inStr = p => { const x = p.x - N.part2.position.x; return x > .5 && x < 1.27; };
let bow = null;
cv.addEventListener('pointerdown', e => {
  if (!root || e.button > 0) return; aim(e); const h = ray.intersectObject(root, true).find(x => x.object.visible); if (!h) return; let [n, o] = tagOf(h.object); const id = +n.split('_')[1];
  const grab = d => { e.stopImmediatePropagation(); e.preventDefault(); cv.setPointerCapture(e.pointerId); ptr.set(e.pointerId, { x: e.clientX, y: e.clientY, ...d }); cv.focus({ preventScroll: true }); };
  if (!lidOpen) { if (n) { grab({}); lidOpen = 1; ui(); } return; }
  if (n.startsWith('key_')) { grab({ key: 1 }); down('p' + e.pointerId, id); return; }
  if (n.startsWith('fret_')) { grab({ key: 1, neck: 1 }); down('p' + e.pointerId, n.slice(5), true); return; }
  if (n.startsWith('step_')) { grab({ step: id }); holdStep = id; holdUsed = false; press(n, .028); return; }
  if (n.startsWith('track_')) { grab({ up: n }); press(n, .028); sel = id; ui(); say(`Track ${id + 1}`); return; }
  if (n.startsWith('btn_')) { grab({ up: n }); press(n, .028); [() => playing ? stop() : start(), toggleRec, undo, () => { starter(); }][id](); return; }
  if (n.startsWith('pad_')) { grab({}); pad(id); return; }
  if (n.startsWith('tongue_')) { grab({}); S.boot(); if (drones.has(id)) drones.delete(id); else { drones.add(id); if (air < .15) air = .55; } S.reed(id, drones.has(id)); say(drones.has(id) ? `Drone ${NAME[id % 12]} is open. Pump to keep it going.` : `Drone ${NAME[id % 12]} is closed`); shadow = true; return; }
  if (n.startsWith('oct_')) { grab({}); const p = o.parent.worldToLocal(h.point.clone()), c = new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()), cz = o.parent.worldToLocal(c).z, up1 = p.z < cz; oct = clamp(oct + (up1 ? 1 : -1), -2, 2); say(oct ? `Piano is ${oct > 0 ? 'up' : 'down'} ${Math.abs(oct)} octave${Math.abs(oct) > 1 ? 's' : ''}` : 'Piano is back to its normal octave'); return; }
  if (n.startsWith('port_')) { const k = n.slice(5); grab({ port: k }); return; }
  if (n === 'wheel') { grab({}); const k = KSEL(); setSound(k[(k.indexOf(snd[area]) + 1) % k.length]); N.wheel.rotateY(-Math.PI / 4); dirty = 2; ui(); return; }
  if (n === 'bowstrip' || n === 'spot') { S.boot(); let m = 52; for (const q of held.values()) m = q.m; const v = S.note('Cello', m, undefined, .02); grab({ bow: 1 }); bow = { v, m, sp: 0, x: e.clientX, t: performance.now(), id: e.pointerId }; say(`Bow, ${nm(m)}. Hold a key to change the note.`); capture('bow', { k: 'note', s: 'Cello', n: m, b: [] }); return; }
  if (n === 'bellows') { grab({ pump: 1 }); S.boot(); squeeze = 1; return; }
  const p = n === 'part2' || n === 'cone' ? onTop(e, .52) : null; if (p && inStr(p) && Math.abs(strRow(p) - 2.5) < 3.3) { const r = strRow(p); grab({ str: r, bx: e.clientX }); const q = Math.round(r); if (Math.abs(r - q) < .42 && q >= 0 && q < 6) { pluck(q); ptr.get(e.pointerId).done = q; } return; }
}, true);
cv.addEventListener('pointermove', e => {
  const p = ptr.get(e.pointerId); if (!p) return; e.stopImmediatePropagation();
  if (p.key) { const dx = e.clientX - p.x, dy = e.clientY - p.y; bendTo('p' + e.pointerId, p.neck ? clamp(dx * 4.5, -75, 75) + clamp(Math.abs(dy) * 7 - 14, 0, 200) : clamp(dx * 4.5, -75, 75), p.neck ? clamp(dy * .001, -.012, .012) : 0); }   // on the neck, pushing across the strings bends up, like a guitar
  if (p.str !== undefined) { const q = onTop(e, .52); if (!q || !inStr(q)) return; const r = strRow(q), a = Math.min(p.str, r), b = Math.max(p.str, r); for (let i = 0; i < 6; i++) if (i > a && i <= b && p.done !== i) { pluck(i, true); p.last = i; p.bx = e.clientX; } if (Math.abs(r - (p.done >= 0 ? p.done : r)) > .5) p.done = -1; p.str = r; const j = p.last ?? p.done, dx = e.clientX - p.bx; if (j >= 0 && Math.abs(dx) > 2) bendString(j, clamp((dx - Math.sign(dx) * 2) * 4.5, -75, 75)); }
  if (p.bow && bow) { const t = performance.now(), dt = Math.max(4, t - bow.t); bow.sp += (Math.min(1, Math.abs(e.clientX - bow.x) / dt / .55) - bow.sp) * .35; bow.x = e.clientX; bow.t = t; const q = onTop(e, .5); if (q) { N.spot.position.x = clamp(q.x, -1.22, 1.22); } }
}, true);
const lift = e => { const p = ptr.get(e.pointerId); if (!p) return; ptr.delete(e.pointerId); e.stopImmediatePropagation(); if (p.key) up('p' + e.pointerId); if (p.up) press(p.up, 0); if (p.step !== undefined) { press('step_' + p.step, 0); if (!holdUsed && e.type === 'pointerup') tapStep(p.step); holdStep = null; } if (p.port && e.type === 'pointerup') $(p.port).click(); if (p.bow && bow) { bow.v.stop(); bow = null; release('bow'); } if (p.str !== undefined) { const j = p.last ?? p.done; if (j >= 0) bendString(j, 0); } if (p.pump) squeeze = 0; needle(0); };
cv.addEventListener('pointerup', lift, true); cv.addEventListener('pointercancel', lift, true); cv.addEventListener('contextmenu', e => e.preventDefault());
// computer keys
const LOW = 'ZSXDCVGBHNJM', HIGH = 'Q2W3ER5T6Y7U'; const keyOf = c => { const k = c.replace(/^Key|^Digit/, ''); let i = LOW.indexOf(k); if (k.length !== 1) return null; if (i >= 0) return 48 + i; i = HIGH.indexOf(k); if (i >= 0) return 60 + i; return null; };
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey || e.repeat && e.code !== 'Space' && e.code !== 'ArrowDown') return; const t = e.target, bt = t.tagName === 'BUTTON'; if (t.tagName === 'INPUT') { if (e.code.startsWith('Arrow')) return; } if (e.code === 'Space' && !bt) { e.preventDefault(); if (!e.repeat) playing ? stop() : start(); return; } if (e.code === 'Enter' && !bt) { toggleRec(); return; } if (e.code === 'ArrowDown') { e.preventDefault(); S.boot(); squeeze = 1; return; } if (e.code === 'ArrowLeft' || e.code === 'ArrowRight' || e.code === 'Digit1' || e.code === 'Digit0') { e.preventDefault(); if (!e.repeat) { pbKeys.add(e.code); pbSet(); } return; } const m = keyOf(e.code); if (m !== null && lidOpen && root) down('k' + e.code, m); });
$('pbr').onclick = e => { const r = +e.target.dataset.r; if (!r) return; pbRange = r; for (const b of $('pbr').children) b.ariaPressed = b === e.target; pbSet(); say(`Pitch bend range: ${r === 1200 ? 'an octave' : r / 100 + ' semitone' + (r > 100 ? 's' : '')}`); };
function pbSet() { const dn = pbKeys.has('ArrowLeft') || pbKeys.has('Digit1'), upk = pbKeys.has('ArrowRight') || pbKeys.has('Digit0'); pbGoal = (upk ? pbRange : 0) - (dn ? pbRange : 0); if (pbGoal) say(`Pitch bend ${pbGoal > 0 ? 'up' : 'down'} ${pbRange / 100} semitone${pbRange === 100 ? '' : 's'}`); }
addEventListener('keyup', e => { if (pbKeys.delete(e.code)) pbSet(); if (e.code === 'ArrowDown') squeeze = 0; up('k' + e.code); if (e.key === 'Shift') for (const [id] of held) if (id[0] === 'k') bendTo(id, 0); }); addEventListener('blur', () => { for (const id of [...held.keys()]) up(id); squeeze = 0; pbKeys.clear(); pbGoal = 0; });
let shift = false; addEventListener('keydown', e => { shift = e.shiftKey; }); addEventListener('keyup', e => { shift = e.shiftKey; });

// ---- every frame
let moveT = -1e9, lt = performance.now(), lastStep = -1;
function tick(now) {
  requestAnimationFrame(tick); const raw = Math.min(.25, (now - lt) / 1000), dt = Math.min(.05, raw); lt = now; if (!root) return;
  if (fly) { fly.u = Math.min(1, fly.u + raw / .8); const k = fly.u * fly.u * (3 - 2 * fly.u); cam.position.lerpVectors(fly.a, fly.p, k); oc.target.lerpVectors(fly.b, fly.t, k); if (fly.u >= 1) fly = null; dirty = 2; } oc.update();
  if (Math.abs(lidNow - lidOpen) > .001) { lidNow += clamp(lidOpen - lidNow, -dt / 1.1, dt / 1.1); const u = lidNow * lidNow * (3 - 2 * lidNow), a = rad(106 * (1 - u)), P = new THREE.Vector3(0, .45, -1.04); lidG.quaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0), a); lidG.position.copy(P).sub(P.clone().applyQuaternion(lidG.quaternion)); lidG.position.y += .004 * (1 - u); dirty = 2; shadow = true; if (lidNow === 0 && S.ac) S.hit('knock'); }
  // air: pushing and pulling both feed it, open drones use it up
  const pf = fold, goal = squeeze ? .12 : 1; fold += (goal - fold) * Math.min(1, dt * (squeeze ? 3.4 : 2.2)); const mv = Math.abs(fold - pf) / Math.max(dt, .001); air = clamp(air + mv * dt * .62 - dt * (.035 + .05 * drones.size) * Math.min(1, air * 3), 0, 1);
  const fo = fold * (.2 + .8 * lidNow); if (Math.abs(fo - (tick.f ?? -1)) > .002) { tick.f = fo; const A = N.fold.children[0].geometry.attributes.position, r = Math.max(.14, fo); for (let i = 0; i < foldBase.length; i += 3) { const y = foldBase[i + 1], z = foldBase[i + 2], q = Math.hypot(y, z), a = Math.atan2(-y, -z) * r; A.array[i + 1] = -Math.sin(a) * q; A.array[i + 2] = -Math.cos(a) * q; } A.needsUpdate = true; N.fold.children[0].geometry.computeVertexNormals(); N.flap.rotation.x = rad(15 * (1 - r)); dirty = 2; if (mv > .02) shadow = true; }
  if (S.ac) S.breath(lidNow > .5 ? air ** .8 : 0);
  for (let i = 0; i < 13; i++) { const o = N['tongue_' + i], to = drones.has(i) ? rad(i === 6 || i === 12 ? -42 : 46) : 0, q = o.userData.a ??= 0; if (Math.abs(q - to) > .003) { const d = (to - q) * Math.min(1, dt * 11); o.userData.a += d; o.rotateY(d); dirty = 2; shadow = true; } glow('hole' + i, drones.has(i) ? +(.4 + 2 * air).toFixed(2) : 0); }
  for (const [k, z] of [[0, 1.27], [3, -1.27]]) { const g = N['part' + k], to = front ? 0 : z, d = to - g.position.z; if (Math.abs(d) > .001 || g.position.y > .001) { const u = clamp((now - moveT) / 560, 0, 1); g.position.z += d * Math.min(1, dt * 9); g.position.y = Math.sin(Math.PI * u) * (k ? .34 : .52); if (u >= 1) { g.position.z = to; g.position.y = 0; } dirty = 2; shadow = true; } }
  if (pbNow !== pbGoal) { const step = dt * pbRange * (pbGoal ? 12 : 16); pbNow = Math.abs(pbGoal - pbNow) <= step ? pbGoal : pbNow + Math.sign(pbGoal - pbNow) * step; pbApply(); } else if (pbNow && pbApply.n !== held.size) pbApply(); pbApply.n = held.size;
  if (shift) for (const [id, h] of held) if (id[0] === 'k') { const t = now / 1000; bendTo(id, 42 * Math.sin(t * 2 * Math.PI * 5.4)); }
  if (shift) for (const p of ptr.values()) { const j = p.str !== undefined ? p.last ?? p.done : -1; if (j >= 0) bendString(j, 42 * Math.sin(now / 1000 * 2 * Math.PI * 5.4)); }
  if (bow) { if (now - bow.t > 60) bow.sp *= .8; bow.v.level?.(bow.sp); glow('spot', 1 + 3 * bow.sp); glow('bow', 1 + bow.sp); dirty = 1; } else { glow('spot', 0); glow('bow', .8); } N.spot.visible = !!bow;
  if (N.needle.userData.to !== undefined) { const o = N.needle, d = (o.userData.to - (o.userData.a ??= 0)) * Math.min(1, dt * 14); if (Math.abs(d) > .0005) { o.userData.a += d; o.rotateY(d); dirty = 2; } }
  for (let r = 0; r < 6; r++) { if (ring[r] === undefined && !sb[r]) continue; const t = (now - (ring[r] ?? 0)) / 1000, a = t < 2 ? Math.exp(-t * 2.6) * .013 : 0, q = N['string_' + r].children[0].geometry.attributes.position, b = strBase[r]; let x0 = 1e9, x1 = -1e9; for (let i = 0; i < b.length; i += 3) { x0 = Math.min(x0, b[i]); x1 = Math.max(x1, b[i]); } const w = Math.sin(now * .19 + r) * a + (sb[r] || 0) / 75 * .018; for (let i = 0; i < b.length; i += 3) q.array[i + 2] = b[i + 2] + w * Math.sin(Math.PI * (b[i] - x0) / (x1 - x0)); q.needsUpdate = true; dirty = 2; if (!a) delete ring[r]; }
  for (const [k, f] of flashes) { const left = (f.end - now) / 1000; if (left <= 0) { flashes.delete(k); glow(k, [...held.values()].some(h => h.gap === k) ? 2.6 : 0); } else glow(k, f.v * (.5 + .5 * Math.min(1, left / f.sec))); }
  if (playing) lit();
  if (dirty > 0) { if (shadow && (dirty < 2 || now - (tick.s || 0) > 90)) { rn.shadowMap.needsUpdate = true; shadow = false; tick.s = now; } rn.render(sc, cam); if (shadow) dirty = 2;
    // slower computers get fewer pixels instead of a slow picture
    if (raw < .2 && tick.w) { tick.m = (tick.m ?? .016) * .92 + raw * .08; if ((tick.c = (tick.c || 0) + 1) > 24 && tick.m > .03 && rn.getPixelRatio() > .75) { rn.setPixelRatio(Math.max(.75, rn.getPixelRatio() * .8)); const r = $('stage').getBoundingClientRect(); rn.setSize(r.width, r.height, false); tick.c = 0; tick.m = .02; } } dirty--; tick.n = (tick.n || 0) + 1; tick.w = 1; } else tick.w = 0;
}
try { const s = JSON.parse(localStorage.getItem('max-song-2')); if (s?.tracks?.length === 4) { tracks = s.tracks; bars = s.bars; muted = s.muted; setTempo(s.bpm); } else throw 0; } catch { starter(); hist = []; say('Press a key, then wiggle it.'); }
ui(); requestAnimationFrame(tick); load().catch(e => { console.error(e); $('lt').textContent = "The instrument couldn't load. Refresh the page to try again."; });
window.__sim = { cv, tick, rn, onTop, strRow, get air2() { return fold; }, get bars() { return bars; }, get rec() { return recording; }, get oct() { return oct; }, set oct(v) { oct = v; }, get pads() { return pads; }, get files() { return files; }, get lid() { return lidNow; }, root: () => root, N, DYN, S, cam, held, drones, get air() { return air; }, get tracks() { return tracks; }, get playing() { return playing; }, get front() { return front; }, take, look, snd, ring, sb, sv };
