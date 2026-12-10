// Paper Plane — gfx.js
// Palette, audio, canvas, sky, backgrounds, sprites.
'use strict';
const $ = s => document.querySelector(s);
const TEST = /[?&]test\b/.test(location.search);
function mk(w, h){ const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

// ---------- palette (24 colors) ----------
const PAL = ['#120b22','#1d1236','#2e1a4f','#4a2a6b','#74306f','#a53a72','#d9577a','#f2849a',
             '#f59b72','#f7b267','#ffd581','#fff3dc','#f3dcc0','#d8b9a9','#a68ad6','#1f4a5c',
             '#2c7a7b','#49a59a','#7fd6c2','#c4f0dc','#8fc8d8','#c6e6e3','#e0434f','#0f2a36'];
try { if (save.retro){
  const G4 = ['#13231a', '#355a35', '#86a744', '#d6e3a0'], lum = h => 0.3 * parseInt(h.slice(1, 3), 16) + 0.59 * parseInt(h.slice(3, 5), 16) + 0.11 * parseInt(h.slice(5, 7), 16);
  const order = PAL.map((h, i) => [lum(h), i]).sort((a, b2) => a[0] - b2[0]); order.forEach(([, i], r) => { PAL[i] = G4[Math.min(3, Math.floor(r / 6))]; });
  document.documentElement.classList.add('retro');
} } catch (e){}
const RGB = PAL.map(h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
const BAYER = [0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];

// ---------- audio (tiny chiptune blips, muted by default) ----------
let AC = null, master = null;
function ensureAudio(){
  try {
    if (!AC){ const A = window.AudioContext || window.webkitAudioContext; if (!A) return; AC = new A(); master = AC.createGain(); master.gain.value = 0.16; master.connect(AC.destination); }
    if (AC.state === 'suspended') AC.resume();
  } catch (e) { AC = null; }
}
function tone(f, dur, type, vol, slide, delay){
  if (!save.sound || !AC) return;
  try {
    const t0 = AC.currentTime + (delay || 0), o = AC.createOscillator(), g = AC.createGain();
    o.type = type || 'square'; o.frequency.setValueAtTime(f, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol || 0.4, t0 + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.03);
  } catch (e) {}
}
let noiseBuf = null;
function noise(dur, vol){
  if (!save.sound || !AC) return;
  try {
    if (!noiseBuf){ noiseBuf = AC.createBuffer(1, AC.sampleRate * 0.5, AC.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(), t0 = AC.currentTime;
    s.buffer = noiseBuf; f.type = 'lowpass'; f.frequency.setValueAtTime(3000, t0); f.frequency.exponentialRampToValueAtTime(200, t0 + dur);
    g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t0); s.stop(t0 + dur);
  } catch (e) {}
}
let coinCombo = 0, lastCoinT = -9;
const sfx = {
  launch(){ tone(220, 0.22, 'square', 0.35, 880); noise(0.15, 0.2); },
  coin(){ coinCombo = (realT - lastCoinT < 0.7) ? Math.min(coinCombo + 1, 12) : 0; lastCoinT = realT; const f = 988 * Math.pow(2, coinCombo / 12); tone(f, 0.05, 'square', 0.25); tone(f * 1.335, 0.1, 'square', 0.25, null, 0.05); },
  near(){ [660, 880, 1175, 1568].forEach((f, i) => tone(f, 0.07, 'triangle', 0.45, null, i * 0.045)); },
  crash(){ noise(0.4, 0.6); tone(200, 0.35, 'square', 0.3, 40); },
  stall(){ tone(330, 0.25, 'triangle', 0.3, 140); },
  mile(){ [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.09, 'square', 0.25, null, i * 0.07)); },
  best(){ [784, 988, 1175, 1568, 1976].forEach((f, i) => tone(f, 0.1, 'square', 0.25, null, i * 0.06)); },
  draft(){ tone(300, 0.3, 'sine', 0.2, 600); },
  click(){ tone(520, 0.04, 'square', 0.18); },
  buy(){ tone(660, 0.06, 'square', 0.25); tone(990, 0.12, 'square', 0.25, null, 0.06); },
  pu(r){ const q = [[784, 988, 1319], [659, 880, 1109, 1319], [523, 784, 1047, 1319, 1568]][Math.min(r, 2)]; q.forEach((f, i) => tone(f, 0.08, 'square', 0.25, null, i * 0.05)); },
  legend(){ [392, 523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.14, 'square', 0.26, null, i * 0.06)); noise(0.5, 0.25); },
  legendSpawn(){ [1568, 1319, 1568, 2093].forEach((f, i) => tone(f, 0.12, 'triangle', 0.3, null, i * 0.12)); },
  boom(){ noise(0.7, 0.6); tone(110, 0.6, 'square', 0.3, 30); },
  whoosh(){ noise(0.35, 0.3); tone(220, 0.35, 'sine', 0.25, 880); },
  shatter(){ noise(0.25, 0.4); [1760, 1320, 990].forEach((f, i) => tone(f, 0.06, 'square', 0.2, null, i * 0.04)); },
  boing(){ tone(160, 0.3, 'triangle', 0.45, 620); },
  smash(c){ noise(0.25, 0.5); tone(140 * Math.pow(2, Math.min(c, 12) / 12), 0.2, 'square', 0.3, 50); },
  puEnd(){ tone(660, 0.08, 'triangle', 0.2, 330); },
  squawk(){ tone(900, 0.07, 'square', 0.3, 500); tone(1100, 0.09, 'square', 0.3, 600, 0.08); },
  sight(){ [1319, 1760, 2093].forEach((f, i) => tone(f, 0.1, 'triangle', 0.25, null, i * 0.08)); },
  zap(){ noise(0.3, 0.45); tone(1600, 0.15, 'sawtooth', 0.2, 200); },
  zone(){ [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.1, 'square', 0.22, null, i * 0.08)); },
  combo(c){ tone(660 * Math.pow(2, Math.min(c, 8) / 12), 0.08, 'square', 0.25); tone(990 * Math.pow(2, Math.min(c, 8) / 12), 0.1, 'square', 0.25, null, 0.06); },
};

// ---------- canvas setup ----------
const cvs = $('#game'), dctx = cvs.getContext('2d', {alpha:false});
const buf = mk(321, 181), b = buf.getContext('2d');
let W = 320, H = 180, scale = 1, dpr = 1;
let scanPat = null, grainPats = [], vignette = null;

const patCache = new Map();
function mixStyle(a, c2, k){
  if (k <= 0 || a === c2) return PAL[a];
  if (k >= 16) return PAL[c2];
  const key = a * 10000 + c2 * 100 + k; let p = patCache.get(key);
  if (!p){
    const c = mk(4, 4), x = c.getContext('2d');
    for (let i = 0; i < 16; i++){ x.fillStyle = PAL[BAYER[i] < k ? c2 : a]; x.fillRect(i & 3, i >> 2, 1, 1); }
    p = b.createPattern(c, 'repeat'); patCache.set(key, p);
  }
  return p;
}
// time-of-day blend: phase A → phase B by k/16 (ordered dither)
let phA = 0, phB = 0, phK = 0, phF = 0;
const C = arr => mixStyle(arr[phA], arr[phB], phK);
const PHASE_START = [0, 220, 480, 760], PHASE_T = 120; // meters
function phaseAt(m){ for (let i = 3; i > 0; i--) if (m >= PHASE_START[i] - PHASE_T / 2) return Math.min(i, i - 1 + (m - (PHASE_START[i] - PHASE_T / 2)) / PHASE_T); return 0; }
function setPhase(m){ setPhaseF(phaseAt(m)); }
function setPhaseF(f){
  phF = f;
  let a = Math.floor(phF), k = Math.round((phF - a) * 16);
  if (k >= 16){ a++; k = 0; }
  phA = Math.min(a, 3); phB = Math.min(a + 1, 3); phK = phA === phB ? 0 : k;
}

// ---------- sky ----------
const SKY = [
  [17, 20, 20, 21, 21, 19, 11],   // day
  [20, 21, 12, 10, 9, 8, 7],      // golden hour
  [2, 3, 4, 5, 6, 8, 9],          // dusk
  [0, 1, 1, 2, 2, 3, 4],          // night
];
let skyC = [], skyMix = null, skyTmp = null, skyKey = '', maskPats = [];
const SKY_DRAGON = [0, 1, 4, 5, 22, 6, 9];
let nightF = 0;
let skyDragon = null, skyDr = null, skyStorm = null, skySpace = null, skyO1 = null, skyO2 = null, stormK = 0, spaceK = 0;
const SKY_STORM = [2, 3, 3, 15, 15, 23, 15], SKY_SPACE = [0, 0, 0, 0, 1, 1, 2];
function renderSky(ph){
  const c = mk(W + 1, H + 1), x = c.getContext('2d'), cols = Array.isArray(ph) ? ph : SKY[ph], n = cols.length, bh = (H + 1) / n, z = 7;
  for (let y = 0; y <= H; y++){
    const f = y / bh, bi = Math.min(n - 1, Math.floor(f)), within = (f - bi) * bh;
    x.fillStyle = (bi < n - 1 && within > bh - z) ? mixStyle(cols[bi], cols[bi + 1], Math.round((within - (bh - z)) / z * 16)) : PAL[cols[bi]];
    x.fillRect(0, y, W + 1, 1);
  }
  return c;
}
function buildSky(){
  for (const k in dailySkies) delete dailySkies[k];   // sized to the screen: rebuild after a resize
  skyC = [0, 1, 2, 3].map(renderSky); skyMix = mk(W + 1, H + 1); skyTmp = mk(W + 1, H + 1); skyKey = '';
  skyDragon = renderSky(SKY_DRAGON); skyDr = mk(W + 1, H + 1); skyStorm = renderSky(SKY_STORM); skySpace = renderSky(SKY_SPACE); skyO1 = mk(W + 1, H + 1); skyO2 = mk(W + 1, H + 1);
  if (!maskPats.length) for (let k = 0; k <= 16; k++){ const c = mk(4, 4), x = c.getContext('2d'); x.fillStyle = '#000'; for (let i = 0; i < 16; i++) if (BAYER[i] < k) x.fillRect(i & 3, i >> 2, 1, 1); maskPats.push(b.createPattern(c, 'repeat')); }
}
function getSky(){
  if (phK === 0) return skyC[phA];
  const key = phA + ',' + phK;
  if (key !== skyKey){
    skyKey = key;
    const t = skyTmp.getContext('2d'); t.globalCompositeOperation = 'source-over'; t.clearRect(0, 0, W + 1, H + 1); t.drawImage(skyC[phB], 0, 0);
    t.globalCompositeOperation = 'destination-in'; t.fillStyle = maskPats[phK]; t.fillRect(0, 0, W + 1, H + 1); t.globalCompositeOperation = 'source-over';
    const m = skyMix.getContext('2d'); m.drawImage(skyC[phA], 0, 0); m.drawImage(skyTmp, 0, 0);
  }
  return skyMix;
}
// zone & power-up skies blend over the time-of-day sky (storm, space, paper dragon)
function mixSky(base, over, k, dst, bkey){
  const q = Math.round(k * 16); if (q <= 0) return base; if (q >= 16) return over;
  const key = bkey + '/' + q; if (dst._k === key) return dst; dst._k = key;    // cached: only re-blend when the mix changes
  const tt = skyTmp.getContext('2d'); tt.globalCompositeOperation = 'source-over'; tt.clearRect(0, 0, W + 1, H + 1); tt.drawImage(over, 0, 0);
  tt.globalCompositeOperation = 'destination-in'; tt.fillStyle = maskPats[q]; tt.fillRect(0, 0, W + 1, H + 1); tt.globalCompositeOperation = 'source-over';
  const m = dst.getContext('2d'); m.drawImage(base, 0, 0); m.drawImage(skyTmp, 0, 0); return dst;
}
// Daily Flight themes paint their own sky (ZONES[].sky)
const dailySkies = {};
const dailyZone = () => (typeof world !== 'undefined' && world && world.daily != null && state !== 'title') ? ZONES[world.daily] : null;
function finalSky(){
  const dz = dailyZone();
  let sky = dz ? (dailySkies[dz.id] || (dailySkies[dz.id] = renderSky(dz.sky))) : getSky(), key = dz ? dz.id : phA + ',' + phK;
  if (stormK > 0.03){ sky = mixSky(sky, skyStorm, stormK, skyO1, key); key += 's' + Math.round(stormK * 16); }
  if (spaceK > 0.03){ sky = mixSky(sky, skySpace, spaceK, skyO2, key); key += 'p' + Math.round(spaceK * 16); }
  if (dragonK > 0.03) sky = mixSky(sky, skyDragon, dragonK, skyDr, key);
  return sky;
}

