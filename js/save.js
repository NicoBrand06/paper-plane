// Paper Plane — save.js
// Persistence (localStorage) with a save version number + migration, so nobody loses progress.
'use strict';
const SAVE_KEY = 'paperplane.save';          // current key (holds {v:SAVE_VERSION, ...})
const SAVE_KEY_V1 = 'paperplane.save.v1';    // the original save — left untouched as a backup
const SAVE_VERSION = 3;   // 3: added Daily Flight (save.daily)

// Daily Flight. last = date (YYYY-MM-DD, local) of the last rewarded flight; claimed = that day's reward is used up;
// best = best daily distance ever; day/dayBest = today's best (replays count); flights = rewarded flights ever.
function freshDaily(){ return {last:'', claimed:false, streak:0, maxStreak:0, best:0, day:'', dayBest:0, flights:0}; }
function freshPlane(id){ return {own:false, st:{launch:0, lift:0, speed:0, stall:0, dur:0}, ab:{cd:0, pow:0, u1:0, u2:0}, mxp:0, mlv:0, eq:{paint:'paper', trail:'paper', decal:'none', crash:'crumple'}}; }
function freshSave(){
  const planes = {}; for (const id of PLANE_ORDER) planes[id] = freshPlane(id);
  planes.dart.own = true;
  return {v:SAVE_VERSION, best:0, coins:0, stars:0, runs:0, sound:false, fx:true, hint:false, noLegend:0, retro:false,
    plane:'dart', planes, acct:{magnet:0, pudur:0},
    cos:{paint:{paper:1}, trail:{paper:1}, decal:{none:1}, crash:{crumple:1}},
    pets:{own:{}, eq:[], slots:1},
    xp:0, lvl:1, codex:{}, sightings:{}, badges:{}, missions:null, missionsDone:0, zonesSeen:{},
    st:{shot:0, bombed:0, chain:0, kills:0, dist:0, abilities:0}, daily:freshDaily()};
}
const num = (v, d) => (typeof v === 'number' && isFinite(v)) ? Math.max(0, Math.floor(v)) : d;
// version 1 -> 2: global upgrades became per-plane (old levels x2 on every owned plane, since there are now 10 smaller steps),
// sightings became counters, plus stars for badges & sightings already earned.
function migrateV1(o){
  const s = freshSave();
  for (const k of ['best', 'coins', 'runs', 'noLegend', 'missionsDone']) s[k] = num(o[k], s[k]);
  for (const k of ['sound', 'fx', 'hint', 'retro']) if (typeof o[k] === 'boolean') s[k] = o[k];
  const up = o.up || {}, L = k => clamp(num(up[k], 0), 0, 5);
  for (const id in PLANES) if (o.owned && o.owned[id]){ const pd = s.planes[id]; pd.own = true; pd.st.launch = L('launch') * 2; pd.st.lift = L('lift') * 2; pd.st.stall = L('stall') * 2; }
  s.acct.magnet = L('magnet'); s.acct.pudur = L('pudur');
  if (PLANES[o.plane] && s.planes[o.plane].own) s.plane = o.plane;
  for (const k of ['codex', 'badges', 'zonesSeen']) if (o[k] && typeof o[k] === 'object') for (const q in o[k]) if (o[k][q]) s[k][q] = true;
  if (o.sightings) for (const q in o.sightings) if (o.sightings[q]) s.sightings[q] = 1;
  if (Array.isArray(o.missions)) s.missions = o.missions.filter(m => m && MISSION_T[m.t] && typeof m.n === 'number').slice(0, 3);
  s.stars = 2 * Object.keys(s.badges).length + ECON.STAR_SIGHTING * Object.keys(s.sightings).length;
  return s;
}
// load any version, keep only known fields with sane types
function loadSave(){
  let o = null;
  try { o = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (e) {}
  if (!o){ try { const v1 = JSON.parse(localStorage.getItem(SAVE_KEY_V1) || 'null'); if (v1 && typeof v1 === 'object') return migrateV1(v1); } catch (e) {} return freshSave(); }
  if (!o || typeof o !== 'object') return freshSave();
  if (!o.v || o.v < 2) return migrateV1(o);
  if (o.v < SAVE_VERSION){ try { if (!localStorage.getItem(SAVE_KEY + '.v' + o.v)) localStorage.setItem(SAVE_KEY + '.v' + o.v, JSON.stringify(o)); } catch (e) {} }   // keep the old save as a backup before upgrading
  const s = freshSave();
  for (const k of ['best', 'coins', 'stars', 'runs', 'noLegend', 'missionsDone', 'xp']) s[k] = num(o[k], s[k]);
  s.lvl = Math.max(1, num(o.lvl, 1));
  for (const k of ['sound', 'fx', 'hint', 'retro']) if (typeof o[k] === 'boolean') s[k] = o[k];
  if (o.planes) for (const id in PLANES){ const a = o.planes[id], pd = s.planes[id]; if (!a) continue;
    pd.own = !!a.own || id === 'dart'; pd.mxp = num(a.mxp, 0); pd.mlv = clamp(num(a.mlv, 0), 0, ECON.MASTERY_MAX);
    for (const k in pd.st) pd.st[k] = clamp(num(a.st && a.st[k], 0), 0, ECON.STAT_MAX);
    for (const k in pd.ab) pd.ab[k] = clamp(num(a.ab && a.ab[k], 0), 0, ECON.AB_MAX);
    if (a.eq) for (const k in pd.eq) if (typeof a.eq[k] === 'string') pd.eq[k] = a.eq[k]; }
  if (PLANES[o.plane] && s.planes[o.plane].own) s.plane = o.plane;
  if (o.acct) for (const k in s.acct) s.acct[k] = clamp(num(o.acct[k], 0), 0, 5);
  if (o.cos) for (const t in s.cos) if (o.cos[t]) for (const id in o.cos[t]) if (o.cos[t][id]) s.cos[t][id] = 1;
  if (o.pets){ if (o.pets.own) for (const id in PETS){ const q = o.pets.own[id]; if (q) s.pets.own[id] = {lv:clamp(num(q.lv, 1), 1, ECON.PET_MAX), xp:num(q.xp, 0)}; }
    s.pets.slots = clamp(num(o.pets.slots, 1), 1, 2); if (Array.isArray(o.pets.eq)) s.pets.eq = o.pets.eq.filter(id => s.pets.own[id]).slice(0, s.pets.slots); }
  for (const k of ['codex', 'badges', 'zonesSeen']) if (o[k] && typeof o[k] === 'object') for (const q in o[k]) if (o[k][q]) s[k][q] = true;
  if (o.sightings) for (const q in o.sightings) if (o.sightings[q]) s.sightings[q] = Math.max(1, num(o.sightings[q], 1));
  if (Array.isArray(o.missions)) s.missions = o.missions.filter(m => m && MISSION_T[m.t] && typeof m.n === 'number').slice(0, 3);
  if (o.st) for (const k in s.st) s.st[k] = num(o.st[k], 0);
  // version 2 -> 3: no daily data yet, so freshDaily() stays as is
  const dl = o.daily, isDay = v => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v);
  if (dl && typeof dl === 'object'){
    for (const k of ['streak', 'maxStreak', 'best', 'dayBest', 'flights']) s.daily[k] = num(dl[k], 0);
    if (isDay(dl.last)) s.daily.last = dl.last; if (isDay(dl.day)) s.daily.day = dl.day;
    s.daily.claimed = !!dl.claimed && !!s.daily.last;
  }
  return s;
}
const save = loadSave();
function persist(){ try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} }
persist();   // writes the migrated save under the new key right away
const PD = id => save.planes[id || save.plane];
const curEq = () => PD().eq;
const equippedPets = () => save.pets.eq.filter(id => save.pets.own[id]).map(id => ({id, lv:save.pets.own[id].lv}));
const currentStats = () => buildStats(save.plane, PD(), save.acct, equippedPets());
