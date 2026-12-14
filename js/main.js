// Paper Plane — main.js
// Loop, input, menus, debug, boot.
'use strict';
// ---------- loop ----------
let lastNow = performance.now();
const raf = /test=timer/.test(location.search) ? (f => setTimeout(() => f(performance.now()), 16)) : (f => requestAnimationFrame(f));
function frame(now){
  raf(frame);
  const dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000)); lastNow = now;
  if (dt > 0) fps += (1 / dt - fps) * 0.05;
  try { update(dt); render(); }
  catch (e) { console.error(e); if (TEST) document.body.dataset.err = (document.body.dataset.err || '') + ' ' + e.message; }
}

// ---------- input ----------
function onPress(){
  if (save.sound) ensureAudio();
  inputDown = true;
  if (state === 'title'){ startRun(); holdBlocked = true; return; }
  if (state === 'launch'){ if (performance.now() - launchAt > 120){ doLaunch(); } holdBlocked = true; return; }
  if (state === 'over'){ if (performance.now() - overAt > 450){ startRun(); holdBlocked = true; } }
}
function onRelease(){ inputDown = false; holdBlocked = false; }
const uiTarget = e => e.target && e.target.closest && e.target.closest('button, a, .modal, #toast, #ovAsk');
window.addEventListener('pointerdown', e => { if (uiTarget(e)) return; if (sunTap(e)){ if (e.cancelable) e.preventDefault(); return; } pointers.add(e.pointerId); if (e.cancelable) e.preventDefault(); onPress(); }, {passive:false});
const ptrUp = e => { pointers.delete(e.pointerId); if (!pointers.size && !keyHeld) onRelease(); };
window.addEventListener('pointerup', ptrUp); window.addEventListener('pointercancel', ptrUp);
window.addEventListener('blur', () => { pointers.clear(); keyHeld = false; onRelease(); });
window.addEventListener('contextmenu', e => e.preventDefault());
const HOLD_KEYS = new Set(['Space', 'ArrowUp', 'KeyW', 'Enter', 'NumpadEnter']);
window.addEventListener('keydown', e => {
  if (!e.repeat && (konamiKey(e) || debugKey(e))){ e.preventDefault(); return; }
  if (!el.shop.classList.contains('hidden')){ if (e.key === 'Escape') closeShop(); return; }
  if (e.metaKey || e.ctrlKey || e.altKey || e.key === 'Tab') return;
  if (HOLD_KEYS.has(e.code) || e.code === 'ArrowDown') e.preventDefault();
  if (e.repeat) return;
  if (state === 'over' || state === 'title'){ if (state === 'title' || performance.now() - overAt > 450){ keyHeld = true; onPress(); } return; }
  if (HOLD_KEYS.has(e.code)){ keyHeld = true; onPress(); }
});
window.addEventListener('keyup', e => { if (keyHeld && (HOLD_KEYS.has(e.code) || state !== 'fly')){ keyHeld = false; if (!pointers.size) onRelease(); } });

// buttons: squash & stretch + click blip
document.addEventListener('pointerdown', e => { const bt = e.target.closest && e.target.closest('.btn'); if (!bt) return; bt.classList.remove('squish'); void bt.offsetWidth; bt.classList.add('squish'); }, true);
document.addEventListener('animationend', e => { if (e.animationName === 'squish') e.target.classList.remove('squish'); });
function onBtn(id, fn){ $(id).addEventListener('click', e => { e.currentTarget.blur(); if (save.sound) ensureAudio(); sfx.click(); fn(e); }); }
onBtn('#btnAgain', () => { if (state === 'over') startRun(); });
onBtn('#btnShop', () => openShop());
onBtn('#btnShopT', () => openShop());
onBtn('#btnCodex', () => openShop('codex'));
onBtn('#btnCodexT', () => openShop('codex'));
onBtn('#btnSound', () => { save.sound = !save.sound; if (save.sound){ ensureAudio(); sfx.coin(); } persist(); refreshToggles(); });
onBtn('#btnFx', () => { save.fx = !save.fx; persist(); refreshToggles(); });
onBtn('#btnShare', () => share());
onBtn('#btnDaily', () => { if (state === 'title') startRun(true); });
onBtn('#btnDReplay', () => { if (state === 'over') startRun(true); });
onBtn('#btnDShare', () => shareDaily());
const ARCADE_URL = 'https://nicobrand06.github.io/';   // full URL so it also works when the game is opened as a local file
onBtn('#btnArcade', () => { saveProgress(); location.href = ARCADE_URL; });
window.addEventListener('pagehide', saveProgress);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') saveProgress(); });