// ---------- parallax layers (pre-rendered periodic strips) ----------
const LP = 1024;
const sn = (x, k, ph) => Math.sin(6.283185307 * k * x / LP + ph);
function hash(i){ let h = (i * 374761393 + 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function discCtx(x, cx, cy, r){ for (let dy = -r; dy <= r; dy++){ const hw = Math.floor(Math.sqrt(r * r - dy * dy) + 0.35); x.fillRect(cx - hw, cy + dy, hw * 2 + 1, 1); } }
function drawClouds(x, Lh){
  const main = C([11, 12, 7, 3]), shade = C([21, 13, 5, 2]);
  for (let i = 0; i < 9; i++){
    const cx = Math.floor(hash(i * 11 + 3) * (LP - 80)) + 40, cy = 18 + Math.floor(hash(i * 7 + 1) * 34), s = 0.7 + hash(i * 5 + 2) * 0.8;
    const blobs = [[0, 0, 9], [-11, 3, 6], [11, 2, 7], [-5, -4, 6], [6, -5, 5]];
    x.fillStyle = shade; for (const [bx, by, r] of blobs) discCtx(x, cx + Math.round(bx * s), cy + Math.round(by * s) + 2, Math.round(r * s));
    x.fillStyle = main;  for (const [bx, by, r] of blobs) discCtx(x, cx + Math.round(bx * s), cy + Math.round(by * s), Math.round(r * s));
    x.fillStyle = shade; x.fillRect(cx - Math.round(16 * s), cy + Math.round(7 * s), Math.round(32 * s), 1);
  }
}
function mtnH(i){ return Math.round(62 + 22 * sn(i, 2, 0.3) + 14 * sn(i, 5, 1.1) + 6 * sn(i, 13, 2.0) + 2.5 * sn(i, 37, 0.7)); }
function drawMountains(x, Lh){
  const base = Lh - 20, body = C([19, 7, 4, 2]), lit = C([21, 8, 5, 3]), snow = C([11, 11, 7, 3]);
  for (let i = 0; i < LP; i++){
    const h = mtnH(i), hp = mtnH((i + LP - 1) % LP), top = base - h;
    x.fillStyle = body; x.fillRect(i, top, 1, Lh - top);
    if (h >= hp){ x.fillStyle = lit; x.fillRect(i, top, 1, 3 + ((h * 7) % 3)); }
    if (h > 86){ x.fillStyle = snow; x.fillRect(i, top, 1, Math.min(4, h - 86)); }
  }
}
function drawHills(x, Lh){
  const base = Lh - 20, body = C([18, 5, 3, 1]), lit = C([19, 6, 4, 2]), bush = C([17, 4, 2, 1]);
  for (let i = 0; i < LP; i++){
    const h = Math.round(30 + 12 * sn(i, 3, 2) + 8 * sn(i, 7, 0.4) + 3 * sn(i, 23, 1.7)), top = base - h;
    x.fillStyle = body; x.fillRect(i, top, 1, Lh - top);
    x.fillStyle = lit; x.fillRect(i, top, 1, 1);
  }
  x.fillStyle = bush;
  for (let k = 0; k < 40; k++){ const bx = Math.floor(hash(k * 13 + 5) * LP), h = Math.round(30 + 12 * sn(bx, 3, 2) + 8 * sn(bx, 7, 0.4) + 3 * sn(bx, 23, 1.7)); discCtx(x, bx, base - h + 2, 2 + Math.floor(hash(k) * 3)); }
}
function drawCity(x, Lh){
  const base = Lh - 20, body = C([17, 4, 2, 1]), rim = C([18, 6, 4, 3]), tree = C([16, 3, 1, 0]);
  const winCol = [17, 9, 10, 10], showWin = winCol[phA] !== 17 || winCol[phB] !== 17;
  const win = C(winCol);
  let px = 0, n = 0;
  while (px < LP){
    let w = 10 + Math.floor(hash(n * 3 + 1) * 16); if (px + w > LP - 10) w = LP - px;
    if (hash(n * 3 + 2) < 0.25){
      x.fillStyle = tree; for (let t = 0; t < w - 3; t += 6) discCtx(x, px + t + 3, base - 4 - Math.floor(hash(n + t) * 4), 3 + Math.floor(hash(n * 7 + t) * 2));
      x.fillRect(px, base - 3, w, 23);
    } else {
      const h = 14 + Math.floor(hash(n * 3 + 3) * 40);
      x.fillStyle = body; x.fillRect(px, base - h, w - 2, h + 20);
      x.fillStyle = rim; x.fillRect(px, base - h, w - 2, 1);
      if (h > 40 && hash(n * 9) < 0.5){ x.fillStyle = body; x.fillRect(px + 3, base - h - 4, 1, 4); }
      if (showWin){ x.fillStyle = win; for (let yy = base - h + 3; yy < base - 2; yy += 4) for (let xx = px + 2; xx < px + w - 4; xx += 3) if (hash(xx * 7 + yy * 131) < 0.45) x.fillRect(xx, yy, 1, 2); }
    }
    px += w; n++;
  }
}
const layers = [];
const cloudL = {f:0.05, h:70, draw:drawClouds, c:null};
let layerKey = '';
function rebuildLayers(){
  const key = phA + ',' + phB + ',' + phK; if (key === layerKey) return; layerKey = key;
  for (const k in stripCache) stripCache[k].key = '';
  for (const L of [cloudL]){ if (!L.c) L.c = mk(LP, L.h); const x = L.c.getContext('2d'); x.clearRect(0, 0, LP, L.h); L.draw(x, L.h); }
}

// ---------- zone backgrounds: per-zone parallax strips ----------
function drawHillsP(x, Lh){
  drawHills(x, Lh);
  // the giant hillside "P" (a Suburbs landmark)
  const base = Lh - 20, px = 400, h = Math.round(30 + 12 * sn(px, 3, 2) + 8 * sn(px, 7, 0.4) + 3 * sn(px, 23, 1.7)), top = base - h + 4;
  x.fillStyle = C([11, 12, 13, 3]);
  x.fillRect(px, top, 3, 14); x.fillRect(px + 3, top, 5, 3); x.fillRect(px + 3, top + 6, 5, 3); x.fillRect(px + 7, top + 1, 2, 7);
}
function drawHouses(x, Lh){
  const base = Lh - 20, wall = C([18, 6, 4, 2]), roof = C([16, 4, 3, 1]), trim = C([19, 7, 5, 3]), win = C([20, 9, 10, 10]), tree = C([16, 3, 1, 0]);
  x.fillStyle = C([3, 2, 1, 0]); x.fillRect(0, base, LP, 4); x.fillStyle = C([13, 4, 3, 2]); x.fillRect(0, base - 1, LP, 1);
  x.fillStyle = C([10, 9, 4, 3]); for (let i = 0; i < LP; i += 10) x.fillRect(i, base + 2, 5, 1);
  x.fillStyle = C([17, 4, 2, 1]); x.fillRect(0, base + 4, LP, Lh);
  let px = 0, n = 0;
  while (px < LP - 30){
    const w = 14 + Math.floor(hash(n * 5 + 1) * 10), wh = 8 + Math.floor(hash(n * 5 + 2) * 6), rh = Math.ceil(w / 2) - 1;
    if (hash(n * 5 + 3) < 0.25){ x.fillStyle = tree; discCtx(x, px + 5, base - 8, 4); x.fillRect(px + 4, base - 5, 2, 4); px += 12; n++; continue; }
    x.fillStyle = wall; x.fillRect(px, base - 1 - wh, w, wh);
    x.fillStyle = roof; for (let i = 0; i < rh; i++) x.fillRect(px - 1 + i, base - 1 - wh - i - 1, w + 2 - i * 2, 1);
    x.fillStyle = trim; x.fillRect(px, base - 1 - wh, w, 1);
    x.fillStyle = win; x.fillRect(px + 2, base - wh + 2, 2, 2); x.fillRect(px + w - 4, base - wh + 2, 2, 2);
    x.fillStyle = roof; x.fillRect(px + (w >> 1) - 1, base - 5, 3, 4);
    if (hash(n * 5 + 4) < 0.4){ x.fillStyle = trim; for (let k = 0; k < 8; k += 2) x.fillRect(px + w + 1 + k, base - 3, 1, 2); x.fillRect(px + w + 1, base - 3, 8, 1); }
    px += w + 6 + Math.floor(hash(n * 7) * 10); n++;
  }
}
function drawSea(x, Lh){
  const base = Lh - 20, hz = base - 34;
  x.fillStyle = C([18, 6, 4, 2]); for (let i = 0; i < LP; i++){ const h = Math.max(0, Math.round(10 * sn(i, 3, 1) + 6 * sn(i, 11, 0.2) - 6)); if (h) x.fillRect(i, hz - h, 1, h); }
  x.fillStyle = C([20, 8, 4, 1]); x.fillRect(0, hz, LP, Lh - hz);
  x.fillStyle = C([21, 9, 5, 2]); for (let k = 0; k < 160; k++){ const yy = hz + 2 + Math.floor(hash(k) * (Lh - hz - 4)); x.fillRect(Math.floor(hash(k * 3) * LP), yy, 2 + Math.floor(hash(k * 7) * 5), 1); }
}
function drawDunes(x, Lh){
  const base = Lh - 20;
  for (let i = 0; i < LP; i++){ const h = Math.round(12 + 5 * sn(i, 4, 0.5) + 3 * sn(i, 13, 2)), top = base - h; x.fillStyle = C([12, 8, 4, 2]); x.fillRect(i, top, 1, Lh - top); x.fillStyle = C([11, 9, 5, 3]); x.fillRect(i, top, 1, 1); }
  x.fillStyle = C([17, 4, 2, 1]); for (let k = 0; k < 50; k++){ const bx = Math.floor(hash(k * 13) * LP); x.fillRect(bx, base - 14 - Math.floor(hash(k) * 4), 1, 3); x.fillRect(bx - 1, base - 13 - Math.floor(hash(k) * 4), 3, 1); }
}
function drawBeach(x, Lh){
  const base = Lh - 20, body = C([17, 4, 2, 1]), rim = C([18, 6, 4, 3]), win = C([20, 9, 10, 10]);
  x.fillStyle = C([16, 4, 3, 1]); x.fillRect(0, base - 2, LP, Lh);
  let px = 0, n = 0;
  while (px < LP - 30){
    if (px > 680 && px < 760){ px = 760; continue; }
    const kind = hash(n * 3 + 1);
    if (kind < 0.35){ const w = 12 + Math.floor(hash(n) * 8), h = 10 + Math.floor(hash(n + 9) * 8); x.fillStyle = body; x.fillRect(px, base - 2 - h, w, h); x.fillStyle = rim; x.fillRect(px - 1, base - 3 - h, w + 2, 1); x.fillStyle = win; x.fillRect(px + 3, base - h + 1, 3, 2); px += w + 8; }
    else if (kind < 0.6){ x.fillStyle = body; x.fillRect(px + 3, base - 18, 1, 16); x.fillStyle = C([16, 4, 3, 1]); for (const [dx, dy] of [[-3, 0], [3, 0], [-2, -1], [2, -1], [-4, 1], [4, 1]]) x.fillRect(px + 3 + dx, base - 18 + dy, 2, 1); px += 14; }
    else { x.fillStyle = rim; x.fillRect(px, base - 6, 30, 1); for (let k = 0; k < 30; k += 6) x.fillRect(px + k, base - 6, 1, 5); px += 36; }
    n++;
  }
  // the lighthouse (beam animated live)
  x.fillStyle = body; x.fillRect(712, base - 46, 8, 44); x.fillStyle = C([22, 6, 4, 3]); for (let yy = base - 44; yy < base - 2; yy += 8) x.fillRect(712, yy, 8, 3);
  x.fillStyle = rim; x.fillRect(710, base - 50, 12, 4); x.fillStyle = C([4, 4, 3, 2]); x.fillRect(712, base - 53, 8, 3);
}
function drawSkylineFar(x, Lh){
  const base = Lh - 20; let px = 0, n = 0;
  while (px < LP){ const w = 10 + Math.floor(hash(n * 3 + 11) * 18), h = 30 + Math.floor(hash(n * 3 + 12) * 60); x.fillStyle = C([20, 7, 3, 1]); x.fillRect(px, base - h, w - 1, h + 20); if (hash(n * 3 + 13) < 0.3){ x.fillRect(px + (w >> 1), base - h - 8, 1, 8); } px += w; n++; }
}
function drawSkylineMid(x, Lh){
  const base = Lh - 20; let px = 0, n = 0;
  while (px < LP){ const w = 12 + Math.floor(hash(n * 3 + 21) * 16), h = 22 + Math.floor(hash(n * 3 + 22) * 44); x.fillStyle = C([18, 6, 3, 2]); x.fillRect(px, base - h, w - 2, h + 20); x.fillStyle = C([19, 7, 4, 3]); x.fillRect(px, base - h, w - 2, 1); px += w; n++; }
  drawBridge(x, base, 26);
}
function drawBridge(x, base, hgt){
  const y = base - hgt; x.fillStyle = C([3, 3, 2, 1]); x.fillRect(0, y, LP, 2); for (let i = 0; i < LP; i += 64){ x.fillRect(i, y, 3, hgt); x.fillRect(i - 6, y + 2, 15, 1); }
  for (let i = 0; i < LP; i += 8){ x.fillRect(i, y - 3, 1, 3); } x.fillRect(0, y - 3, LP, 1);
}
function drawMountainsBig(x, Lh){
  const base = Lh - 20, body = C([19, 7, 4, 2]), lit = C([21, 8, 5, 3]), snow = C([11, 11, 7, 3]);
  for (let i = 0; i < LP; i++){
    const h = Math.round(mtnH(i) * 1.18 + 6), hp = Math.round(mtnH((i + LP - 1) % LP) * 1.18 + 6), top = base - h;
    x.fillStyle = body; x.fillRect(i, top, 1, Lh - top);
    if (h >= hp){ x.fillStyle = lit; x.fillRect(i, top, 1, 3 + ((h * 7) % 3)); }
    if (h > 80){ x.fillStyle = snow; x.fillRect(i, top, 1, Math.min(9, h - 80)); }
  }
}
function pine(x, cx, by, h, col){ x.fillStyle = col; for (let i = 0; i < h; i++){ const w = Math.round((h - i) * 0.4); x.fillRect(cx - w, by - i, w * 2 + 1, 1); } }
function drawPineHills(x, Lh){
  drawHills(x, Lh); const base = Lh - 20, col = C([16, 4, 2, 1]);
  for (let k = 0; k < 90; k++){ const bx = Math.floor(hash(k * 17 + 3) * LP), h = Math.round(30 + 12 * sn(bx, 3, 2) + 8 * sn(bx, 7, 0.4) + 3 * sn(bx, 23, 1.7)); pine(x, bx, base - h + 4, 6 + Math.floor(hash(k) * 6), col); }
  drawBridge(x, base - 6, 24);
}
function drawForestLake(x, Lh){
  const base = Lh - 20, col = C([15, 3, 1, 0]), col2 = C([16, 4, 2, 1]);
  x.fillStyle = col; x.fillRect(0, base - 3, LP, Lh);
  for (let px = 0; px < LP; px += 5){ if (px > 590 && px < 770) continue; pine(x, px + Math.floor(hash(px) * 4), base - 2, 10 + Math.floor(hash(px * 3) * 12), hash(px * 7) < 0.5 ? col : col2); }
  x.fillStyle = C([20, 8, 4, 1]); x.fillRect(600, base - 3, 160, 6); x.fillStyle = C([21, 9, 5, 2]); for (let i = 0; i < 12; i++) x.fillRect(606 + Math.floor(hash(i + 50) * 140), base - 2 + (i & 1), 4, 1);
}
// ---------- Daily Flight theme strips (fixed time of day, so plain palette colours) ----------
function palm(x, px, by, h, lean){
  x.fillStyle = PAL[4]; for (let i = 0; i < h; i++) x.fillRect(px + Math.round(lean * i * i / (h * h) * 6), by - i, 2, 1);
  const tx = px + lean * 6 + 1, ty = by - h; x.fillStyle = PAL[3];
  for (let k = 0; k < 9; k++){ const dy = Math.round(k * k / 12); x.fillRect(tx + k, ty + dy, 2, 1); x.fillRect(tx - k - 1, ty + dy, 2, 1); }
  for (let k = 0; k < 5; k++){ x.fillRect(tx + k, ty - 2 + Math.round(k * k / 6), 1, 1); x.fillRect(tx - k, ty - 2 + Math.round(k * k / 6), 1, 1); }
}
function drawPalmBeach(x, Lh){
  drawBeach(x, Lh); const base = Lh - 20;
  for (let i = 0; i < 16; i++){ const px = Math.floor(hash(i * 17 + 3) * (LP - 30)) + 10; if (px > 690 && px < 740) continue; palm(x, px, base - 1, 18 + Math.floor(hash(i * 5 + 1) * 16), hash(i * 9 + 2) < 0.5 ? -1 : 1); }
}
function drawNeonMid(x, Lh){
  const base = Lh - 20; let px = 0, n = 0;
  while (px < LP){
    let w = 16 + Math.floor(hash(n * 5 + 1) * 22); if (px + w > LP) w = LP - px;
    const h = 26 + Math.floor(hash(n * 5 + 2) * 50), top = base - h, nc = [7, 18, 14, 22, 10][n % 5];
    x.fillStyle = PAL[n & 1 ? 1 : 2]; x.fillRect(px, top, w - 3, h + 20);
    x.fillStyle = PAL[nc]; x.fillRect(px, top, w - 3, 1);
    if (hash(n * 5 + 3) < 0.55){ const sh = Math.min(h - 10, 22); x.fillRect(px + 2, top + 5, 2, sh); x.fillStyle = PAL[0]; for (let k = top + 7; k < top + 5 + sh; k += 4) x.fillRect(px + 2, k, 2, 1); }
    for (let yy = top + 4; yy < base - 2; yy += 5) for (let xx = px + 6; xx < px + w - 6; xx += 4) if (hash(xx * 13 + yy * 7) < 0.3){ x.fillStyle = PAL[hash(xx + yy) < 0.5 ? 14 : 20]; x.fillRect(xx, yy, 2, 1); }
    px += w; n++;
  }
}
function cloudMound(x, cx, by, r, top, shade){ x.fillStyle = shade; discCtx(x, cx, by + 2, r); discCtx(x, cx - r, by + 4, Math.round(r * 0.7)); discCtx(x, cx + r, by + 4, Math.round(r * 0.75)); x.fillStyle = top; discCtx(x, cx, by, r); discCtx(x, cx - r, by + 2, Math.round(r * 0.7)); discCtx(x, cx + r, by + 2, Math.round(r * 0.75)); }
function drawCloudBank(x, Lh){
  const base = Lh - 20;
  // a rainbow, low over the clouds
  for (const rx of [260, 800]) for (let r = 0; r < 6; r++){ x.fillStyle = PAL[[22, 9, 10, 17, 20, 14][r]]; for (let a = 0; a <= 64; a++){ const an = Math.PI * a / 64, R = 70 - r * 2; x.fillRect(rx + Math.round(Math.cos(an) * R), base - 10 - Math.round(Math.sin(an) * R * 0.75), 2, 2); } }
  for (let i = 0; i < 26; i++) cloudMound(x, Math.floor(hash(i * 7 + 1) * LP), base - 6 - Math.floor(hash(i * 3) * 18), 9 + Math.floor(hash(i * 5) * 10), PAL[21], PAL[20]);
  x.fillStyle = PAL[21]; x.fillRect(0, base, LP, Lh);
}
function drawCastles(x, Lh){
  const base = Lh - 20;
  for (let i = 0; i < 5; i++){
    const cx = 90 + i * 200 + Math.floor(hash(i * 11) * 60), cy = base - 30 - Math.floor(hash(i * 13) * 22);
    x.fillStyle = PAL[13]; for (let k = 0; k < 14; k++) x.fillRect(cx - 14 + k, cy + 6, 2, Math.max(1, 12 - Math.abs(k - 7) * 2));   // rock underneath the island
    cloudMound(x, cx, cy + 4, 8, PAL[11], PAL[21]);
    x.fillStyle = PAL[14]; const tw = [[-9, 10], [-3, 16], [4, 12], [9, 8]];
    for (const [dx, h] of tw){ x.fillRect(cx + dx, cy - h, 4, h); x.fillRect(cx + dx, cy - h - 2, 1, 2); x.fillRect(cx + dx + 3, cy - h - 2, 1, 2); }
    x.fillStyle = PAL[3]; x.fillRect(cx - 2, cy - 22, 1, 6); x.fillStyle = PAL[22]; x.fillRect(cx - 1, cy - 22, 3, 2);   // flag
    x.fillStyle = PAL[10]; for (const [dx, h] of tw) x.fillRect(cx + dx + 1, cy - h + 3, 1, 2);
  }
}
function drawCloudFloor(x, Lh){
  const base = Lh - 20;
  for (let i = 0; i < 60; i++) cloudMound(x, Math.floor(hash(i * 5 + 7) * LP), base - 2 - Math.floor(hash(i * 11) * 8), 6 + Math.floor(hash(i * 3 + 1) * 7), PAL[11], PAL[12]);
  x.fillStyle = PAL[11]; x.fillRect(0, base + 2, LP, Lh);
}
function drawFarm(x, Lh){
  const base = Lh - 20;
  x.fillStyle = PAL[15]; x.fillRect(0, base - 3, LP, Lh);
  x.fillStyle = PAL[23]; for (let i = 0; i < LP; i += 7){ x.fillRect(i, base - 7, 1, 4); } x.fillRect(0, base - 6, LP, 1);   // fence
  for (const bx of [150, 520, 860]){ x.fillStyle = PAL[22]; x.fillRect(bx, base - 16, 18, 13); x.fillStyle = PAL[4]; for (let k = 0; k < 6; k++) x.fillRect(bx - 1 + k, base - 17 - k, 20 - 2 * k, 1); x.fillStyle = PAL[0]; x.fillRect(bx + 7, base - 10, 4, 7); }
  for (const wx of [330, 700]){ x.fillStyle = PAL[2]; x.fillRect(wx, base - 30, 1, 27); x.fillRect(wx - 3, base - 6, 7, 3); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let k = 1; k < 6; k++) x.fillRect(wx + dx * k, base - 30 + dy * k, 1, 1); }
}
const ZL = {
  suburbs:   [{f:0.12, h:130, d:drawMountains}, {f:0.28, h:90, d:(x, Lh) => bigPOn() ? drawHillsP(x, Lh) : drawHills(x, Lh)}, {f:0.5, h:90, d:drawHouses}],
  coast:     [{f:0.12, h:130, d:drawSea}, {f:0.28, h:90, d:drawDunes}, {f:0.5, h:90, d:drawBeach}],
  downtown:  [{f:0.12, h:130, d:drawSkylineFar}, {f:0.28, h:90, d:drawSkylineMid}, {f:0.5, h:90, d:drawCity}],
  mountains: [{f:0.12, h:150, d:drawMountainsBig}, {f:0.28, h:90, d:drawPineHills}, {f:0.5, h:90, d:drawForestLake}],
  storm:     [{f:0.12, h:130, d:drawMountains}, {f:0.28, h:90, d:drawHills}, {f:0.5, h:90, d:drawCity}],
  night:     [{f:0.12, h:130, d:drawMountains}, {f:0.28, h:90, d:drawHills}, {f:0.5, h:90, d:drawCity}],
  space:     [],
  d_coast:   [{f:0.12, h:130, d:drawSea}, {f:0.28, h:90, d:drawDunes}, {f:0.5, h:90, d:drawPalmBeach}],
  d_neon:    [{f:0.12, h:130, d:drawSkylineFar}, {f:0.28, h:90, d:drawNeonMid}, {f:0.5, h:90, d:drawCity}],
  d_aurora:  [{f:0.12, h:150, d:drawMountainsBig}, {f:0.28, h:90, d:drawPineHills}, {f:0.5, h:90, d:drawForestLake}],
  d_clouds:  [{f:0.12, h:130, d:drawCloudBank}, {f:0.28, h:90, d:drawCastles}, {f:0.5, h:90, d:drawCloudFloor}],
  d_storm:   [{f:0.12, h:130, d:drawMountains}, {f:0.28, h:90, d:drawHills}, {f:0.5, h:90, d:drawFarm}],
};
const LF = [0.12, 0.28, 0.5], stripCache = {};
function strip(zid, li){
  const L = ZL[zid][li]; let e = stripCache[zid + li]; if (!e) e = stripCache[zid + li] = {c:mk(LP, L.h), key:''};
  const key = phA + ',' + phB + ',' + phK + (bigPOn() ? 'P' : '');
  if (e.key !== key){ e.key = key; const x = e.c.getContext('2d'); x.clearRect(0, 0, LP, L.h); L.d(x, L.h); }
  return e.c;
}
function drawStrip(zid, li, a, e){
  const L = ZL[zid][li]; if (!L || e <= a) return;
  const c = strip(zid, li), off = Math.round(((rcX * L.f) % LP + LP) % LP), y = Math.round(H + 1 + iy * L.f) - (L.h - 20);
  const clip = a > 0 || e < W + 1;
  if (clip){ b.save(); b.beginPath(); b.rect(a, 0, e - a, H + 1); b.clip(); }
  for (let x = -off; x < W + 1; x += LP) b.drawImage(c, x, y);
  if (clip) b.restore();
}
const ZPX = ZONE.LEN_M * CFG.PX_PER_M;
const zoneIdAt = x => ZONES[zoneSlot(world, Math.max(0, x)).z].id;
// zone boundaries sweep in per layer, each at its own parallax speed
function drawLayers(){
  for (let li = 0; li < 3; li++){
    if (!world || state === 'title'){ drawStrip('suburbs', li, 0, W + 1); continue; }
    const i = Math.floor((rcX + 0.3 * W) / ZPX), bpos = s => { const f = zoneIdAt(s * ZPX + 1) === 'space' ? 1 : LF[li]; return (s * ZPX - rcX) * f + 0.6 * W - 0.3 * W * f; };   // leaving for space: the ground drops away at full speed
    const s0 = Math.max(0, i - 2), s1 = i + 2;
    for (let s = s0; s <= s1; s++){
      const a = s === s0 ? 0 : clamp(Math.round(bpos(s)), 0, W + 1), e = s === s1 ? W + 1 : clamp(Math.round(bpos(s + 1)), 0, W + 1);
      if (e > a) drawStrip(zoneIdAt(s * ZPX + 1), li, a, e);
    }
  }
}
function zonePhaseAt(x){
  const i = Math.floor(x / ZPX), cur = ZONES[zoneSlot(world, x).z].phase, prev = i > 0 ? ZONES[world.zseq[i - 1].z].phase : cur;
  return lerp(prev, cur, clamp((x - i * ZPX) / (CFG.PX_PER_M * 60), 0, 1));
}
// ---------- ground per zone ----------
function groundGrass(a, e, gy, dark){
  b.fillStyle = dark ? C([15, 2, 1, 0]) : C([23, 2, 1, 0]); b.fillRect(a, gy, e - a, H + 2 - gy);
  b.fillStyle = dark ? C([16, 4, 3, 2]) : C([17, 5, 4, 3]); b.fillRect(a, gy, e - a, 2);
  b.fillStyle = C([16, 4, 3, 2]); b.fillRect(a, gy + 2, e - a, 1);
  b.fillStyle = C([15, 3, 2, 1]);
  for (let wx = Math.floor((a + ix) / 3) * 3; wx < e + ix; wx += 3){ const hh = hash(wx | 0); if (hh < 0.35) b.fillRect(wx - ix, gy + 4 + Math.floor(hh * 20), 1 + (hh < 0.1 ? 1 : 0), 1); }
}
const GROUND = {
  d_storm:(a, e, gy) => groundGrass(a, e, gy, true),
  d_aurora:(a, e, gy) => { groundGrass(a, e, gy, true); b.fillStyle = PAL[21]; b.fillRect(a, gy, e - a, 2); b.fillStyle = PAL[11]; for (let wx = Math.floor((a + ix) / 5) * 5; wx < e + ix; wx += 5){ const h = hash(wx * 3 | 0); if (h < 0.4) b.fillRect(wx - ix, gy + 2, 2 + (h < 0.15 ? 2 : 0), 1); } },
  d_neon:(a, e, gy, t) => { GROUND.downtown(a, e, gy); b.fillStyle = PAL[((t * 2) | 0) & 1 ? 7 : 14]; b.fillRect(a, gy, e - a, 1); },
  d_coast:(a, e, gy, t) => GROUND.coast(a, e, gy, t),
  d_clouds:(a, e, gy) => {
    b.fillStyle = PAL[21]; b.fillRect(a, gy, e - a, H + 2 - gy); b.fillStyle = PAL[11];
    for (let wx = Math.floor((a + ix) / 8) * 8 - 8; wx < e + ix + 8; wx += 8){ const r = 3 + Math.floor(hash(wx | 0) * 3), x = wx - ix; if (x + r < a || x - r > e) continue; b.save(); b.beginPath(); b.rect(a, 0, e - a, H + 1); b.clip(); disc(x, gy + 1, r); b.restore(); }
  },
  suburbs:(a, e, gy) => groundGrass(a, e, gy),
  night:(a, e, gy) => groundGrass(a, e, gy),
  storm:(a, e, gy) => groundGrass(a, e, gy, true),
  mountains:(a, e, gy, t) => { groundGrass(a, e, gy); b.fillStyle = C([19, 12, 13, 3]); for (let wx = Math.floor((a + ix) / 4) * 4; wx < e + ix; wx += 4){ const h = hash(wx * 3 | 0); if (h < 0.3) b.fillRect(wx - ix, gy, 2 + (h < 0.1 ? 2 : 0), 1); } },
  coast:(a, e, gy, t) => {
    b.fillStyle = C([16, 4, 3, 1]); b.fillRect(a, gy, e - a, H + 2 - gy);
    b.fillStyle = C([15, 3, 2, 0]); b.fillRect(a, gy + 4, e - a, H + 2 - gy);
    b.fillStyle = C([18, 7, 5, 3]); for (let x = a; x < e; x++){ const w = Math.sin((x + ix) * 0.21 + t * 2.4) + Math.sin((x + ix) * 0.07 - t * 1.3); if (w > 1.1) b.fillRect(x, gy - (w > 1.6 ? 1 : 0), 1, 1); }
    b.fillStyle = C([19, 9, 5, 3]); for (let wx = Math.floor((a + ix) / 7) * 7; wx < e + ix; wx += 7){ const h = hash(wx | 0); if (h < 0.3) b.fillRect(wx - ix + ((t * 6) | 0) % 3, gy + 5 + Math.floor(h * 30), 3, 1); }
  },
  downtown:(a, e, gy) => {
    b.fillStyle = C([3, 2, 1, 0]); b.fillRect(a, gy, e - a, H + 2 - gy);
    b.fillStyle = C([13, 4, 3, 2]); b.fillRect(a, gy, e - a, 2);
    b.fillStyle = C([10, 9, 9, 4]); for (let wx = Math.floor((a + ix) / 14) * 14; wx < e + ix; wx += 14) b.fillRect(Math.max(a, wx - ix), gy + 6, Math.min(7, e - (wx - ix)), 1);
  },
  space:(a, e, gy, t) => {
    b.fillStyle = C([14, 14, 3, 3]); b.fillRect(a, gy, e - a, H + 2 - gy);
    b.fillStyle = C([12, 12, 14, 14]); for (let wx = Math.floor((a + ix) / 9) * 9 - 9; wx < e + ix + 9; wx += 9){ const r = 3 + Math.floor(hash(wx | 0) * 4), x = wx - ix; if (x + r < a || x - r > e) continue; b.save(); b.beginPath(); b.rect(a, 0, e - a, H + 1); b.clip(); disc(x, gy + 2, r); b.restore(); }
  },
};
function drawGround(gy, t){
  if (!world || state === 'title'){ groundGrass(0, W + 1, gy); return; }
  const i0 = Math.max(0, Math.floor(rcX / ZPX)), i1 = Math.floor((rcX + W) / ZPX);
  for (let s = i0; s <= i1; s++){ const a = clamp(SX(s * ZPX), 0, W + 1), e = clamp(SX((s + 1) * ZPX), 0, W + 1); if (e > a) GROUND[zoneIdAt(s * ZPX + 1)](a, e, gy, t); }
}
// ---------- easter-egg odds & weather (per run) ----------
// ---------- living background (never collides; quieter colours than hazards) ----------
let ambFx = [], fwT = 0, shootT = 3, noteP = null, boltT = 2;
const wrapX = (lx, f, span) => ((((lx - rcX * f) % span) + span) % span) - 30;
function drawAmbient(t, dt){
  const zc = world && state !== 'title' ? zoneIdAt(rcX + W * 0.5) : 'suburbs';
  const nb = Math.round(H + 1 + iy * 0.5), mb = Math.round(H + 1 + iy * 0.28), fb = Math.round(H + 1 + iy * 0.12);
  const quiet = C([15, 5, 3, 2]);
  if (zc !== 'space'){   // distant birds
    b.fillStyle = quiet;
    for (let i = 0; i < 5; i++){ const x = Math.round(wrapX(hash(i) * 900 - t * (7 + i * 2), 0.18, W + 60)), y = Math.round(fb - 70 - hash(i * 3) * 45 + Math.sin(t + i) * 3), up = ((t * 5 + i) | 0) & 1;
      b.fillRect(x, y + up, 1, 1); b.fillRect(x + 1, y + 1, 1, 1); b.fillRect(x + 2, y + up, 1, 1); }
  }
  if (zc === 'suburbs' || zc === 'downtown' || zc === 'night'){
    for (let i = 0; i < 6; i++){ const dir = i & 1 ? 1 : -1, x = Math.round(wrapX(hash(i * 7) * 700 + dir * (25 + hash(i) * 20) * t, 0.5, W + 60)); b.fillStyle = PAL[[22, 20, 10, 18, 12, 7][i]]; b.fillRect(x, nb + 1, 5, 2); b.fillStyle = PAL[0]; b.fillRect(x + 1, nb + 3, 1, 1); b.fillRect(x + 3, nb + 3, 1, 1); if (phF > 1.6){ b.fillStyle = PAL[10]; b.fillRect(dir > 0 ? x + 5 : x - 1, nb + 1, 1, 1); } }
  }
  if (zc === 'suburbs'){
    for (let i = 0; i < 2; i++){ const x = Math.round(wrapX(hash(i * 11 + 5) * 500 + (i ? -6 : 6) * t, 0.5, W + 60)); b.fillStyle = quiet; b.fillRect(x, nb - 4, 1, 3); b.fillRect(x, nb - 5, 1, 1); b.fillRect(x + 1, nb - 2, 3, 1); b.fillStyle = PAL[13]; b.fillRect(x + 3, nb - 3, 3, 2); b.fillRect(x + 5 + (((t * 6) | 0) & 1), nb - 4, 1, 1); }
    for (let i = 0; i < 3; i++){ const sx = Math.round(wrapX(160 + i * 340, 0.5, LP)); if (sx < -10 || sx > W + 10) continue; b.fillStyle = PAL[20]; for (let k = 0; k < 6; k++){ const ph = ((t * 1.5 + k / 6) % 1), dir = Math.sin(t * 1.2 + i) ; b.fillRect(sx + Math.round(dir * ph * 10), nb - 2 - Math.round(Math.sin(ph * Math.PI) * 6), 1, 1); } }
    const kx = Math.round(wrapX(620, 0.28, LP)); if (kx > -20 && kx < W + 20){ const ky = mb - 34; b.fillStyle = quiet; b.fillRect(kx, ky + 10, 1, 4); b.fillRect(kx, ky + 9, 1, 1); b.fillStyle = C([0, 3, 2, 1]); lineB(kx + 1, ky + 9, kx + 16, ky - 10 + Math.round(Math.sin(t * 1.4) * 3)); b.fillStyle = C([7, 7, 5, 4]); const tx = kx + 16, ty = ky - 12 + Math.round(Math.sin(t * 1.4) * 3); b.fillRect(tx - 1, ty, 3, 3); b.fillRect(tx, ty - 1, 1, 5); }
    const px = Math.round(wrapX(400, 0.28, LP)); if (bigPOn() && px > 20 && px < W - 20) sight('bigp');
  }
  if (zc === 'coast'){
    for (let i = 0; i < 3; i++){ const x = Math.round(wrapX(hash(i * 5) * 800 + 5 * t, 0.12, W + 60)), y = fb - 30 + i * 6; b.fillStyle = C([21, 9, 5, 3]); for (let k = 1; k < 10; k += 2) b.fillRect(x - k - 3, y + 1, 1, 1); b.fillStyle = C([12, 12, 13, 3]); b.fillRect(x - 2, y, 6, 1); b.fillStyle = C([11, 11, 12, 13]); for (let k = 0; k < 5; k++) b.fillRect(x + 1, y - 1 - k, Math.max(1, 3 - (k >> 1)), 1); }
    const sx = Math.round(W * 0.55 + Math.sin(t * 0.4) * W * 0.25); b.fillStyle = PAL[11]; b.fillRect(sx - 6, nb - 2, 9, 1); b.fillStyle = C([3, 3, 2, 1]); b.fillRect(sx - 2, nb - 5, 1, 3); b.fillRect(sx - 2, nb - 6, 1, 1); b.fillStyle = PAL[22]; b.fillRect(sx - 4, nb - 3, 6, 1);
    const lx = Math.round(wrapX(716, 0.5, LP)) + 30, ly = nb - 50;
    if (nightF > 0.1 || phF > 1.5){ const a = t * 0.9; b.fillStyle = dpat(10, 6); for (let r = 4; r < 140; r += 1){ const w = r * 0.12; for (const sgn of [1]){ const xx = lx + Math.round(Math.cos(a) * r * sgn), yy = ly + Math.round(Math.sin(a) * r * 0.25); b.fillRect(xx, yy - Math.round(w / 2), 1, Math.max(1, Math.round(w))); } } b.fillStyle = PAL[10]; b.fillRect(lx - 1, ly - 1, 3, 2); }
    if (run && run.eggs.whale){ const ph = (t * 0.35) % 1; if (ph < 0.3){ const k = ph / 0.3, wx = Math.round(W * 0.7), wy = fb - 26 - Math.round(Math.sin(k * Math.PI) * 14); b.fillStyle = C([3, 3, 2, 1]); for (let i = 0; i < 12; i++){ const a = (k - 0.5) * 2 + i * 0.05; b.fillRect(wx - 6 + i, wy - Math.round(Math.sin(a + i * 0.12) * 2) - (i < 3 ? 1 : 0), 1, 3); } b.fillStyle = PAL[21]; b.fillRect(wx - 7, fb - 25, 2, 2); b.fillRect(wx + 7, fb - 25, 2, 1); sight('whale'); } }
  }
  if (zc === 'downtown' || zc === 'mountains'){
    const bh = zc === 'downtown' ? 26 : 30, by = (zc === 'downtown' ? mb : mb - 6) - bh, tx = Math.round(((t * 70) % (W + 500)) - 250);
    if (tx > -60 && tx < W + 10){ for (let c = 0; c < 4; c++){ const cx = tx - c * 12; b.fillStyle = C([13, 13, 3, 2]); b.fillRect(cx, by - 6, 11, 5); b.fillStyle = PAL[phF > 1.4 ? 10 : 21]; for (let k = 1; k < 10; k += 3) b.fillRect(cx + k, by - 5, 2, 2); } b.fillStyle = PAL[22]; b.fillRect(tx + 10, by - 6, 1, 2); }
  }
  if (zc === 'mountains' && run && run.eggs.nessie){ const lx = Math.round(wrapX(680, 0.5, LP)) + 30; if (lx > 0 && lx < W){ const up = Math.max(0, Math.sin(t * 0.8)); if (up > 0.2){ b.fillStyle = C([16, 4, 3, 1]); const h = Math.round(up * 8); b.fillRect(lx, nb - 3 - h, 2, h); b.fillRect(lx - 2, nb - 3 - h, 3, 2); b.fillRect(lx + 6, nb - 4, 4, 2); b.fillRect(lx + 12, nb - 4, 3, 2); sight('nessie'); } } }
  if (run && run.eggs.ufo && (zc === 'suburbs' || zc === 'mountains')){
    const ux = Math.round(W * 0.62 + Math.sin(t * 0.5) * 20), uy = mb - 62 + Math.round(Math.sin(t * 2) * 2), cy = mb - 30 - Math.round(((t * 6) % 26));
    b.fillStyle = dpat(19, 6); for (let yy = uy + 3; yy < mb - 26; yy++){ const w = Math.round((yy - uy) * 0.35); b.fillRect(ux - w, yy, w * 2 + 1, 1); }
    b.fillStyle = PAL[11]; b.fillRect(ux - 3, cy, 6, 3); b.fillStyle = PAL[0]; b.fillRect(ux - 2, cy, 2, 1); b.fillRect(ux - 3, cy + 3, 1, 1); b.fillRect(ux + 2, cy + 3, 1, 1);
    b.fillStyle = PAL[14]; b.fillRect(ux - 7, uy, 15, 3); b.fillStyle = PAL[21]; b.fillRect(ux - 3, uy - 3, 7, 3); b.fillStyle = PAL[((t * 8) | 0) & 1 ? 10 : 22]; b.fillRect(ux - 5, uy + 1, 1, 1); b.fillRect(ux, uy + 1, 1, 1); b.fillRect(ux + 5, uy + 1, 1, 1);
    sight('ufo');
  }
  if (zc === 'downtown' && FIREWORKS_DAY){ fwT -= dt; if (fwT <= 0){ fwT = 0.6 + Math.random() * 0.8; ambFx.push({x:20 + Math.random() * (W - 40), y:15 + Math.random() * H * 0.35, t:0, c:[22, 10, 18, 7, 14][(Math.random() * 5) | 0]}); } sight('fireworks'); }
  if (zc === 'night' || zc === 'space'){
    if (zc === 'night'){ for (let band = 0; band < 3; band++){ b.fillStyle = dpat([18, 19, 14][band], 3 + band); for (let x = 0; x < W + 1; x += 2){ const y = Math.round(18 + band * 7 + Math.sin(x * 0.03 + t * 0.6 + band) * 8 + Math.sin(x * 0.011 - t * 0.3) * 6); b.fillRect(x, y, 2, 10 - band * 2); } } }
    shootT -= dt; if (shootT <= 0){ shootT = 2.5 + Math.random() * 4; ambFx.push({shoot:true, x:W * (0.3 + Math.random() * 0.7), y:5 + Math.random() * 40, t:0}); }
  }
  if (zc.startsWith('d_')) drawDailyAmbient(t, dt, zc, nb, mb, fb);
  if (zc === 'storm' || zc === 'd_storm'){ boltT -= dt; if (boltT <= 0){ boltT = 1.5 + Math.random() * 3; ambFx.push({bolt:true, x:Math.random() * W, t:0}); } }
  for (let i = ambFx.length - 1; i >= 0; i--){
    const q = ambFx[i]; q.t += dt;
    if (q.shoot){ if (q.t > 0.6){ ambFx.splice(i, 1); continue; } const x = q.x - q.t * 160, y = q.y + q.t * 60; b.fillStyle = PAL[11]; b.fillRect(Math.round(x), Math.round(y), 2, 1); b.fillStyle = PAL[13]; for (let k = 1; k < 6; k++) b.fillRect(Math.round(x + k * 3), Math.round(y - k * 1.1), 1, 1); continue; }
    if (q.bolt){ if (q.t > 0.25){ ambFx.splice(i, 1); continue; } b.fillStyle = PAL[q.t < 0.1 ? 11 : 14]; let x = q.x; for (let y = 20; y < fb - 40; y += 5){ const nx = x + Math.round((hash(y + (q.x | 0)) - 0.5) * 8); lineB(x, y, nx, y + 5); x = nx; } continue; }
    if (q.t > 1.4){ ambFx.splice(i, 1); continue; }
    const r = q.t * 26; b.fillStyle = PAL[q.c]; for (let k = 0; k < 14; k++){ const a = k / 14 * 6.283; if (q.t > 1 && (k + ((q.t * 20) | 0)) & 1) continue; b.fillRect(Math.round(q.x + Math.cos(a) * r), Math.round(q.y + Math.sin(a) * r + q.t * q.t * 6), 1, 1); }
  }
}
// Daily Flight theme decorations (background only, never collide)
function drawDailyAmbient(t, dt, zc, nb, mb, fb){
  if (zc === 'd_coast'){   // sun glitter on the water + sailboats (the sun itself is the normal sky sun)
    const sx = Math.round(W * 0.72); b.fillStyle = PAL[10]; for (let k = 0; k < 8; k++){ const w = 22 - k * 2; if ((((t * 3) | 0) + k) % 3 === 0) continue; b.fillRect(sx - (w >> 1) + Math.round(Math.sin(t * 2 + k) * 2), fb - 50 + k * 2, w, 1); }
    for (let i = 0; i < 3; i++){ const x = Math.round(wrapX(hash(i * 5 + 40) * 800 + 6 * t, 0.12, W + 60)), y = fb - 30 + i * 5; b.fillStyle = PAL[4]; b.fillRect(x - 3, y, 8, 1); b.fillStyle = PAL[11]; for (let k = 0; k < 5; k++) b.fillRect(x + 1, y - 1 - k, Math.max(1, 3 - (k >> 1)), 1); }
  }
  if (zc === 'd_neon'){   // sweeping searchlights + blinking rooftop lights
    for (let i = 0; i < 3; i++){ const bx = Math.round(wrapX(200 + i * 330, 0.28, LP)), a = -Math.PI / 2 + Math.sin(t * 0.7 + i * 2) * 0.55; b.fillStyle = dpat([20, 14, 7][i], 3);
      for (let r = 6; r < 160; r += 2){ const w = 2 + Math.round(r * 0.16); b.fillRect(bx + Math.round(Math.cos(a) * r) - (w >> 1), mb - 40 + Math.round(Math.sin(a) * r), w, 2); } }
    for (let i = 0; i < 8; i++){ const x = Math.round(wrapX(hash(i * 31) * 900, 0.28, W + 60)); if ((((t * 2) | 0) + i) & 1) continue; b.fillStyle = PAL[22]; b.fillRect(x, mb - 60 - Math.floor(hash(i * 7) * 30), 1, 1); }
  }
  if (zc === 'd_aurora'){   // aurora curtains
    for (let band = 0; band < 4; band++){ b.fillStyle = dpat([18, 17, 19, 14][band], band === 3 ? 3 : 6 - band);
      for (let x = 0; x < W + 1; x += 2){ const y = Math.round(10 + band * 8 + Math.sin(x * 0.025 + t * 0.5 + band) * 10 + Math.sin(x * 0.009 - t * 0.25) * 8), h = 14 - band * 2 + Math.round(Math.sin(x * 0.1 + t * 2 + band) * 4); b.fillRect(x, y, 2, Math.max(2, h)); } }
  }
  if (zc === 'd_clouds'){   // little drifting cloud puffs in front of the castles
    for (let i = 0; i < 5; i++){ const x = Math.round(wrapX(hash(i * 9 + 3) * 900 - t * (6 + i * 2), 0.4, W + 60)), y = mb - 50 - Math.floor(hash(i * 4) * 30); b.fillStyle = PAL[11]; disc(x, y, 3); disc(x + 4, y + 1, 2); disc(x - 4, y + 1, 2); }
  }
  if (zc === 'd_storm'){   // twisters on the horizon
    for (let i = 0; i < 2; i++){ const tx = Math.round(wrapX(300 + i * 500, 0.12, LP)), by = fb - 20; if (tx < -40 || tx > W + 40) continue; b.fillStyle = dpat(3, 9);
      for (let k = 0; k < 46; k++){ const w = 2 + Math.round(k * k / 100), x = tx + Math.round(Math.sin(t * 2 + k * 0.15 + i) * (k * 0.12)); b.fillRect(x - (w >> 1), by - k, w, 1); } }
  }
}
// weather overlays (screen space, in front of the background, behind hazards)
let snow = [];
function drawWeather(t, zc){
  if (zc === 'space') return;
  const rain = zc === 'storm' || zc === 'd_storm' || (run && run.weather === 'rain' && zc !== 'night');
  if (rain){ b.fillStyle = C([20, 20, 14, 14]); for (let i = 0; i < 70; i++){ const x = Math.round((hash(i) * (W + 40) - t * 60 + i * 13) % (W + 40) + W + 40) % (W + 40) - 20, y = Math.round((hash(i * 3) * H + t * 220) % (H + 10)); b.fillRect(x, y, 1, 3); b.fillRect(x - 1, y + 3, 1, 1); } }
  if (SEASON === 'dec'){ b.fillStyle = PAL[11]; for (let i = 0; i < 50; i++){ const x = Math.round(((hash(i * 5) * W + Math.sin(t + i) * 8 - rcX * 0.6) % (W + 1) + W + 1) % (W + 1)), y = Math.round((hash(i * 7) * H + t * (12 + hash(i) * 10)) % (H + 2)); b.fillRect(x, y, 1, 1); } }
  if (run && run.weather === 'fog' && zc !== 'night'){ b.fillStyle = dpat(12, 5); const y = Math.round(H * 0.55 + Math.sin(t * 0.2) * 12); b.fillRect(0, y, W + 1, 18); b.fillStyle = dpat(12, 3); b.fillRect(0, y - 8, W + 1, 8); b.fillRect(0, y + 18, W + 1, 10); }
}
function drawEarthCurve(t){
  const cx = W / 2, R = W * 1.6, cy = H + R - H * 0.3 + Math.round(iy * 0.05);
  for (let x = 0; x <= W; x++){ const dx = x - cx, top = Math.round(cy - Math.sqrt(Math.max(0, R * R - dx * dx))); if (top > H) continue; b.fillStyle = PAL[20]; b.fillRect(x, top - 2, 1, 1); b.fillStyle = PAL[18]; b.fillRect(x, top - 1, 1, 1); b.fillStyle = PAL[16]; b.fillRect(x, top, 1, H + 1 - top); b.fillStyle = PAL[17]; if (hash(x + ((t * 3) | 0)) < 0.25) b.fillRect(x, top + 2 + Math.floor(hash(x * 3) * 10), 3, 1); b.fillStyle = PAL[11]; if (hash(x * 7) < 0.3) b.fillRect(x, top + 6 + Math.floor(hash(x * 5) * 20), 4, 1); }
}

// ---------- plane sprites (pixel art, pre-rotated). 1 top · 2 middle · 3 underside · 4 dark detail · a accent ----------
const SPR = {
  dart:    {acc:6,  g:["11...............","1211.............",".221111111.......","..222222111111111","...43333333222...","....433333.......",".....44.........."]},
  glider:  {acc:17, g:["111................","12211111...........",".2222211111111.....","..a2222222211111111","...3333333333222...",".....33333........."]},
  jet:     {acc:9,  g:["1..............","11.............","121............","aaa1111111.....","2222222211111..",".33333332222211","..aa3333.......","...44.........."]},
  stunt:   {acc:22, g:["a..............","a1.............",".a111..........","..22211111111..","...a3332222211.","..a3333........",".a............."]},
  fighter: {acc:16, g:["1................","11...............","121......aa......",".22111111111111..","..22222222111111a","...433333332222..","....4433.........","..........aa....."]},
  cargo:   {acc:9,  g:["11................","1211..............",".2221111111111....","..222222222221111.","..2222222222222111","...433333333333...","....43333333......",".....4....4......."]},
  origami: {acc:22, g:[".......1..........","......121.........",".....1221.........","....12221.......1.","...122221......12.","..33333333333331..","...33333333.......",".....4.4.........."]},
  stealth: {acc:3,  g:["aa...............",".a11.............","..2211111111.....","..222222221111111","..3333333332222..",".a33333..........","aa..............."]},
  storm:   {acc:10, g:["1................","121..............",".2211111a11......","..2222222a2111111","...4333333a3222..","....43333a.......",".....44.........."]},
  rocket:  {acc:22, g:["..1...............",".121..............","aa11111111111.....","a22222222222211...","a2222222222222211a","a33333333333333...","aa3333333333......",".343..............","..3..............."]},
  golden:  {acc:9,  g:["111...............","12211.............",".22221111111......","..2222222211111111","...a3333333332222.","....33333.........",".....a............"]},
  comet:   {acc:10, map:{'1':11, '2':21, '3':20, '4':14}, g:["1..................","11.................","121................",".2211111111........","..a22222222111111aa","...33333333332222a.","....43333..........",".....a............."]},
  solar:   {acc:22, map:{'1':11, '2':10, '3':9, '4':8}, g:["11...............","1211.............",".221111111.......","..222222111111111","...43333333222...","....433333.......",".....44.........."]},
};
for (const k in SPR){ const w = Math.max(...SPR[k].g.map(r => r.length)); SPR[k].g = SPR[k].g.map(r => r.padEnd(w, '.')); }
const CH = {'1':11, '2':12, '3':13, '4':14};
const ROT_N = 48, RS = 28;
const rotCache = {};
function flutterGrid(g){ const f = g.map(r => r.split('')); for (let x = 0; x < f[0].length; x++){ if (g[0][x] !== '.'){ f[0][x] = '.'; if (f[1][x] === '.') f[1][x] = g[0][x]; } } return f.map(r => r.join('')); }
// rotate a grid of palette indices (-1 = empty)
function rotIdx(ig, th, ol){
  const c = mk(RS, RS), x = c.getContext('2d'), img = x.createImageData(RS, RS), d = img.data;
  const gh = ig.length, gw = ig[0].length, cs = Math.cos(th), s = Math.sin(th), h2 = RS / 2, idx = new Int16Array(RS * RS).fill(-1);
  for (let oy = 0; oy < RS; oy++) for (let ox = 0; ox < RS; ox++){
    const dx = ox + 0.5 - h2, dy = oy + 0.5 - h2, u = dx * cs - dy * s, v = dx * s + dy * cs, col = Math.floor(u + gw / 2), row = Math.floor(v + gh / 2);
    if (row < 0 || row >= gh || col < 0 || col >= gw) continue; idx[oy * RS + ox] = ig[row][col];
  }
  for (let i = 0; i < RS * RS; i++){
    let pi = idx[i];
    if (pi < 0){ const ox = i % RS, oy = (i / RS) | 0; if ((ox > 0 && idx[i - 1] >= 0) || (ox < RS - 1 && idx[i + 1] >= 0) || (oy > 0 && idx[i - RS] >= 0) || (oy < RS - 1 && idx[i + RS] >= 0)) pi = ol == null ? 3 : ol; else continue; }
    const [r, gg, bb] = RGB[pi]; d[i * 4] = r; d[i * 4 + 1] = gg; d[i * 4 + 2] = bb; d[i * 4 + 3] = 255;
  }
  x.putImageData(img, 0, 0); return c;
}
function rotSprite(g, th, acc, map, ol){ return rotIdx(g.map(r => r.split('').map(ch => ch === '.' ? -1 : ch === 'a' ? acc : (map || CH)[ch])), th, ol); }
const h2d = (x, y, k) => hash(x * 73 + y * 977 + (k || 0) * 7919);
// paints: s = colours for shades 1-4; f(x, y, shade, base, phase, w, h) = per-pixel override; ol = outline colour; anim = 4 phases
const PAINT_ART = {
  paper:     {},
  notebook:  {s:[11, 11, 12, 14], f:(x, y, c, b) => c < 4 && x === 3 ? 22 : (c < 4 && y % 2 ? 20 : b)},
  newspaper: {s:[12, 12, 13, 3],  f:(x, y, c, b) => c < 4 && h2d(x, y) < 0.3 ? 3 : b},
  graph:     {s:[21, 21, 21, 15], f:(x, y, c, b) => c < 4 && (x % 3 === 0 || y % 3 === 0) ? 20 : b},
  sticky:    {s:[10, 10, 9, 8]},
  kraft:     {s:[9, 8, 5, 4],     f:(x, y, c, b) => c < 4 && h2d(x, y) < 0.12 ? 4 : b},
  mint:      {s:[19, 18, 17, 16]},
  candy:     {s:[11, 11, 12, 22], f:(x, y, c, b) => c < 4 && ((x + y) >> 1) % 2 ? 22 : b},
  checker:   {s:[11, 11, 11, 0],  f:(x, y, c, b) => c < 4 && (x + y) % 2 ? 0 : b, ol:3},
  camo:      {s:[17, 16, 15, 23], f:(x, y, c, b) => c < 4 ? [17, 16, 15, 23][(h2d(x >> 1, y >> 1) * 4) | 0] : b},
  blueprint: {s:[20, 20, 15, 23], f:(x, y, c, b) => c < 4 && (x % 4 === 0 || y === 2) ? 11 : b, ol:23},
  zebra:     {s:[11, 11, 11, 0],  f:(x, y, c, b) => c < 4 && (x + (y >> 1)) % 3 === 0 ? 0 : b, ol:0},
  comic:     {s:[10, 10, 9, 0],   f:(x, y, c, b) => c < 4 && x % 2 === 0 && y % 2 === 0 ? 22 : b, ol:0},
  sunset:    {f:(x, y, c, b, ph, w, h) => c < 4 ? [10, 9, 8, 6, 5, 4, 4, 3, 3][Math.min(8, y)] : b},
  neon:      {s:[1, 2, 2, 7], ol:18, f:(x, y, c, b) => c < 4 && y === 3 ? 7 : b},
  lava:      {anim:true, f:(x, y, c, b, ph) => [22, 9, 10, 22, 6, 9][((h2d(x >> 1, y) * 6 + ph + x * 0.3) | 0) % 6], ol:0},
  holo:      {anim:true, f:(x, y, c, b, ph) => [19, 18, 20, 14, 7, 10][(x + y + ph * 2) % 6]},
  galaxy:    {anim:true, s:[1, 2, 3, 0], f:(x, y, c, b, ph) => h2d(x, y, ph) < 0.12 ? 11 : (h2d(x, y) < 0.08 ? 14 : b)},
  rainbow:   {anim:true, f:(x, y, c, b, ph) => [22, 9, 10, 17, 20, 14][((x >> 1) + ph) % 6]},
  ice:       {s:[21, 20, 19, 16], f:(x, y, c, b) => h2d(x, y) < 0.1 ? 11 : b},
  goldfoil:  {anim:true, s:[10, 9, 10, 8], f:(x, y, c, b, ph) => ((x - y + 40 - ph * 3) % 9 === 0) ? 11 : b},
  comet:     {anim:true, ol:2, f:(x, y, c, b, ph) => c < 4 && ((x - y * 2 + 40 - ph * 3) % 8 === 0) ? 10 : b},   // Daily Flight only: a gold glint sweeps along the wings
  ufo:       {s:[18, 17, 16, 15], f:(x, y, c, b) => c < 4 && y === 3 && x % 3 === 0 ? 10 : b},
};
const MASTERY_COLS = {dart:[10, 9, 22, 0], glider:[19, 18, 10, 16], jet:[22, 9, 10, 0], stunt:[7, 6, 10, 4], fighter:[16, 17, 10, 23], cargo:[13, 8, 10, 4], origami:[22, 7, 10, 4],
  stealth:[3, 2, 10, 0], storm:[14, 20, 10, 2], rocket:[11, 22, 10, 0], golden:[11, 10, 9, 8], solar:[10, 22, 9, 6]};
const paintArt = id => id && id.startsWith('m_') ? {s:MASTERY_COLS[id.slice(2)] || [10, 9, 8, 4], ol:0, f:(x, y, c, b) => c < 4 && y === 0 ? 10 : b} : (PAINT_ART[id] || PAINT_ART.paper);
// decals: stamped near the middle of the body. letters = colours
const DECAL_ART = {
  smiley: {at:0.45, g:["k.k", "...", "kkk"]}, star:{at:0.45, g:[".g.", "ggg", ".g."]}, seven:{at:0.45, g:["kkk", "..k", ".k."]},
  paw:{at:0.45, g:["k.k", "kkk", ".k."]}, heart:{at:0.45, g:["r.r", "rrr", ".r."]}, flames:{at:0.2, g:["o..", "roo", "oor"]},
  bolt:{at:0.5, g:[".y", "yy", "y."]}, eye:{at:0.5, g:["www", "wkw"]}, crown:{at:0.4, g:["g.g.g", "ggggg"]}, p:{at:0.45, g:["kk", "kk", "k."]},
  stripes:{stripes:true},
};
const DCOL = {k:0, g:10, r:22, o:9, y:10, w:11};
function planeIdx(id, paint, decal, ph, flutter){
  const S = SPR[id] || SPR.dart, g = flutter ? flutterGrid(S.g) : S.g, A = paintArt(paint), gh = g.length, gw = g[0].length;
  const base = A.s ? {'1':A.s[0], '2':A.s[1], '3':A.s[2], '4':A.s[3]} : (S.map || CH);
  const ig = g.map((row, y) => row.split('').map((ch, x) => {
    if (ch === '.') return -1; if (ch === 'a') return A.s ? A.s[3] : S.acc;
    const b0 = base[ch]; return A.f ? A.f(x, y, +ch, b0, ph, gw, gh) : b0;
  }));
  const D = DECAL_ART[decal];
  if (D){
    const mid = g.reduce((best, row, y) => row.replace(/\./g, '').length > g[best].replace(/\./g, '').length ? y : best, 0);
    if (D.stripes){ for (let x = 0; x < gw; x++){ if (ig[mid][x] >= 0 && x % 4 < 2) ig[mid][x] = 22; } }
    else { const cx = Math.round(gw * D.at), cy = mid - (D.g.length >> 1);
      D.g.forEach((r, dy) => r.split('').forEach((ch, dx) => { const yy = cy + dy, xx = cx + dx; if (ch !== '.' && ig[yy] && ig[yy][xx] >= 0) ig[yy][xx] = DCOL[ch]; })); }
  }
  return {ig, ol:A.ol};
}
// frames[flutter][rotation]; cached per plane + paint + decal (+ phase for animated paints)
function planeFrames(id, paint, decal, ph){
  paint = paint || 'paper'; decal = decal || 'none'; ph = paintArt(paint).anim ? (ph || 0) & 3 : 0;
  const key = id + '|' + paint + '|' + decal + '|' + ph;
  if (rotCache[key]) return rotCache[key];
  return (rotCache[key] = [0, 1].map(fl => { const {ig, ol} = planeIdx(id, paint, decal, ph, fl), arr = []; for (let i = 0; i < ROT_N; i++) arr.push(rotIdx(ig, i / ROT_N * Math.PI * 2, ol)); return arr; }));
}
const eqFrames = (planeId, eq, t) => planeFrames(planeId, eq.paint, eq.decal, ((t || 0) * 6) | 0);
// flat preview canvas (hangar cards)
function planePreview(id, paint, decal, sil){
  const {ig, ol} = planeIdx(id, paint, decal, 0, 0), c = mk(ig[0].length + 2, ig.length + 2), x = c.getContext('2d');
  ig.forEach((row, ry) => row.forEach((v, rx) => { if (v < 0) return; x.fillStyle = PAL[sil ? 1 : v]; x.fillRect(rx + 1, ry + 1, 1, 1); }));
  return c;
}
// ---------- pets: tiny animated sprites ----------
const PET_ART = {
  hummingbird:{m:{g:17, t:16, r:22, k:0, b:3}, f:[["..gg.....", ".ggkg.rrr", "tggggg...", "..tt....."], [".t.......", "ttgg.....", ".ggkg.rrr", "..ggg...."]]},
  butterfly:  {m:{p:7, v:14, k:0, y:10}, f:[["pp.k.pp", "pvpkpvp", ".pvkvp.", "..pkp..", "..p.p.."], ["......", ".p.k.p.", ".pvkvp.", "..pkp..", "......."]]},
  owl:        {m:{b:4, l:13, w:11, k:0, y:10}, f:[[".b...b.", ".bbbbb.", "bwkbkwb", "bbbybbb", ".blllb.", "..b.b.."], [".b...b.", ".bbbbb.", "bbbbbbb", "bbbybbb", ".blllb.", "..b.b.."]]},
  firefly:    {m:{y:10, w:11, k:0, g:19}, f:[[".w.w.", "..k..", ".kkk.", ".yyy.", "..y.."], ["w...w", ".wkw.", ".kkk.", ".yyy.", "..y.."]]},
  fox:        {m:{o:9, w:11, k:0, d:8}, f:[["o...o....", "oo.oo....", "owkokw..o", ".ooooo.oo", "..dd.d.o.", "..d..d..."], ["o...o....", "oo.oo...o", "owkokw.oo", ".ooooo.o.", "..d.dd...", "...d.d..."]]},
  puppy:      {m:{w:11, c:12, k:0, p:7}, f:[[".ww....ww", "wwwwwwwww", "wkwwkwww.", "wwpwwccw.", ".ww..ww.."], ["..ww..ww.", "wwwwwwwww", "wkwwkwwww", "wwpwwccw.", "..ww..ww."]]},
  drone:      {m:{k:0, g:13, r:22, b:20}, f:[["bbb.bbb", ".k...k.", ".kgggk.", "..grg..", "...k..."], [".bb..bb", ".k...k.", ".kgggk.", "..ggg..", "...k..."]]},
  dragon:     {m:{r:22, o:9, y:10, k:0, w:11}, f:[[".r....r..", "rrr..rrr.", ".rrrrrrkw", "..rroorrr", ".r.o..r..", "r...y...."], ["........", ".rr..rr..", "rrrrrrrkw", "..rroorrr", ".r.o..r..", "..r.y...."]]},
};
const petCache = {};
function petFrame(id, f){
  const A = PET_ART[id], fr = A.f[f % A.f.length], key = id + f % A.f.length; if (petCache[key]) return petCache[key];
  const w = Math.max(...fr.map(r => r.length)), c = mk(w, fr.length), x = c.getContext('2d');
  fr.forEach((row, y) => row.split('').forEach((ch, xx) => { if (ch === '.') return; x.fillStyle = PAL[A.m[ch]]; x.fillRect(xx, y, 1, 1); }));
  return (petCache[key] = c);
}

// legendary forms
const CRANE_G = ["........3.........", ".......313........", "1.....31113.....11", "11...3111113...11.", ".11.311111113.11..", "..11111111111111..", "...222222222222...", ".....22222222....."];
const CRANE_M = {'1':10, '2':9, '3':11};
const DRAGON_G = ["..g.........", "..gg........", ".rrrrrrr....", "rrrrrrkrrrr.", "rrrrrrrrrrrw", ".oooooorrr..", "..o.o.o....."];
const DRAGON_M = {r:22, o:9, g:10, w:11, k:0};
function spriteFrames(key, g, map, ol){
  if (rotCache[key]) return rotCache[key];
  return (rotCache[key] = [g, flutterGrid(g)].map(gg => { const arr = []; for (let i = 0; i < ROT_N; i++) arr.push(rotSprite(gg, i / ROT_N * Math.PI * 2, 0, map, ol)); return arr; }));
}
// power-up icons (9x9 pixel art)
const ICM = {k:0, u:3, v:5, e:6, p:7, y:8, o:9, g:10, w:11, c:12, d:13, s:14, T:16, t:18, m:19, b:20, l:21, r:22};
const ICONS = {
  tailwind: ["....ww...", "......w..", "wwwwww...", ".........", "ttttttt..", ".......t.", "..tttt.t.", "......t..", "........."],
  updraft:  ["....dd...", "....ww...", "...wllw..", "..wllllw.", "..wlmmlw.", "..wlmmlw.", "..wllllw.", "...wwww..", "........."],
  magnet:   [".........", ".ww...ww.", ".rr...rr.", ".rr...rr.", ".rr...rr.", ".rrr.rrr.", "..rrrrr..", "...rrr...", "........."],
  shield:   [".bbbbbbb.", ".bwwbbbb.", ".bwbbbbb.", ".bbbbbbb.", ".bbbbbbb.", "..bbbbb..", "...bbb...", "....b....", "........."],
  feather:  [".......w.", "......wcw", ".....wcw.", "....wcw..", "...wcw...", "..wcw....", "..cw.....", ".d.......", "d........"],
  double:   ["..ggg....", ".gwggo...", ".ggggo...", ".ggggo...", "..ooo....", "....ggg..", "...gwggo.", "...ggggo.", "....ooo.."],
  ghost:    ["..wwwww..", ".wwwwwww.", ".wkwwkww.", ".wkwwkww.", ".wwwwwww.", ".wwwwwww.", ".wwwwwww.", ".w.ww.ww.", "........."],
  rocket:   ["......ww.", ".....wwlw", "....wwl..", "...wwl...", "..rwl....", ".orr.....", "ogo......", "oo.......", "........."],
  slowmo:   ["..ggggg..", ".gwwwwwg.", "gwwwkwwwg", "gwwwkwwwg", "gwwwkkwwg", "gwwwwwwwg", ".gwwwwwg.", "..ggggg..", "........."],
  mini:     ["t.......t", ".t.....t.", "...w.....", "...www...", "....cwww.", ".....c...", ".t.....t.", "t.......t", "........."],
  belly:    ["..rrrrr..", ".rwrrrrr.", "rwrrrrrrr", "rrrrrrrrr", "rrrrrrrre", ".rrrrrre.", "..eeeee..", ".........", "ppppppppp"],
  rain:     ["..www....", ".wwwwww..", "wwwwwwwww", ".ccccccc.", ".........", ".g...g...", "...g...g.", ".g...g...", "........."],
  wingman:  ["w........", "www......", ".cwww....", ".c.......", "....w....", "....www..", ".....cwww", ".....c...", "........."],
  crane:    ["....w....", "...wg....", "g..ggg..g", "gg.ggg.gg", ".ggggggg.", "..ooooo..", "...ooo...", ".........", "........."],
  dragon:   [".g...g...", ".rr.rr...", ".rrrrrr..", ".rrkrrrrw", "rrrrrrrrr", "rrooorr..", ".o.o.....", ".........", "........."],
  heart:    [".........", ".rr...rr.", "rrrr.rrrr", "rwrrrrrrr", "rrrrrrrrr", ".rrrrrrr.", "..rrrrr..", "...rrr...", "....r...."],
  puppy:    [".........", ".ww...ww.", "wwwwwwwww", "wkwwwkwww", "wwwwwwwww", "wwwpwwww.", ".ww...ww.", ".........", "........."],
  guns:     [".........", ".........", "w.w.w....", ".........", "kkkkkkk..", "kddddddkk", "kkkkkkk..", "..kk.....", "..kk....."],
  bombs:    ["....d....", "...dkd...", "..kkkkk..", ".kkkkkkk.", ".kwkkkkk.", ".kkkkkkk.", "..kkkkk..", "...kkk...", "........."],
  flip:     ["..www....", ".w...w...", "w.....w..", "w.....w.w", ".w....www", "..w...ww.", "...w.....", ".........", "........."],
  cloak:    ["...sss...", "..sssss..", ".sksssks.", ".sssssss.", ".sssssss.", ".sssssss.", ".s.s.s.s.", ".........", "........."],
  pulse:    ["...yy....", "..yy.....", ".yyyyy...", "...yy....", "..yy.....", ".yy......", "y........", ".........", "........."],
  midas:    ["...g.....", "..ggg....", ".ggwgg...", "ggggggg..", ".ggggg...", "..ggg....", "...g.....", ".........", "........."],
  flare:    ["g...g...g", ".g..g..g.", "..ggggg..", "gggwwwggg", "..ggggg..", ".g..g..g.", "g...g...g", ".........", "........."],
  mystery:  [".........", "..ggggg..", ".gg...gg.", ".....gg..", "....gg...", "....gg...", ".........", "....gg...", "........."],
};
function iconCanvas(id, sil){
  const g = ICONS[id] || ICONS.mystery, c = mk(9, 9), x = c.getContext('2d');
  g.forEach((row, ry) => { for (let rx = 0; rx < 9; rx++){ const ch = row[rx]; if (!ch || ch === '.') continue; x.fillStyle = sil ? PAL[1] : PAL[ICM[ch]]; x.fillRect(rx, ry, 1, 1); } });
  return c;
}
const iconCache = {};
const icon = id => iconCache[id] || (iconCache[id] = iconCanvas(id));
const ringMemo = {};
function ringPts(r){ return ringMemo[r] || (ringMemo[r] = ringPts0(r)); }
function ringPts0(r){ const seen = new Set(), pts = []; for (let i = 0; i < 96; i++){ const a = i / 96 * Math.PI * 2, x = Math.round(Math.cos(a) * r), y = Math.round(Math.sin(a) * r), k = x + ',' + y; if (!seen.has(k)){ seen.add(k); pts.push([x, y, a]); } } return pts; }
const RING8 = ringPts(8), RING11 = ringPts(11);
const RAR_C = [11, 18, 14, 10], RAR_PC = [[11, 12, 21], [18, 19, 16], [14, 11, 3], [10, 11, 9, 22, 18]];
const RAINBOW = [22, 9, 10, 19, 18, 20, 14, 7];
const dPats = {};
function dpat(ci, k){ const key = ci * 100 + k; if (!dPats[key]){ const c = mk(4, 4), x = c.getContext('2d'); x.fillStyle = PAL[ci]; for (let i = 0; i < 16; i++) if (BAYER[i] < k) x.fillRect(i & 3, i >> 2, 1, 1); dPats[key] = b.createPattern(c, 'repeat'); } return dPats[key]; }

// ---------- glow sprites ----------
function mkGlow(ci, a){ const c = mk(64, 64), x = c.getContext('2d'), [r, g, bb] = RGB[ci], gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, `rgba(${r},${g},${bb},${a})`); gr.addColorStop(0.4, `rgba(${r},${g},${bb},${a * 0.35})`); gr.addColorStop(1, `rgba(${r},${g},${bb},0)`); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return c; }
const glowGold = mkGlow(10, 0.9), glowTeal = mkGlow(18, 0.7), glowSun = mkGlow(10, 0.6), glowCream = mkGlow(11, 0.8), glowRose = mkGlow(6, 0.8), glowViolet = mkGlow(14, 0.9), glowRed = mkGlow(22, 0.9), glowBlue = mkGlow(20, 0.8);
const RAR_GLOW = [glowCream, glowTeal, glowViolet, glowGold];

