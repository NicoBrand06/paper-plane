// Paper Plane — render.js
// Drawing: obstacles, birds, buildings, window scenes, the frame.
'use strict';
// ---------- render ----------
const SX = wx => Math.round(wx - ix);
const SY = wy => Math.round(H + 1 - (wy - iy));
function rectW(x, yb, w, h){ const top = SY(yb + h); b.fillRect(SX(x), top, Math.max(1, Math.round(w)), Math.max(1, SY(yb) - top)); }
function disc(cx, cy, r){ for (let dy = -r; dy <= r; dy++){ const hw = Math.floor(Math.sqrt(r * r - dy * dy) + 0.35); b.fillRect(cx - hw, cy + dy, hw * 2 + 1, 1); } }
const DX = wx => (wx - rcX) * scale, DY = wy => (H - wy + rcY) * scale;
const COIN_W = [5, 4, 3, 1, 3, 4];
const BIRD = [["#.....#", ".#.o.#.", "...#..."], [".......", "##.o.##", "...#..."]];
const winPats = [];
function winPat(ci){ if (!winPats[ci]){ const c = mk(5, 6), x = c.getContext('2d'); x.fillStyle = PAL[ci]; x.fillRect(2, 2, 2, 2); winPats[ci] = b.createPattern(c, 'repeat'); } return winPats[ci]; }

