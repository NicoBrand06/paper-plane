// Paper Plane — game.js
// Game state, run flow, simulation events, update loop.
'use strict';
// ---------- game state ----------
let state = 'title', world = null, stats = currentStats();
let camX = 0, camY = -14, rcX = 0, rcY = -14, ix = 0, iy = 0;
let realT = 0, titleT = 0, meterPh = 0, meter = 0, crashT = 0, slowT = 0, timeScale = 1, flash = 0, shake = 0;
let inputDown = false, holdBlocked = false, keyHeld = false; const pointers = new Set();
let trail = [], parts = [], pops = [];
let cine = null, zoom = 1, flashC = 11, dragonPath = [], dragonK = 0, craneK = 0, slowK = 0, hudY = 60, comboPop = null, infoTimer = 0, bannerTimer = 0;
let run = null, overAt = 0, launchAt = 0, crashPlane = null, kidThrow = 0, lastDist = 0;
const titleP = {x:0, y:100, a:0};
let titlePets = [];
const AB_IC = {comet:'rocket', flip:'flip', thermal:'updraft', burner:'rocket', guns:'guns', roll:'double', bombs:'bombs', flap:'feather', cloak:'cloak', pulse:'pulse', hyper:'rocket', midas:'midas', flare:'flare'};
const TITLE_M = /[?&]m=(\d+)/.test(location.search) ? +location.search.match(/[?&]m=(\d+)/)[1] : 330; // ?m=900 previews the sky at that distance
const distM = () => world ? world.maxM : 0;

// ---------- DOM ----------
const el = {title:$('#title'), over:$('#over'), hud:$('#hud'), hudDist:$('#hudDist'), hudCoins:$('#hudCoins'), hudCoinsN:$('#hudCoins span'), hint:$('#hint'),
  ovDist:$('#ovDist'), ovCoins:$('#ovCoins'), ovBest:$('#ovBest'), ovBank:$('#ovBank'), newBest:$('#newBest'), titleBest:$('#titleBest'), corner:$('#corner'),
  shop:$('#hangar'), toast:$('#toast'), btnSound:$('#btnSound'), btnFx:$('#btnFx'),
  puInfo:$('#puInfo'), banner:$('#banner'), ovPU:$('#ovPU'), ovPUList:$('#ovPUList'), tiMis:$('#tiMis'), ovMis:$('#ovMis'), ovNudge:$('#ovNudge'), ovProg:$('#ovProg'), ovStars:$('#ovStars')};
el.hudMul = document.createElement('span'); el.hudMul.className = 'mul hidden'; el.hudCoins.appendChild(el.hudMul);
let hudM = -1, hudC = -1;
function show(e, on){ e.classList.toggle('hidden', !on); }
function refreshToggles(){ el.btnSound.textContent = save.sound ? 'SOUND ON' : 'SOUND OFF'; el.btnSound.classList.toggle('off', !save.sound); el.btnFx.textContent = save.fx ? 'FX ON' : 'FX OFF'; el.btnFx.classList.toggle('off', !save.fx); }
function refreshTitle(){ ensureMissions(); renderMissions(); refreshDailyBtn(); el.titleBest.textContent = save.best > 0 ? `BEST ${save.best}m  ·  ${save.coins} COINS` : ''; }
let toastTimer = 0;
function toast(msg){ el.toast.textContent = msg; el.toast.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.toast.classList.remove('show'), 1700); }

// ---------- particles & popups ----------
function burst(x, y, n, cols, spd, opt){
  for (let i = 0; i < n; i++){
    const a = Math.random() * Math.PI * 2, v = spd * (0.4 + Math.random() * 0.6);
    parts.push({x, y, vx:Math.cos(a) * v + ((opt && opt.vx) || 0), vy:Math.sin(a) * v + ((opt && opt.vy) || 0), g:(opt && opt.g != null) ? opt.g : 120, life:0, max:0.4 + Math.random() * 0.5, c:cols[(Math.random() * cols.length) | 0], s:(opt && opt.s) || (Math.random() < 0.3 ? 2 : 1), spin:opt && opt.spin, star:opt && opt.star});
  }
}
function confetti(){ const p = world.plane; burst(p.x + 30, p.y + 20, 26, [6, 10, 18, 11, 7], 110, {g:90}); }
function pop(text, x, y, color, size){ pops.push({text, x, y, t:0, life:0.95, color, size:size || 1, screen:false}); }
function popScreen(text, color, size){ pops.push({text, t:0, life:1.3, color, size:size || 2, screen:true}); }