// ---------- resize ----------
let stars = [];
function resize(){
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cw = Math.max(1, window.innerWidth), ch = Math.max(1, window.innerHeight);
  cvs.width = Math.round(cw * dpr); cvs.height = Math.round(ch * dpr);
  if (cw >= ch){ H = 180; scale = cvs.height / H; W = Math.ceil(cvs.width / scale); }
  else { W = 180; scale = cvs.width / W; H = Math.ceil(cvs.height / scale); }
  buf.width = W + 1; buf.height = H + 1; b.imageSmoothingEnabled = false;
  dctx.imageSmoothingEnabled = false;
  buildSky();
  stars = []; for (let i = 0; i < 80; i++) stars.push({x:Math.random() * (W + 1), y:Math.random() * H * 0.65, th:Math.random(), ph:Math.random() * 6, big:Math.random() < 0.12});
  // FX overlays at device resolution
  const sl = mk(1, 3), sx = sl.getContext('2d'); sx.fillStyle = 'rgba(18,11,34,0.22)'; sx.fillRect(0, 2, 1, 1); scanPat = dctx.createPattern(sl, 'repeat');
  grainPats = []; for (let k = 0; k < 4; k++){ const g = mk(96, 96), gx = g.getContext('2d'), im = gx.createImageData(96, 96); for (let i = 0; i < im.data.length; i += 4){ const v = Math.random() * 255 | 0; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } gx.putImageData(im, 0, 0); grainPats.push(dctx.createPattern(g, 'repeat')); }
  vignette = mk(256, 256); const vx = vignette.getContext('2d'), vg = vx.createRadialGradient(128, 128, 60, 128, 128, 182); vg.addColorStop(0, 'rgba(18,11,34,0)'); vg.addColorStop(1, 'rgba(18,11,34,0.55)'); vx.fillStyle = vg; vx.fillRect(0, 0, 256, 256);
  layerKey = '';
}
window.addEventListener('resize', () => { resize(); if (state === 'fly') measureHud(); });
window.addEventListener('orientationchange', () => setTimeout(resize, 120));


const bigPOn = () => !!(typeof run !== 'undefined' && run && run.eggs && run.eggs.bigp && state !== 'title');