// ---------- birds: procedural pixel sprites, 6-frame wing flaps, facing left (flying at you) ----------
const BIRDS = {
  pigeon: {bl:10, bh:6, hr:2.6, beak:2, span:8,  tail:3, body:14, belly:21, wing:14, tip:3,  head:17, beakC:13, eye:0,  fps:11},
  golden: {bl:10, bh:6, hr:2.6, beak:2, span:8,  tail:3, body:10, belly:11, wing:10, tip:9,  head:9,  beakC:9,  eye:0,  fps:11},
  gull:   {bl:12, bh:6, hr:2.6, beak:3, span:12, tail:3, body:11, belly:11, wing:21, tip:0,  head:11, beakC:10, eye:0,  fps:7},
  crow:   {bl:11, bh:6, hr:2.6, beak:3, span:10, tail:4, body:1,  belly:2,  wing:1,  tip:0,  head:1,  beakC:3,  eye:22, fps:10, ol:3},
  hawk:   {bl:12, bh:6, hr:2.6, beak:2, span:13, tail:4, body:13, belly:12, wing:13, tip:4,  head:13, beakC:10, eye:0,  fps:6},
  eagle:  {bl:14, bh:7, hr:3,   beak:3, span:14, tail:4, body:4,  belly:3,  wing:4,  tip:2,  head:11, beakC:10, eye:0,  fps:5},
  goose:  {bl:13, bh:6, hr:2.3, beak:2, span:12, tail:3, neck:6, body:13, belly:12, wing:14, tip:3, head:0, beakC:0, eye:11, fps:7},
  owl:    {bl:9,  bh:8, hr:3.6, beak:1, span:10, tail:2, body:9,  belly:12, wing:13, tip:4,  head:9,  beakC:10, eye:10, fps:7, owl:1},
  bat:    {bl:7,  bh:5, hr:2.3, beak:0, span:11, tail:0, body:3,  belly:4,  wing:2,  tip:1,  head:3,  beakC:3,  eye:22, fps:14, bat:1, ol:14},
};
const BW = 34, BH = 30, birdCache = {};
function birdSprite(sp, f){
  const key = sp + f; if (birdCache[key]) return birdCache[key];
  const B = BIRDS[sp], c = mk(BW, BH), x = c.getContext('2d'), idx = new Int16Array(BW * BH).fill(-1);
  const put = (px, py, ci) => { px = Math.round(px); py = Math.round(py); if (px >= 0 && py >= 0 && px < BW && py < BH) idx[py * BW + px] = ci; };
  const cx = 18, cy = 16, hx = cx - B.bl / 2 - (B.neck || 0) + (B.owl ? 3 : 1), hy = cy - B.bh * 0.35 - (B.neck ? 2 : 0) - (B.owl ? 1 : 0);
  for (let i = 0; i < B.tail; i++) for (let k = -1 - (i >> 1); k <= 1 + (i >> 1); k++) put(cx + B.bl / 2 + i - 1, cy + k * 0.6, i === B.tail - 1 ? B.tip : B.wing);
  for (let py = 0; py < BH; py++) for (let px = 0; px < BW; px++){ const ex = (px - cx) / (B.bl / 2), ey = (py - cy) / (B.bh / 2); if (ex * ex + ey * ey <= 1) idx[py * BW + px] = ey > 0.15 ? B.belly : (ey < -0.75 ? (B.ol ? B.ol : B.body) : B.body); }
  if (B.neck) for (let i = 0; i <= 8; i++){ const k = i / 8, nx = lerp(cx - B.bl / 2 + 2, hx, k), ny = lerp(cy - 1, hy, k); put(nx, ny, 0); put(nx, ny + 1, 0); }
  for (let py = -4; py <= 4; py++) for (let px = -4; px <= 4; px++) if (px * px + py * py <= B.hr * B.hr) put(hx + px, hy + py, B.head);
  if (B.neck){ put(hx + 1, hy + 1, 11); put(hx, hy + 1, 11); }
  if (B.bat){ put(hx - 1, hy - 3, B.head); put(hx + 1, hy - 3, B.head); }
  for (let i = 1; i <= B.beak; i++) for (let k = 0; k <= Math.max(0, 1 - (i >> 1)); k++) put(hx - B.hr - i + 1, hy + k, B.beakC);
  if (B.owl){ put(hx - 2, hy - 1, B.eye); put(hx - 1, hy - 1, 0); put(hx + 1, hy - 1, B.eye); put(hx + 2, hy - 1, 0); put(hx - 1, hy - 3, B.body); put(hx + 2, hy - 3, B.body); }
  else put(hx - 1, hy - 1, B.eye);
  // wing: triangle from the shoulder to a flapping tip
  const th = 0.25 + 0.95 * Math.cos(f / 6 * Math.PI * 2), tx = cx + 3, ty = cy - 1 - B.span * Math.sin(th);
  const tri = (ax, ay, bx2, by, qx, qy, ci, tipFrom) => { const minx = Math.floor(Math.min(ax, bx2, qx)), maxx = Math.ceil(Math.max(ax, bx2, qx)), miny = Math.floor(Math.min(ay, by, qy)), maxy = Math.ceil(Math.max(ay, by, qy));
    for (let py = miny; py <= maxy; py++) for (let px = minx; px <= maxx; px++){ const s1 = (bx2 - ax) * (py - ay) - (by - ay) * (px - ax), s2 = (qx - bx2) * (py - by) - (qy - by) * (px - bx2), s3 = (ax - qx) * (py - qy) - (ay - qy) * (px - qx);
      if ((s1 >= 0 && s2 >= 0 && s3 >= 0) || (s1 <= 0 && s2 <= 0 && s3 <= 0)){ const far = Math.abs(py - (cy - 1)) / Math.max(1, Math.abs(qy - (cy - 1))); put(px, py, far > tipFrom ? B.tip : ci); } } };
  tri(cx - 4, cy - 1, cx + 4, cy - 1, tx, ty, B.wing, 0.7);
  tri(cx - 4, cy - 1, tx - 3, ty, tx, ty, B.bat ? B.wing : B.wing, 0.7);
  if (B.bat) for (let i = 0; i < 3; i++) put(lerp(cx - 2, tx - 2 + i, 0.8), lerp(cy - 1, ty, 0.8 + i * 0.05), 1);
  const img = x.createImageData(BW, BH), d = img.data, ol = B.ol != null ? B.ol : 0;
  for (let i = 0; i < BW * BH; i++){
    let pi = idx[i];
    if (pi < 0){ const ox = i % BW, oy = (i / BW) | 0; if ((ox > 0 && idx[i - 1] >= 0) || (ox < BW - 1 && idx[i + 1] >= 0) || (oy > 0 && idx[i - BW] >= 0) || (oy < BH - 1 && idx[i + BW] >= 0)) pi = ol; else continue; }
    const [r, g, bb] = RGB[pi]; d[i * 4] = r; d[i * 4 + 1] = g; d[i * 4 + 2] = bb; d[i * 4 + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  return (birdCache[key] = c);
}
function birdSpecies(o){
  if (o.golden) return 'golden';
  if (o.kind === 'gull') return 'gull';
  if (o.kind === 'crow') return 'crow';
  if (o.kind === 'eagle') return hash(o.id) < 0.5 ? 'eagle' : 'hawk';
  return o.sub || 'pigeon';
}
// birds start small & faded at the right edge, then grow and sharpen as they enter the flight lane
function drawBird(o, t){
  const sp = birdSpecies(o), B = BIRDS[sp];
  const fr = (o.kind === 'gull' && o.st === 2) ? 0 : ((t * B.fps + o.ph * 3) | 0) % 6;
  const img = birdSprite(sp, fr), sx = SX(o.x), sy = SY(o.y);
  const k = clamp((sx - W * 0.72) / (W * 0.28 + 20), 0, 1), s = 1 - 0.55 * k;
  if (k > 0) b.globalAlpha = 1 - 0.65 * k;
  const w = Math.round(BW * s), h = Math.round(BH * s);
  b.drawImage(img, sx - Math.round(18 * s), sy - Math.round(16 * s), w, h);
  b.globalAlpha = 1;
  if (o.golden && ((t * 8 + o.ph) | 0) % 3 === 0){ b.fillStyle = PAL[11]; b.fillRect(sx + 6, sy - 9, 1, 3); b.fillRect(sx + 5, sy - 8, 3, 1); }
  if (o.kind === 'gull' && o.st === 1 && Math.sin(t * 20) > -0.2) warnMark(sx - 2, sy - 16);
}
function warnMark(x, y){ b.fillStyle = PAL[0]; b.fillRect(x - 1, y - 1, 5, 9); b.fillStyle = PAL[22]; b.fillRect(x, y, 3, 7); b.fillStyle = PAL[11]; b.fillRect(x + 1, y + 1, 1, 3); b.fillRect(x + 1, y + 5, 1, 1); }
function edgeWarn(sy, t){ if (Math.sin(t * 12) < -0.2) return; const y = clamp(sy, 10, H - 12), x = W - 9; b.fillStyle = PAL[0]; disc(x + 1, y + 3, 6); b.fillStyle = PAL[22]; disc(x + 1, y + 3, 5); b.fillStyle = PAL[11]; b.fillRect(x, y, 2, 4); b.fillRect(x, y + 5, 2, 2); }
function lineB(x0, y0, x1, y1){ const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) | 0; for (let i = 0; i <= n; i++){ const k = n ? i / n : 0; b.fillRect(Math.round(lerp(x0, x1, k)), Math.round(lerp(y0, y1, k)), 1, 1); } }

// ---------- window scenes: tiny 5x5 animated loops ----------
const SCENES = {
  dance:    {fps:4,   f:[["k.k.k", ".kkk.", "..k..", ".k.k.", "k...k"], ["..k..", "kkkkk", "..k..", ".k.k.", ".k.k."], ["k.k..", ".kkk.", "..k.k", ".k.k.", "k..k."], ["..k..", "kkkkk", "..k..", ".k.k.", ".k.k."]]},
  cat:      {fps:2.5, f:[[".....", ".....", "cc.w.", "ddddd", "....."], [".....", ".....", ".ccw.", "ddddd", "....."], [".....", ".....", "..cc.", "ddddd", "...w."], [".....", ".....", "..cc.", "ddddd", "...rw"]]},
  treadmill:{fps:7,   f:[["..k..", ".kk..", "..k..", ".k.k.", "ddddd"], ["..k..", "..kk.", "..k..", "..k..", "ddddd"]]},
  sleep:    {fps:1.6, f:[[".....", "...w.", "kk...", "kkddd", ".k.d."], ["...w.", "....w", "kk...", "kkddd", ".k.d."], ["....w", ".....", "kk...", "kkddd", ".k.d."]]},
  gamer:    {fps:5,   f:[["ss...", "ss.k.", "..kkk", "...k.", "..k.k"], ["ss.kk", "ss.k.", "..kk.", "...k.", "..k.k"], ["sr.k.", "ssk.k", "..kk.", "...k.", "..k.k"]]},
  chef:     {fps:4,   f:[[".....", "...k.", "..kkk", "dd.k.", "...k."], ["o....", "r..k.", "..kkk", "dd.k.", "...k."], [".o...", "or.k.", "ro.kk", "dd.k.", "...k."], ["oro..", "rork.", "ro.kk", "dd.k.", "...k."]]},
  karaoke:  {fps:3,   f:[["...g.", "..k..", ".kkw.", "..k..", ".k.k."], ["..g..", "g.k..", ".kkw.", "..k..", ".k.k."]]},
  dogtv:    {fps:3,   f:[[".....", "ss...", "ss.c.", "..ccc", "..c.c"], [".....", "tt...", "tt.c.", "..ccc", "..c.c"]]},
  party:    {fps:4,   f:[["r.g..", "k.t.k", "kk.kk", "k...k", "k...k"], [".g.r.", "k..gk", "kk.kk", "k...k", "k...k"], ["t..g.", "kr..k", "kk.kk", "k...k", "k...k"]]},
  scare:    {fps:1,   f:[["wwwww", "wkwkw", "wwwww", "wkkkw", "wwwww"]]},
  ghost:    {fps:2,   f:[[".www.", "wkwkw", "wwwww", "wwwww", "w.w.w"], [".www.", "wkwkw", "wwwww", "wwwww", ".w.w."]]},
  wave:     {fps:5,   f:[["..k.k", "..kk.", "..k..", ".k.k.", "....."], ["..k..", "..kkk", "..k..", ".k.k.", "....."]]},
  point:    {fps:3,   f:[["..k..", ".kkkk", "..k..", ".k.k.", "....."], ["..k..", ".kkk.", "..k..", ".k.k.", "....."]]},
  cheer:    {fps:6,   f:[["k.k.k", ".kkk.", "..k..", ".k.k.", "....."], [".....", "k.k.k", ".kkk.", "..k..", ".k.k."]]},
  duck:     {fps:4,   f:[[".....", ".....", ".....", "..k..", ".kkk."], [".....", ".....", ".....", ".kk..", "kkkk."]]},
  surprise: {fps:4,   f:[[".kkk.", "kwkwk", "kkkkk", "kkwkk", ".kkk."], [".kkk.", "kwkwk", "kkkkk", "kwwwk", ".kkk."]]},
};
const SCENE_POOL = ['dance', 'cat', 'treadmill', 'sleep', 'gamer', 'chef', 'karaoke', 'dogtv', 'party', 'dance', 'sleep', 'dogtv'];
const REACTIONS = ['wave', 'point', 'cheer', 'duck'];
const sceneCache = {};
function sceneImg(id, f, night){
  const key = id + f + (night ? 'n' : 'd'); if (sceneCache[key]) return sceneCache[key];
  const c = mk(5, 5), x = c.getContext('2d'), g = SCENES[id].f[f];
  const M = {k:night ? 0 : 3, w:11, r:22, g:10, o:9, t:18, s:20, c:night ? 0 : 1, d:night ? 4 : 13};
  x.fillStyle = PAL[night ? 10 : 21]; x.fillRect(0, 0, 5, 5);
  for (let r = 0; r < 5; r++) for (let q = 0; q < 5; q++){ const ch = g[r][q]; if (ch === '.') continue; x.fillStyle = PAL[M[ch]]; x.fillRect(q, r, 1, 1); }
  return (sceneCache[key] = c);
}

// ---------- buildings: procedural from parts ----------
const BLD_COLS = [[5, 5, 4, 2], [16, 16, 15, 23], [13, 13, 4, 3], [14, 14, 3, 2], [8, 8, 4, 2], [17, 17, 15, 23], [12, 13, 4, 3], [6, 6, 4, 2]];
const BLD_RIM  = [[7, 7, 5, 3], [18, 18, 16, 15], [12, 12, 5, 4], [21, 21, 14, 3], [9, 9, 5, 3], [19, 19, 17, 15], [11, 12, 5, 4], [7, 7, 5, 3]];
const ADS = ['EAT GLUE', 'BUY SKY', 'NAPS 50% OFF', 'PIGEON INSURANCE', 'DOWNLOAD MORE RAM', 'LOST: MY KITE', 'SOCKS FOR CATS', 'WARNING: PLANES', 'HOT SOUP', 'TRY GRAVITY', 'CLOUDS 4 SALE', 'HONK IF U FLY'];
const NEON = ['EAT', 'DINER', 'PIE', '24H'];
function bvis(o){
  if (o.vis) return o.vis;
  const h = i => hash(o.seed * 31 + i), ci = (h(1) * BLD_COLS.length) | 0, wins = [];
  const bx = o.bx, w = o.w;
  const grid = (x0, cols, rows, y0, dy, ww, wh, dx) => { for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++){ const i = wins.length; wins.push({x:x0 + q * dx, y:y0 + r * dy, w:ww, h:wh, lit:h(100 + i), scene:h(200 + i) < 0.2 ? SCENE_POOL[(h(300 + i) * SCENE_POOL.length) | 0] : null, ph:h(400 + i) * 9}); } };
  switch (o.style){
    case 'brick': case 'garden': case 'pool': { const cols = Math.max(1, Math.floor((w - 3) / 7)), rows = Math.max(1, Math.floor((o.h - 12) / 9)); grid(bx + Math.round((w - cols * 7 + 2) / 2), cols, rows, 12, 9, 5, 5, 7); break; }
    case 'victorian': { const cols = Math.max(1, Math.floor((w - 4) / 8)); grid(bx + Math.round((w - cols * 8 + 3) / 2), cols, Math.max(1, Math.floor((o.h - 6) / 11)), 6, 11, 5, 6, 8); wins.push({x:bx + Math.round(w / 2) - 2, y:o.h + 2, w:5, h:5, lit:h(9), scene:null, attic:true, ph:0}); break; }
    case 'glass': { const cols = Math.max(1, Math.floor((w - 2) / 6)), rows = Math.floor((o.h - 4) / 6); grid(bx + Math.round((w - cols * 6 + 1) / 2), cols, rows, 4, 6, 5, 5, 6); for (const q of wins){ q.glass = true; if (h(500 + q.x * 3 + q.y) > 0.12) q.scene = null; } break; }
    case 'diner': grid(bx + 4, Math.floor((w - 8) / 8), 1, 5, 8, 6, 7, 8); for (const q of wins) if (h(q.x) < 0.5) q.scene = h(q.x + 1) < 0.5 ? 'chef' : 'karaoke'; break;
    case 'lighthouse': wins.push({x:bx + 6, y:Math.round(o.h * 0.6), w:4, h:5, lit:0.9, scene:null, ph:0}); break;
  }
  return (o.vis = {ci, wins, h});
}
function drawWindowsOf(o, v, t, nightF){
  const litK = [0.12, 0.3, 0.6, 0.75][Math.round(Math.min(phF, 3))], night = phF > 1.4;
  for (let i = 0; i < v.wins.length; i++){
    const q = v.wins[i], sx = SX(q.x), sy = SY(q.y + q.h);
    if (sx < -6 || sx > W + 6) continue;
    let sc = q.scene;
    if (o.react && o.react.i === i && o.react.t > 0) sc = o.react.kind;
    if (q.attic && night && v.h(77) < EGG.WINDOW_GHOST){ sc = 'ghost'; if (sx > 0 && sx < W) sight('ghost'); }
    const lit = q.lit < litK || (sc && (night || q.lit < 0.5));
    if (sc && (lit || !night)){ const S = SCENES[sc], f = ((t * S.fps + q.ph) | 0) % S.f.length; b.drawImage(sceneImg(sc, f, night), sx, sy, 5, Math.min(5, q.h)); if (q.h > 5){ b.fillStyle = PAL[night ? 10 : 21]; b.fillRect(sx, sy + 5, q.w, q.h - 5); } }
    else { b.fillStyle = lit ? PAL[q.lit < litK * 0.5 ? 9 : 10] : (q.glass ? C([20, 20, 2, 1]) : C([21, 20, 2, 1])); b.fillRect(sx, sy, q.w, q.h); if (!lit && !night){ b.fillStyle = C([11, 11, 3, 2]); b.fillRect(sx, sy, 1, 2); } }
  }
}
function drawBuilding(o, t, gy, nightF){
  const v = bvis(o), x = SX(o.bx), w = o.w, top = SY(o.h), hh = gy - top, ci = v.ci;
  const body = C(BLD_COLS[ci]), rim = C(BLD_RIM[ci]), shade = C([23, 2, 0, 0]), dark = C([3, 2, 1, 0]);
  const season = SEASON;
  switch (o.style){
    case 'watertower': {
      b.fillStyle = dark; for (const lx of [2, 8, 14, 19]) b.fillRect(x + lx, top, 1, hh); for (let yy = top + 4; yy < gy; yy += 8){ b.fillRect(x + 2, yy, 18, 1); }
      b.fillStyle = body; const ty = SY(o.h + 9); disc(x + 11, ty, 9); b.fillStyle = rim; for (let i = -8; i <= 8; i += 4) b.fillRect(x + 11 + i, ty - 6, 1, 13); b.fillStyle = dark; b.fillRect(x + 4, ty - 10, 15, 2); b.fillRect(x + 9, ty - 13, 5, 3);
      return;
    }
    case 'radio': {
      b.fillStyle = dark; b.fillRect(x, SY(10), 14, gy - SY(10)); b.fillStyle = C([22, 22, 6, 6]);
      for (let yy = SY(o.h); yy < SY(10); yy += 3){ b.fillRect(x + 5 + ((yy >> 1) & 1) * 3, yy, 1, 2); b.fillRect(x + 6, yy, 2, 1); }
      b.fillStyle = C([11, 11, 21, 3]); b.fillRect(x + 6, SY(o.h), 2, SY(10) - SY(o.h));
      if (Math.sin(t * 4 + o.ph) > 0){ b.fillStyle = PAL[22]; b.fillRect(x + 5, SY(o.h) - 2, 4, 2); }
      return;
    }
    case 'construction': {
      b.fillStyle = C([9, 9, 4, 3]); for (let yy = top; yy < gy; yy += 9) b.fillRect(x, yy, w, 2); for (let xx = 0; xx < w; xx += 8) b.fillRect(x + xx, top, 2, hh);
      b.fillStyle = C([3, 3, 2, 1]); b.fillRect(x + 2, top + 2, w - 4, 1);
      const mx = SX(o.bx + w - 5), jt = SY(o.mh);
      b.fillStyle = C([10, 10, 9, 4]); for (let yy = jt; yy < gy; yy += 3){ b.fillRect(mx, yy, 3, 1); b.fillRect(mx + ((yy / 3) & 1) * 2, yy + 1, 1, 2); }
      b.fillRect(SX(o.bx + o.jx0), jt, (o.bx + w + 2) - (o.bx + o.jx0), 2); b.fillStyle = C([22, 22, 6, 4]); b.fillRect(mx - 3, jt + 2, 6, 4);
      if (o.hx != null){ b.fillStyle = PAL[0]; lineB(SX(o.bx + o.hookX), jt + 2, SX(o.hx), SY(o.hy)); b.fillStyle = C([10, 10, 9, 9]); b.fillRect(SX(o.hx) - 2, SY(o.hy), 5, 3); b.fillStyle = PAL[0]; b.fillRect(SX(o.hx) - 1, SY(o.hy) + 3, 3, 2); }
      return;
    }
    case 'lighthouse': {
      for (let yy = top; yy < gy; yy++){ b.fillStyle = (((yy - top) / 8) | 0) & 1 ? C([22, 22, 6, 5]) : C([11, 11, 13, 14]); b.fillRect(x + 2 + Math.round((gy - yy) / hh * 1.5), yy, 12 - Math.round((gy - yy) / hh * 3), 1); }
      b.fillStyle = dark; b.fillRect(x + 1, top - 1, 14, 2); b.fillStyle = PAL[nightF > 0.2 ? 10 : 21]; b.fillRect(x + 4, SY(o.h + 8), 8, 7); b.fillStyle = C([22, 22, 4, 3]); b.fillRect(x + 3, SY(o.h + 13), 10, 3); b.fillRect(x + 6, SY(o.h + 15), 4, 2);
      drawWindowsOf(o, v, t, nightF); return;
    }
  }
  b.fillStyle = body; b.fillRect(x, top, w, hh);
  b.fillStyle = rim; b.fillRect(x, top, w, 1); b.fillRect(x, top, 1, hh);
  b.fillStyle = shade; b.fillRect(x + w - 1, top + 1, 1, hh);
  if (o.style === 'brick' || o.style === 'garden' || o.style === 'pool'){ b.fillStyle = dark; for (let yy = top + 9; yy < gy; yy += 9) b.fillRect(x + 1, yy, w - 2, 1); }
  if (o.style === 'garage'){ b.fillStyle = dark; for (let yy = top + 3; yy < gy - 2; yy += 8){ b.fillRect(x + 2, yy, w - 4, 5); b.fillStyle = PAL[[22, 20, 10, 18][((yy + o.seed) >> 3) & 3]]; for (let cx2 = x + 4 + ((o.seed + yy) % 9); cx2 < x + w - 8; cx2 += 13){ b.fillRect(cx2, yy + 2, 6, 3); } b.fillStyle = dark; } b.fillStyle = PAL[10]; b.fillRect(x + 3, top + 1, w - 6, 1); }
  if (o.style === 'glass'){ b.fillStyle = C([18, 9, 5, 2]); b.fillRect(x + 1, top + 1, 2, hh - 1); }
  drawWindowsOf(o, v, t, nightF);
  // roofs & roof details
  if (o.style === 'victorian'){
    b.fillStyle = C([4, 4, 3, 1]); for (let i = 0; i < 12; i++){ const iw = Math.max(1, w + 2 - i * (w / 12) * 2 * 0.5 * 2 / 1.0 * 0.5); const ww2 = Math.round(Math.max(2, (w + 2) * (1 - i / 12))); b.fillRect(x + Math.round((w - ww2) / 2), top - 1 - i, ww2, 1); }
    b.fillStyle = C([12, 12, 13, 3]); b.fillRect(x - 1, top, w + 2, 1);
    drawWindowsOf({react:null}, {wins:v.wins.filter(q => q.attic), h:v.h}, t, nightF);
    if (o.turret){ const tx = x + w - 7; b.fillStyle = body; b.fillRect(tx, SY(o.h + 16), 6, 16); b.fillStyle = C([4, 4, 3, 1]); for (let i = 0; i < 6; i++) b.fillRect(tx + (i >> 1), SY(o.h + 16) - i - 1, 6 - (i >> 1) * 2, 1); }
    b.fillStyle = C([4, 4, 3, 1]); b.fillRect(x + (w >> 1) - 3, gy - 8, 6, 8); b.fillStyle = PAL[10]; b.fillRect(x + (w >> 1) + 1, gy - 4, 1, 1);
  } else if (o.style === 'church'){
    const sx2 = x + (w >> 1) - 3; b.fillStyle = body; b.fillRect(sx2, SY(o.h + 16), 6, 16); b.fillStyle = C([4, 4, 3, 1]); for (let i = 0; i < 10; i++) b.fillRect(sx2 + Math.floor(i / 3.4), SY(o.h + 16) - i - 1, 6 - Math.floor(i / 3.4) * 2, 1);
    b.fillStyle = PAL[10]; b.fillRect(sx2 + 2, SY(o.h + 30), 1, 4); b.fillRect(sx2 + 1, SY(o.h + 29), 3, 1);
    b.fillStyle = C([18, 10, 10, 10]); disc(x + (w >> 1), top + 6, 2); for (const dx of [4, w - 7]){ b.fillRect(x + dx, top + 10, 3, 8); }
    b.fillStyle = C([4, 4, 3, 1]); b.fillRect(x + (w >> 1) - 3, gy - 9, 6, 9);
  } else if (o.style === 'diner'){
    b.fillStyle = C([11, 11, 21, 21]); b.fillRect(x, gy - 3, w, 1); b.fillRect(x, top + 2, w, 1); b.fillStyle = C([22, 22, 6, 6]); b.fillRect(x, top - 1, w, 2);
    b.fillStyle = dark; b.fillRect(x + 12, SY(o.h + 3), 1, 3); b.fillRect(x + 30, SY(o.h + 3), 1, 3);
    const on = nightF > 0.1 ? Math.sin(t * 3 + o.ph) > -0.7 : true; b.fillStyle = PAL[0]; b.fillRect(x + 8, SY(o.h + 11), 26, 8); b.fillStyle = on ? PAL[[7, 18, 10, 22][o.neon]] : PAL[3]; b.fillRect(x + 9, SY(o.h + 10), 24, 1); b.fillRect(x + 9, SY(o.h + 4), 24, 1);
    o.neonOn = on;
  } else {
    // flat roof: AC units, dishes, laundry, pool, garden
    const hh2 = v.h(5);
    b.fillStyle = C([13, 13, 3, 2]); if (hh2 < 0.6){ b.fillRect(x + 3, top - 3, 5, 3); b.fillStyle = dark; b.fillRect(x + 4, top - 2, 3, 1); }
    if (v.h(6) < 0.35){ b.fillStyle = C([11, 12, 13, 3]); b.fillRect(x + w - 9, top - 4, 1, 4); b.fillRect(x + w - 12, top - 6, 4, 1); b.fillRect(x + w - 11, top - 5, 2, 1); }
    if (v.h(7) < 0.3 && w > 26){ b.fillStyle = dark; b.fillRect(x + 10, top - 6, 1, 6); b.fillRect(x + 24, top - 6, 1, 6); b.fillStyle = PAL[0]; lineB(x + 10, top - 6, x + 24, top - 5); for (let k = 0; k < 4; k++){ b.fillStyle = PAL[[22, 18, 10, 7][(k + o.seed) & 3]]; b.fillRect(x + 12 + k * 3, top - 5 + (k > 1 ? 1 : 0), 2, 2 + (Math.sin(t * 3 + k) > 0.6 ? 1 : 0)); } }
    if (o.style === 'pool'){ b.fillStyle = C([12, 12, 13, 3]); b.fillRect(x + 2, top - 2, w - 4, 2); b.fillStyle = C([20, 18, 16, 15]); b.fillRect(x + 4, top - 2, w - 8, 1); b.fillStyle = PAL[11]; b.fillRect(x + 4 + ((t * 4) | 0) % Math.max(1, w - 9), top - 2, 1, 1); b.fillStyle = C([11, 11, 13, 3]); b.fillRect(x + w - 6, top - 4, 1, 2); b.fillRect(x + w - 9, top - 4, 4, 1); }
    if (o.style === 'garden'){ for (let k = 3; k < w - 3; k += 5){ b.fillStyle = C([17, 16, 15, 23]); disc(x + k, top - 2, 2); b.fillStyle = PAL[[22, 10, 7][(k + o.seed) % 3]]; b.fillRect(x + k, top - 3, 1, 1); } }
    if (o.style === 'glass' && o.spire){ b.fillStyle = C([11, 21, 13, 3]); b.fillRect(x + (w >> 1) - 1, SY(o.h + 14), 2, 14); }
    if (o.style === 'brick' && v.h(8) < 0.6){ b.fillStyle = C([[22, 22, 6, 5], [16, 16, 15, 23], [10, 9, 9, 4]][(v.h(9) * 3) | 0]); b.fillRect(x + (w >> 1) - 5, gy - 9, 10, 2); b.fillStyle = PAL[0]; b.fillRect(x + (w >> 1) - 2, gy - 7, 4, 7); }
  }
  if (o.ant){ b.fillStyle = dark; rectW(o.ant, o.antY, 1, 9); if (Math.sin(t * 5) > 0){ b.fillStyle = PAL[22]; b.fillRect(SX(o.ant) - 1, SY(o.antY + 9) - 1, 3, 2); } }
  if (season === 'dec'){ for (let xx = 0; xx < w; xx += 3){ b.fillStyle = PAL[[22, 10, 18, 7][((xx / 3 + ((t * 2) | 0)) | 0) & 3]]; b.fillRect(x + xx, top - 1 + ((xx / 3) & 1), 1, 1); } }
  if (season === 'oct' && v.h(11) < 0.5){ const px2 = x + 3 + ((v.h(12) * (w - 8)) | 0); b.fillStyle = PAL[9]; b.fillRect(px2, gy - 3, 4, 3); b.fillStyle = PAL[16]; b.fillRect(px2 + 1, gy - 4, 1, 1); if (nightF > 0.3){ b.fillStyle = PAL[10]; b.fillRect(px2 + 1, gy - 2, 1, 1); b.fillRect(px2 + 2, gy - 2, 1, 1); } }
}
function windowReactions(o, p){
  if (o.kind !== 'building' || !o.vis) return;
  if (o.react && o.react.t > 0) return;
  if (o.reacted || p.x < o.x0 - 30 || p.x > o.x1 + 20 || p.y > o.top + 30) return;
  let best = -1, bd = 34;
  o.vis.wins.forEach((q, i) => { const d = Math.hypot(q.x + 2 - p.x, q.y + 2 - p.y); if (d < bd){ bd = d; best = i; } });
  if (best < 0) return;
  o.reacted = true;
  const h = o.vis.h(55);
  o.react = {i:best, kind:h < 0.06 ? 'scare' : REACTIONS[(h * 97 | 0) % 4], t:1.4};
  if (h > 1 - EGG.WINDOW_PILOT && !buddy){ const q = o.vis.wins[best]; buddy = {x:q.x + 2, y:q.y + 2, t:0}; pop('!', q.x + 2, q.y + 10, PAL[11], 0.8); sight('windowpilot'); }
}
// ---------- obstacles ----------
function drawObstacle(o, t, gy, nightF){
  switch (o.kind){
    case 'tree':
      for (const tr of o.trees){
        b.fillStyle = C([4, 4, 3, 1]); rectW(tr.cx - 1.5, 0, 3, tr.th + 2);
        const cx = SX(tr.cx), r = Math.round(tr.cr);
        if (o.pine){ for (let i = 0; i < r * 2.4; i++){ const ww = Math.round((r * 2.4 - i) * 0.75); b.fillStyle = i % 4 === 0 ? C([16, 4, 3, 1]) : C([15, 3, 2, 0]); b.fillRect(cx - ww, SY(tr.th + i), ww * 2 + 1, 1); } if (SEASON === 'dec' || ZONES[world.zcur || 0].id === 'mountains'){ b.fillStyle = C([11, 12, 13, 3]); b.fillRect(cx - 1, SY(tr.th + r * 2.4) , 3, 2); } continue; }
        const cy = SY(tr.cy);
        b.fillStyle = C([18, 8, 5, 4]); disc(cx - 1, cy - 1, r);
        b.fillStyle = C([15, 3, 2, 0]); disc(cx, cy, r);
        b.fillStyle = C([16, 4, 3, 1]); disc(cx - 2, cy - 2, Math.max(2, r - 4));
        b.fillStyle = C([15, 3, 2, 0]); disc(cx - 1, cy - 1, Math.max(1, r - 6));
        if (SEASON === 'dec'){ b.fillStyle = C([11, 11, 12, 13]); b.fillRect(cx - r + 2, cy - r + 1, r, 1); }
      }
      return;
    case 'building': drawBuilding(o, t, gy, nightF); return;
    case 'power': {
      b.fillStyle = C([23, 2, 1, 3]);
      for (const px of [o.x0, o.x0 + o.span]){ rectW(px, 0, 2, o.ph); b.fillRect(SX(px) - 3, SY(o.ph) + 1, 8, 1); b.fillRect(SX(px) - 3, SY(o.ph - 6) + 1, 8, 1); }
      b.fillStyle = C([0, 0, 0, 7]);
      for (const s of o.shapes){ if (s.t !== 'w') continue; const x1 = Math.max(SX(s.x1), -1), x2 = Math.min(SX(s.x2), W + 1); for (let x = x1; x <= x2; x++){ const wx = x + ix, u = (wx - (s.x1 + s.x2) / 2) / ((s.x2 - s.x1) / 2); b.fillRect(x, SY(s.y - s.sag * (1 - u * u)), 1, 1); } }
      return;
    }
    case 'kite': {
      const kx = SX(o.x), ky = SY(o.y), ax = SX(o.ax);
      b.fillStyle = C([0, 0, 13, 12]); lineB(kx - 1, ky + 7, ax, gy - 6);
      b.fillStyle = C([16, 16, 4, 3]); b.fillRect(ax - 1, gy - 5, 3, 3); b.fillStyle = PAL[12]; b.fillRect(ax, gy - 7, 2, 2); b.fillStyle = PAL[0]; b.fillRect(ax - 1, gy - 2, 1, 2); b.fillRect(ax + 1, gy - 2, 1, 2);
      b.fillStyle = PAL[7]; for (let i = 1; i < 7; i++){ const tx = kx - i * 3, ty = ky + 6 + i * 2 + Math.round(Math.sin(t * 6 - i) * 1.5); b.fillRect(tx, ty, 2, 1); }
      b.fillStyle = PAL[22]; for (let dy = -6; dy <= 6; dy++){ const hw = Math.round((6 - Math.abs(dy)) * 0.75); b.fillRect(kx - hw, ky + dy, hw * 2 + 1, 1); }
      b.fillStyle = PAL[10]; for (let dy = -6; dy <= 0; dy++){ const hw = Math.round((6 - Math.abs(dy)) * 0.75); b.fillRect(kx - hw, ky + dy, hw + 1, 1); }
      b.fillStyle = PAL[11]; b.fillRect(kx, ky - 5, 1, 11); b.fillRect(kx - 4, ky - 1, 9, 1);
      return;
    }
    case 'bird': case 'gull': case 'crow': case 'eagle': drawBird(o, t); return;
    case 'balloon': {
      const cx = SX(o.x), cy = SY(o.y + 14), cols = [[22, 10], [18, 11], [14, 7], [9, 6]][o.col];
      b.fillStyle = PAL[0]; disc(cx, cy, 12); for (let dy = -11; dy <= 11; dy++){ const hw = Math.floor(Math.sqrt(121 - dy * dy) * (dy > 4 ? 1 - (dy - 4) * 0.08 : 1)); for (let dx = -hw; dx <= hw; dx++){ b.fillStyle = PAL[cols[((dx + 11) / 4 | 0) & 1]]; b.fillRect(cx + dx, cy + dy, 1, 1); } }
      b.fillStyle = PAL[11]; b.fillRect(cx - 6, cy - 7, 2, 3);
      const by = SY(o.y + 2); b.fillStyle = PAL[0]; lineB(cx - 5, cy + 9, cx - 3, by); lineB(cx + 5, cy + 9, cx + 2, by);
      b.fillStyle = PAL[4]; b.fillRect(cx - 3, by, 6, 4); b.fillStyle = PAL[13]; b.fillRect(cx - 3, by, 6, 1);
      if (Math.sin(t * 7 + o.ph) > 0.7){ b.fillStyle = PAL[9]; b.fillRect(cx - 1, cy + 9, 2, 2); }
      return;
    }
    case 'drone': {
      const cx = SX(o.x), cy = SY(o.y);
      b.fillStyle = PAL[0]; b.fillRect(cx - 4, cy - 1, 9, 3); b.fillStyle = C([13, 13, 14, 3]); b.fillRect(cx - 3, cy - 1, 7, 1);
      b.fillStyle = PAL[0]; b.fillRect(cx - 6, cy - 3, 1, 2); b.fillRect(cx + 6, cy - 3, 1, 2);
      b.fillStyle = C([11, 11, 21, 14]); const sp2 = ((t * 30) | 0) & 1; b.fillRect(cx - 8 + sp2, cy - 4, 4, 1); b.fillRect(cx + 4 + sp2, cy - 4, 4, 1);
      b.fillStyle = PAL[o.warn && Math.sin(t * 30) > 0 ? 22 : 18]; b.fillRect(cx, cy + 1, 1, 1);
      if (o.warn && Math.sin(t * 25) > 0){ b.fillStyle = PAL[22]; b.fillRect(cx - 4, cy + 2, 1, 1); b.fillRect(cx + 4, cy + 2, 1, 1); }
      return;
    }
    case 'turbine': {
      b.fillStyle = C([11, 12, 13, 3]); const tx = SX(o.x); for (let yy = SY(o.th); yy < gy; yy++){ const k = (yy - SY(o.th)) / Math.max(1, gy - SY(o.th)); b.fillRect(tx - 1 - Math.round(k), yy, 3 + Math.round(k * 2), 1); }
      for (let i = 1; i <= 3; i++){ const s = o.shapes[i]; b.fillStyle = C([11, 11, 12, 14]); lineB(SX(s.x1), SY(s.y1), SX(s.x2), SY(s.y2)); b.fillStyle = PAL[22]; b.fillRect(SX(s.x2), SY(s.y2), 1, 1); }
      b.fillStyle = C([12, 12, 13, 3]); disc(tx, SY(o.th), 2); b.fillStyle = C([13, 13, 3, 2]); b.fillRect(tx, SY(o.th) - 1, 5, 3);
      return;
    }
    case 'storm': {
      const cx = SX(o.cx), cy = SY(o.cy), flick = o.warn && Math.sin(t * 40) > 0;
      b.fillStyle = flick ? PAL[14] : C([3, 3, 2, 1]); for (const [dx, dy, r] of [[-18, 3, 9], [-6, -2, 12], [8, 0, 11], [20, 4, 8]]) disc(cx + dx, cy + dy, r);
      b.fillStyle = flick ? PAL[11] : C([14, 14, 3, 2]); for (const [dx, dy, r] of [[-7, -5, 7], [8, -4, 6]]) disc(cx + dx, cy + dy, r);
      b.fillStyle = C([2, 2, 1, 0]); b.fillRect(cx - 26, cy + 8, 52, 2);
      if (o.warn){ b.fillStyle = PAL[Math.sin(t * 20) > 0 ? 22 : 10]; b.fillRect(cx - 4, gy - 1, 9, 1); b.fillRect(cx - 1, gy - 3, 3, 2); }
      if (o.striking){ b.fillStyle = PAL[11]; let x = cx; for (let yy = cy + 9; yy < gy; yy += 4){ const nx = cx + Math.round(Math.sin(yy * 1.7 + t * 50) * 3); lineB(x, yy, nx, yy + 4); x = nx; } b.fillStyle = PAL[10]; b.fillRect(cx - 1, gy - 2, 3, 2); }
      return;
    }
    case 'heli': {
      const cx = SX(o.x), cy = SY(o.y);
      b.fillStyle = PAL[0]; disc(cx, cy, 5); b.fillRect(cx + 4, cy - 1, 11, 3);
      b.fillStyle = C([16, 16, 15, 3]); disc(cx, cy, 4); b.fillRect(cx + 4, cy, 10, 1);
      b.fillStyle = C([21, 20, 10, 10]); b.fillRect(cx - 4, cy - 2, 3, 3);
      b.fillStyle = PAL[0]; b.fillRect(cx - 4, cy + 5, 9, 1); b.fillRect(cx, cy - 7, 1, 3);
      const rw = ((t * 25) | 0) & 1 ? 22 : 14; b.fillStyle = C([0, 0, 11, 11]); b.fillRect(cx - (rw >> 1), cy - 7, rw, 1);
      b.fillStyle = PAL[((t * 20) | 0) & 1 ? 11 : 0]; b.fillRect(cx + 13, cy - 3, 1, 5);
      if (Math.sin(t * 6) > 0){ b.fillStyle = PAL[22]; b.fillRect(cx + 14, cy, 1, 1); }
      return;
    }
    case 'boat': {
      const x = SX(o.bx);
      b.fillStyle = C([12, 12, 13, 3]); for (let yy = 0; yy < 4; yy++) b.fillRect(x + yy, gy - 4 + yy, 22 - yy * 2, 1);
      b.fillStyle = PAL[[22, 16, 9][o.col]]; b.fillRect(x + 1, gy - 3, 20, 1);
      b.fillStyle = PAL[0]; b.fillRect(SX(o.bx + 10), SY(o.mh), 1, gy - SY(o.mh) - 3);
      const sh = Math.round(o.mh * 0.75); for (let i = 0; i < sh; i++){ const ww = Math.round((i / sh) * 8); b.fillStyle = (i % 7 < 2) ? PAL[[22, 16, 9][o.col]] : C([11, 11, 12, 13]); b.fillRect(SX(o.bx + 10) - ww - 1, SY(o.mh - 1) + i, ww, 1); }
      b.fillStyle = PAL[22]; b.fillRect(SX(o.bx + 10), SY(o.mh + 3), 3, 2);
      return;
    }
    case 'rock': {
      const x = SX(o.bx), r = o.rr;
      b.fillStyle = C([3, 3, 2, 1]); disc(x, gy, r); disc(x + 6, SY(r - 4), Math.round(r * 0.55));
      b.fillStyle = C([14, 14, 3, 2]); disc(x - 3, gy - 3, r - 5); disc(x + 4, SY(r - 2), Math.round(r * 0.35));
      b.fillStyle = C([11, 12, 4, 3]); b.fillRect(x + 2, SY(r + 9), 4, 1); b.fillRect(x - 8, gy - r + 3, 3, 1);
      b.fillStyle = C([16, 17, 15, 15]); for (let k = -r + 3; k < r; k += 5) b.fillRect(x + k, gy - 2 - ((k * 7) & 3), 1, 3);
      return;
    }
    case 'billboard': {
      const x = SX(o.bx), by = SY(o.ph + 15);
      b.fillStyle = C([3, 3, 2, 1]); b.fillRect(x + 5, SY(o.ph), 2, gy - SY(o.ph)); b.fillRect(x + 27, SY(o.ph), 2, gy - SY(o.ph));
      b.fillStyle = PAL[0]; b.fillRect(x - 1, by - 1, 36, 17); b.fillStyle = PAL[[11, 10, 19, 7][o.ad & 3]]; b.fillRect(x, by, 34, 15);
      b.fillStyle = PAL[[22, 16, 3, 22][o.ad & 3]]; b.fillRect(x, by + 12, 34, 3);
      if (nightF > 0.3){ b.fillStyle = PAL[10]; b.fillRect(x + 6, by - 2, 2, 1); b.fillRect(x + 26, by - 2, 2, 1); }
      return;
    }
    case 'thrower': drawThrower(o, t, gy); return;
    case 'shot': drawShot(o); return;
    case 'sat': {
      const cx = SX(o.x), cy = SY(o.y), sp2 = Math.sin(t * 1.5 + o.ph);
      b.fillStyle = PAL[20]; const pw = Math.round(8 * Math.abs(sp2)) + 1; b.fillRect(cx - 3 - pw, cy - 1, pw, 3); b.fillRect(cx + 4, cy - 1, pw, 3);
      b.fillStyle = PAL[2]; for (let k = 2; k < pw; k += 3){ b.fillRect(cx - 3 - k, cy - 1, 1, 3); b.fillRect(cx + 4 + k, cy - 1, 1, 3); }
      b.fillStyle = PAL[0]; b.fillRect(cx - 3, cy - 3, 7, 6); b.fillStyle = PAL[10]; b.fillRect(cx - 2, cy - 2, 5, 4); b.fillStyle = PAL[9]; b.fillRect(cx - 2, cy + 1, 5, 1);
      b.fillStyle = PAL[11]; b.fillRect(cx, cy - 6, 1, 3); if (Math.sin(t * 5) > 0){ b.fillStyle = PAL[22]; b.fillRect(cx, cy - 7, 1, 1); }
      return;
    }
  }
}

