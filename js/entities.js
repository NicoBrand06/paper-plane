// Paper Plane — entities.js
// Pure simulation (no DOM): world generation, hazards, physics, power-ups, abilities, pets. Loads after data.js.
'use strict';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
function makeRng(seed){ let s = (seed >>> 0) || 0x9e3779b9; return function(){ s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

// pd = this plane's save data {st:{launch,lift,speed,stall,dur}, ab:{cd,pow,u1,u2}}; acct = workshop {magnet,pudur}; pets = [{id,lv}]
function buildStats(id, pd, acct, pets){
  const P = PLANES[id] || (id === 'comet' ? DAILY.PLANE : PLANES.dart); pd = pd || {}; acct = acct || {}; pets = pets || [];   // (the Comet, for Daily Flight, is not a Hangar plane)
  const st = pd.st || {}, L = k => st[k] || 0, pet = {}; for (const q of pets) pet[q.id] = q.lv || 1;
  const lift = 1 + (pet.butterfly ? PETS.butterfly.k(pet.butterfly) : 0);
  return {
    id, drag: P.drag * (1 - STAT_FX.liftDrag * L('lift')) / lift,
    turn: P.turn * (1 + STAT_FX.liftTurn * L('lift')) * Math.sqrt(lift),
    grav: P.grav, pitch: P.pitch, vmax: P.vmax * (1 + STAT_FX.speed * L('speed')), wobble: P.wobble,
    stallSpeed: CFG.STALL_SPEED * P.stall * (1 - STAT_FX.stallSpeed * L('stall')),
    stallTime: CFG.STALL_TIME * (1 - STAT_FX.stallTime * L('stall')),
    launch: P.launch * (1 + STAT_FX.launch * L('launch')),
    hitMul: 1 - STAT_FX.durHit * L('dur'), hp: (P.hp || 1) + (L('dur') >= ECON.STAT_MAX ? 1 : 0),
    gustRes: P.gustRes || 1,
    coinMul: (P.coinMul || 1) * (1 + (pet.firefly ? PETS.firefly.k(pet.firefly) : 0)),
    comboMax: HAZ.COMBO_MAX + (pet.fox ? PETS.fox.k(pet.fox) : 0), comboWin: HAZ.COMBO_WINDOW + (pet.fox ? 0.08 * pet.fox : 0),
    owl: 1 + (pet.owl ? PETS.owl.k(pet.owl) : 0), puppy: pet.puppy ? PETS.puppy.k(pet.puppy) : 0,
    magnet: Math.max(acct.magnet ? 10 + acct.magnet * 9 : 0, P.magnet || 0),
    puDur: 1 + PU.DUR_PER_LV * (acct.pudur || 0),
    ab: abilityParams(P.ab, pd.ab), pets,
  };
}
function launchSpeed(m, S){ return lerp(CFG.LAUNCH_MIN, CFG.LAUNCH_MAX, m) * S.launch * (m >= CFG.PERFECT ? CFG.PERFECT_BONUS : 1); }
function makePlane(S){ return {x:CFG.LAUNCH_X, y:CFG.LAUNCH_ALT, v:0, a:CFG.LAUNCH_ANGLE, pitch:CFG.LAUNCH_ANGLE, stall:0, wvy:0, gust:0, inDraft:false, alive:true, stats:S, rel:0, inv:0, vcap:0}; }

// opt: {legend:bool, legendKind:'crane'|'dragon', legendAt:seconds, noPU:bool, daily:ZONES index of the Daily Flight theme}
function makeWorld(seed, S, opt){
  opt = opt || {};
  const pr = makeRng((seed ^ 0x5bd1e995) >>> 0);
  const wd = {rng:makeRng(seed), time:0, obs:[], coins:[], drafts:[], gusts:[], events:[], nextX:120, lastDraftX:-150, idc:1,
    plane:makePlane(S), coinsRun:0, nearMisses:0, maxM:0, lastMile:0, crashKind:'', scoreX:0,
    prng:pr, zseq:[{z:opt.daily != null ? opt.daily : 0, lap:0}], daily:opt.daily != null ? opt.daily : null, showers:[], cometT:0, zoneI:0, nearCombo:0, lastNear:-9, maxCombo:0, highT:0, cloudDone:false, forceSecret:!!opt.secret, pus:[], fx:{}, fxMax:{}, flags:{shield:false, belly:false}, wing:null, combo:0, comboT:0, rainAcc:0, got:[], noPU:!!opt.noPU,
    puT:lerp(PU.FIRST_MIN, PU.FIRST_MAX, pr()),
    legendAt:opt.legend ? (opt.legendAt != null ? opt.legendAt : lerp(PU.LEGEND_MIN_T, PU.LEGEND_MAX_T, pr())) : -1, legendKind:opt.legendKind || '',
    ab:null, bullets:[], bombs:[], hover:0, burn:0, hyper:0, midas:0, flare:0, cloak:0, shadow:0, spin:0, hp:S.hp, puppy:S.puppy, coinFrac:0, kills:0, dirty:false,
    pets:S.pets.map((q, i) => ({id:q.id, lv:q.lv, x:-20 - i * 9, y:60, t:PETS[q.id].k ? (q.id === 'drone' || q.id === 'dragon' ? PETS[q.id].k(q.lv) * 0.5 : 0) : 0}))};
  wd.ab = makeAbility(S);
  genWorld(wd, 900);
  return wd;
}

// ---------- power-ups ----------
function rollPU(r, w){
  let x = r() * (w[0] + w[1] + w[2]), rar = 0;
  while (rar < 2 && x >= w[rar]){ x -= w[rar]; rar++; }
  const pool = POWERUPS.filter(u => u.rar === rar);
  return pool[(r() * pool.length) | 0].id;
}
function clearance(wd, x, y){
  let m = 99;
  for (const o of wd.obs){ if (o.x1 < x - 20 || o.x0 > x + 20) continue; for (const s of o.shapes){ const d = shapeDist(s, x, y); if (d < m) m = d; } }
  return m;
}
function spawnPU(wd, forced){
  const r = wd.prng, p = wd.plane, legend = !!forced;
  let x = p.x + (legend ? PU.LEGEND_AHEAD : PU.AHEAD) + r() * 60, y;
  const risky = !legend && r() < PU.RISKY;
  if (risky){
    const near = wd.obs.filter(o => o.x1 > x - 60 && o.x0 < x + 60 && o.kind !== 'bird');
    if (near.length && r() < 0.65){
      const o = near[(r() * near.length) | 0];
      if (o.kind === 'kite'){ x = o.bx; y = o.by + (r() < 0.5 ? -14 : 14); }
      else { x = (o.x0 + o.x1) / 2; y = o.top + 9; }
    } else y = 185 + r() * 45;   // way up high: needs a big climb or an updraft
  } else y = legend ? clamp(p.y + (r() - 0.5) * 20, 50, 140) : clamp(p.y + (r() - 0.5) * 50, 35, 150);
  for (let i = 0; i < 14 && clearance(wd, x, y) < 9; i++) y += 6;
  y = Math.min(y, CFG.CEILING - 12);
  const mystery = !legend && r() < PU.MYSTERY;
  const id = forced || (mystery ? '' : rollPU(r, risky ? PU.W_RISKY : PU.W_SAFE));
  const u = {x, y, id, mystery, rar:mystery ? -1 : PU_BY[id].rar, got:false, ph:r() * 6, risky};
  wd.pus.push(u);
  if (legend) wd.events.push({type:'legendSpawn', id, x, y});
  return u;
}
function applyPU(wd, id){
  const p = wd.plane, def = PU_BY[id], d = def.dur * p.stats.puDur;
  wd.got.push(id);
  switch (id){
    case 'updraft': p.wvy = Math.max(p.wvy, 0) + PU.BOTTLE_VY; p.stall = 0; p.v = Math.max(p.v, 80); break;
    case 'shield': wd.flags.shield = true; break;
    case 'belly': wd.flags.belly = true; break;
    case 'wingman': if (!wd.wing) wd.wing = {x:p.x - 16, y:p.y + 8, a:0}; // falls through to set its timer
    default: wd.fx[id] = d; wd.fxMax[id] = d;   // picking one you already have resets its timer
  }
  if (id === 'crane' || id === 'dragon') p.stall = 0;
}
function stepPowerups(wd, dt){
  const p = wd.plane, fx = wd.fx, r = wd.prng;
  const tk = fx.slowmo > 0 ? 1 / PU.SLOWMO : 1;   // timers count real seconds while slow-mo slows the world
  for (const k in fx){
    if (fx[k] <= 0) continue;
    fx[k] -= dt * tk;
    if (fx[k] <= 0){
      fx[k] = 0; wd.events.push({type:'puEnd', id:k, x:p.x, y:p.y});
      if (k === 'crane' || k === 'dragon') p.inv = Math.max(p.inv, PU.LEGEND_GRACE);   // never ends unfairly
      if (k === 'wingman') wd.wing = null;
      if (k === 'dragon') wd.combo = 0;
    }
  }
  if (wd.combo && (wd.comboT += dt) > 3) wd.combo = 0;
  if (wd.wing){
    const w = wd.wing, ox = w.x, oy = w.y, k = 1 - Math.exp(-5 * dt);
    w.x += (p.x - 17 - w.x) * k; w.y += (p.y + 10 + Math.sin(wd.time * 2.6) * 4 - w.y) * k;
    if (w.x - ox > 0.01) w.a = Math.atan2(w.y - oy, w.x - ox);
  }
  if (fx.rain > 0){
    wd.rainAcc += dt * PU.RAIN_RATE;
    while (wd.rainAcc >= 1){ wd.rainAcc -= 1; wd.coins.push({x:p.x + 50 + r() * 260, y:Math.min(CFG.CEILING - 5, p.y + 75 + r() * 35), got:false, ph:r() * 6, vx:0, vy:-PU.RAIN_FALL, g:0, phys:true}); }
  }
  if (wd.noPU) return;
  if (!(fx.crane > 0 || fx.dragon > 0)){ wd.puT -= dt; if (wd.puT <= 0){ spawnPU(wd, null); wd.puT = lerp(PU.GAP_MIN, PU.GAP_MAX, r()); } }
  if (wd.legendAt >= 0 && wd.time >= wd.legendAt){ wd.legendAt = -1; spawnPU(wd, wd.legendKind || (r() < 0.5 ? 'crane' : 'dragon')); }
  for (const u of wd.pus){
    if (u.got) continue;
    const dx = p.x - u.x, dy = p.y - u.y, d2 = dx * dx + dy * dy, pr = u.rar === 3 ? PU.PULL_R_LEGEND : PU.PULL_R;
    if (d2 < pr * pr && d2 > 1){ const d = Math.sqrt(d2), k = Math.min(d, 150 * dt) / d; u.x += dx * k; u.y += dy * k; }
    if (d2 < PU.PICK_R * PU.PICK_R){
      u.got = true;
      const id = u.mystery ? rollPU(r, PU.W_MYSTERY) : u.id;
      applyPU(wd, id);
      wd.events.push({type:'pu', id, mystery:u.mystery, x:u.x, y:u.y});
    }
  }
}
function bouncePlane(p, vy){
  p.y = Math.max(p.y, 2); p.a = p.pitch = Math.max(0.4, Math.abs(p.a) * 0.8); p.v = Math.max(p.v, 115);
  p.wvy = Math.max(p.wvy, vy); p.rel = 0; p.stall = 0;
}
// shield / wingman / rubber belly: each saves you at most once
function rescue(wd, ground){
  const p = wd.plane; let by = '', wx = 0, wy = 0;
  if (ground && wd.flags.belly){ wd.flags.belly = false; by = 'belly'; }
  else if (wd.flags.shield){ wd.flags.shield = false; by = 'shield'; }
  else if (wd.wing){ by = 'wingman'; wx = wd.wing.x; wy = wd.wing.y; wd.wing = null; wd.fx.wingman = 0; }
  else if (wd.puppy > 0){ wd.puppy--; by = 'puppy'; }
  else if (wd.hp > 1){ wd.hp--; by = 'armor'; }
  else return false;
  p.inv = Math.max(p.inv, PU.SAVE_INV);
  if (ground) bouncePlane(p, by === 'belly' ? PU.BELLY_VY : 70);
  else { p.wvy = Math.max(p.wvy, 40); p.stall = 0; }
  wd.events.push({type:'saved', by, x:p.x, y:p.y, wx, wy});
  return true;
}
function smash(wd, o){
  const p = wd.plane, r = wd.prng;
  o.smashed = true; wd.combo++; wd.comboT = 0;
  for (let i = 0; i < PU.SMASH_COINS; i++) wd.coins.push({x:p.x + 6, y:p.y, got:false, ph:r() * 6, vx:(r() - 0.3) * 160, vy:40 + r() * 100, g:150, phys:true});
  wd.events.push({type:'smash', x:p.x, y:p.y, kind:o.kind, combo:wd.combo});
}

// ---------- abilities, pets, bullets & bombs ----------
const BIRDISH = {bird:1, gull:1, crow:1, eagle:1};
const SHOOTABLE = {bird:1, gull:1, crow:1, eagle:1, shot:1, drone:1};
const BURNABLE = {bird:1, gull:1, crow:1, eagle:1, shot:1, drone:1, kite:1, balloon:1, power:1, tree:1, billboard:1, heli:1, sat:1, thrower:1};
function makeAbility(S){ const A = S.ab; return {id:A.id, charges:A.charges, max:A.charges, regenT:0, gapT:0, uses:0, chain:0, lastRoll:-9, maxChain:0}; }
function giveCoins(wd, n, x, y, silent){
  const v = n * wd.plane.stats.coinMul + wd.coinFrac, k = Math.floor(v);
  wd.coinFrac = v - k; wd.coinsRun += k;
  if (k > 0 && !silent) wd.events.push({type:'coin', x, y, n:k});
  return k;
}
function kill(wd, o, by, x, y){
  if (o.smashed) return;
  o.smashed = true; wd.dirty = true; wd.kills++;
  if (o.golden){ wd.coinsRun += HAZ.GOLDEN_COINS; wd.events.push({type:'golden', x:o.x, y:o.y}); }
  else giveCoins(wd, 1, o.x != null ? o.x : x, o.y != null ? o.y : y);
  wd.events.push({type:'kill', by, kind:o.kind, x:o.x != null ? o.x : x, y:o.y != null ? o.y : y, o});
}
function nearestAhead(wd, pred, range, behind){
  const p = wd.plane; let best = null, bd = 1e9;
  for (const o of wd.obs){ if (o.smashed || !pred(o)) continue; const ox = o.x != null ? o.x : (o.x0 + o.x1) / 2, oy = o.y != null ? o.y : (o.top || 10) * 0.5; const dx = ox - p.x; if (dx < -(behind || 0) || dx > range) continue; const d = Math.hypot(dx, oy - p.y); if (d < bd){ bd = d; best = o; } }
  return best;
}
// returns true if the ability fired
function useAbility(wd){
  const p = wd.plane, S = p.stats, A = S.ab, st = wd.ab;
  if (!p.alive || st.charges < 1 || st.gapT > 0 || wd.fx.crane > 0 || wd.fx.dragon > 0) return false;
  st.charges--; st.gapT = A.gap; st.uses++;
  const ev = {type:'ability', id:A.id, x:p.x, y:p.y};
  switch (A.id){
    case 'flip': p.inv = Math.max(p.inv, A.dur); p.wvy = Math.max(p.wvy, 0) + A.pow; p.stall = 0; p.v += 6 * A.u1; wd.spin = 0.4; break;
    case 'thermal': wd.hover = A.dur; p.stall = 0; break;
    case 'burner': wd.burn = A.dur; p.stall = 0; break;
    case 'guns': {
      const n = A.u1 >= 4 ? 5 : A.u1 > 0 ? 3 : 1, spd = 330 + p.v;
      for (let i = 0; i < n; i++){ const a = p.pitch + (i - (n - 1) / 2) * (0.1 + 0.015 * A.u1); wd.bullets.push({x:p.x + Math.cos(p.pitch) * 7, y:p.y + Math.sin(p.pitch) * 7, vx:Math.cos(a) * spd, vy:Math.sin(a) * spd, pierce:A.u2, life:0.9, hit:{}}); }
      break;
    }
    case 'roll': {
      p.inv = Math.max(p.inv, A.dur); wd.spin = 0.32;
      st.chain = wd.time - st.lastRoll < 2.5 ? st.chain + 1 : 1; st.lastRoll = wd.time; st.maxChain = Math.max(st.maxChain, st.chain);
      if (st.chain > 1) ev.coins = giveCoins(wd, (st.chain - 1) * (A.pow + A.u1), p.x, p.y, true);
      ev.chain = st.chain; break;
    }
    case 'bombs': wd.bombs.push({x:p.x, y:p.y - 3, vx:p.v * Math.cos(p.a) * 0.7, vy:Math.min(0, p.v * Math.sin(p.a)) - 10}); break;
    case 'flap': p.wvy = Math.max(p.wvy, 0) * 0.3 + A.pow; p.stall = 0; p.v = Math.max(p.v, 70); p.a = Math.max(p.a, 0.1); break;
    case 'cloak': wd.cloak = A.dur; wd.shadow = 0.4 * A.u1; break;
    case 'pulse': {
      const R = A.pow, Rb = A.u1 ? R * (0.3 + 0.1 * A.u1) : 0;
      for (const o of wd.obs){ if (o.smashed || o.x == null) continue; const d = Math.hypot(o.x - p.x, o.y - p.y); if ((o.kind === 'shot' && d < R) || ((BIRDISH[o.kind] || o.kind === 'drone') && d < Rb)) kill(wd, o, 'pulse'); }
      ev.r = R; break;
    }
    case 'hyper': {
      wd.hyper = A.dur; p.stall = 0;
      if (A.u1){ const R = 15 + 10 * A.u1; for (const o of wd.obs) if (!o.smashed && (BIRDISH[o.kind] || o.kind === 'shot') && Math.hypot(o.x - p.x, o.y - p.y) < R) kill(wd, o, 'boom'); ev.r = R; }
      break;
    }
    case 'midas': wd.midas = A.dur; break;
    case 'flare': wd.flare = A.dur; p.inv = Math.max(p.inv, A.dur); break;
    case 'comet': wd.hyper = A.dur; wd.cometT = A.dur; p.stall = 0; break;   // Daily Flight: hyperdrive-style boost + coin pull
  }
  wd.events.push(ev);
  return true;
}
function stepAbility(wd, dt){
  const p = wd.plane, S = p.stats, A = S.ab, st = wd.ab;
  if (A.regen > 0 && st.charges < st.max){ st.regenT += dt; if (st.regenT >= A.regen){ st.regenT = 0; st.charges++; wd.events.push({type:'charge', x:p.x, y:p.y}); } }
  if (st.gapT > 0) st.gapT -= dt;
  for (const k of ['hover', 'burn', 'hyper', 'midas', 'flare', 'cloak', 'shadow', 'spin', 'cometT']) if (wd[k] > 0) wd[k] = Math.max(0, wd[k] - dt);
  // pellets
  for (let i = wd.bullets.length - 1; i >= 0; i--){
    const q = wd.bullets[i]; q.life -= dt; q.x += q.vx * dt; q.y += q.vy * dt;
    let dead = q.life <= 0 || q.y < 0;
    if (!dead) for (const o of wd.obs){
      if (o.smashed || !SHOOTABLE[o.kind] || q.hit[o.id] || q.x < o.x0 - 4 || q.x > o.x1 + 4) continue;
      if (Math.hypot(o.x - q.x, o.y - q.y) < (o.hr || 3) + 3){ q.hit[o.id] = 1; kill(wd, o, 'gun'); if (q.pierce-- <= 0){ dead = true; break; } }
    }
    if (dead) wd.bullets.splice(i, 1);
  }
  // ink bombs
  for (let i = wd.bombs.length - 1; i >= 0; i--){
    const q = wd.bombs[i]; q.vy -= 170 * dt; q.vx *= Math.exp(-0.6 * dt); q.x += q.vx * dt; q.y += q.vy * dt;
    for (const o of wd.obs){ if (!o.smashed && BIRDISH[o.kind] && Math.hypot(o.x - q.x, o.y - q.y) < 6) kill(wd, o, 'bomb'); }
    if (q.y <= 1){
      const R = A.pow + 5 * A.u1;
      for (const o of wd.obs) if (!o.smashed && (o.kind === 'thrower' || o.kind === 'shot') && Math.abs((o.x != null ? o.x : o.x0) - q.x) < R && (o.y || 0) < R) kill(wd, o, 'bomb');
      wd.events.push({type:'bomb', x:q.x, y:0, r:R}); wd.bombs.splice(i, 1);
    }
  }
  // pets
  const pets = S.pets;
  for (let i = 0; i < wd.pets.length; i++){
    const q = wd.pets[i], k = 1 - Math.exp(-6 * dt);
    let tx = p.x - 13 - i * 9, ty = p.y + 9 + Math.sin(wd.time * 3 + i * 2) * 3;
    if (q.id === 'hummingbird'){
      const R = PETS.hummingbird.k(q.lv);
      if (!q.tgt || q.tgt.got){ q.tgt = null; let bd = R; for (const c of wd.coins){ if (c.got) continue; const d = Math.hypot(c.x - p.x, c.y - p.y); if (d < bd){ bd = d; q.tgt = c; } } }
      if (q.tgt){ const c = q.tgt, d = Math.hypot(c.x - q.x, c.y - q.y); if (d < 4){ c.got = true; giveCoins(wd, wd.coinMulNow || 1, c.x, c.y); q.tgt = null; } else { const s = Math.min(d, 260 * dt) / d; q.x += (c.x - q.x) * s; q.y += (c.y - q.y) * s; } continue; }
    }
    if (q.id === 'drone' || q.id === 'dragon'){
      q.t -= dt;
      if (q.t <= 0){
        const tgt = nearestAhead(wd, o => q.id === 'drone' ? BIRDISH[o.kind] : BURNABLE[o.kind], q.id === 'drone' ? 170 : 150);
        if (tgt){ wd.events.push({type:'petFire', id:q.id, x:q.x, y:q.y, tx:tgt.x != null ? tgt.x : (tgt.x0 + tgt.x1) / 2, ty:tgt.y != null ? tgt.y : (tgt.top || 20) * 0.6}); kill(wd, tgt, q.id); q.t = PETS[q.id].k(q.lv); }
        else q.t = 0.4;
      }
    }
    q.x += (tx - q.x) * k; q.y += (ty - q.y) * k;
  }
}
// ground throwers: wind up ("!"), then lob a water balloon where you're going to be
function spawnThrower(wd, x, r, d){
  const bx = x + 12, o = {kind:'thrower', mover:true, x:bx, y:5, bx, st:0, warn:0, cd:0, throws:1 + (r() < d ? 1 : 0), d, sub:(r() * 3) | 0, top:12, shapes:[{t:'r', x:bx - 2, y:0, w:5, h:9}]};
  o.x0 = bx - 4; o.x1 = bx + 5; addObs(wd, o);
  return 30;
}
function throwShot(wd, o){
  const p = wd.plane, T = HAZ.THROW_T, err = lerp(HAZ.THROW_ERR, 8, o.d), sp = p.v * ZONES[wd.zcur || 0].speed;
  const tx = p.x + sp * Math.cos(p.a) * T + (wd.prng() - 0.5) * err, ty = clamp(p.y + sp * Math.sin(p.a) * T * 0.6 + (wd.prng() - 0.5) * err, 8, 220);
  const sx = o.x + 2, sy = 11, vx = (tx - sx) / T, vy = (ty - sy + 0.5 * HAZ.SHOT_G * T * T) / T;
  const s = {kind:'shot', mover:true, x:sx, y:sy, vx, vy, hr:2.6, life:3, from:o.id, shapes:[{t:'c', x:sx, y:sy, r:2.6}]};
  s.x0 = sx - 4; s.x1 = sx + 4; addObs(wd, s);
  wd.events.push({type:'throw', x:sx, y:sy});
}

// ---------- world generation ----------
function addCoin(wd, x, y){ wd.coins.push({x, y: clamp(y, 10, CFG.CEILING - 10), got:false, ph:(x * 0.37) % 6}); }
function arcCoins(wd, x0, x1, yb, n){ for (let i = 0; i < n; i++){ const t = i / (n - 1); addCoin(wd, lerp(x0 - 8, x1 + 8, t), yb + 10 * Math.sin(t * Math.PI)); } }
function addObs(wd, o){ o.id = wd.idc++; o.minD = 99; o.done = false; wd.obs.push(o); }

function spawnDraft(wd, x, r, d){
  const w = Math.round(42 + r() * 24 - d * 8);
  wd.drafts.push({x, w, id: wd.idc++});
  for (let i = 0; i < 5; i++) addCoin(wd, x + w / 2, 44 + i * 24);
  wd.lastDraftX = x;
  return w;
}
// Daily Flight: a big arch of coins, and a cloud that rains coins when you fly under it
function spawnCoinArch(wd, x, r){
  const n = DAILY.ARCH_N, R = DAILY.ARCH_R, cy = 40 + r() * 110;
  for (let i = 0; i < n; i++){ const a = Math.PI * (1 - i / (n - 1)); addCoin(wd, x + R + Math.cos(a) * R, cy + Math.sin(a) * R * 0.8); }
  return R * 2 + 10;
}
function spawnShower(wd, x, r){ wd.showers.push({x, y:150 + r() * 50, done:false}); return 60; }
function spawnCoinWave(wd, x, r){
  const n = 7, y0 = 50 + r() * 90, amp = 8 + r() * 14;
  for (let i = 0; i < n; i++) addCoin(wd, x + i * 15, y0 + Math.sin(i * 0.8) * amp);
  return n * 15;
}
function zoneSlot(wd, x){
  const s = Math.max(0, Math.floor(x / CFG.PX_PER_M / ZONE.LEN_M));
  while (wd.zseq.length <= s){
    if (wd.daily != null){ wd.zseq.push({z:wd.daily, lap:Math.floor(wd.zseq.length * ZONE.LEN_M / DAILY.LAP_M)}); continue; }   // Daily Flight: one theme, faster every DAILY.LAP_M
    const prev = wd.zseq[wd.zseq.length - 1]; let z, lap = prev.lap;
    if (prev.z === 5){ if (wd.plane.y > ZONE.SECRET_ALT || wd.forceSecret) z = 6; else { z = 0; lap++; } }
    else if (prev.z === 6){ z = 0; lap++; }
    else z = prev.z + 1;
    wd.zseq.push({z, lap});
  }
  return wd.zseq[s];
}
function difficulty(x, lap){ return lap ? 1 : Math.pow(clamp(x / CFG.PX_PER_M / CFG.DIFF_RAMP_M, 0, 1), 0.85); }

// ---------- procedural buildings ----------
const HOUSE_STYLES = ['brick', 'victorian', 'victorian', 'church', 'watertower', 'garden', 'diner'];
const TOWER_STYLES = ['glass', 'glass', 'brick', 'garage', 'construction', 'radio', 'pool', 'garden'];
function spawnStyled(wd, x, r, d, style){
  let w, h, top, shapes = [], extra = {};
  const R = (a, b) => a + r() * (b - a);
  switch (style){
    case 'brick':      w = Math.round(R(24, 40)); h = 4 + 9 * Math.round(R(3, 5 + d * 4)); shapes.push({t:'r', x:0, y:0, w, h}); top = h; break;
    case 'victorian':  w = Math.round(R(26, 34)); h = Math.round(R(24, 36)); { const rh = 12; for (let i = 0; i < 3; i++){ const iw = w - 6 - i * 8; shapes.push({t:'r', x:(w - iw) / 2, y:h + i * 4, w:iw, h:4}); } shapes.push({t:'r', x:0, y:0, w, h}); top = h + rh; extra.turret = r() < 0.5; if (extra.turret){ shapes.push({t:'r', x:w - 7, y:h, w:6, h:16}); top = h + 22; } } break;
    case 'church':     w = Math.round(R(24, 30)); h = Math.round(R(22, 28)); shapes.push({t:'r', x:0, y:0, w, h}, {t:'r', x:w / 2 - 3, y:h, w:6, h:24}); top = h + 30; break;
    case 'watertower': w = 22; h = Math.round(R(30, 42)); shapes.push({t:'r', x:8, y:0, w:6, h}, {t:'c', x:11, y:h + 9, r:9}); top = h + 20; break;
    case 'garden': case 'pool': w = Math.round(R(30, 44)); h = 4 + 9 * Math.round(R(2 + d * 3, 4 + d * 8)); shapes.push({t:'r', x:0, y:0, w, h}); top = h + 4; break;
    case 'diner':      w = Math.round(R(42, 54)); h = Math.round(R(18, 22)); shapes.push({t:'r', x:0, y:0, w, h}, {t:'r', x:8, y:h + 3, w:26, h:8}); top = h + 12; extra.neon = (r() * 4) | 0; break;
    case 'glass':      w = Math.round(R(26, 40)); h = Math.round(Math.min(170, R(70, 110) + d * 50)); shapes.push({t:'r', x:0, y:0, w, h}); top = h; if (r() < 0.4){ shapes.push({t:'r', x:w / 2 - 1, y:h, w:2, h:14}); top = h + 14; extra.spire = true; } break;
    case 'garage':     w = Math.round(R(52, 70)); h = 4 + 8 * Math.round(R(3, 5)); shapes.push({t:'r', x:0, y:0, w, h}); top = h; break;
    case 'radio':      w = 14; h = Math.round(R(90, 130 + d * 20)); shapes.push({t:'r', x:0, y:0, w:14, h:10}, {t:'r', x:6, y:10, w:2, h:h - 10}); top = h; break;
    case 'lighthouse': w = 16; h = Math.round(R(66, 90)); shapes.push({t:'r', x:2, y:0, w:12, h}, {t:'r', x:3, y:h, w:10, h:10}); top = h + 14; break;
    case 'construction': {
      w = 34; h = 9 * Math.round(R(4, 7)); shapes.push({t:'r', x:0, y:0, w, h});
      const mh = h + 44, jx0 = -26, jx1 = w + 2, cl = Math.round(R(16, 26));
      shapes.push({t:'r', x:w - 5, y:0, w:3, h:mh}, {t:'r', x:jx0, y:mh - 2, w:jx1 - jx0, h:2});
      extra.mh = mh; extra.jx0 = jx0; extra.cl = cl; extra.hookX = Math.round(R(jx0 + 6, w - 12));
      shapes.push({t:'l', x1:0, y1:0, x2:0, y2:0, r:0.4}, {t:'c', x:0, y:0, r:2.5});   // cable + swinging hook (moved every frame)
      top = mh; extra.mover = true; break;
    }
    default: return spawnStyled(wd, x, r, d, 'brick');
  }
  let bx = x;
  if (top > 95 && x - wd.lastDraftX > 140){ bx = x + spawnDraft(wd, x, r, d) + 50; }
  for (const s of shapes) if (s.t === 'l'){} else s.x += bx;
  const o = Object.assign({kind:'building', style, x0:bx + Math.min(0, extra.jx0 || 0), x1:bx + w, bx, w, h, shapes, top, seed:(r() * 1e6) | 0, ph:r() * 6}, extra);
  if (!['radio', 'watertower', 'construction', 'church', 'lighthouse'].includes(style) && r() < 0.3){ const ax = bx + Math.round(w * (0.2 + r() * 0.6)); o.shapes.push({t:'r', x:ax, y:o.top, w:1, h:9}); o.ant = ax; o.antY = o.top; o.top += 9; }
  addObs(wd, o);
  if (r() < 0.8) arcCoins(wd, bx, bx + w, o.top + 14, 4);
  return bx - x + w;
}
function spawnTrees(wd, x, r, d, pine){
  const n = 1 + Math.floor(r() * (1.6 + d * 2));
  const o = {kind:'tree', pine:!!pine, x0:x, x1:x, shapes:[], trees:[]};
  let cx = x + 10, top = 0;
  for (let i = 0; i < n; i++){
    const th = 12 + r() * 14 + d * 14, cr = 7 + r() * 5 + d * 2, cy = th + cr * 0.7;
    if (pine){ o.shapes.push({t:'r', x:cx - 1.5, y:0, w:3, h:th}, {t:'c', x:cx, y:th + cr * 0.5, r:cr * 0.8}, {t:'c', x:cx, y:th + cr * 1.4, r:cr * 0.45}); top = Math.max(top, th + cr * 2.2); }
    else { o.shapes.push({t:'r', x:cx - 1.5, y:0, w:3, h:th}, {t:'c', x:cx, y:cy, r:cr}); top = Math.max(top, cy + cr); }
    o.trees.push({cx, th, cr, cy});
    o.x1 = cx + cr; cx += cr * 2 + 6 + r() * 14;
  }
  o.x0 = x + 10 - 14; o.top = top;
  addObs(wd, o);
  if (r() < 0.75) arcCoins(wd, o.x0, o.x1, top + 14, 5);
  return cx - x;
}
function spawnPower(wd, x, r, d){
  const span = Math.round(100 + r() * 30), ph = Math.round(46 + r() * 14 + d * 8);
  const o = {kind:'power', x0:x, x1:x + span + 2, span, ph, shapes:[
    {t:'r', x:x, y:0, w:2, h:ph}, {t:'r', x:x + span, y:0, w:2, h:ph},
    {t:'w', x1:x + 1, x2:x + span + 1, y:ph - 2, sag:10}, {t:'w', x1:x + 1, x2:x + span + 1, y:ph - 8, sag:10}], top:ph};
  addObs(wd, o);
  if (r() < 0.5){ for (let i = 0; i < 4; i++) addCoin(wd, x + span * (0.3 + i * 0.14), 14); }
  else arcCoins(wd, x, x + span, ph + 12, 5);
  return span + 2;
}
function spawnKite(wd, x, r, d){
  const by = 48 + r() * 50 + d * 50, bx = x + 20, ax = bx - 30 - r() * 25;   // the string is a hazard too: hop over the kite
  const o = {kind:'kite', mover:true, x0:ax, x1:bx + 7, bx, by, x:bx, y:by, ax, ph:r() * 6, shapes:[{t:'c', x:bx, y:by, r:5}, {t:'l', x1:bx, y1:by - 6, x2:ax, y2:0, r:0.3}]};
  addObs(wd, o);
  for (let i = 0; i < 3; i++){ addCoin(wd, bx - 14 + i * 14, by + 24); }
  return 40;
}
function flyer(wd, o){ o.mover = true; o.x0 = o.x - 5; o.x1 = o.x + 5; o.shapes = o.shapes || [{t:'c', x:o.x, y:o.y, r:o.hr || 3}]; addObs(wd, o); }
function altNear(wd, r, lo, span){ return r() < 0.35 ? clamp(wd.plane.y + (r() - 0.5) * 30, 36, CFG.CEILING - 12) : lo + r() * span; }
function spawnPigeons(wd, x, r, d, spd){
  const n = 2 + Math.floor(r() * (1.5 + d * 2)), by = altNear(wd, r, 40, 120 + d * 50), vx = -(HAZ.PIGEON_V + r() * 10 + d * 20) * spd;
  const gold = r() < HAZ.GOLDEN_PIGEON ? (r() * n) | 0 : -1;
  for (let i = 0; i < n; i++){ const off = Math.ceil(i / 2) * 5 * (i % 2 ? 1 : -1); flyer(wd, {kind:'bird', hr:4, sub:wd.genZ === 5 ? (i & 1 ? 'bat' : 'owl') : 'pigeon', golden:i === gold, x:x + 40 + i * 9, y:by + off, by:by + off, vx, ph:r() * 6, aggr:clamp((d - HAZ.BIRD_HOME_FROM) / (1 - HAZ.BIRD_HOME_FROM), 0, 1)}); }
  return 40 + n * 9;
}
function spawnGulls(wd, x, r, d, spd){
  const n = 1 + (r() < 0.3 + d * 0.3 ? 1 : 0);
  for (let i = 0; i < n; i++){ const y = 95 + r() * 80; flyer(wd, {kind:'gull', hr:4.5, x:x + 30 + i * 40, y, by:y, vx:-HAZ.GULL_V * spd, st:0, ph:r() * 6, spd}); }
  return 30 + n * 40;
}
function spawnGeese(wd, x, r, d, spd){
  const n = 7 + Math.floor(r() * (4 + d * 3)), cy = altNear(wd, r, 55, 120), vx = -HAZ.GOOSE_V * spd;
  for (let i = 0; i < n; i++){ const k = Math.ceil(i / 2), y = cy + k * 4 * (i % 2 ? 1 : -1); flyer(wd, {kind:'bird', hr:4, sub:'goose', x:x + 40 + k * 7, y, by:y, vx, ph:i * 0.7}); }
  return 60 + n * 4;
}
function spawnCrows(wd, x, r, d, spd){
  const n = 1 + (r() < d * 0.5 ? 1 : 0);
  for (let i = 0; i < n; i++){ const y = altNear(wd, r, 50, 120); flyer(wd, {kind:'crow', hr:4, x:x + 40 + i * 30, y, by:y, vx:-HAZ.CROW_V * spd, st:0, chase:HAZ.CROW_CHASE, ph:r() * 6, spd}); }
  return 50 + n * 30;
}
function spawnBalloon(wd, x, r, d){
  const bx = x + 20, by = 50 + r() * 110;
  const o = {kind:'balloon', mover:true, x:bx, y:by, bx, by, amp:14 + r() * 10, ph:r() * 6, col:(r() * 4) | 0, shapes:[{t:'c', x:bx, y:by + 14, r:9}, {t:'r', x:bx - 3, y:by - 3, w:6, h:5}]};
  o.x0 = bx - 12; o.x1 = bx + 12; addObs(wd, o);
  arcCoins(wd, bx - 20, bx + 20, by + 44, 4);
  return 40;
}
function spawnDrone(wd, x, r, d, spd){
  const y = 50 + r() * 110; flyer(wd, {kind:'drone', x:x + 30, y, hy:y, dir:r() < 0.5 ? 1 : -1, zt:r() * HAZ.DRONE_PERIOD, zip:0, per:HAZ.DRONE_PERIOD / spd, hr:3});
  return 50;
}
function spawnTurbine(wd, x, r, d, spd){
  const th = Math.round(55 + r() * 30), L = Math.round(22 + r() * 6), hx = x + 30;
  const o = {kind:'turbine', mover:true, x:hx, th, L, ang:r() * 6, w:(1.0 + r() * 0.5 + d * 0.3) * spd, x0:hx - L - 2, x1:hx + L + 2, top:th + L,
    shapes:[{t:'r', x:hx - 1.5, y:0, w:3, h:th - 2}, {t:'l', x1:0, y1:0, x2:0, y2:0, r:1}, {t:'l', x1:0, y1:0, x2:0, y2:0, r:1}, {t:'l', x1:0, y1:0, x2:0, y2:0, r:1}]};
  addObs(wd, o); moveObs(o, wd, 0);
  if (r() < 0.6) arcCoins(wd, hx - 20, hx + 20, th + L + 14, 4);
  return 60;
}
function spawnStorm(wd, x, r, d){
  const cx = x + 40, cy = 150 + r() * 50, per = HAZ.STORM_PERIOD * (0.8 + r() * 0.5);
  const o = {kind:'storm', mover:true, noNear:true, cx, cy, x:cx, y:cy, per, ph:r() * per, x0:cx - 30, x1:cx + 30, top:0, shapes:[], bolt:{t:'r', x:cx - 2, y:0, w:4, h:cy - 6}};
  addObs(wd, o);
  return 70;
}
function spawnHeli(wd, x, r, d, spd){
  const y = 90 + r() * 90, hx = x + 40;
  const o = {kind:'heli', mover:true, x:hx, y, by:y, vx:-HAZ.HELI_V * spd, ph:r() * 6, shapes:[{t:'c', x:hx, y, r:4.5}, {t:'r', x:hx - 10, y:y + 6, w:20, h:1.5}, {t:'r', x:hx + 4, y:y, w:9, h:2}]};
  o.x0 = hx - 12; o.x1 = hx + 14; addObs(wd, o);
  return 60;
}
function spawnEagle(wd, x, r, d, spd){
  const cx = x + 40, cy = 80 + r() * 100;
  flyer(wd, {kind:'eagle', cx, cy, x:cx, y:cy, R:20 + r() * 8, w:(1.3 + d * 0.4) * spd * (r() < 0.5 ? 1 : -1), ph:r() * 6, hr:5});
  return 70;
}
function spawnSailboat(wd, x, r, d){
  const mh = Math.round(40 + r() * 18 + d * 10), bx = x + 10;
  const o = {kind:'boat', x0:bx, x1:bx + 22, bx, mh, col:(r() * 3) | 0, top:mh, shapes:[{t:'r', x:bx, y:0, w:22, h:4}, {t:'r', x:bx + 10, y:0, w:1.5, h:mh}, {t:'r', x:bx + 3, y:10, w:7, h:mh * 0.55}]};
  addObs(wd, o); if (r() < 0.7) arcCoins(wd, bx, bx + 22, mh + 14, 4);
  return 32;
}
function spawnRock(wd, x, r, d){
  const rr = Math.round(16 + r() * 6), bx = x + rr;
  const o = {kind:'rock', x0:bx - rr, x1:bx + rr + 8, bx, rr, top:rr + 10, shapes:[{t:'c', x:bx, y:0, r:rr - 1}, {t:'c', x:bx + 6, y:rr - 4, r:rr * 0.55}]};
  addObs(wd, o); arcCoins(wd, bx - rr, bx + rr, rr + 24, 5);
  return rr * 2 + 10;
}
function spawnBillboard(wd, x, r, d){
  const ph = Math.round(38 + r() * 30 + d * 20);
  const o = {kind:'billboard', x0:x, x1:x + 34, bx:x, ph, ad:(r() * 1000) | 0, top:ph + 16, shapes:[{t:'r', x:x + 5, y:0, w:2, h:ph}, {t:'r', x:x + 27, y:0, w:2, h:ph}, {t:'r', x:x, y:ph, w:34, h:15}]};
  addObs(wd, o); if (r() < 0.6) arcCoins(wd, x, x + 34, ph + 30, 4); else for (let i = 0; i < 3; i++) addCoin(wd, x + 8 + i * 9, ph - 10);
  return 36;
}
function spawnSatellite(wd, x, r, d, spd){
  const y = 50 + r() * 180; const o = {kind:'sat', mover:true, x:x + 30, y, by:y, vx:-HAZ.SAT_V * spd, ph:r() * 6, shapes:[{t:'c', x:0, y:0, r:3}, {t:'r', x:0, y:0, w:20, h:2}]};
  o.x0 = o.x - 12; o.x1 = o.x + 12; addObs(wd, o); moveObs(o, wd, 0);
  return 50;
}
function spawnGust(wd, x, r, d){
  const w = Math.round(150 + r() * 90), y = 50 + r() * 110, h = 46;
  const dir = r() < lerp(0.85, 0.55, d) ? 1 : -1;
  wd.gusts.push({x, w, y, h, dir, id: wd.idc++});
  if (dir > 0) for (let i = 0; i < 6; i++) addCoin(wd, x + 20 + i * (w - 40) / 5, y);
  return w * 0.5;
}
const pick = (r, arr) => arr[(r() * arr.length) | 0];
const SPAWN = {
  tree:(wd, x, r, d) => spawnTrees(wd, x, r, d), pine:(wd, x, r, d) => spawnTrees(wd, x, r, d, true),
  house:(wd, x, r, d) => spawnStyled(wd, x, r, d, pick(r, HOUSE_STYLES)), tower:(wd, x, r, d) => spawnStyled(wd, x, r, d, pick(r, TOWER_STYLES)),
  lighthouse:(wd, x, r, d) => spawnStyled(wd, x, r, d, 'lighthouse'), construction:(wd, x, r, d) => spawnStyled(wd, x, r, d, 'construction'), diner:(wd, x, r, d) => spawnStyled(wd, x, r, d, 'diner'),
  power:spawnPower, kite:spawnKite, pigeons:spawnPigeons, seagulls:spawnGulls, geese:spawnGeese, crows:spawnCrows, balloon:spawnBalloon, drone:spawnDrone,
  thrower:spawnThrower, turbine:spawnTurbine, stormcloud:spawnStorm, heli:spawnHeli, eagle:spawnEagle, sailboat:spawnSailboat, rock:spawnRock, billboard:spawnBillboard, satellite:spawnSatellite,
};
function spawnNext(wd){
  const r = wd.rng, x = wd.nextX, zs = zoneSlot(wd, x), Z = ZONES[zs.z], d = difficulty(x, zs.lap), spd = 1 + ZONE.LAP_SPEED * zs.lap;
  wd.genZ = zs.z;
  if (x - wd.lastDraftX > lerp(CFG.DRAFT_GAP_EASY, CFG.DRAFT_GAP_HARD, d)){
    wd.nextX = x + spawnDraft(wd, x, r, d) + 30 + r() * 40; return;
  }
  if (x < CFG.SAFE_START){ wd.nextX = x + spawnCoinWave(wd, x, r) + 40; return; }
  const safe = zs.lap === 0 && x < ZONE.SAFE_M * CFG.PX_PER_M, table = safe && !Z.daily ? SAFE_TABLE : Z.table;
  let sum = 0; const ks = Object.keys(table), ws = ks.map(k => { const w = table[k] * (k === 'coins' || k === 'gust' ? 1 : 1 + ZONE.HAZARD_RAMP * d); sum += w; return w; });
  let roll = r() * sum, kind = 'coins';
  for (let i = 0; i < ks.length; i++){ roll -= ws[i]; if (roll <= 0){ kind = ks[i]; break; } }
  let w, obstacle = true;
  if (kind === 'gust'){ w = spawnGust(wd, x, r, d); obstacle = false; }
  else if (kind === 'arch'){ w = spawnCoinArch(wd, x, r); obstacle = false; }
  else if (kind === 'shower'){ w = spawnShower(wd, x, r); obstacle = false; }
  else if (kind === 'coins'){ w = spawnCoinWave(wd, x, r); obstacle = false; }
  else w = SPAWN[kind](wd, x, r, d, spd);
  const gap = (lerp(CFG.GAP_EASY, CFG.GAP_HARD, d) + r() * lerp(CFG.GAP_RAND_EASY, CFG.GAP_RAND_HARD, d)) * (safe ? 1.3 : Z.gapMul) / (1 + ZONE.LAP_DENSITY * zs.lap);
  wd.nextX = x + w + (obstacle ? gap : gap * 0.45);
}
// moving hazards: each has one learnable pattern
function bounds(o){ let a = 1e9, b2 = -1e9; for (const s of o.shapes){ const l = s.t === 'c' ? s.x - s.r : s.t === 'l' ? Math.min(s.x1, s.x2) : s.t === 'w' ? s.x1 : s.x, h = s.t === 'c' ? s.x + s.r : s.t === 'l' ? Math.max(s.x1, s.x2) : s.t === 'w' ? s.x2 : s.x + s.w; if (l < a) a = l; if (h > b2) b2 = h; } if (a < 1e9){ o.x0 = a - 1; o.x1 = b2 + 1; } }
function moveObs(o, wd, dt){
  const p = wd.plane, t = wd.time, s0 = o.shapes[0];
  switch (o.kind){
    case 'bird': { o.x += o.vx * dt; const dx = o.x - p.x; if (o.aggr && !(wd.cloak > 0) && dx > 30 && dx < 240) o.by += clamp(p.y - o.by, -1, 1) * o.aggr * HAZ.BIRD_HOME * dt; o.y = o.by + Math.sin(t * 3 + o.ph) * (o.sub === 'goose' ? 1.5 : 3); break; }
    case 'kite': { o.x = o.bx + Math.sin(t * 0.9 + o.ph) * 5; o.y = o.by + Math.sin(t * 1.5 + o.ph) * 6; const sl = o.shapes[1]; sl.x1 = o.x - 1; sl.y1 = o.y - 7; s0.x = o.x; s0.y = o.y; bounds(o); return; }
    case 'gull': {
      const dx = o.x - p.x;
      if (o.st === 0){ o.x += o.vx * dt; o.y = o.by + Math.sin(t * 2 + o.ph) * 2; if (!(wd.cloak > 0) && dx < HAZ.GULL_TRIGGER * Math.min(1.3, p.stats.owl) && dx > 50 && Math.abs(o.y - p.y) < 90){ o.st = 1; o.warn = HAZ.GULL_WARN * p.stats.owl; } }
      else if (o.st === 1){ o.x += o.vx * dt; o.warn -= dt; if (o.warn <= 0){ o.st = 2; o.k = 0; o.y0 = o.y; o.ty = clamp(p.y, 14, 230); } }
      else if (o.st === 2){ o.k += dt / 1.3; o.x += o.vx * 2.4 * dt; o.y = o.y0 + (o.ty - o.y0) * Math.sin(Math.min(1, o.k) * Math.PI); if (o.k >= 1){ o.st = 3; o.by = o.y; } }   // dive arc down to you and back up
      else { o.x += o.vx * dt; o.y = o.by + Math.sin(t * 2 + o.ph) * 2; }
      break;
    }
    case 'crow': {
      if (o.st === 0){ o.x += o.vx * dt; o.y = o.by + Math.sin(t * 4 + o.ph) * 2; if (o.x - p.x < 170 && o.x > p.x){ o.st = 1; } }
      else if (o.st === 1){
        o.chase -= dt; if (wd.cloak > 0) o.chase = 0;
        if (p.x > o.x) o.x += p.v * Math.cos(p.a) * 0.9 * dt; else o.x -= 40 * o.spd * dt;   // passes you, then turns and chases (just slower than you)
        o.y += clamp(p.y - o.y, -1, 1) * 40 * o.spd * dt;
        if (o.chase <= 0) o.st = 2;
      } else { o.y += 70 * dt; o.x -= 20 * dt; }   // gives up and flies off
      break;
    }
    case 'balloon': o.bx -= 4 * dt; o.x = o.bx; o.y = o.by + Math.sin(t * 0.55 + o.ph) * o.amp; s0.x = o.x; s0.y = o.y + 14; o.shapes[1].x = o.x - 3; o.shapes[1].y = o.y - 3; o.x0 = o.x - 11; o.x1 = o.x + 11; return;
    case 'drone':
      if (o.zip > 0){ o.zip -= dt; const k = clamp(1 - o.zip / 0.25, 0, 1); o.x = lerp(o.zx0, o.zx1, k * k * (3 - 2 * k)); }
      else { o.zt -= dt; if (o.zt <= 0){ o.zip = 0.25; o.zx0 = o.x; o.zx1 = o.x + o.dir * 30; o.dir = -o.dir; o.zt = o.per; } }
      o.warn = o.zip <= 0 && o.zt < 0.4; o.y = o.hy + Math.sin(t * 4) * 1.5; break;
    case 'turbine': {
      o.ang += o.w * dt; const hx = o.x, hy = o.th;
      for (let i = 0; i < 3; i++){ const a = o.ang + i * 2.0944, s = o.shapes[i + 1]; s.x1 = hx; s.y1 = hy; s.x2 = hx + Math.cos(a) * o.L; s.y2 = hy + Math.sin(a) * o.L; }
      return;
    }
    case 'storm': {
      const tt = (t + o.ph) % o.per, strike = tt > o.per - 0.3;
      o.warn = !strike && tt > o.per - 0.3 - HAZ.STORM_WARN; o.shapes = strike ? [o.bolt] : []; o.top = strike || o.warn ? o.cy : 0;
      if (strike && !o.striking && dt > 0) wd.events.push({type:'zap', x:o.cx, y:o.cy});
      o.striking = strike; return;
    }
    case 'heli': o.x += o.vx * dt; o.y = o.by + Math.sin(t * 1.3 + o.ph) * 4; s0.x = o.x; s0.y = o.y; o.shapes[1].x = o.x - 10; o.shapes[1].y = o.y + 6; o.shapes[2].x = o.x + 4; o.shapes[2].y = o.y; o.x0 = o.x - 12; o.x1 = o.x + 14; return;
    case 'eagle': { const a = t * o.w + o.ph; o.x = o.cx + Math.cos(a) * o.R; o.y = o.cy + Math.sin(a) * o.R * 0.6; o.vxs = -Math.sin(a) * o.w; break; }
    case 'sat': o.x += o.vx * dt; o.y = o.by + Math.sin(t * 0.4 + o.ph) * 6; s0.x = o.x; s0.y = o.y; o.shapes[1].x = o.x - 10; o.shapes[1].y = o.y - 1; o.x0 = o.x - 11; o.x1 = o.x + 11; return;
    case 'thrower': {
      const dx = o.x - p.x;
      if (o.cd > 0) o.cd -= dt;
      if (o.st === 0){ if (o.throws > 0 && o.cd <= 0 && !(wd.cloak > 0) && dx < HAZ.THROW_RANGE * Math.min(1.25, p.stats.owl) && dx > 20 && p.y < 200){ o.st = 1; o.warn = HAZ.THROW_WARN * p.stats.owl; } }
      else { o.warn -= dt; if (wd.cloak > 0){ o.st = 0; } else if (o.warn <= 0){ o.st = 0; o.throws--; o.cd = HAZ.THROW_CD; throwShot(wd, o); } }
      return;
    }
    case 'shot':
      o.vy -= HAZ.SHOT_G * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.life -= dt;
      if (o.y < 0 || o.life <= 0){ o.smashed = true; wd.dirty = true; if (o.y < 0) wd.events.push({type:'splash', x:o.x, y:0}); }
      break;
    case 'building': {   // construction crane: swinging hook
      const sw = Math.sin(t * 1.5 + o.ph) * 0.6, jx = o.bx + o.hookX, jy = o.mh - 2, hx = jx + Math.sin(sw) * o.cl, hy = jy - Math.cos(sw) * o.cl;
      const cab = o.shapes[o.shapes.length - (o.ant ? 3 : 2)], hk = o.shapes[o.shapes.length - (o.ant ? 2 : 1)];
      cab.x1 = jx; cab.y1 = jy; cab.x2 = hx; cab.y2 = hy; hk.x = hx; hk.y = hy - 2; o.hx = hx; o.hy = hy; return;
    }
    default: return;
  }
  s0.x = o.x; s0.y = o.y; o.x0 = o.x - (s0.r || 3) - 1; o.x1 = o.x + (s0.r || 3) + 1;
}
function genWorld(wd, xMax){ let guard = 0; while (wd.nextX < xMax && guard++ < 200) spawnNext(wd); }
function pruneWorld(wd, xMin){
  wd.obs = wd.obs.filter(o => o.x1 > xMin);
  wd.coins = wd.coins.filter(c => !c.got && c.x > xMin);
  wd.drafts = wd.drafts.filter(d => d.x + d.w > xMin);
  wd.gusts = wd.gusts.filter(g => g.x + g.w > xMin);
  wd.pus = wd.pus.filter(u => !u.got && u.x > xMin);
  wd.showers = wd.showers.filter(q => q.x > xMin - 120);
}

// ---------- physics ----------
function shapeDist(s, px, py){
  if (s.t === 'r'){
    const dx = Math.max(s.x - px, 0, px - (s.x + s.w)), dy = Math.max(s.y - py, 0, py - (s.y + s.h));
    return (dx === 0 && dy === 0) ? -1 : Math.sqrt(dx * dx + dy * dy);
  }
  if (s.t === 'c') return Math.sqrt((px - s.x) * (px - s.x) + (py - s.y) * (py - s.y)) - s.r;
  if (s.t === 'l'){ const vx = s.x2 - s.x1, vy = s.y2 - s.y1, k = clamp(((px - s.x1) * vx + (py - s.y1) * vy) / (vx * vx + vy * vy || 1), 0, 1), dx = px - s.x1 - vx * k, dy = py - s.y1 - vy * k; return Math.sqrt(dx * dx + dy * dy) - s.r; }
  if (px < s.x1 || px > s.x2) return 99;
  const u = (px - (s.x1 + s.x2) / 2) / ((s.x2 - s.x1) / 2);
  return Math.abs(py - (s.y - s.sag * (1 - u * u))) - 0.8;
}
function stepPlane(p, dt, hold, wd){
  const S = p.stats, fx = wd.fx;
  const crane = fx.crane > 0, dragon = fx.dragon > 0, rocket = fx.rocket > 0 || wd.burn > 0 || wd.hyper > 0, feather = fx.feather > 0, hover = wd.hover > 0;
  const ctl = fx.slowmo > 0 ? 1 / PU.SLOWMO : 1;      // slow-mo: you still steer at normal (real-time) speed
  const grav = S.grav * (feather ? PU.FEATHER_GRAV : 1);
  if (crane || dragon || rocket) p.stall = 0;
  else if (p.stall > 0){ p.stall -= dt; if (p.stall <= 0 && (hold || p.v < S.stallSpeed * 1.3)) p.stall = 0.05; } // recover only after letting go and diving back to speed
  else if (p.v < S.stallSpeed && p.a > 0.22){ p.stall = S.stallTime; wd.events.push({type:'stall', x:p.x, y:p.y}); }
  const stalled = p.stall > 0;
  p.rel = hold ? 0 : (p.rel || 0) + dt;
  let target = stalled ? -1.0 : (hold ? CFG.PITCH_UP : lerp(CFG.PITCH_GLIDE, CFG.PITCH_DOWN, clamp(p.rel / CFG.DIVE_RAMP, 0, 1)));
  if (crane) target = clamp((PU.CRANE_ALT + 45 * Math.sin(wd.time * 0.9) - p.y) * 0.03, -0.5, 0.5);   // autopilot
  if (hover){ target = 0.04; p.stall = 0; }
  p.pitch += (target - p.pitch) * (1 - Math.exp(-CFG.PITCH_EASE * S.pitch * ctl * (stalled ? 1.6 : 1) * (dragon ? 1.4 : 1) * dt));
  if (S.wobble && !crane) p.pitch += Math.sin(wd.time * 9.3) * 0.5 * S.wobble * dt * clamp(p.v / 100, 0.3, 1.6);
  let auth = clamp((p.v - CFG.V_MIN) / (CFG.V_REF - CFG.V_MIN), 0, 1);
  if (stalled) auth *= 0.3;
  if (p.y > CFG.CEILING) auth *= 0.6;
  if (crane || dragon || rocket || hover) auth = 1;
  p.a += (p.pitch - p.a) * (1 - Math.exp(-CFG.TURN * S.turn * auth * ctl * dt));
  p.a -= (stalled ? CFG.STALL_DROP : CFG.SAG) * grav * (1 - auth) * Math.cos(p.a) * dt;
  p.a = clamp(p.a, -1.45, 1.2);
  if (rocket) p.a = clamp(p.a, -PU.ROCKET_ANGLE, PU.ROCKET_ANGLE);
  if (hover){ p.v += (Math.max(p.v, 75) - p.v) * dt * 2; p.a += (0.02 - p.a) * (1 - Math.exp(-8 * dt)); }
  else p.v += (-CFG.GRAVITY * grav * Math.sin(p.a) - CFG.DRAG * S.drag * p.v * p.v) * dt;
  if (fx.rocket > 0) p.v += PU.ROCKET_THRUST * dt;
  if (wd.burn > 0 || wd.hyper > 0) p.v += S.ab.pow * dt;
  if (crane) p.v += (CFG.V_MAX * S.vmax - p.v) * (1 - Math.exp(-3 * dt));
  if (dragon) p.v += (PU.DRAGON_SPEED - p.v) * (1 - Math.exp(-2.5 * dt));

  // air currents
  p.gust = 0;
  for (const g of wd.gusts){
    if (p.x > g.x && p.x < g.x + g.w && Math.abs(p.y - g.y) < g.h / 2){ p.gust = g.dir; if (!(wd.hyper > 0)) p.v += (g.dir > 0 ? CFG.GUST_ACCEL : -CFG.HEADWIND_ACCEL * S.gustRes) * ZONES[wd.zcur || 0].gust * dt; break; }
  }
  let inD = false;
  for (const d of wd.drafts){
    if (p.x > d.x && p.x < d.x + d.w){
      if (p.y < CFG.CEILING){ const e = Math.min(1, (p.x - d.x) / 8, (d.x + d.w - p.x) / 8) * clamp((CFG.CEILING - p.y) / 70, 0, 1) * (stalled ? 0.6 : 1); p.wvy = Math.min(CFG.UPDRAFT_MAX, p.wvy + CFG.UPDRAFT_ACCEL * e * dt); inD = true; }
      break;
    }
  }
  if (!inD) p.wvy *= Math.exp(-CFG.UPDRAFT_DECAY * dt);
  if (hover) p.wvy = Math.min(p.wvy, 0) * 0.5 + Math.max(0, (Math.min(p.y, 200) - p.y));
  if (p.y > CFG.CEILING) p.wvy -= (p.y - CFG.CEILING) * 6 * dt;
  if (inD && !p.inDraft) wd.events.push({type:'draft', x:p.x, y:p.y});
  p.inDraft = inD;

  // speed cap: rocket raises it; afterwards it eases back down so the boost fades into a smooth glide
  const cap = CFG.V_MAX * S.vmax;
  p.vcap = rocket ? cap * (wd.hyper > 0 ? 1.7 : PU.ROCKET_VMAX) : (p.vcap > cap ? cap + (p.vcap - cap) * Math.exp(-1.2 * dt) : cap);
  p.v = clamp(p.v, CFG.V_FLOOR, p.vcap);
  p.x += p.v * Math.cos(p.a) * (fx.tailwind > 0 ? 1 + PU.TAILWIND : 1) * ZONES[wd.zcur || 0].speed * dt;
  let vy = p.v * Math.sin(p.a) + p.wvy - (stalled ? CFG.STALL_SINK * (feather ? 0.5 : 1) : 0) + (feather ? PU.FEATHER_LIFT : 0);
  if (hover) vy = Math.max(vy, 0) * 0.2;
  if (vy < 0 && p.y < CFG.GROUND_FX_H) vy *= 1 - CFG.GROUND_FX * (1 - p.y / CFG.GROUND_FX_H);
  p.y += vy * dt;
}
function stepWorld(wd, dt, hold){
  const p = wd.plane, fx = wd.fx, px0 = p.x;
  wd.time += dt;
  stepPlane(p, dt, hold, wd);
  if (p.inv > 0) p.inv -= dt;
  stepPowerups(wd, dt);
  stepAbility(wd, dt);
  for (const o of wd.obs) if (o.mover) moveObs(o, wd, dt);
  { const zi = Math.floor(p.x / CFG.PX_PER_M / ZONE.LEN_M), zs = zoneSlot(wd, p.x); wd.zcur = zs.z; if (zi !== wd.zoneI){ wd.zoneI = zi; wd.events.push({type:'zone', z:zs.z, lap:zs.lap, i:zi}); } }
  // Daily Flight coin showers: flying past the cloud starts a short coin rain
  for (const sh of wd.showers) if (!sh.done && p.x > sh.x){ sh.done = true; fx.rain = Math.max(fx.rain || 0, DAILY.SHOWER_T); wd.fxMax.rain = fx.rain; wd.events.push({type:'shower', x:sh.x, y:sh.y}); }
  // secret: stay above the top of the sky for a while to reveal a hidden coin cloud
  if (p.y > CFG.CEILING - 6) wd.highT += dt; else wd.highT = 0;
  if (!wd.cloudDone && wd.highT >= HAZ.COIN_CLOUD_T){
    wd.cloudDone = true;
    for (let i = 0; i < 36; i++){ const row = (i / 9) | 0, col = i % 9; wd.coins.push({x:p.x + 70 + col * 9 + (row & 1) * 4, y:CFG.CEILING - 4 - row * 8 + Math.sin(col) * 2, got:false, ph:i}); }
    wd.events.push({type:'coinCloud', x:p.x, y:p.y});
  }
  // collisions (center point + nose point)
  const crane = fx.crane > 0, dragon = fx.dragon > 0, mini = fx.mini > 0;
  const inv = p.inv > 0 || crane || dragon, R = CFG.PLANE_R * (mini ? PU.MINI_HIT : 1) * p.stats.hitMul, nose = mini ? 2.5 : 5;
  const ram = wd.burn > 0 && p.stats.ab.u1 > 0, midas = wd.midas > 0, shadow = wd.shadow > 0;
  const nx = p.x + Math.cos(p.pitch) * nose, ny = p.y + Math.sin(p.pitch) * nose;
  if (p.y <= 0 || ny <= 0){
    if (inv) bouncePlane(p, 50);
    else if (!rescue(wd, true)){ p.alive = false; p.y = Math.max(p.y, 0); wd.crashKind = 'ground'; wd.events.push({type:'crash', x:p.x, y:p.y, kind:'ground'}); return; }
  }
  let smashed = false;
  for (const o of wd.obs){
    if (p.x > o.x1 + 14){
      if (!o.done){ o.done = true; if (!o.ghost && !o.noNear && o.minD < CFG.NEAR_MISS){
        wd.nearCombo = wd.time - wd.lastNear < p.stats.comboWin ? wd.nearCombo + 1 : 1; wd.lastNear = wd.time; wd.maxCombo = Math.max(wd.maxCombo, wd.nearCombo);
        const bonus = CFG.NEAR_BONUS * Math.min(wd.nearCombo, p.stats.comboMax);
        giveCoins(wd, bonus, p.x, p.y, true); wd.nearMisses++; wd.events.push({type:'near', x:p.x, y:p.y, combo:wd.nearCombo, bonus, o}); } }
      continue;
    }
    if (o.smashed || p.x < o.x0 - (dragon ? PU.DRAGON_R + 4 : 14)) continue;
    let dmin = 99;
    for (const s of o.shapes){ const a = shapeDist(s, p.x, p.y), b2 = shapeDist(s, nx, ny); if (a < dmin) dmin = a; if (b2 < dmin) dmin = b2; }
    if (o.golden && dmin < R + 3){ o.smashed = true; smashed = true; wd.coinsRun += Math.round(HAZ.GOLDEN_COINS * p.stats.coinMul); wd.events.push({type:'golden', x:o.x, y:o.y}); continue; }
    if (dragon && dmin < PU.DRAGON_R){ smash(wd, o); smashed = true; continue; }
    if (ram && BIRDISH[o.kind] && dmin < R + 5){ kill(wd, o, 'ram'); giveCoins(wd, p.stats.ab.u1 - 1, o.x, o.y); continue; }
    if (midas && !o.noNear && dmin < CFG.NEAR_MISS && o.kind !== 'building' && o.kind !== 'rock' && o.kind !== 'turbine'){   // Midas Touch: close calls turn into gold
      o.smashed = true; wd.dirty = true; wd.kills++;
      for (let i = 0; i < p.stats.ab.pow + p.stats.ab.u1; i++) wd.coins.push({x:p.x + 6, y:p.y, got:false, ph:wd.prng() * 6, vx:60 + wd.prng() * 80, vy:(wd.prng() - 0.5) * 60, g:20, phys:true});
      wd.events.push({type:'midas', x:o.x != null ? o.x : p.x + 8, y:o.y != null ? o.y : p.y, kind:o.kind}); continue;
    }
    if (shadow && (BIRDISH[o.kind] || o.kind === 'shot') && dmin + CFG.HIT_GRACE < R){ o.ghost = true; continue; }
    if (dmin + CFG.HIT_GRACE < R){
      if (inv || fx.ghost > 0 || rescue(wd, false)){ o.ghost = true; continue; }
      p.alive = false; wd.crashKind = o.kind; wd.events.push({type:'crash', x:p.x, y:p.y, kind:o.kind}); return;
    }
    if (!o.ghost && dmin < o.minD) o.minD = dmin;
  }
  if (smashed || wd.dirty){ wd.obs = wd.obs.filter(o => !o.smashed); wd.dirty = false; }
  // coins
  const mag = Math.max(p.stats.magnet, fx.magnet > 0 ? PU.MAGNET_R : 0, crane ? PU.CRANE_MAGNET : 0, dragon ? PU.DRAGON_MAGNET : 0);
  const comboMul = wd.nearCombo > 1 && wd.time - wd.lastNear < p.stats.comboWin ? Math.min(wd.nearCombo, p.stats.comboMax) : 1;
  const mul = (fx.double > 0 ? 2 : 1) * (crane ? PU.CRANE_COINS : 1) * comboMul, w = wd.wing; wd.coinMulNow = mul;
  const mag2 = Math.max(mag, wd.hover > 0 && p.stats.ab.u1 ? 18 * p.stats.ab.u1 : 0, wd.flare > 0 && p.stats.ab.u1 ? 20 + 12 * p.stats.ab.u1 : 0, wd.cometT > 0 ? ABILITIES.comet.mag : 0), reach = Math.max(60, mag2 + 12);
  for (const c of wd.coins){
    if (c.got) continue;
    if (c.phys){ c.vy -= c.g * dt; c.vx *= Math.exp(-1.2 * dt); c.x += c.vx * dt; c.y += c.vy * dt; if (c.y < 2){ c.got = true; continue; } }
    if (w){ const ex = w.x - c.x, ey = w.y - c.y; if (ex * ex + ey * ey < 64){ c.got = true; giveCoins(wd, mul, c.x, c.y); continue; } }
    const dx = p.x - c.x, dy = p.y - c.y;
    if (dx > 40 || dx < -reach) continue;
    const dd = Math.sqrt(dx * dx + dy * dy);
    if (mag2 && dd < mag2 && dd > 0.01){ const k = Math.min(dd, 220 * dt) / dd; c.x += dx * k; c.y += dy * k; }
    if (dd < CFG.COIN_R){ c.got = true; giveCoins(wd, mul, c.x, c.y); }
  }
  wd.scoreX += (p.x - px0) * (crane ? PU.CRANE_DIST : 1);   // golden crane: distance counts 3x
  const m = Math.max(0, Math.floor(wd.scoreX / CFG.PX_PER_M));
  if (m > wd.maxM){
    wd.maxM = m;
    const mile = Math.floor(m / 100);
    if (mile > wd.lastMile){ wd.lastMile = mile; wd.events.push({type:'mile', m:mile * 100, x:p.x, y:p.y}); }
  }
}
