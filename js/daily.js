// Paper Plane — daily.js
// Daily Flight: once a day everyone flies the same seeded course with the Comet. The first flight of the day pays out;
// replays are for fun but still count for today's best. Days reset at local midnight. All numbers live in DAILY (data.js).
'use strict';
// ---------- dates (local time, YYYY-MM-DD) ----------
const DAILY_DATE = (location.search.match(/[?&]date=(\d{4}-\d\d-\d\d)/) || [])[1] || '';   // ?date=2026-12-08 pretends it is that day (testing)
const pad2 = n => String(n).padStart(2, '0');
const dayStr = d => d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
const todayStr = () => DAILY_DATE || dayStr(new Date());
function shiftDay(s, k){ const [y, m, d] = s.split('-').map(Number); return dayStr(new Date(y, m - 1, d + k)); }
function msToMidnight(){ const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1) - n; }
function fmtWait(ms){ const m = Math.max(1, Math.ceil(ms / 60000)), h = Math.floor(m / 60); return h ? `${h}H ${m % 60}M` : `${m}M`; }
const fmtM = n => Math.round(n).toLocaleString('en-US');

// ---------- today's course ----------
// same date = same seed = same layout and power-ups for everyone
function dailySeed(){ let h = 2166136261; for (const ch of 'paperplane-daily-' + todayStr()){ h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function dailyZoneIdx(){
  const [y, m, d] = todayStr().split('-').map(Number), i = ZONES.findIndex(z => z.id === DAILY.THEMES[new Date(y, m - 1, d).getDay()]);
  return i >= NORMAL_ZONES ? i : NORMAL_ZONES;
}

// ---------- reward state ----------
const dailyAvailable = () => !(save.daily.claimed && save.daily.last === todayStr());
// the streak still shows if you flew today or yesterday; a missed day resets it
const dailyStreakNow = () => { const d = save.daily, t = todayStr(); return d.last === t || d.last === shiftDay(t, -1) ? d.streak : 0; };
const dailyDayBest = () => save.daily.day === todayStr() ? save.daily.dayBest : 0;
// called at launch: the throw uses up today's reward, so quitting a bad flight can't re-roll it
function dailyClaim(){
  const d = save.daily, t = todayStr(); if (d.claimed && d.last === t) return;
  d.streak = d.last === shiftDay(t, -1) ? d.streak + 1 : 1;
  d.last = t; d.claimed = true; d.flights++; d.maxStreak = Math.max(d.maxStreak, d.streak);
}
function dailyRecord(m){
  const d = save.daily, t = todayStr(); if (d.day !== t){ d.day = t; d.dayBest = 0; }
  const nb = m > d.dayBest; d.dayBest = Math.max(d.dayBest, m); d.best = Math.max(d.best, m); return nb;
}
// pays what this flight is worth so far (minus anything already paid), so leaving mid-flight still banks it
function dailyBank(){
  if (!run.rewarded) return 0;
  const full = dailyPayout(world.maxM, world.coinsRun, save.daily.streak), add = Math.max(0, full - (run.paidAmt || 0));
  run.paidAmt = (run.paidAmt || 0) + add; save.coins += add; return full;
}
function dailyLeave(){ if (world && (state === 'fly' || state === 'crashed')){ dailyRecord(world.maxM); dailyBank(); } }

// ---------- result screen ----------
const FLAME = '<svg class="flame" viewBox="0 0 5 7" shape-rendering="crispEdges" aria-hidden="true"><path fill="#e0434f" d="M2 0h1v1h-1zM1 1h2v1h-2zM1 2h3v1h-3zM0 3h5v3h-5zM1 6h3v1h-3z"/><path fill="#ffd581" d="M2 3h1v1h-1zM1 4h3v2h-3z"/></svg>';
const dRow = (label, val, cls) => `<div class="dr ${cls || ''}"><span>${label}</span><b>${val}</b></div>`;
function endDailyRun(){
  const m = world.maxM, coins = world.coinsRun, d = save.daily;
  const nb = dailyRecord(m) && m > 0;
  const total = run.rewarded ? dailyBank() : 0;
  save.st.abilities += run.abUses; save.st.kills += run.kills;
  if (run.hintT > 3) save.hint = true;
  el.ovProg.innerHTML = run.rewarded ? progressRun(m, coins, true) : '';   // XP only (also checks badges and saves)
  checkBadges(); persist();                                               // saved right away
  renderRunPUs(); lastDist = m;
  const s = Math.min(d.streak, DAILY.STREAK_CAP), raw = (DAILY.BASE + m * DAILY.PER_M + coins * DAILY.COIN_MUL) * DAILY.MUL * (1 + DAILY.STREAK_STEP * s);
  let rows = '';
  if (run.rewarded){
    rows = dRow('COINS COLLECTED', coinHTML(coins)) + dRow('DISTANCE BONUS', '+' + Math.round(DAILY.BASE + m * DAILY.PER_M))
      + dRow('DAILY BONUS', '×' + DAILY.MUL) + dRow(FLAME + ' STREAK ' + d.streak, '+' + Math.round(DAILY.STREAK_STEP * s * 100) + '%')
      + (raw > DAILY.CAP ? dRow('DAILY MAX', fmt(DAILY.CAP), 'cap') : '') + dRow('PAYOUT', '+' + coinHTML(total), 'tot');
  } else rows = `<div class="dr note">Today's coins are claimed. Replays are for fun, and your best still counts.</div>` + dRow('COINS COLLECTED', coinHTML(coins) + ' <small>(NOT BANKED)</small>', 'muted');
  $('#odHead').innerHTML = `DAILY FLIGHT <span>${todayStr()}</span>`;
  $('#odTheme').textContent = ZONES[world.daily].name;
  $('#odRows').innerHTML = rows;
  const sNow = dailyStreakNow();
  $('#odStreak').innerHTML = sNow ? `${FLAME}<b>${sNow}-DAY STREAK</b>${sNow < DAILY.STREAK_CAP ? `<small>FLY TOMORROW FOR +${Math.round(DAILY.STREAK_STEP * (sNow + 1) * 100)}%</small>` : '<small>MAX BONUS!</small>'}` : '';
  $('#odBest').innerHTML = `TODAY'S BEST <b>${fmtM(d.dayBest)}m</b> · ALL-TIME <b>${fmtM(d.best)}m</b>`;
  el.over.classList.add('daily'); el.newBest.textContent = "TODAY'S BEST!";
  el.ovDist.textContent = fmtM(m) + 'm'; el.ovBank.textContent = save.coins; el.ovStars.textContent = save.stars;
  show(el.newBest, nb); show(el.hud, false); show(el.over, true); show(el.corner, true); anAsk(); fitOver();
  overAt = performance.now();
  if (nb) sfx.best();
}

// ---------- share card ----------
const GAME_URL = 'https://nicobrand06.github.io/paper-plane/';
const gameLink = () => /^https?:$/.test(location.protocol) ? location.origin + location.pathname : GAME_URL;
async function shareDaily(){
  const s = dailyStreakNow(), text = `🛩️ Daily Flight ${todayStr()}: ${fmtM(dailyDayBest() || lastDist)}m` + (s ? ` · 🔥 ${s}-day streak` : ''), link = gameLink();
  if (navigator.share && matchMedia('(pointer:coarse)').matches){   // phones: the share sheet
    try { await navigator.share({text: text + '\n' + link}); anShare('daily'); return; } catch (e){ if (e && e.name === 'AbortError') return; }
  }
  let ok = false; const full = text + '\n' + link;
  try { if (navigator.clipboard && window.isSecureContext){ await navigator.clipboard.writeText(full); ok = true; } } catch (e) {}
  if (!ok){ try { const ta = document.createElement('textarea'); ta.value = full; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;opacity:0;top:0;left:0'; document.body.appendChild(ta); ta.select(); ok = document.execCommand('copy'); ta.remove(); } catch (e) {} }
  toast(ok ? 'COPIED! PASTE IT TO A FRIEND' : 'COULD NOT COPY :(');
  if (ok) anShare('daily');
}

// ---------- menu button: glows when today's flight is ready, counts down once it's used ----------
function refreshDailyBtn(){
  const btn = $('#btnDaily'); if (!btn) return;
  const av = dailyAvailable(), s = dailyStreakNow();
  btn.classList.toggle('avail', av);
  $('#dailySub').textContent = av ? ZONES[dailyZoneIdx()].name : 'NEXT DAILY IN ' + fmtWait(msToMidnight());
  $('#dailyStreak').innerHTML = s ? FLAME + s : '';
}
setInterval(() => { if (state === 'title') refreshDailyBtn(); }, 1000);