// ---------- sightings (easter eggs) ----------
const SIGHT_BY = {}; for (const q of SIGHTINGS) SIGHT_BY[q.id] = q;
function sight(id){
  if (!SIGHT_BY[id] || !run || run.sighted[id]) return;
  run.sighted[id] = true;
  const first = !save.sightings[id];
  save.sightings[id] = (save.sightings[id] || 0) + 1; persist();   // later sightings just count quietly in the Codex
  if (first){ save.stars += ECON.STAR_SIGHTING; pops.push({text:'RARE SIGHTING! ' + SIGHT_BY[id].name, t:0, life:2.2, color:PAL[19], size:0.75, screen:true, sy:0.14}); sfx.sight(); if (typeof checkBadges === 'function') checkBadges(); }
}
const DATE = (() => { const m = location.search.match(/[?&]date=(\d{4})-(\d\d)-(\d\d)/); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date(); })();
const SEASON = DATE.getMonth() === 11 ? 'dec' : DATE.getMonth() === 9 ? 'oct' : '';
const FIREWORKS_DAY = (DATE.getMonth() === 6 && DATE.getDate() === 4) || (DATE.getMonth() === 11 && DATE.getDate() === 31) || (DATE.getMonth() === 0 && DATE.getDate() === 1);
let buddy = null;
const WARN_KINDS = {shot:1, bird:1, gull:1, crow:1, heli:1, sat:1, balloon:1};