// ---------- run flow ----------
function validEq(){
  const e = Object.assign({}, curEq());
  for (const t in e){ const own = save.cos[t] && save.cos[t][e[t]]; const mine = t === 'paint' && e[t] === 'm_' + save.plane && PD().mlv >= ECON.MASTERY_PAINT_AT; if (!own && !mine) e[t] = {paint:'paper', trail:'paper', decal:'none', crash:'crumple'}[t]; }
  return e;
}
// daily = true: today's Daily Flight (seeded course, the Comet, no pets or upgrades, so everyone flies the same thing)
function startRun(daily){
  const forceLeg = (location.search.match(/[?&]legend=(\w+)/) || [])[1];
  if (daily){
    const seed = dailySeed(), dz = dailyZoneIdx();
    stats = buildStats('comet', null, {}, []);
    world = makeWorld(seed, stats, {daily:dz, legend:!!forceLeg || makeRng(seed ^ 0x2545f491)() < DAILY.LEGEND, legendKind:forceLeg && forceLeg !== '1' ? forceLeg : ''});
  } else {
  stats = currentStats();
  const legChance = Math.min(PU.LEGEND_MAX, PU.LEGEND_BASE + PU.LEGEND_PITY * save.noLegend);
  world = makeWorld((Math.random() * 1e9) | 0, stats, {legend:!!forceLeg || Math.random() < legChance, legendKind:forceLeg && forceLeg !== '1' ? forceLeg : '', legendAt:forceLeg ? 2 : null});
  }
  cine = null; zoom = 1; dragonPath = []; comboPop = null;
  state = 'launch'; meterPh = 0; meter = 0; kidThrow = 0; crashPlane = null; slowT = 0; timeScale = 1; shake = 0;
  trail = []; parts = []; pops = [];
  run = {daily:!!daily, rewarded:!!daily && dailyAvailable(), paid:false, lap:0, eq:daily ? {paint:'comet', trail:'comet', decal:'none', crash:'confetti'} : validEq(), star0:save.stars, stars:0, abUses:0, kills:0, coinsBank:0, time:0, best0:save.best, passedBest:false, hintT:0, held:false, released:false, fresh:[], sighted:{}, nears:0, gx0:0, k1000:false, noClimbX:0, maxNoClimb:0, zoneMax:0, ghostRec:[], ghostT:0};
  buddy = null; ambFx = []; loadGhost(); ensureMissions(); noteP = null;
  if (daily){ ghost = null; run.best0 = dailyDayBest(); }
  const eg = (location.search.match(/[?&]egg=([\w,]+)/) || [])[1] || '', R = Math.random;
  run.eggs = {ufo:R() < EGG.UFO || eg.includes('ufo'), whale:R() < EGG.WHALE || eg.includes('whale'), nessie:R() < EGG.NESSIE || eg.includes('nessie'), note:R() < EGG.NOTE || eg.includes('note'), bigp:R() < EGG.BIGP || eg.includes('bigp')};
  if (daily) for (const k in run.eggs) run.eggs[k] = false;
  run.noteAt = 8 + R() * 20; run.weather = daily ? '' : eg.includes('rain') ? 'rain' : eg.includes('fog') ? 'fog' : R() < EGG.RAIN ? 'rain' : R() < EGG.FOG / (1 - EGG.RAIN) ? 'fog' : '';
  if (SEASON) setTimeout(() => sight('season'), 1500);
  camX = world.plane.x - W * 0.3; camY = -14;
  launchAt = performance.now();
  show(el.title, false); show(el.over, false); show(el.corner, false); show(el.hud, true); show(el.hint, false);
  hudM = hudC = -1; updHud(); measureHud(); setupAbBtn();
  flash = 0.25;
  if (daily) showZoneBanner('DAILY FLIGHT · ' + ZONES[world.daily].name);
}
function doLaunch(){
  const p = world.plane, m = meter, perfect = m >= CFG.PERFECT;
  p.v = launchSpeed(m, stats); p.a = p.pitch = CFG.LAUNCH_ANGLE;
  state = 'fly'; kidThrow = 0.35; sfx.launch();
  save.runs++; if (run.rewarded) dailyClaim(); persist(); anRunStart(run.daily);   // a run counts once the plane is thrown, so leaving mid-flight still records it (and uses up today's Daily reward)
  pop(perfect ? 'PERFECT!' : m > 0.65 ? 'GOOD!' : m > 0.35 ? 'OK' : 'WEAK...', p.x + 10, p.y + 16, PAL[perfect ? 19 : m > 0.65 ? 10 : 7], perfect ? 1.3 : 1);
  burst(p.x - 4, p.y, perfect ? 16 : 8, perfect ? [19, 18, 11] : [11, 12], 50, {g:0});
  if (perfect){ shake = 0.25; flash = 0.2; }
  if (!save.hint) show(el.hint, true);
  const give = (location.search.match(/[?&]pu=([\w,]+)/) || [])[1];   // ?pu=shield,ghost gives power-ups at launch (testing)
  const zq = (location.search.match(/[?&]zone=(\d)/) || [])[1]; if (zq && !run.daily) jumpToZone(+zq - 1);   // ?zone=3 starts in zone 3 (testing)
  if (give) give.split(',').forEach(id => { if (PU_BY[id]){ applyPU(world, id); world.events.push({type:'pu', id, x:p.x, y:p.y}); } });
}
function doCrash(e){
  state = 'crashed'; crashT = 0; shake = 1; slowT = 0.12; sfx.crash();
  const p = world.plane;
  crashPlane = {x:p.x, y:Math.max(p.y, 2), vx:p.v * Math.cos(p.a) * 0.25, vy:e.kind === 'ground' ? 0 : 30, rot:p.pitch, vr:e.kind === 'ground' ? 3 : 9, age:0};
  const ce = run.eq.crash;
  if (ce === 'confetti'){ burst(p.x, p.y, 70, [22, 10, 18, 7, 20, 14], 150, {g:90}); burst(p.x, p.y, 12, [11], 60, {g:20, star:true}); }
  else if (ce === 'pixel'){ crashPlane.gone = true; flash = 0.4; flashC = 9; burst(p.x, p.y, 60, [11, 12, 13, 14, 10, 9, 22], 190, {g:120, s:3}); burst(p.x, p.y, 30, [10, 11], 90, {g:0, s:2}); }
  else if (ce === 'unfold'){ crashPlane.unfold = true; crashPlane.vr = 0; burst(p.x, p.y, 14, [11, 12], 50, {g:60}); }
  else burst(p.x, p.y, 22, [11, 12, 13, 14], 90, {g:160});
  show(el.hint, false);
}
function endRun(){
  state = 'over'; show(abBtn, false);
  anRunEnd(run.daily, world.maxM, run.zoneMax);
  if (run.daily) return endDailyRun();
  el.over.classList.remove('daily'); el.newBest.textContent = 'NEW BEST!';
  const m = world.maxM, earned = world.coinsRun, nb = m > run.best0 && m > 0;   // vs the best before this run (saveProgress may have stored part of it)
  if (m > save.best) save.best = m;
  save.coins += earned; save.st.dist += m; save.st.abilities += run.abUses; save.st.kills += run.kills;
  if (run.hintT > 3) save.hint = true;
  save.noLegend = world.got.some(id => PU_BY[id].rar === 3) ? 0 : save.noLegend + 1;   // legendary pity timer
  persist();
  renderRunPUs();
  if (nb) saveGhost();
  checkMissions(); checkBadges(); renderMissions();
  el.ovNudge.textContent = nudge(m);
  el.ovProg.innerHTML = progressRun(m, earned);
  rollMissions();
  lastDist = m;
  el.ovDist.textContent = m + 'm'; el.ovCoins.textContent = '+' + earned; el.ovBest.textContent = save.best + 'm'; el.ovBank.textContent = save.coins; el.ovStars.textContent = save.stars;
  show(el.newBest, nb); show(el.hud, false); show(el.over, true); show(el.corner, true); anAsk(); fitOver();
  overAt = performance.now();
  if (nb) sfx.best();
}
// shrink the game-over card if it does not fit between the top button row and the bottom of the screen
function fitOver(){
  const card = el.over.querySelector('.card'); if (!card || el.over.classList.contains('hidden')) return;
  card.style.transform = '';
  const top = parseFloat(getComputedStyle(el.over).paddingTop) || 0, room = innerHeight - top - 8, h = card.offsetHeight;
  if (h > room) card.style.transform = `scale(${Math.max(0.6, room / h).toFixed(3)})`;
}
window.addEventListener('resize', fitOver);
if (window.ResizeObserver) new ResizeObserver(fitOver).observe(el.over.querySelector('.card'));   // re-fit when content or the font changes its height (transform does not)
// Leaving mid-run (tab hidden, page closed, Back button, ARCADE): keep the distance flown so far as the best.
// Coins are still only banked when the run ends, as before.
function saveProgress(){
  if (run && run.daily){ dailyLeave(); persist(); return; }
  if (run && world && (state === 'fly' || state === 'crashed') && world.maxM > save.best) save.best = world.maxM;
  persist();
}
function updHud(){
  const m = distM(), c = world ? world.coinsRun : 0, fxw = world ? world.fx : {}, crane = fxw.crane > 0;
  const mk2 = m + (crane ? 'c' : '');
  if (mk2 !== hudM){ hudM = mk2; el.hudDist.innerHTML = m + '<small>m</small>' + (crane ? '<span class="mul">×' + PU.CRANE_DIST + '</span>' : ''); }
  const cm = (fxw.double > 0 ? 2 : 1) * (crane ? PU.CRANE_COINS : 1), cms = cm > 1 ? '×' + cm : '';
  if (el.hudMul.textContent !== cms){ el.hudMul.textContent = cms; show(el.hudMul, !!cms); }
  if (c !== hudC){ if (hudC >= 0 && c > hudC){ el.hudCoins.classList.remove('bump'); void el.hudCoins.offsetWidth; el.hudCoins.classList.add('bump'); } hudC = c; el.hudCoinsN.textContent = c; }
}