async function share(){
  const text = `✈️ I flew ${lastDist}m in Paper Plane — beat that: ${location.href}`;
  let ok = false;
  try { if (navigator.clipboard && window.isSecureContext){ await navigator.clipboard.writeText(text); ok = true; } } catch (e) {}
  if (!ok){ try { const ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;opacity:0;top:0;left:0'; document.body.appendChild(ta); ta.select(); ok = document.execCommand('copy'); ta.remove(); } catch (e) {} }
  toast(ok ? 'COPIED! PASTE IT TO A FRIEND' : 'COULD NOT COPY :(');
  if (ok) anShare('normal');
}

// ---------- power-up codex & run summary ----------
function picHTML(id, extra){ return `<div class="pic r${PU_BY[id].rar}" data-pic="${id}">${extra || ''}</div>`; }
function fillIcons(root){ root.querySelectorAll('[data-pic]').forEach(d => d.prepend(iconCanvas(d.dataset.pic))); root.querySelectorAll('[data-ic]').forEach(d => d.appendChild(iconCanvas(d.dataset.ic, d.dataset.sil === '1'))); }
function renderRunPUs(){
  const counts = {}; for (const id of world.got) counts[id] = (counts[id] || 0) + 1;
  const ids = Object.keys(counts);
  show(el.ovPU, ids.length > 0);
  el.ovPUList.innerHTML = ids.map(id => picHTML(id, (counts[id] > 1 ? `<i>×${counts[id]}</i>` : '') + (run.fresh.includes(id) ? '<em>NEW</em>' : ''))).join('');
  fillIcons(el.ovPUList);
}
// ---------- missions: 3 active, harder ones replace finished ones ----------
function newMission(exclude){
  const k = Math.floor(save.missionsDone / 3), types = Object.keys(MISSION_T).filter(t => !exclude.includes(t)), t = types[(Math.random() * types.length) | 0];
  return {t, n:MISSION_T[t].f(k + (Math.random() < 0.3 ? 1 : 0)), r:MISSION_REWARD(k), done:false};
}
function ensureMissions(){ if (!save.missions) save.missions = []; while (save.missions.length < 3) save.missions.push(newMission(save.missions.map(m => m.t))); }
function missionVal(m){
  if (!world || !run) return 0;
  switch (m.t){ case 'dist': return world.maxM; case 'coins': return world.coinsRun; case 'near': return run.nears; case 'combo': return world.maxCombo; case 'pu': return world.got.length; case 'zone': return run.zoneMax; case 'ability': return run.abUses; case 'kills': return run.kills; }
  return 0;
}
function checkMissions(){
  if (run && run.daily) return;   // Daily Flights don't count toward missions
  for (const m of save.missions) if (!m.done && missionVal(m) >= m.n){ m.done = true; save.coins += m.r; save.stars += ECON.STAR_MISSION; persist(); popScreen('MISSION DONE +' + m.r + ' ★' + ECON.STAR_MISSION, PAL[18], 1.1); sfx.pu(1); }
}
function rollMissions(){
  let changed = false;
  save.missions = save.missions.map(m => { if (!m.done) return m; changed = true; save.missionsDone++; return null; });
  save.missions = save.missions.filter(Boolean); ensureMissions(); if (changed) persist();
}
function missionsHTML(){
  return save.missions.map(m => { const v = m.done ? m.n : (state === 'over' ? Math.min(m.n, missionVal(m)) : 0);
    return `<div class="mi${m.done ? ' ok' : ''}"><span class="ck">${m.done ? '✓' : '·'}</span><span class="tx">${MISSION_T[m.t].txt(m.n)}</span><span class="rw"><i class="coin"></i>${m.r} <i class="star"></i>${ECON.STAR_MISSION}</span></div>`; }).join('');
}
function renderMissions(){ for (const e2 of [el.tiMis, el.ovMis]) if (e2) e2.innerHTML = '<small>MISSIONS</small>' + missionsHTML(); }

// ---------- achievements (pixel badges; secret ones stay ??? until earned) ----------
function checkBadges(){
  const owned = {}; for (const id in save.planes) owned[id] = save.planes[id].own;
  const c = {runs:save.runs, best:Math.max(save.best, world && !(run && run.daily) ? world.maxM : 0), dailies:save.daily.flights, streak:save.daily.maxStreak, zones:save.zonesSeen, combo:world ? world.maxCombo : 0, pus:world ? world.got.length : 0,
    codex:POWERUPS.filter(u => save.codex[u.id]).length, legend:save.codex.crane || save.codex.dragon, missions:save.missionsDone, sights:Object.keys(save.sightings).length, sightings:save.sightings,
    owned, planes:Object.values(owned).filter(Boolean).length, maxedPlane:Object.values(save.planes).some(pd => Object.values(pd.st).every(v => v >= ECON.STAT_MAX)),
    mastered:Object.values(save.planes).filter(pd => pd.mlv >= ECON.MASTERY_MAX).length, shot:save.st.shot, bombed:save.st.bombed, chain:save.st.chain,
    pets:Object.keys(save.pets.own).length, cos:Object.values(save.cos).reduce((n, o) => n + Object.keys(o).length, 0), level:save.lvl};
  for (const bd of BADGES) if (!save.badges[bd.id] && bd.test(c)){ save.badges[bd.id] = true; save.stars += bd.stars || 0; persist(); toast('BADGE: ' + bd.name); sfx.best(); }
}

// ---------- ghost of your best run ----------
const GHOST_KEY = 'paperplane.ghost.v1';
let ghost = null;
function loadGhost(){ try { const g = JSON.parse(localStorage.getItem(GHOST_KEY)); ghost = g && Array.isArray(g.s) ? g : null; } catch (e){ ghost = null; } }
function saveGhost(){ try { localStorage.setItem(GHOST_KEY, JSON.stringify({d:world.maxM, s:run.ghostRec})); } catch (e){} }
function ghostAt(tm){
  if (!ghost || !run.gx0) return null;
  const f = tm / 0.1, i = Math.floor(f), s = ghost.s; if (i >= s.length - 1) return null;
  const a = s[i], c2 = s[i + 1], k = f - i;
  return {x:run.gx0 + lerp(a[0], c2[0], k), y:lerp(a[1], c2[1], k), a:lerp(a[2], c2[2], k) / 100};
}

// ---------- game-over nudges ----------
function nudge(m){
  const next = (Math.floor(m / ZONE.LEN_M) + 1) * ZONE.LEN_M, gap = next - m, nz = ZONES[(zoneSlot(world, next * CFG.PX_PER_M + 1)).z];
  if (gap <= 90 && !nz.secret) return `You were ${gap}m from the ${nz.name[0] + nz.name.slice(1).toLowerCase()}!`;
  if (run.best0 > m && run.best0 - m <= 60) return `Only ${run.best0 - m}m short of your best!`;
  const close = save.missions.filter(q => !q.done).map(q => ({q, v:missionVal(q)})).filter(o => o.v >= o.q.n * 0.6 && o.v < o.q.n).sort((a, b2) => b2.v / b2.q.n - a.v / a.q.n)[0];
  if (close) return `So close: ${close.v}/${close.q.n} on "${MISSION_T[close.q.t].txt(close.q.n)}"`;
  const tips = ['Tip: dive to build speed, then pull up.', 'Tip: close calls build a coin combo.', 'Tip: warning signs on the right mean something is coming.', 'Tip: stay high in the Night Sky… something is up there.', 'Tip: the shop upgrades power-up duration.'];
  return tips[(Math.random() * tips.length) | 0];
}

// ---------- title secrets: Konami code & tapping the sun ----------
const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'KeyB', 'KeyA'];
let konamiI = 0, sunPos = null, sunTaps = 0;
function konamiKey(e){
  if (state !== 'title') return false;
  konamiI = e.code === KONAMI[konamiI] ? konamiI + 1 : (e.code === KONAMI[0] ? 1 : 0);
  if (konamiI < KONAMI.length) return e.code.startsWith('Arrow') || e.code === 'KeyB' || (e.code === 'KeyA' && konamiI > 0);
  konamiI = 0; save.retro = !save.retro; save.sightings.retro = true; persist(); toast(save.retro ? 'RETRO MODE!' : 'COLOR MODE'); sfx.sight();
  setTimeout(() => location.reload(), 700); return true;
}
function sunTap(e){
  if (state !== 'title' || !sunPos) return false;
  const bx = e.clientX * dpr / scale, by = e.clientY * dpr / scale;
  if (Math.hypot(bx - sunPos.x, by - sunPos.y) > 16) return false;
  sunTaps++; burst(camX + sunPos.x, 0, 6, [10, 11, 9], 40, {g:0}); sfx.click();
  if (sunTaps === 10){ save.planes.solar.own = true; save.plane = 'solar'; persist(); toast('SECRET PLANE: SOLAR WING!'); sight('solar'); sfx.best(); }
  else if (sunTaps < 10) toast(sunTaps >= 5 ? (10 - sunTaps) + '...' : 'the sun giggles');
  return true;
}

// ---------- debug mode: ?debug=1 or press D on the title ----------
let DEBUG = /[?&]debug=1/.test(location.search), fps = 60, godMode = /[?&]god=1/.test(location.search);
const DBG_KEYS = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT'];
function jumpToZone(z){
  const wd = world, p = wd.plane, slot = Math.floor(p.x / CFG.PX_PER_M / ZONE.LEN_M) + 1;
  zoneSlot(wd, (slot - 1) * ZONE.LEN_M * CFG.PX_PER_M);
  wd.zseq.length = slot; wd.zseq.push({z, lap:wd.zseq[slot - 1].lap});
  const nx = slot * ZONE.LEN_M * CFG.PX_PER_M + 5, dx = nx - p.x;
  p.x = nx; wd.scoreX += dx; camX += dx; trail = []; dragonPath = [];
  wd.obs = []; wd.coins = []; wd.drafts = []; wd.gusts = []; wd.pus = []; wd.nextX = nx + 200; wd.lastDraftX = nx;
  if (wd.wing){ wd.wing.x += dx; }
  genWorld(wd, nx + W + 320);
}
function debugKey(e){
  if (e.code === 'KeyD' && state === 'title'){ DEBUG = !DEBUG; toast(DEBUG ? 'DEBUG ON' : 'DEBUG OFF'); return true; }
  if (!DEBUG || state !== 'fly') return false;
  const i = DBG_KEYS.indexOf(e.code);
  if (i >= 0 && !e.shiftKey){ const id = POWERUPS[i].id, p = world.plane; applyPU(world, id); world.events.push({type:'pu', id, x:p.x, y:p.y}); return true; }
  if (e.shiftKey && /^Digit[1-7]$/.test(e.code) && world.daily == null){ jumpToZone(+e.code.slice(5) - 1); return true; }
  if (e.code === 'KeyL'){ spawnPU(world, Math.random() < 0.5 ? 'crane' : 'dragon'); return true; }
  if (e.code === 'KeyN' && world.daily == null){ jumpToZone((world.zcur + 1) % NORMAL_ZONES); return true; }
  if (e.code === 'KeyI'){ godMode = !godMode; toast(godMode ? 'INVINCIBLE' : 'MORTAL'); return true; }
  if (e.code === 'KeyM'){ spawnPU(world, null); return true; }
  return false;
}
function drawCombo(){
  if (!world || state !== 'fly') return;
  const left = HAZ.COMBO_WINDOW - (world.time - world.lastNear);
  if (world.nearCombo < 2 || left <= 0) return;
  const n = Math.min(world.nearCombo, HAZ.COMBO_MAX), x = cvs.width - 12 * dpr, y = hudY + 6 * dpr, w = 92 * dpr;
  dctx.font = `${Math.round(13 * dpr)}px "Press Start 2P", ui-monospace, monospace`; dctx.textAlign = 'right'; dctx.textBaseline = 'top';
  dctx.fillStyle = PAL[0]; dctx.fillText('COMBO ×' + n, x + 2 * dpr, y + 2 * dpr); dctx.fillStyle = PAL[n >= HAZ.COMBO_MAX ? 22 : 10]; dctx.fillText('COMBO ×' + n, x, y);
  dctx.fillStyle = PAL[0]; dctx.fillRect(x - w, y + 20 * dpr, w, 7 * dpr); dctx.fillStyle = PAL[18]; dctx.fillRect(x - w + dpr, y + 21 * dpr, (w - 2 * dpr) * left / HAZ.COMBO_WINDOW, 5 * dpr);
}
function drawDebug(){
  if (!DEBUG) return;
  const lines = ['FPS ' + Math.round(fps) + '  ' + W + 'x' + H + ' @' + scale.toFixed(2)];
  if (world){
    const p = world.plane, zs = zoneSlot(world, p.x), counts = {};
    for (const o of world.obs) if (SX(o.x1) > -30 && SX(o.x0) < W + 200) counts[o.kind + (o.sub ? ':' + o.sub : '') + (o.style ? ':' + o.style : '')] = (counts[o.kind + (o.sub ? ':' + o.sub : '') + (o.style ? ':' + o.style : '')] || 0) + 1;
    lines.push('ZONE ' + ZONES[zs.z].name + '  LAP ' + (zs.lap + 1) + '  x=' + Math.round(p.x / CFG.PX_PER_M) + 'm  score=' + world.maxM + 'm');
    lines.push('alt ' + Math.round(p.y) + '  v ' + Math.round(p.v) + '  diff ' + difficulty(p.x, zs.lap).toFixed(2) + '  next PU ' + world.puT.toFixed(1) + 's' + (world.legendAt >= 0 ? '  LEGEND @' + world.legendAt.toFixed(1) : ''));
    lines.push('spawns: ' + (Object.entries(counts).map(([k, n]) => k + '×' + n).join(' ') || '-'));
    lines.push('pus: ' + world.pus.filter(u => !u.got).map(u => (u.mystery ? '?' : u.id) + '@' + Math.round(u.x - p.x)).join(' ') + '  fx: ' + Object.keys(world.fx).filter(k => world.fx[k] > 0).join(','));
  }
  lines.push('1-9,0,Q-T: power-ups  L: legendary  M: spawn PU  N: next zone  Shift+1-7: zone  I: invincible' + (godMode ? ' [ON]' : ''));
  const fs = Math.round(10 * dpr);
  dctx.font = fs + 'px ui-monospace, Menlo, monospace'; dctx.textAlign = 'left'; dctx.textBaseline = 'top';
  const y0 = Math.round(cvs.height * 0.62), wmax = Math.max(...lines.map(l => dctx.measureText(l).width));
  dctx.fillStyle = 'rgba(18,11,34,0.72)'; dctx.fillRect(6 * dpr, y0 - 4 * dpr, wmax + 12 * dpr, lines.length * fs * 1.3 + 6 * dpr);
  lines.forEach((l, i) => { dctx.fillStyle = i === lines.length - 1 ? PAL[10] : PAL[19]; dctx.fillText(l, 12 * dpr, y0 + i * fs * 1.3); });
}

// ---------- automated smoke test (?test) ----------
let testRuns = 0;
function testOver(){
  if (run && run.daily){ if (testRuns < 50){ testRuns = 50; const d = save.daily; document.body.dataset.test = 'DAILY_OK m=' + world.maxM + ' coins=' + world.coinsRun + ' bank=' + save.coins + ' paid=' + (run.paidAmt || 0) + ' streak=' + d.streak + ' last=' + d.last + ' claimed=' + d.claimed + ' dayBest=' + d.dayBest + ' v=' + save.v + ' badges=' + Object.keys(save.badges).join(','); startRun(true); setTimeout(() => { onPress(); onRelease(); }, 900); } else if (testRuns === 50){ testRuns = 51; document.body.dataset.test2 = 'REPLAY m=' + world.maxM + ' bank=' + save.coins + ' paid=' + (run.paidAmt || 0) + ' rewarded=' + run.rewarded + ' dayBest=' + save.daily.dayBest; } return; }
  testRuns++;
  if (testRuns === 1){
    save.coins += 5000; save.stars += 100; openShop('upgrades'); hg.list.querySelector('[data-st="lift"]').click(); hg.list.querySelector('[data-up="magnet"]').click();
    hTab = 'planes'; renderHangar(); hg.list.querySelector('[data-plane="fighter"]').click();
    hTab = 'ability'; renderHangar(); hg.list.querySelector('[data-ab="u1"]').click();
    hTab = 'customize'; cosTab = 'paint'; renderHangar(); hg.list.querySelector('[data-cos="notebook"]').click(); cosTab = 'trail'; renderHangar(); hg.list.querySelector('[data-cos="sparkle"]').click();
    hTab = 'pets'; renderHangar(); hg.list.querySelector('[data-adopt="drone"]').click();
    hTab = 'codex'; renderHangar(); closeShop(); startRun();
  }
  else if (testRuns === 2){ const msg = 'TEST_OK runs=2 best=' + save.best + ' coins=' + save.coins + ' stars=' + save.stars + ' lvl=' + save.lvl + ' plane=' + save.plane + ' pets=' + save.pets.eq + ' st=' + JSON.stringify(PD().st) + ' ab=' + JSON.stringify(PD().ab) + ' uses=' + save.st.abilities; console.log(msg); document.body.dataset.test = msg; testRuns = 99; startRun(); }
}

// ---------- boot ----------
resize(); refreshToggles(); refreshTitle();
if (document.fonts && document.fonts.load) document.fonts.load('16px "Press Start 2P"').catch(() => {});
planeFrames(save.plane, curEq().paint, curEq().decal);
if (TEST){ const q = k => (location.search.match(new RegExp('[?&]' + k + '=([\\w,]+)')) || [])[1];
  if (q('plane') && PLANES[q('plane')]){ save.planes[q('plane')].own = true; save.plane = q('plane'); }
  if (q('pets')){ save.pets.eq = []; for (const id of q('pets').split(',')) if (PETS[id]){ save.pets.own[id] = {lv:5, xp:0}; save.pets.eq.push(id); } save.pets.slots = Math.max(1, save.pets.eq.length); }
  if (q('paint')){ save.cos.paint[q('paint')] = 1; PD().eq.paint = q('paint'); } if (q('trail')){ save.cos.trail[q('trail')] = 1; PD().eq.trail = q('trail'); } if (q('decal')){ save.cos.decal[q('decal')] = 1; PD().eq.decal = q('decal'); }
}
if (TEST){ const q = k => (location.search.match(new RegExp('[?&]' + k + '=([\\w-]+)')) || [])[1];   // ?streak=4 = flew the last 3 days; ?dailyused=1 = today's reward already claimed
  if (q('streak')){ save.daily.last = shiftDay(todayStr(), -1); save.daily.streak = +q('streak') - 1; save.daily.claimed = true; save.daily.maxStreak = save.daily.streak; }
  if (q('dailyused')){ dailyClaim(); save.daily.day = todayStr(); save.daily.dayBest = 1870; save.daily.best = 2210; }
  refreshDailyBtn(); }
if (TEST){ window.addEventListener('error', e => { document.body.dataset.err = (document.body.dataset.err || '') + ' ' + e.message; }); }
if (TEST && /test=shop/.test(location.search)){ const tb = (location.search.match(/tab=(\w+)/) || [])[1]; if (/rich/.test(location.search)){ save.coins = 20000; save.stars = 300; save.pets.own.dragon = {lv:4, xp:10}; save.pets.own.owl = {lv:10, xp:0}; save.pets.eq = ['dragon']; } const ct = (location.search.match(/cos=(\w+)/) || [])[1]; if (ct) cosTab = ct; openShop(tb || 'planes'); }
else if (TEST && /dtest=over/.test(location.search)){ startRun(true); run.rewarded = dailyAvailable(); if (run.rewarded) dailyClaim(); world.maxM = +(location.search.match(/[?&]m=(\d+)/) || [0, 2340])[1]; world.coinsRun = 148; run.nears = 9; endRun(); }
else if (TEST && /dtest=title/.test(location.search)) {}   // stay on the title (menu screenshots)
else if (TEST && /dtest=run/.test(location.search)) setTimeout(() => { startRun(true); setTimeout(() => { onPress(); onRelease(); }, 900); }, 300);
else if (TEST && /test=over/.test(location.search)){ startRun(); world.maxM = 412; world.coinsRun = 9; run.hintT = 0; endRun(); show(el.newBest, true); }
else if (TEST) setTimeout(() => { if (state === 'title') onPress(); onRelease(); }, 300);
raf(t => { lastNow = t; frame(t); });