// ---------- trails (cosmetic) ----------
const NOTE_G = [[1, 0], [1, 1], [1, 2], [0, 2], [0, 3], [2, 0]], HEART_G = [[0, 0], [2, 0], [0, 1], [1, 1], [2, 1], [1, 2]];
function drawTrail(style, t){
  const n = trail.length;
  for (let i = 0; i < n; i++){
    const tp = trail[i], age = t - tp.t, x = SX(tp.x), y = SY(tp.y), hs = hash(Math.round(tp.t * 1000)), k = age / 0.65;
    switch (style){
      case 'sparkle': if (i % 3) break; if (Math.sin(t * 20 + hs * 30) < 0) break; b.fillStyle = PAL[hs < 0.5 ? 11 : 10]; b.fillRect(x + Math.round((hs - 0.5) * 6), y + Math.round((hash(i + 5) - 0.5) * 6), 1, 1); if (age < 0.3){ b.fillRect(x - 1, y, 3, 1); b.fillRect(x, y - 1, 1, 3); } break;
      case 'smoke': if (i % 4) break; b.fillStyle = PAL[age < 0.3 ? 13 : 14]; disc(x, y - Math.round(age * 8), 1 + Math.round(age * 4)); break;
      case 'bubbles': if (i % 5) break; { const r = 1 + Math.round(age * 3), yy = y - Math.round(age * 14); b.fillStyle = PAL[20]; for (const [dx, dy] of ringPts(r)) b.fillRect(x + dx, yy + dy, 1, 1); b.fillStyle = PAL[11]; b.fillRect(x - 1, yy - r + 1, 1, 1); } break;
      case 'leaves': if (i % 4) break; b.fillStyle = PAL[[16, 17, 9, 8][(hs * 4) | 0]]; b.fillRect(x + Math.round(Math.sin(age * 9 + hs * 6) * 3), y + Math.round(age * 16), 2, 1); break;
      case 'ink': if (i % 2) break; b.fillStyle = PAL[age < 0.2 ? 2 : 1]; b.fillRect(x, y, 2, 1); if (hs < 0.25) b.fillRect(x, y + Math.round(age * 20), 1, 2); break;
      case 'confetti': if (i % 2) break; b.fillStyle = PAL[[22, 10, 18, 7, 20][(hs * 5) | 0]]; b.fillRect(x + Math.round((hs - 0.5) * 8), y + Math.round(age * 20), 1, 1 + (((t * 8 + hs * 4) | 0) & 1)); break;
      case 'snow': if (i % 3) break; b.fillStyle = PAL[11]; b.fillRect(x + Math.round(Math.sin(age * 6 + hs * 9) * 3), y + Math.round(age * 12), 1, 1); break;
      case 'notes': if (i % 8 || age > 0.6) break; b.fillStyle = PAL[[14, 7, 18][(hs * 3) | 0]]; for (const [dx, dy] of NOTE_G) b.fillRect(x + dx, y + dy - Math.round(age * 10), 1, 1); break;
      case 'hearts': if (i % 7) break; b.fillStyle = PAL[age < 0.3 ? 22 : 7]; for (const [dx, dy] of HEART_G) b.fillRect(x + dx, y + dy - Math.round(age * 8), 1, 1); break;
      case 'rings': if (i % 9) break; { const r = 1 + Math.round(age * 8); b.fillStyle = PAL[age < 0.3 ? 12 : 13]; for (const [dx, dy] of ringPts(r)) if ((dx + dy) & 1) b.fillRect(x + dx, y + dy, 1, 1); } break;
      case 'fire': { const c = age < 0.08 ? 11 : age < 0.18 ? 10 : age < 0.3 ? 9 : 22; if (age > 0.4 && (i & 1)) break; b.fillStyle = PAL[c]; b.fillRect(x, y + Math.round(age * 10 + (hs - 0.5) * 4), 1 + (age < 0.2 ? 1 : 0), 1); break; }
      case 'rainbow': if (age > 0.5) break; for (let r = 0; r < 4; r++){ b.fillStyle = PAL[[22, 10, 17, 14][r]]; b.fillRect(x, y - 2 + r, 1, 1); } break;
      case 'lightning': if (age > 0.25 || i === 0) break; { const q = trail[i - 1]; b.fillStyle = PAL[((t * 30) | 0) & 1 ? 11 : 20]; lineB(SX(q.x), SY(q.y) + Math.round((hash(i + ((t * 20) | 0)) - 0.5) * 6), x, y); } break;
      case 'glitch': if (i % 3) break; if (hash(i + ((t * 12) | 0)) < 0.4) break; b.fillStyle = PAL[[22, 18, 11, 14][(hash(i * 3 + ((t * 9) | 0)) * 4) | 0]]; b.fillRect(x + Math.round((hash(i + ((t * 15) | 0)) - 0.5) * 8), y, 2 + ((hs * 4) | 0), 1); break;
      case 'stars': if (i % 4) break; b.fillStyle = PAL[[11, 10, 14][(hs * 3) | 0]]; if (Math.sin(t * 14 + hs * 20) > 0){ b.fillRect(x - 1, y, 3, 1); b.fillRect(x, y - 1, 1, 3); } else b.fillRect(x, y, 1, 1); break;
      case 'comet': { if (age > 0.6) break; const c = age < 0.07 ? 11 : age < 0.2 ? 21 : age < 0.38 ? 20 : 14; b.fillStyle = PAL[c]; b.fillRect(x, y, 1, age < 0.25 ? 2 : 1);   // Daily Flight: icy tail + glints
        if (i % 5 === 0 && Math.sin(t * 18 + hs * 30) > 0.3){ b.fillStyle = PAL[hs < 0.5 ? 10 : 11]; const sx = x + Math.round((hs - 0.5) * 7), sy = y + Math.round((hash(i + 9) - 0.5) * 7); b.fillRect(sx, sy, 1, 1); if (age < 0.25){ b.fillRect(sx - 1, sy, 3, 1); b.fillRect(sx, sy - 1, 1, 3); } } break; }
      case 'feathers': if (i % 6) break; b.fillStyle = PAL[hs < 0.5 ? 11 : 13]; b.fillRect(x + Math.round(Math.sin(age * 7 + hs * 6) * 3), y + Math.round(age * 10), 2, 1); break;
      default: if (age > 0.3 && (i & 1)) break; if (age > 0.45 && i % 3) break; b.fillStyle = PAL[age < 0.12 ? 11 : age < 0.25 ? 12 : age < 0.4 ? 7 : 5]; b.fillRect(x, y, 1, 1);
    }
  }
}
function drawPets(list, t){
  for (const q of list){
    if (q.x == null) continue;
    const A = PET_ART[q.id], img = petFrame(q.id, ((t * (q.id === 'hummingbird' || q.id === 'butterfly' ? 14 : 6)) | 0) + (q.id.length & 1));
    const x = SX(q.x) - (img.width >> 1), y = SY(q.y) - (img.height >> 1) + Math.round(Math.sin(t * 4 + q.id.length) * 1);
    if (q.id === 'firefly' && Math.sin(t * 5) > -0.3){ b.fillStyle = dpat(10, 6); disc(x + 2, y + 4, 4); }
    b.drawImage(img, x, y);
  }
}
// ability visuals around the plane
function drawAbilityFx(p, t){
  const cx = SX(p.x), cy = SY(p.y);
  if (world.hover > 0){ b.fillStyle = PAL[19]; for (let i = 0; i < 10; i++){ const a = t * 6 + i * 0.63, r = 5 + (i % 3) * 3; b.fillRect(cx + Math.round(Math.cos(a) * r), cy + 6 + ((t * 30 + i * 5) | 0) % 14, 1, 2); } }
  if (world.midas > 0){ b.fillStyle = PAL[10]; for (const [x, y, a] of RING11) if (((a * 4 + t * 10) | 0) % 3 === 0) b.fillRect(cx + x, cy + y, 1, 1); }
  if (world.cometT > 0){ b.fillStyle = PAL[((t * 16) | 0) & 1 ? 10 : 21]; for (const [x, y, a] of RING11) if (((a * 6 - t * 14) | 0) % 4 === 0) b.fillRect(cx + x, cy + y, 1, 1); }   // Comet Dash: spinning coin-pull ring
  if (world.flare > 0){ b.fillStyle = PAL[((t * 20) | 0) & 1 ? 10 : 9]; for (let i = 0; i < 8; i++){ const a = i / 8 * 6.283 + t * 3, r = 9 + Math.sin(t * 20 + i) * 2; b.fillRect(cx + Math.round(Math.cos(a) * r), cy + Math.round(Math.sin(a) * r), 2, 1); } }
}
// ground throwers & what they throw
function drawThrower(o, t, gy){
  const x = SX(o.x), up = o.st === 1, shirt = [22, 16, 14][o.sub];
  b.fillStyle = PAL[0]; b.fillRect(x - 1, gy - 3, 1, 3); b.fillRect(x + 1, gy - 3, 1, 3);
  b.fillStyle = PAL[shirt]; b.fillRect(x - 2, gy - 8, 5, 5);
  b.fillStyle = PAL[12]; b.fillRect(x - 1, gy - 11, 3, 3); b.fillStyle = PAL[0]; b.fillRect(x - 1, gy - 12, 3, 1);
  b.fillStyle = PAL[shirt];
  if (up){ b.fillRect(x - 3, gy - 12, 1, 4); b.fillStyle = PAL[20]; disc(x - 3, gy - 14, 2); if (Math.sin(t * 20) > -0.2) warnMark(x - 1, gy - 26); }
  else b.fillRect(x + 3, gy - 7, 1, 3);
}
function drawShot(o){ const x = SX(o.x), y = SY(o.y); b.fillStyle = PAL[0]; disc(x, y, 3); b.fillStyle = PAL[20]; disc(x, y, 2); b.fillStyle = PAL[11]; b.fillRect(x - 1, y - 1, 1, 1); b.fillStyle = PAL[18]; b.fillRect(x, y - 3, 1, 1); }
function drawProjectiles(){
  for (const q of world.bullets){ const x = SX(q.x), y = SY(q.y); b.fillStyle = PAL[10]; b.fillRect(x - 2, y, 3, 1); b.fillStyle = PAL[11]; b.fillRect(x, y, 1, 1); }
  for (const q of world.bombs){ const x = SX(q.x), y = SY(q.y); b.fillStyle = PAL[0]; disc(x, y, 2); b.fillStyle = PAL[2]; b.fillRect(x - 1, y - 1, 1, 1); b.fillStyle = PAL[9]; b.fillRect(x, y - 3, 1, 1); }
}
// crash effects (cosmetic): unfold = the plane opens back into a flat sheet
function drawUnfold(c, t){
  const k = Math.min(1, c.age / 0.7), w = Math.round(3 + k * 9), h = Math.round(2 + k * 7), x = SX(c.x), y = SY(c.y + h / 2);
  b.fillStyle = PAL[0]; b.fillRect(x - (w >> 1) - 1, y - (h >> 1) - 1, w + 2, h + 2);
  b.fillStyle = PAL[11]; b.fillRect(x - (w >> 1), y - (h >> 1), w, h);
  b.fillStyle = PAL[13]; b.fillRect(x, y - (h >> 1), 1, h); b.fillRect(x - (w >> 1), y, w, 1); if (k > 0.5){ lineB(x - (w >> 1), y - (h >> 1), x + (w >> 1), y + (h >> 1)); }
}