// ---------- events from the simulation ----------
function measureHud(){ const r = el.hudDist.getBoundingClientRect(); hudY = Math.round((r.bottom + 8) * dpr); }
function showInfo(def){
  el.puInfo.innerHTML = `<span class="nw">NEW</span><b style="color:${PAL[RAR_C[def.rar]]}">${def.name}</b> · ${def.desc}`;
  el.puInfo.classList.add('show'); show(el.hint, false); clearTimeout(infoTimer);
  infoTimer = setTimeout(() => el.puInfo.classList.remove('show'), 2000);
}
function showBanner(){
  show(el.banner, false); void el.banner.offsetWidth; show(el.banner, true);
  clearTimeout(bannerTimer); bannerTimer = setTimeout(() => show(el.banner, false), 2900);
}
function onPickup(e){
  const def = PU_BY[e.id], rar = def.rar, p = world.plane;
  if (rar === 3){ save.stars += ECON.STAR_LEGENDARY; run.stars += ECON.STAR_LEGENDARY; cine = {t:0, id:e.id, boom:false}; sfx.legend(); flash = 0.35; flashC = 10; burst(e.x, e.y, 20, RAR_PC[3], 60, {g:0}); }
  else {
    pop((e.mystery ? '? ' : '') + def.pop, p.x + 4, p.y + 16, PAL[RAR_C[rar]], 1.2);
    burst(e.x, e.y, 22, RAR_PC[rar], 95, {g:20}); flash = 0.22; flashC = RAR_C[rar]; sfx.pu(rar);
  }
  if (e.id === 'updraft'){ sfx.whoosh(); for (let i = 0; i < 26; i++) parts.push({x:p.x + (Math.random() - 0.5) * 16, y:p.y - 4, vx:(Math.random() - 0.5) * 40, vy:-50 - Math.random() * 90, g:-30, life:0, max:0.5 + Math.random() * 0.4, c:Math.random() < 0.5 ? 19 : 11, s:1}); }
  if (!save.codex[e.id]){ save.codex[e.id] = true; run.fresh.push(e.id); persist(); showInfo(def); }
}
function feathers(x, y, n, o){
  const sp = o ? BIRDS[birdSpecies(o)] : null, cols = sp ? [sp.body, sp.wing, sp.belly, 11] : [11, 12, 13, 14];
  for (let i = 0; i < n; i++) parts.push({x, y, vx:(Math.random() - 0.5) * 70, vy:(Math.random() - 0.2) * 60, g:25, life:0, max:1.2 + Math.random(), c:cols[(Math.random() * cols.length) | 0], s:1, fe:true, ph:Math.random() * 6});
}
function onZone(e){
  const Z = ZONES[e.z];
  if (world.daily != null){ if (e.lap > run.lap){ run.lap = e.lap; showZoneBanner('LAP ' + (e.lap + 1) + ' · ' + Z.name); sfx.zone(); } return; }   // Daily Flight: one theme, banner only when it speeds up
  run.zoneMax = Math.max(run.zoneMax, e.z);
  if (!save.zonesSeen[Z.id]){ save.zonesSeen[Z.id] = true; persist(); }
  if (e.z === 6) sight('space');
  showZoneBanner((e.lap ? 'LAP ' + (e.lap + 1) + ' · ' : 'ZONE ' + (e.z + 1) + ' · ') + Z.name);
  sfx.zone();
}
let zoneTimer = 0;
function showZoneBanner(txt){ const z = $('#zoneBanner'); z.firstChild.textContent = txt; show(z, false); void z.offsetWidth; show(z, true); clearTimeout(zoneTimer); zoneTimer = setTimeout(() => show(z, false), 2600); }
function onAbility(e){
  run.abUses++; const p = world.plane, A = stats.ab;
  switch (e.id){
    case 'flip': case 'roll': burst(p.x, p.y, 10, [11, 19], 60, {g:0}); sfx.whoosh(); if (e.chain > 1){ pop('ROLL x' + e.chain + (e.coins ? ' +' + e.coins : ''), p.x, p.y + 16, PAL[10], 1 + Math.min(e.chain, 8) * 0.05); sfx.combo(e.chain); } save.st.chain = Math.max(save.st.chain, e.chain || 0); break;
    case 'thermal': sfx.draft(); break;
    case 'burner': case 'hyper': sfx.launch(); flash = 0.15; flashC = 9; if (e.r) burst(p.x, p.y, 30, [11, 20], e.r * 4, {g:0}); break;
    case 'guns': tone(900, 0.05, 'square', 0.2, 300); break;
    case 'bombs': tone(300, 0.15, 'triangle', 0.2, 120); break;
    case 'flap': burst(p.x, p.y - 4, 10, [11, 12], 50, {g:60, vy:-30}); tone(400, 0.12, 'triangle', 0.3, 800); break;
    case 'cloak': burst(p.x, p.y, 16, [3, 14, 2], 50, {g:0}); tone(700, 0.3, 'sine', 0.2, 200); break;
    case 'pulse': for (let i = 0; i < 36; i++){ const a = i / 36 * 6.283; parts.push({x:p.x, y:p.y, vx:Math.cos(a) * e.r * 3, vy:Math.sin(a) * e.r * 3, g:0, life:0, max:0.33, c:i & 1 ? 20 : 11, s:1}); } flash = 0.2; flashC = 20; sfx.zap(); break;
    case 'midas': case 'flare': burst(p.x, p.y, 30, [10, 11, 9], 100, {g:0, star:true}); sfx.legendSpawn(); break;
  }
}
function legendBoom(){
  const p = world.plane, def = PU_BY[cine.id];
  flash = 0.85; flashC = 10; shake = 1;
  burst(p.x, p.y, 70, RAR_PC[3], 170, {g:0}); burst(p.x, p.y, 26, [11, 10], 70, {g:-20, star:true});
  popScreen(def.pop, PAL[10], 2.1); sfx.boom();
}
const DEBRIS = {tree:[15, 16, 4, 18], building:[15, 18, 23, 21], power:[23, 7, 3], kite:[22, 10, 11], bird:[0, 9, 12]};
function handleEvents(){
  const ev = world.events;
  for (let i = 0; i < ev.length; i++){
    const e = ev[i];
    switch (e.type){
      case 'coin': burst(e.x, e.y, 8, [10, 11, 9], 60, {g:40}); sfx.coin(); if (e.n > 1) pop('+' + e.n, e.x, e.y + 6, PAL[10], 0.6); break;
      case 'pu': onPickup(e); break;
      case 'legendSpawn': showBanner(); sfx.legendSpawn(); break;
      case 'saved':
        if (e.by === 'shield'){ pop('SHIELD POP!', e.x, e.y + 14, PAL[20], 1); burst(e.x, e.y, 34, [20, 21, 11], 140, {g:60}); sfx.shatter(); flash = 0.25; flashC = 21; shake = 0.45; }
        else if (e.by === 'belly'){ pop('BOING!', e.x, e.y + 14, PAL[7], 1.3); burst(e.x, e.y, 20, [7, 6, 11], 90, {g:80}); sfx.boing(); shake = 0.3; }
        else if (e.by === 'armor'){ pop('ARMOR HIT!', e.x, e.y + 14, PAL[13], 1.1); burst(e.x, e.y, 20, [13, 14, 3], 100, {g:120}); sfx.crash(); shake = 0.5; flash = 0.2; flashC = 22; }
        else if (e.by === 'puppy'){ pop('WOOF! SAVED', e.x, e.y + 14, PAL[11], 1.1); burst(e.x, e.y, 26, [11, 12, 21], 100, {g:40}); sfx.boing(); shake = 0.35; }
        else { pop('WINGMAN SAVE!', e.x, e.y + 14, PAL[11], 1); burst(e.wx, e.wy, 26, [11, 12, 13, 10], 110, {g:120}); sfx.crash(); shake = 0.4; }
        break;
      case 'smash': {
        shake = Math.min(1, shake + 0.55); flash = Math.max(flash, 0.12); flashC = 22;
        burst(e.x, e.y, 18, DEBRIS[e.kind] || [11], 150, {g:180, s:3}); burst(e.x, e.y, 10, [22, 10, 11], 90, {g:60});
        const txt = e.combo > 1 ? 'SMASH x' + e.combo : 'SMASH!';
        if (comboPop && pops.includes(comboPop)){ comboPop.text = txt; comboPop.t = 0; comboPop.size = Math.min(2.6, 1.4 + e.combo * 0.12); }
        else { popScreen(txt, PAL[10], 1.5); comboPop = pops[pops.length - 1]; }
        sfx.smash(e.combo); break;
      }
      case 'puEnd':
        if (e.id === 'crane' || e.id === 'dragon'){ pop('SAFE 2s', e.x, e.y + 14, PAL[11], 0.9); burst(e.x, e.y, 24, RAR_PC[3], 90, {g:30}); }
        else burst(e.x, e.y, 6, [11, 12], 40, {g:0});
        sfx.puEnd(); break;
      case 'near': {
        run.nears++;
        pop(e.combo > 1 ? 'CLOSE! x' + Math.min(e.combo, HAZ.COMBO_MAX) + ' +' + e.bonus : 'CLOSE! +' + e.bonus, e.x + 6, e.y + 12, PAL[e.combo > 1 ? 10 : 19], 1.15 + Math.min(e.combo, 5) * 0.06); slowT = 0.22; sfx.near(); if (e.combo > 1) sfx.combo(e.combo);
        burst(e.x, e.y, 12, [11, 19, 18], 70, {g:0});
        const o = e.o; if (o && (o.kind === 'bird' || o.kind === 'gull' || o.kind === 'crow' || o.kind === 'eagle')) feathers(o.x, o.y, 7, o);
        if (o && o.kind === 'building' && o.vis){ let bi = 0, bd = 1e9; o.vis.wins.forEach((q, i) => { const d = Math.hypot(q.x - e.x, q.y - e.y); if (d < bd){ bd = d; bi = i; } }); if (o.vis.wins.length) o.react = {i:bi, kind:'surprise', t:1.6}; }
        break;
      }
      case 'golden': popScreen('GOLDEN PIGEON! +' + HAZ.GOLDEN_COINS, PAL[10], 1.4); burst(e.x, e.y, 50, [10, 11, 9], 140, {g:20, star:true}); flash = 0.4; flashC = 10; sfx.best(); sight('golden'); break;
      case 'zap': flash = Math.max(flash, 0.3); flashC = 11; shake = Math.max(shake, 0.25); sfx.zap(); break;
      case 'shower': popScreen('COIN SHOWER!', PAL[10], 1.3); sfx.pu(1); burst(e.x, e.y, 20, [10, 11, 9], 80, {g:60}); break;
      case 'coinCloud': popScreen('SECRET COIN CLOUD!', PAL[10], 1.3); sfx.sight(); sight('coincloud'); break;
      case 'zone': onZone(e); break;
      case 'ability': onAbility(e); break;
      case 'charge': sfx.click(); break;
      case 'kill': {
        run.kills++; const o = e.o;
        if (BIRDISH[e.kind]){ feathers(e.x, e.y, 12, o); sfx.squawk(); if (e.by === 'gun') save.st.shot++; }
        else if (e.kind === 'shot'){ burst(e.x, e.y, 12, [20, 21, 11], 70, {g:80}); sfx.shatter(); }
        else if (e.kind === 'thrower'){ pop('SPLAT!', e.x, 30, PAL[14], 1); if (e.by === 'bomb') save.st.bombed++; }
        else burst(e.x, e.y, 14, DEBRIS[e.kind] || [11, 12, 3], 110, {g:150, s:2});
        if (e.by === 'dragon') burst(e.x, e.y, 20, [22, 9, 10], 90, {g:-30});
        break;
      }
      case 'bomb': burst(e.x, 2, 26, [1, 2, 3, 14], 90, {g:150, s:2}); shake = Math.max(shake, 0.3); sfx.smash(1); break;
      case 'throw': tone(500, 0.12, 'triangle', 0.15, 250); break;
      case 'splash': burst(e.x, 2, 10, [20, 21, 11], 50, {g:140}); break;
      case 'midas': burst(e.x, e.y, 24, [10, 11, 9], 120, {g:40, star:true}); pop('GOLD!', e.x, e.y + 10, PAL[10], 1); sfx.coin(); run.kills++; break;
      case 'petFire': {
        const n = 10; for (let i = 0; i < n; i++){ const k = i / n; parts.push({x:lerp(e.x, e.tx, k), y:lerp(e.y, e.ty, k), vx:0, vy:e.id === 'dragon' ? 10 : 0, g:0, life:0, max:0.15 + k * 0.2, c:e.id === 'dragon' ? [22, 9, 10][i % 3] : 20, s:e.id === 'dragon' ? 2 : 1}); }
        if (e.id === 'dragon') sfx.zap(); else tone(1400, 0.06, 'square', 0.2, 700); break;
      }
      case 'stall': pop('STALL! LET GO', e.x, e.y + 12, PAL[7], 0.8); sfx.stall(); break;
      case 'mile': flash = 0.32; popScreen(e.m + 'm!', PAL[10], 2.2); sfx.mile(); confetti(); break;
      case 'draft': sfx.draft(); break;
      case 'crash': doCrash(e); if (['bird', 'gull', 'crow', 'eagle'].includes(e.kind)){ feathers(e.x, e.y, 26); sfx.squawk(); } break;
    }
  }
  ev.length = 0;
}