function render(){
  rebuildLayers();
  const sh = shake * shake * 4;
  rcX = camX + (Math.random() - 0.5) * sh; rcY = camY + (Math.random() - 0.5) * sh;
  ix = Math.floor(rcX); iy = Math.floor(rcY);
  const fx = rcX - ix, fy = rcY - iy, t = realT;
  nightF = Math.max(clamp((phF - 2.1) / 0.9, 0, 1), spaceK);
  const zc = world && state !== 'title' ? zoneIdAt(rcX + W * 0.5) : 'suburbs';

  // sky, sun, moon, stars
  b.drawImage(finalSky(), 0, 0);
  if (phF < 2.6 && spaceK < 0.5){ const sx = Math.round(W * 0.72), sy = Math.round(H * (0.16 + 0.26 * Math.min(phF, 2.4)) - iy * 0.02); sunPos = {x:sx, y:sy}; b.fillStyle = PAL[phF < 1.5 ? 10 : 9]; disc(sx, sy, 10); b.fillStyle = PAL[phF < 1.5 ? 11 : 10]; disc(sx - 1, sy - 1, 7); }
  if (nightF > 0.3){ const mx = Math.round(W * 0.22), my = Math.round(H * 0.16); b.fillStyle = PAL[12]; disc(mx, my, 7); b.fillStyle = PAL[13]; b.fillRect(mx - 3, my - 1, 2, 2); b.fillRect(mx + 2, my + 2, 2, 1); b.fillStyle = PAL[11]; b.fillRect(mx - 4, my - 4, 3, 1); }
  if (nightF > 0){ for (const s of stars){ if (s.th > nightF) continue; if (Math.sin(t * 2 + s.ph * 5) < -0.6) continue; b.fillStyle = PAL[s.big ? 11 : (s.th < 0.5 ? 12 : 13)]; const x = Math.round(((s.x - rcX * 0.02) % (W + 1) + W + 1) % (W + 1)); b.fillRect(x, Math.round(s.y), 1, 1); if (s.big && Math.sin(t * 3 + s.ph) > 0.5){ b.fillRect(x - 1, Math.round(s.y), 3, 1); b.fillRect(x, Math.round(s.y) - 1, 1, 3); } } }
  // clouds & parallax
  if (spaceK < 0.6){ const off = (((rcX * cloudL.f + t * 4) % LP) + LP) % LP, y = Math.round(H * 0.04 + iy * 0.04); for (let x = -Math.round(off); x < W + 1; x += LP) b.drawImage(cloudL.c, x, y); }
  if (spaceK > 0.3) drawEarthCurve(t);
  drawLayers();
  drawAmbient(t, state === 'fly' || state === 'title' ? 1 / 60 : 0);

  const gy = SY(0);
  // updrafts
  if (world && state !== 'title'){
    for (const d of world.drafts){
      const x0 = SX(d.x), w = Math.round(d.w); if (x0 > W + 2 || x0 + w < -2) continue;
      const top = SY(CFG.CEILING);
      b.fillStyle = PAL[19];
      for (let yy = Math.max(top, 0) + ((t * 60) | 0) % 6; yy < gy; yy += 6){
        const xo = Math.round(Math.sin(yy * 0.15 + t * 4) * 1.5);
        b.fillRect(x0 + xo, yy, 1, 2); b.fillRect(x0 + w - 1 - xo, yy, 1, 2);
        if (((yy / 6) | 0) % 2 === 0) b.fillRect(x0 + ((yy * 7 + (t * 30 | 0)) % Math.max(4, w - 4)) + 2, yy, 1, 3);
      }
      b.fillStyle = C([18, 18, 17, 17]);
      for (let yy = gy - 4 - (((t * 40) | 0) % 18); yy > top; yy -= 18){ const cx = x0 + (w >> 1); b.fillRect(cx - 2, yy + 2, 1, 1); b.fillRect(cx - 1, yy + 1, 1, 1); b.fillRect(cx, yy, 1, 1); b.fillRect(cx + 1, yy + 1, 1, 1); b.fillRect(cx + 2, yy + 2, 1, 1); }
    }
  }

  // Daily Flight coin-shower clouds (fly under one to start a coin rain)
  if (world && state !== 'title') for (const q of world.showers){
    if (q.done) continue; const x = SX(q.x), y = SY(q.y); if (x < -30 || x > W + 30) continue;
    b.fillStyle = PAL[13]; disc(x, y + 1, 8); disc(x - 9, y + 3, 6); disc(x + 9, y + 3, 6); b.fillStyle = PAL[11]; disc(x - 1, y - 1, 6); disc(x + 7, y + 1, 4);
    b.fillStyle = PAL[10]; for (let k = 0; k < 5; k++){ const yy = y + 9 + ((t * 30 + k * 9) | 0) % 16; b.fillRect(x - 10 + k * 5, yy, 2, 2); }
  }
  // ground
  drawGround(gy, t);
  drawWeather(t, zc);

  // start hill + kid
  if (rcX < 60){
    b.fillStyle = C([17, 5, 4, 3]);
    for (let wx = -80; wx < 32; wx++){ const hh = Math.max(0, 54 - Math.pow((wx + 20) / 52, 2) * 54); const sx = SX(wx); if (sx < -1 || sx > W + 1) continue; b.fillRect(sx, SY(hh), 1, gy - SY(hh)); }
    b.fillStyle = C([18, 6, 5, 4]); for (let wx = -80; wx < 32; wx++){ const hh = Math.max(0, 54 - Math.pow((wx + 20) / 52, 2) * 54); b.fillRect(SX(wx), SY(hh), 1, 1); }
    const kx = SX(-12), ky = SY(53);
    b.fillStyle = PAL[0]; b.fillRect(kx, ky - 3, 1, 3); b.fillRect(kx + 2, ky - 3, 1, 3);
    b.fillStyle = PAL[16]; b.fillRect(kx - 1, ky - 8, 5, 5);
    b.fillStyle = PAL[12]; b.fillRect(kx, ky - 11, 3, 3);
    b.fillStyle = PAL[0]; b.fillRect(kx, ky - 12, 3, 1); b.fillRect(kx - 1, ky - 11, 1, 2);
    b.fillStyle = PAL[16];
    if (state === 'launch' || state === 'title'){ b.fillRect(kx + 4, ky - 10, 1, 3); b.fillRect(kx + 5, ky - 12, 1, 2); }
    else if (kidThrow > 0){ b.fillRect(kx + 4, ky - 8, 4, 1); }
    else { b.fillRect(kx + 4, ky - 7, 1, 3); }
  }

  // milestone posts & best flag
  for (let m = Math.max(100, Math.ceil(rcX / CFG.PX_PER_M / 100) * 100); m * CFG.PX_PER_M < rcX + W + 20; m += 100){
    const x = SX(m * CFG.PX_PER_M); b.fillStyle = PAL[14]; b.fillRect(x, gy - 6, 1, 6); b.fillStyle = PAL[12]; b.fillRect(x - 3, gy - 9, 7, 4);
  }
  const bestM = run ? run.best0 : save.best;
  if (state !== 'title' && bestM > 5){
    const bx = SX(bestM * CFG.PX_PER_M);
    if (bx > -20 && bx < W + 20){
      b.fillStyle = C([0, 0, 0, 12]); b.fillRect(bx, SY(64), 1, gy - SY(64));
      for (let i = 0; i < 12; i++){ const o = Math.round(Math.sin(t * 6 - i * 0.6) * 1.2); b.fillStyle = PAL[i < 2 ? 11 : 6]; b.fillRect(bx + 1 + i, SY(64) + o, 1, 7); b.fillStyle = PAL[11]; b.fillRect(bx + 1 + i, SY(64) + o + 3, 1, 1); }
    }
  }

  // obstacles
  if (world && state !== 'title'){
    for (const o of world.obs){
      if (SX(o.x1) < -30 || SX(o.x0) > W + 30){ if (o.mover && WARN_KINDS[o.kind] && SX(o.x0) < W + 170 && SX(o.x0) > W) edgeWarn(SY(o.y), t); continue; }
      drawObstacle(o, t, gy, nightF);
      if (state === 'fly') windowReactions(o, world.plane);
    }
    // gusts
    for (const g of world.gusts){
      if (SX(g.x + g.w) < 0 || SX(g.x) > W) continue;
      b.fillStyle = g.dir > 0 ? C([11, 11, 11, 19]) : C([6, 22, 7, 7]);
      for (let s = 0; s < 12; s++){
        const len = 5 + Math.floor(hash(s * 3 + g.id) * 10), yy = g.y - g.h / 2 + hash(s + g.id * 17) * g.h;
        const ph = ((hash(s * 7 + g.id) * g.w + t * 150 * g.dir) % g.w + g.w) % g.w;
        const x = SX(g.x + ph); b.fillRect(x, SY(yy), Math.min(len, SX(g.x + g.w) - x), 1);
      }
    }
    // coins
    const shiny = world.fx.double > 0 || world.fx.crane > 0;
    for (const c of world.coins){
      if (c.got) continue; const cx = SX(c.x); if (cx < -6 || cx > W + 6) continue;
      const cy = SY(c.y + Math.sin(t * 3 + c.ph) * 1.5), w = COIN_W[((t * 9 + c.ph * 3) | 0) % 6];
      b.fillStyle = PAL[4]; for (let dy = -2; dy <= 2; dy++){ const rw = (Math.abs(dy) === 2 && w >= 3) ? w - 2 : w; b.fillRect(cx - (rw >> 1) + 1, cy + dy + 1, rw, 1); }
      b.fillStyle = PAL[10]; for (let dy = -2; dy <= 2; dy++){ const rw = (Math.abs(dy) === 2 && w >= 3) ? w - 2 : w; b.fillRect(cx - (rw >> 1), cy + dy, rw, 1); }
      if (w >= 3){ b.fillStyle = PAL[9]; b.fillRect(cx - (w >> 1) + w - 1, cy - 1, 1, 3); b.fillStyle = PAL[11]; b.fillRect(cx - (w >> 1), cy - 1, 1, 2); }
      if (shiny){ b.fillStyle = PAL[11]; b.fillRect(cx - (w >> 1), cy - 2, Math.max(1, w - 1), 1); if (Math.sin(t * 7 + c.ph * 3) > 0.3){ b.fillRect(cx + 3, cy - 5, 1, 3); b.fillRect(cx + 2, cy - 4, 3, 1); } }
    }
    // power-up bubbles (legendary gets a beam of light + an edge arrow while off-screen)
    for (const u of world.pus){ if (!u.got && u.rar === 3) drawBeam(u, t); }
    for (const u of world.pus){ if (!u.got) drawBubble(u, t); }
    for (const u of world.pus){ if (!u.got && u.rar === 3 && SX(u.x) > W - 4) edgeArrow(SY(u.y), 10, t); }
  }

  // trail
  const eqNow = state === 'title' || !run ? curEq() : run.eq;
  drawTrail(eqNow.trail, t);

  // plane
  const frames = eqFrames(state !== 'title' && run && run.daily ? 'comet' : save.plane, eqNow, t);
  const drawPlane = (x, y, ang, fl) => drawPlaneF(frames, x, y, ang, fl, 1);
  if (state === 'title'){ drawPets(titlePets, t); drawPlane(titleP.x, titleP.y, titleP.a, ((t * 8) | 0) & 1); }
  else if (world){
    const p = world.plane, fxw = world.fx;
    if (state === 'launch' || state === 'fly'){
      if (p.y < 60){ const sw = Math.max(2, Math.round(9 - p.y / 8)); b.fillStyle = C([16, 4, 3, 2]); b.fillRect(SX(p.x) - (sw >> 1), gy, sw, 1); }
      let ang = p.pitch; if (p.stall > 0) ang += Math.sin(t * 34) * 0.3;
      if (world.spin > 0) ang += (1 - world.spin / 0.4) * Math.PI * 2;
      drawPets(world.pets, t); drawProjectiles();
      const fl = state === 'launch' ? 0 : ((t * (5 + p.v * 0.09)) | 0) & 1;
      const morph = cine && !cine.boom && cine.t > 0.22 && (((cine.t * 14) | 0) & 1);
      drawPUAura(p, fxw, t, true);
      if (world.wing) drawPlaneF(planeFrames('dart'), world.wing.x, world.wing.y, world.wing.a, fl, 0.55);
      if (buddy) drawPlaneF(planeFrames('glider'), buddy.x, buddy.y, buddy.a || 0, fl, 0.5);
      if (noteP) drawPlaneF(planeFrames('dart'), noteP.x, noteP.y, Math.PI, fl, 0.6);
      if (state === 'fly' && ghost){ const gp = ghostAt(run.time); if (gp && SX(gp.x) > -20 && SX(gp.x) < W + 20){ b.globalAlpha = 0.35; drawPlaneF(frames, gp.x, gp.y, gp.a, 0, 1); b.globalAlpha = 1; } }
      if (fxw.dragon > 0 || (morph && cine.id === 'dragon')) drawDragon(p, t);
      else {
        const fr = (fxw.crane > 0 || (morph && cine.id === 'crane')) ? spriteFrames('crane', CRANE_G, CRANE_M, 3) : frames;
        const blink = p.inv > 0 && !(fxw.crane > 0) && (((t * 16) | 0) & 1);
        if (world.cloak > 0) b.globalAlpha = 0.3 + 0.1 * Math.sin(t * 9);
        if (fxw.ghost > 0) b.globalAlpha = (fxw.ghost < 1.2 && (((t * 12) | 0) & 1)) ? 0.85 : 0.4;   // flickers as a warning near the end
        if (!blink) drawPlaneF(fr, p.x, p.y, ang, fl, fxw.mini > 0 ? 0.5 : 1);
        b.globalAlpha = 1;
      }
      drawPUAura(p, fxw, t, false); drawAbilityFx(p, t);
    } else if (crashPlane && !crashPlane.gone){ if (crashPlane.unfold) drawUnfold(crashPlane, t); else drawPlane(crashPlane.x, crashPlane.y, crashPlane.rot, 1); }
  }

  // particles
  for (const q of parts){ if (q.life > q.max * 0.6 && ((q.life * 30) | 0) & 1) continue; b.fillStyle = PAL[q.c]; const qx = SX(q.x), qy = SY(q.y); if (q.fe){ b.fillRect(qx, qy, 2, 1); if (((q.life * 6) | 0) & 1) b.fillRect(qx + 1, qy - 1, 1, 1); } else if (q.star){ b.fillRect(qx - 1, qy, 3, 1); b.fillRect(qx, qy - 1, 1, 3); } else b.fillRect(qx, qy, q.s, q.s); }

  // foreground tufts (parallax 1.3)
  b.fillStyle = C([23, 3, 1, 0]);
  if (zc !== 'd_clouds'){ const f = 1.3, gyF = Math.round(H + 1 + iy * f); if (gyF < H + 4) for (let k = Math.floor(rcX * f / 23); k * 23 < rcX * f + W + 23; k++){ const hh = hash(k + 999); if (hh < 0.5) continue; const x = Math.round(k * 23 - rcX * f + hh * 10); const hgt = 2 + Math.floor(hh * 5); b.fillRect(x, gyF - hgt, 1, hgt + 6); b.fillRect(x - 2, gyF - hgt + 2, 1, hgt + 6); b.fillRect(x + 2, gyF - hgt + 1, 1, hgt + 6); } }

  // launch meter
  if (state === 'launch'){
    const p = world.plane, mx = SX(p.x) - 22, bot = Math.min(H - 6, SY(p.y) + 16), top = bot - 40;
    b.fillStyle = PAL[0]; b.fillRect(mx - 2, top - 2, 10, 44);
    const zones = [[0, 0.35, 6], [0.35, 0.65, 9], [0.65, CFG.PERFECT, 10], [CFG.PERFECT, 1, 19]];
    for (const [a, z, c] of zones){ b.fillStyle = PAL[c]; const y1 = Math.round(bot - z * 40), y2 = Math.round(bot - a * 40); b.fillRect(mx, y1, 6, y2 - y1); }
    const my = Math.round(bot - meter * 40);
    b.fillStyle = PAL[0]; b.fillRect(mx - 3, my - 1, 12, 3); b.fillStyle = PAL[11]; b.fillRect(mx - 2, my, 10, 1); b.fillRect(mx + 9, my - 1, 1, 3); b.fillRect(mx + 10, my - 2, 1, 5);
  }

  // ---- compose to display ----
  dctx.globalCompositeOperation = 'source-over'; dctx.globalAlpha = 1;
  if (zoom !== 1 && world){ const zx = DX(world.plane.x), zy = DY(world.plane.y); dctx.setTransform(zoom, 0, 0, zoom, zx * (1 - zoom), zy * (1 - zoom)); }
  dctx.drawImage(buf, 0, 0, W + 1, H + 1, -fx * scale, (-1 + fy) * scale, (W + 1) * scale, (H + 1) * scale);

  // bloom
  dctx.globalCompositeOperation = 'lighter';
  if (phF < 2.6){ const r = 46 * scale; dctx.globalAlpha = 0.45; dctx.drawImage(glowSun, W * 0.72 * scale - r, (H * (0.16 + 0.26 * Math.min(phF, 2.4)) - iy * 0.02 + 1) * scale - r, r * 2, r * 2); }
  if (world && state !== 'title'){
    dctx.globalAlpha = 0.55;
    for (const c of world.coins){ if (c.got) continue; const x = DX(c.x); if (x < -40 || x > (W + 10) * scale) continue; const r = 9 * scale; dctx.drawImage(glowGold, x - r, DY(c.y) - r, r * 2, r * 2); }
    dctx.globalAlpha = 0.22 + 0.06 * Math.sin(t * 5);
    for (const d of world.drafts){ const x = DX(d.x); if (x > W * scale || x + d.w * scale < 0) continue; const top = DY(CFG.CEILING), bot = DY(0); dctx.drawImage(glowTeal, x - d.w * 0.4 * scale, top, d.w * 1.8 * scale, bot - top); }
    dctx.globalAlpha = 0.5;
    for (const o of world.obs){ if (o.kind === 'building' && o.ant && Math.sin(t * 5) > 0){ const r = 6 * scale; dctx.drawImage(glowRose, DX(o.ant) - r, DY(o.h + 9) - r, r * 2, r * 2); } }
  }
  if (nightF > 0.3 && world && state === 'fly' && world.pets.some(q => q.id === 'firefly')){ dctx.globalAlpha = 0.5 * nightF; const r = 70 * scale; dctx.drawImage(glowGold, DX(world.plane.x) - r, DY(world.plane.y) - r, r * 2, r * 2); }
  if (nightF > 0.3){ dctx.globalAlpha = 0.35; const r = 26 * scale; dctx.drawImage(glowCream, W * 0.22 * scale - r, (H * 0.16 + 1) * scale - r, r * 2, r * 2); }
  if (world && state !== 'title'){
    for (const u of world.pus){
      if (u.got) continue; const x = DX(u.x), y = DY(u.y); if (x < -60 * scale || x > (W + 60) * scale) continue;
      const leg = u.rar === 3, r = (leg ? 28 : 15) * scale;
      if (leg){ dctx.globalAlpha = 0.35 + 0.1 * Math.sin(t * 6); dctx.drawImage(glowGold, x - 22 * scale, -20 * scale, 44 * scale, y + 20 * scale); }
      dctx.globalAlpha = 0.5 + 0.15 * Math.sin(t * 4 + u.ph); dctx.drawImage(u.mystery ? glowGold : RAR_GLOW[u.rar], x - r, y - r, r * 2, r * 2);
    }
    const p = world.plane, fxw = world.fx, px = DX(p.x), py = DY(p.y);
    if (state === 'fly'){
      if (fxw.crane > 0){ dctx.globalAlpha = 0.6; const r = 34 * scale; dctx.drawImage(glowGold, px - r, py - r, r * 2, r * 2); }
      if (fxw.dragon > 0){ dctx.globalAlpha = 0.5; const r = 26 * scale; dctx.drawImage(glowRed, px - r, py - r, r * 2, r * 2); }
      if (fxw.rocket > 0){ dctx.globalAlpha = 0.6; const r = 14 * scale; dctx.drawImage(glowGold, DX(p.x - Math.cos(p.pitch) * 9) - r, DY(p.y - Math.sin(p.pitch) * 9) - r, r * 2, r * 2); }
      if (world.flags.shield){ dctx.globalAlpha = 0.35; const r = 18 * scale; dctx.drawImage(glowBlue, px - r, py - r, r * 2, r * 2); }
    }
  }
  dctx.globalAlpha = 1; dctx.globalCompositeOperation = 'source-over';
  dctx.setTransform(1, 0, 0, 1, 0, 0);
  // power-up screen tints
  if (craneK > 0.01){ dctx.globalAlpha = 0.16 * craneK; dctx.fillStyle = PAL[10]; dctx.fillRect(0, 0, cvs.width, cvs.height); }
  if (dragonK > 0.01){ dctx.globalAlpha = 0.1 * dragonK; dctx.fillStyle = PAL[22]; dctx.fillRect(0, 0, cvs.width, cvs.height); }
  if (slowK > 0.01){ dctx.globalAlpha = 0.12 * slowK; dctx.fillStyle = PAL[18]; dctx.fillRect(0, 0, cvs.width, cvs.height); }
  dctx.globalAlpha = 1;

  // world labels
  if (state !== 'title' && bestM > 5){ const x = DX(bestM * CFG.PX_PER_M); if (x > -100 && x < (W + 40) * scale) { dText('BEST', x + 7 * scale, DY(76), 5, PAL[11]); dText(bestM + 'm', x + 7 * scale, DY(69), 4, PAL[10]); } }
  for (let m = Math.max(100, Math.ceil(rcX / CFG.PX_PER_M / 100) * 100); m * CFG.PX_PER_M < rcX + W + 40; m += 100) dText(String(m), DX(m * CFG.PX_PER_M) + 0.5 * scale, DY(0) - 7 * scale, 2.6, PAL[0], true);
  if (noteP && state === 'fly') dText('who threw this?', DX(noteP.x), DY(noteP.y + 9), 3, PAL[11]);
  if (world && state !== 'title') for (const o of world.obs){ if (o.kind !== 'billboard') continue; const x = DX(o.bx + 17); if (x < -100 || x > (W + 60) * scale) continue; const txt = ADS[o.ad % ADS.length]; dText(txt, x, DY(o.ph + 9), Math.min(3.2, 30 / txt.length), PAL[0], true); }
  if (state === 'launch' && Math.sin(t * 9) > -0.3){ const p = world.plane; dText('TAP!', DX(p.x) - 19 * scale, DY(p.y) - 32 * scale, 5, PAL[11]); }

  // popups
  for (const pp of pops){
    const k = pp.t / pp.life, s = k < 0.15 ? 0.6 + 0.6 * easeOutBack(k / 0.15) : 1.2 - 0.2 * Math.min(1, (k - 0.15) * 4);
    dctx.globalAlpha = k > 0.7 ? Math.max(0, 1 - (k - 0.7) / 0.3) : 1;
    if (pp.screen) dText(pp.text, W * scale / 2, H * scale * (pp.sy || 0.34) - k * 8 * scale, 7 * pp.size * s, pp.color);
    else dText(pp.text, DX(pp.x), DY(pp.y) - k * 14 * scale, 5 * pp.size * s, pp.color);
  }
  dctx.globalAlpha = 1;

  // FX: scanlines, grain, vignette
  if (save.fx){
    dctx.fillStyle = scanPat; dctx.fillRect(0, 0, cvs.width, cvs.height);
    const gp = grainPats[(Math.random() * grainPats.length) | 0], ox = (Math.random() * 96) | 0, oy = (Math.random() * 96) | 0;
    dctx.globalAlpha = 0.045; dctx.translate(-ox, -oy); dctx.fillStyle = gp; dctx.fillRect(0, 0, cvs.width + 96, cvs.height + 96); dctx.setTransform(1, 0, 0, 1, 0, 0);
    dctx.globalAlpha = 1; dctx.drawImage(vignette, 0, 0, cvs.width, cvs.height);
  }
  drawPUHud();
  drawCombo();
  if (state === 'fly' && ghost){ const gp = ghostAt(run.time); if (gp && SX(gp.x) > -20 && SX(gp.x) < W + 20) dText('BEST', DX(gp.x), DY(gp.y + 10), 2.4, PAL[13]); }
  drawDebug();
  if (flash > 0){ dctx.globalAlpha = Math.min(0.6, flash); dctx.fillStyle = PAL[flashC]; dctx.fillRect(0, 0, cvs.width, cvs.height); dctx.globalAlpha = 1; }
}
function drawPlaneF(fr, x, y, ang, fl, sc){
  const n = ((Math.round(ang / (Math.PI * 2) * ROT_N) % ROT_N) + ROT_N) % ROT_N, img = fr[fl][n];
  if (sc === 1) b.drawImage(img, SX(x) - RS / 2, SY(y) - RS / 2);
  else { const s2 = Math.round(RS * sc); b.drawImage(img, SX(x) - (s2 >> 1), SY(y) - (s2 >> 1), s2, s2); }
}
function drawBubble(u, t){
  const cx = SX(u.x), cy = SY(u.y + Math.sin(t * 2.4 + u.ph) * 2);
  if (cx < -20 || cx > W + 20) return;
  const leg = u.rar === 3, rc = u.mystery ? 9 : RAR_C[u.rar];
  b.globalAlpha = 0.6; b.fillStyle = PAL[1]; disc(cx, cy, 7); b.globalAlpha = 1;
  for (const [x, y, a] of RING8){ b.fillStyle = PAL[leg ? RAINBOW[((a / 6.283 * 8 + t * 10) | 0) % 8] : (u.mystery && ((a * 2 + t * 6) | 0) & 1 ? 10 : rc)]; b.fillRect(cx + x, cy + y, 1, 1); }
  b.fillStyle = PAL[11]; b.fillRect(cx - 5, cy - 4, 1, 2); b.fillRect(cx - 4, cy - 5, 2, 1);
  b.drawImage(icon(u.mystery ? 'mystery' : u.id), cx - 4, cy - 4);
  if (leg) for (let i = 0; i < 4; i++){ if (((t * 8 + i) | 0) % 3 === 0) continue; const a = t * 1.6 + i * Math.PI / 2, sx = cx + Math.round(Math.cos(a) * 13), sy = cy + Math.round(Math.sin(a) * 13); b.fillStyle = PAL[i & 1 ? 11 : 10]; b.fillRect(sx - 1, sy, 3, 1); b.fillRect(sx, sy - 1, 1, 3); }
}
function drawBeam(u, t){
  const cx = SX(u.x), cy = SY(u.y); if (cx < -10 || cx > W + 10 || cy < 10) return;
  b.fillStyle = dpat(10, 5); b.fillRect(cx - 4, 0, 9, cy - 8);
  b.fillStyle = dpat(11, 9); b.fillRect(cx - 1, 0, 3, cy - 8);
  b.fillStyle = PAL[11]; for (let yy = ((t * 90) | 0) % 12; yy < cy - 10; yy += 12) b.fillRect(cx + (((yy / 12) | 0) & 1 ? -3 : 3), yy, 1, 3);
}
function edgeArrow(sy, ci, t){
  if (Math.sin(t * 10) < -0.3) return;
  const ay = clamp(sy, 14, H - 14), ax = W - 3;
  b.fillStyle = PAL[0]; for (let i = 0; i < 6; i++){ const h2 = 5 - i; b.fillRect(ax - 7 + i, ay - h2 - 1, 1, h2 * 2 + 3); }
  b.fillStyle = PAL[ci]; for (let i = 0; i < 5; i++){ const h2 = 4 - i; b.fillRect(ax - 6 + i, ay - h2, 1, h2 * 2 + 1); }
}
function drawPUAura(p, fx, t, behind){
  const cx = SX(p.x), cy = SY(p.y);
  if (behind){
    if (fx.tailwind > 0){ b.fillStyle = PAL[11]; for (let i = 0; i < 8; i++){ const ph = (t * 3 + hash(i * 7)) % 1, len = Math.round((6 + hash(i * 5) * 9) * (1 - ph)); if (len < 1) continue; b.fillRect(cx - 10 - Math.round(ph * 60), cy + Math.round((hash(i * 3) - 0.5) * 22), len, 1); } }
    if (fx.magnet > 0){ b.fillStyle = PAL[18]; for (let k = 0; k < 2; k++){ const r = 24 - ((t * 1.4 + k * 0.5) % 1) * 18; for (let i = 0; i < 16; i++){ const a = i / 16 * 6.283 + t; b.fillRect(cx + Math.round(Math.cos(a) * r), cy + Math.round(Math.sin(a) * r), 1, 1); } } }
    if (fx.rain > 0){ for (let i = 0; i < 3; i++){ const x = SX(p.x + 80 + i * 90) - ((t * 6) | 0) % 4, y = Math.max(10, SY(p.y + 105)); b.fillStyle = C([13, 13, 3, 3]); disc(x, y + 1, 7); disc(x - 8, y + 3, 5); disc(x + 8, y + 3, 5); b.fillStyle = C([12, 12, 14, 14]); disc(x - 1, y - 1, 5); b.fillStyle = PAL[20]; for (let k = 0; k < 4; k++) b.fillRect(x - 8 + k * 5, y + 8 + ((t * 40 + k * 7) | 0) % 10, 1, 2); } }
    return;
  }
  if (world.flags.shield){ for (const [x, y, a] of RING11){ if (((a * 3 + t * 8) | 0) % 5 === 0) continue; b.fillStyle = PAL[a > 3.6 && a < 4.6 ? 11 : 20]; b.fillRect(cx + x, cy + y, 1, 1); } }
  if (world.flags.belly){ b.fillStyle = PAL[7]; b.fillRect(cx - 3, cy + 4, 6, 1); b.fillStyle = PAL[6]; b.fillRect(cx - 2, cy + 5, 4, 1); }
}
function drawDragon(p, t){
  const N = 16, segs = [[p.x, p.y]];
  let lx = p.x, ly = p.y, acc = 0;
  for (let j = dragonPath.length - 1; j >= 0 && segs.length < N; j--){ const q = dragonPath[j]; acc += Math.hypot(q.x - lx, q.y - ly); lx = q.x; ly = q.y; while (acc >= 5 && segs.length < N){ acc -= 5; segs.push([q.x, q.y]); } }
  while (segs.length < N) segs.push([segs[segs.length - 1][0] - 4, segs[segs.length - 1][1]]);
  const pos = segs.map(([x, y], k) => [SX(x), SY(y + Math.sin(t * 9 - k * 0.7) * 2 * (k / N)), Math.round(lerp(5, 2, k / (N - 1)))]);
  b.fillStyle = PAL[0]; for (let k = N - 1; k >= 1; k--){ const [x, y, r] = pos[k]; disc(x, y, r + 1); }
  for (let k = N - 1; k >= 1; k--){
    const [x, y, r] = pos[k];
    b.fillStyle = PAL[22]; disc(x, y, r); b.fillStyle = PAL[6]; disc(x - 1, y - 1, Math.max(1, r - 2));
    b.fillStyle = PAL[9]; b.fillRect(x - 1, y + r - 1, 3, 1);
    if (!(k & 1)){ b.fillStyle = PAL[10]; b.fillRect(x, y - r - 2, 1, 2); b.fillRect(x - 1, y - r - 1, 1, 1); }
  }
  const [tx, ty] = pos[N - 1]; b.fillStyle = PAL[10]; b.fillRect(tx - 4, ty - 3, 2, 1); b.fillRect(tx - 5, ty - 2, 3, 1); b.fillRect(tx - 4, ty + 1, 2, 1); b.fillRect(tx - 5, ty + 2, 3, 1);
  drawPlaneF(spriteFrames('dragon', DRAGON_G, DRAGON_M, 0), p.x, p.y, p.pitch, ((t * 6) | 0) & 1, 1);
}
// HUD: active power-ups as small icons with countdown bars, top-left under the distance
function drawPUHud(){
  if (!world || state !== 'fly') return;
  const items = [];
  for (const u of POWERUPS){ const v = world.fx[u.id]; if (v > 0) items.push([u, v / (world.fxMax[u.id] || 1), v]); }
  if (world.flags.shield) items.push([PU_BY.shield, 1, 99]);
  if (world.flags.belly) items.push([PU_BY.belly, 1, 99]);
  if (!items.length) return;
  const u = Math.max(2, Math.round(2.4 * dpr)), sz = 13 * u;
  let x = Math.round(14 * dpr); const y = hudY;
  for (const [def, f, rem] of items){
    const col = PAL[RAR_C[def.rar]];
    dctx.fillStyle = PAL[0]; dctx.fillRect(x + u, y, sz - 2 * u, sz + 4 * u); dctx.fillRect(x, y + u, sz, sz + 2 * u);
    dctx.fillStyle = PAL[2]; dctx.fillRect(x + u, y + u, sz - 2 * u, sz - 2 * u);
    if (!(rem < 1.5 && (((realT * 8) | 0) & 1))) dctx.drawImage(icon(def.id), x + 2 * u, y + 2 * u, 9 * u, 9 * u);
    dctx.fillStyle = PAL[3]; dctx.fillRect(x + u, y + sz, sz - 2 * u, 2 * u);
    dctx.fillStyle = col; dctx.fillRect(x + u, y + sz, Math.max(u, Math.round((sz - 2 * u) * clamp(f, 0, 1))), 2 * u);
    x += sz + 3 * u;
  }
}
function easeOutBack(x){ const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); }
function dText(str, x, y, sizeGamePx, color, noShadow){
  const size = Math.max(8, Math.round(sizeGamePx * scale));
  dctx.font = `${size}px "Press Start 2P", ui-monospace, monospace`; dctx.textAlign = 'center'; dctx.textBaseline = 'middle';
  if (!noShadow){ const o = Math.max(2, Math.round(size / 7)); dctx.fillStyle = PAL[0]; dctx.fillText(str, x + o, y + o); }
  dctx.fillStyle = color; dctx.fillText(str, x, y);
}