// ---------- update ----------
function camFollow(tx, ty, dt, kx, ky){ camX += (tx - camX) * (1 - Math.exp(-kx * dt)); camY += (ty - camY) * (1 - Math.exp(-ky * dt)); }
function camTargetY(y){ return clamp(y - H * 0.48, -14, Math.max(-14, CFG.CEILING + 50 - H)); }
let testHold = false;
const SHOTS = ((location.search.match(/shot=([\d.,]+)/) || [])[1] || '').split(',').filter(Boolean).map(Number);
function update(dt){
  realT += dt;
  if (slowT > 0){ slowT -= dt; timeScale = 0.3; } else timeScale += (1 - timeScale) * (1 - Math.exp(-9 * dt));
  // legendary pickup: freeze-frame, slow-mo zoom on the transformation, then the explosion
  if (cine){ cine.t += dt; if (!cine.boom && cine.t >= 1.0){ cine.boom = true; legendBoom(); } if (cine.t > 1.35) cine = null; }
  const cineK = cine && !cine.boom ? (cine.t < 0.22 ? 0 : 0.15) : 1;
  zoom = !cine ? 1 : !cine.boom ? (cine.t < 0.22 ? 1.06 : 1.06 + 0.4 * (1 - Math.pow(1 - (cine.t - 0.22) / 0.78, 3))) : 1.46 - 0.46 * Math.min(1, (cine.t - 1) / 0.3);
  const fxa = world && state === 'fly' ? world.fx : {};
  const gdt = dt * timeScale * cineK * (fxa.slowmo > 0 ? PU.SLOWMO : 1);
  const ek = 1 - Math.exp(-3 * dt);
  dragonK += ((fxa.dragon > 0 ? 1 : 0) - dragonK) * ek; craneK += ((fxa.crane > 0 ? 1 : 0) - craneK) * ek; slowK += ((fxa.slowmo > 0 ? 1 : 0) - slowK) * ek;
  flash = Math.max(0, flash - dt * 2.2);
  shake = Math.max(0, shake - dt * 2.4);
  kidThrow = Math.max(0, kidThrow - dt);

  if (state === 'title'){
    titleT += dt;
    const hgo = typeof hangarOpen !== 'undefined' && hangarOpen, w = 2.2, A = hgo ? 6 : 16 + 16 * (0.5 + 0.5 * Math.sin(titleT * 0.4)), V = hgo ? 6 : 16;
    const baseY = hgo ? H + 1 - showFy * H - 14 : (H > 200 ? H * 0.72 : 150);
    titleP.x = 60 * titleT + A * Math.cos(w * titleT); titleP.y = baseY + V * Math.sin(w * titleT);
    titleP.a = Math.atan2(V * w * Math.cos(w * titleT), 60 - A * w * Math.sin(w * titleT));
    camX = 60 * titleT - W * (hgo ? 0.5 : 0.45); camY = -14;
    pushTrail(titleP.x - Math.cos(titleP.a) * 7, titleP.y - Math.sin(titleP.a) * 7);
    const eqp = save.pets.eq; if (titlePets.map(q => q.id).join() !== eqp.join()) titlePets = eqp.map(id => ({id, x:titleP.x, y:titleP.y}));
    titlePets.forEach((q, i) => { const k = 1 - Math.exp(-6 * dt); q.x += (titleP.x - 13 - i * 9 - q.x) * k; q.y += (titleP.y + 9 + Math.sin(titleT * 3 + i * 2) * 3 - q.y) * k; });
  } else if (state === 'launch'){
    meterPh += dt * CFG.METER_HZ * Math.PI * 2; meter = 0.5 - 0.5 * Math.cos(meterPh);
    world.plane.y = CFG.LAUNCH_ALT + Math.sin(realT * 3) * 0.6;
    camFollow(world.plane.x - W * 0.3, camTargetY(world.plane.y), dt, 8, 5);
    if (TEST && meter > 0.85 && performance.now() - launchAt > 600) doLaunch();
  } else if (state === 'fly'){
    const p = world.plane;
    let hold = inputDown && !holdBlocked;
    if (TEST && Math.random() < 0.012) fireAbility();
    if (TEST){ const u = world.pus.find(u => !u.got && u.x > p.x && u.x < p.x + 260), lo = u ? u.y - 12 : 55, hi = u ? u.y + 6 : 95; if (p.y < lo && p.v > 60) testHold = true; else if (p.y > hi || p.v < 62) testHold = false; hold = testHold; }
    if (godMode) p.inv = Math.max(p.inv, 0.5);
    const steps = Math.max(1, Math.ceil(gdt / (1 / 120))), h = gdt / steps;
    for (let i = 0; i < steps && state === 'fly'; i++){ stepWorld(world, h, hold); handleEvents(); }
    genWorld(world, p.x + W + 320); pruneWorld(world, camX - 90);
    run.time += gdt;
    run.ghostT += gdt; if (!run.gx0) run.gx0 = p.x;
    if (run.ghostT >= 0.1 && run.ghostRec.length < 3000){ run.ghostT -= 0.1; run.ghostRec.push([Math.round(p.x - run.gx0), Math.round(p.y), Math.round(p.a * 100)]); }
    if ((run.time * 4 | 0) !== ((run.time - gdt) * 4 | 0)) checkMissions();
    if (!run.k1000 && !run.daily && world.maxM >= 1000){ run.k1000 = true; popScreen('1000 METERS!!', PAL[10], 2.2); flash = 0.5; flashC = 10; sfx.best(); for (let i = 0; i < 4; i++) burst(p.x + (i - 1.5) * 40, p.y + 30, 40, [22, 10, 18, 14], 160, {g:30, star:true}); sight('thousand'); checkBadges(); }
    if (hold) run.held = true; else if (run.held) run.released = true;
    if (!save.hint && !el.hint.classList.contains('hidden')){ run.hintT += dt; if (run.hintT > 6 || (run.hintT > 2.5 && run.held && run.released)){ show(el.hint, false); save.hint = true; persist(); } }
    if (run.best0 > 0 && !run.passedBest && world.maxM > run.best0){ run.passedBest = true; popScreen('NEW BEST!', PAL[19], 1.8); sfx.best(); confetti(); flash = 0.25; }
    if (state === 'fly'){
      const fx = world.fx, tx = p.x - Math.cos(p.pitch) * 7, ty = p.y - Math.sin(p.pitch) * 7;
      if (fx.rocket > 0){ const n = Math.floor(gdt * 140 + Math.random()); for (let i = 0; i < n; i++) parts.push({x:tx, y:ty + (Math.random() - 0.5) * 2, vx:-40 - Math.random() * 70, vy:(Math.random() - 0.5) * 24, g:-20, life:0, max:0.15 + Math.random() * 0.25, c:[10, 9, 22, 22, 6, 11][(Math.random() * 6) | 0], s:Math.random() < 0.4 ? 2 : 1}); }
      if (fx.feather > 0 && Math.random() < gdt * 8) parts.push({x:p.x + (Math.random() - 0.5) * 10, y:p.y - 2, vx:-12, vy:-5, g:3, life:0, max:1.3, c:11, s:1});
      if (fx.crane > 0){ const n = Math.floor(gdt * 45 + Math.random()); for (let i = 0; i < n; i++) parts.push({x:tx + (Math.random() - 0.5) * 6, y:ty + (Math.random() - 0.5) * 6, vx:-20, vy:(Math.random() - 0.5) * 20, g:-8, life:0, max:0.5 + Math.random() * 0.5, c:Math.random() < 0.6 ? 10 : 11, s:1, star:Math.random() < 0.35}); }
      if (fx.dragon > 0){ dragonPath.push({x:p.x, y:p.y}); if (dragonPath.length > 240) dragonPath.shift(); if (Math.random() < gdt * 20) parts.push({x:p.x + 8, y:p.y, vx:30, vy:(Math.random() - 0.5) * 20, g:-20, life:0, max:0.3, c:Math.random() < 0.5 ? 9 : 22, s:1}); }
      else if (dragonPath.length) dragonPath = [];
      if (world.wing && Math.random() < gdt * 25) parts.push({x:world.wing.x - 4, y:world.wing.y, vx:-10, vy:0, g:0, life:0, max:0.3, c:12, s:1});
      pushTrail(tx, ty);
      for (const o of world.obs) if (o.react && o.react.t > 0) o.react.t -= dt;
      if (run.eggs.note && !noteP && run.time > run.noteAt){ noteP = {x:p.x + W, y:clamp(p.y + 28, 40, 220)}; run.eggs.note = false; }
      if (noteP){ noteP.x -= 70 * gdt; if (noteP.x < camX - 40) noteP = null; else if (SX(noteP.x) < W - 10 && SX(noteP.x) > 10) sight('note'); }
      if (buddy){ buddy.t += gdt; const k = 1 - Math.exp(-3 * gdt), lx = buddy.x; if (buddy.t < 3.5){ buddy.x += (p.x - 12 - buddy.x) * k; buddy.y += (p.y + 16 + Math.sin(buddy.t * 3) * 3 - buddy.y) * k; } else { buddy.x += 60 * gdt; buddy.y += 40 * gdt; } buddy.a = Math.atan2(buddy.y - (buddy.py || buddy.y), Math.max(0.01, buddy.x - lx)); buddy.py = buddy.y; if (buddy.t > 6) buddy = null; }
      camFollow(p.x - W * 0.3 + clamp((p.v - 100) * 0.12, -10, 25), camTargetY(p.y), dt, 8, 5);
    }
    updHud(); updAbBtn();
    if (TEST && SHOTS.length && run.time > SHOTS[0]){ SHOTS.shift(); render(); const im = document.createElement('img'); im.className = 'testshot'; im.src = cvs.toDataURL('image/png'); im.style.display = 'none'; document.body.appendChild(im); }
  } else if (state === 'crashed' || state === 'over'){
    if (crashPlane){
      const c = crashPlane;
      c.age += gdt; c.vy -= (c.unfold ? 60 : 220) * gdt; c.x += c.vx * gdt; c.y += c.vy * gdt; c.rot += c.vr * gdt; c.vx *= Math.exp(-1.5 * gdt);
      if (c.y <= 2){ c.y = 2; c.vy = Math.abs(c.vy) > 40 ? -c.vy * 0.3 : 0; c.vr *= 0.5; c.vx *= 0.6; }
    }
    if (state === 'crashed'){ crashT += dt; if (crashT > 0.9) endRun(); }
    if (TEST && !/test=over/.test(location.search) && state === 'over' && performance.now() - overAt > 800) testOver();
  }
  // draft motes
  if (world && state !== 'title'){
    for (const d of world.drafts){
      if (d.x + d.w < camX || d.x > camX + W) continue;
      if (Math.random() < dt * 14) parts.push({x:d.x + Math.random() * d.w, y:Math.max(0, camY) + Math.random() * H * 0.8, vx:0, vy:40 + Math.random() * 40, g:0, life:0, max:0.8 + Math.random() * 0.6, c:Math.random() < 0.5 ? 19 : 11, s:1});
    }
  }
  // particles
  for (let i = parts.length - 1; i >= 0; i--){ const q = parts[i]; q.life += gdt; if (q.life >= q.max){ parts.splice(i, 1); continue; } if (q.fe){ q.vx *= Math.exp(-2.5 * gdt); q.vy = Math.max(q.vy, -14); q.x += Math.sin(q.life * 6 + q.ph) * 14 * gdt; } q.vy -= q.g * gdt; q.x += q.vx * gdt; q.y += q.vy * gdt; }
  if (parts.length > 400) parts.splice(0, parts.length - 400);
  for (let i = pops.length - 1; i >= 0; i--){ pops[i].t += dt; if (pops[i].t > pops[i].life) pops.splice(i, 1); }
  for (let i = trail.length - 1; i >= 0; i--) if (realT - trail[i].t > 0.65) { trail.splice(0, i + 1); break; }

  if (state === 'title' || !world) setPhase(TITLE_M); else setPhaseF(zonePhaseAt(camX + W * 0.3));
  { const zc = world && state !== 'title' ? zoneIdAt(camX + W * 0.5) : ''; stormK += ((zc === 'storm' ? 1 : 0) - stormK) * ek * 0.6; spaceK += ((zc === 'space' ? 1 : 0) - spaceK) * ek * 0.6; }
}
function pushTrail(x, y){ trail.push({x, y, t:realT}); if (trail.length > 90) trail.shift(); }

