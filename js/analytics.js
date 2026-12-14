// Paper Plane — analytics.js
// Tiny, privacy-friendly play analytics (GoatCounter: no cookies, no personal data, free) plus a short in-game feedback question.
// Everything is an anonymous counter. Nothing here changes the game or the save file.
// Turn it off for yourself: open the game once with ?me=1 (stored in this browser). ?me=0 turns it back on.
'use strict';
const AN = {
  CODE: 'pocketarcade',   // GoatCounter site code: dashboard at https://pocketarcade.goatcounter.com
  FEEDBACK_URL: '',       // optional: a Google Form link. When set, a "TELL ME MORE" button shows after the feedback question
  KEY: 'paperplane.an',   // localStorage: {first, last, asked:{}, buy} (dates only, no ids)
};
(() => {
  const m = location.search.match(/[?&]me=([01])/);
  if (m){ try { m[1] === '1' ? localStorage.setItem('paperplane.noanalytics', '1') : localStorage.removeItem('paperplane.noanalytics'); } catch (e) {} }
})();
const AN_OFF = (() => { try { return TEST || !AN.CODE || !/^https?:$/.test(location.protocol) || localStorage.getItem('paperplane.noanalytics') === '1'; } catch (e) { return true; } })();
if (!AN_OFF){
  window.goatcounter = {};
  const sc = document.createElement('script');
  sc.async = true; sc.src = 'https://gc.zgo.at/count.js'; sc.dataset.goatcounter = `https://${AN.CODE}.goatcounter.com/count`;
  sc.addEventListener('load', anFlush);
  document.head.appendChild(sc);
}
const anQueue = [];
function anFlush(){ const gc = window.goatcounter; if (!gc || !gc.count) return; while (anQueue.length){ const e = anQueue.shift(); try { gc.count(e); } catch (er) {} } }
// track('run/normal') -> counted as the event "pp/run/normal". every = count each time, not once per visitor session.
function track(name, every){
  if (AN_OFF) return;
  anQueue.push({path:'pp/' + name, title:'Paper Plane: ' + name, event:true, no_session:!!every});
  anFlush();
}

// ---------- local record: first day played, last day played (for return visits) ----------
const anDay = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const anDayDiff = (a, b) => Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 864e5);
const anRec = (() => { let r = null; try { r = JSON.parse(localStorage.getItem(AN.KEY) || 'null'); } catch (e) {} return r && typeof r === 'object' ? r : null; })() || {};
function anPersist(){ try { localStorage.setItem(AN.KEY, JSON.stringify(anRec)); } catch (e) {} }
(() => {
  const today = anDay(new Date());
  if (!anRec.asked) anRec.asked = {};
  if (!anRec.last){
    // players from before analytics have runs but no record: count them as returning, with an unknown first day
    const old = save.runs > 0;
    anRec.first = old ? '' : today; anRec.last = today; anRec.buy = old;
    track(old ? 'visit/returning-player' : 'visit/new-player');
  } else if (anRec.last !== today){
    const since = anRec.first ? anDayDiff(anRec.first, today) : -1;
    track('visit/returning-player');
    if (since === 1) track('return/day-1');
    else if (since >= 2 && since <= 6) track('return/day-2-to-6');
    else if (since >= 7) track('return/day-7-plus');
    anRec.last = today;
  }
  anPersist();
})();

// ---------- hooks called from the game ----------
let anRuns = 0, anHangar = false;
const RUN_MARKS = [1, 2, 3, 5, 10, 20];
function anRunStart(daily){
  anRuns++;
  track(daily ? 'run/daily' : 'run/normal', true);
  if (RUN_MARKS.includes(anRuns)) track('session/reached-run-' + anRuns);   // how many runs people do in one visit
}
function anRunEnd(daily, m, zoneMax){
  if (daily) return;
  const b = m < 100 ? '0-99' : m < 400 ? '100-399' : m < 800 ? '400-799' : m < 1600 ? '800-1599' : '1600-plus';
  track('distance/' + b, true);
  track('furthest-zone/' + ZONES[zoneMax].id, true);
}
function anHangarOpen(){ if (!anHangar){ anHangar = true; track('hangar/opened'); } }
function anPurchase(){
  if (anRec.buy) return;
  anRec.buy = true; anPersist();
  const r = save.runs, b = r <= 2 ? '1-2' : r <= 5 ? '3-5' : r <= 10 ? '6-10' : r <= 20 ? '11-20' : '21-plus';
  track('first-purchase/after-run-' + b);
}
function anShare(kind){ track('share/' + kind, true); }

// ---------- feedback: one short question after run 3, another after run 10 (each asked once) ----------
const ASKS = [
  {id:'fun', at:3, q:'QUICK Q: HOW FUN IS IT SO FAR?', opts:[['1', '1'], ['2', '2'], ['3', '3'], ['4', '4'], ['5', '5']], lo:'MEH', hi:'LOVE IT'},
  {id:'again', at:10, q:'WOULD YOU PLAY AGAIN TOMORROW?', opts:[['yes', 'YES'], ['maybe', 'MAYBE'], ['no', 'NO']]},
];
function anAsk(){
  const box = $('#ovAsk'); if (!box) return;
  const a = ASKS.find(q => save.runs >= q.at && !anRec.asked[q.id]);
  if (!a){ show(box, false); return; }
  box.innerHTML = `<div class="ask-q">${a.q}</div><div class="ask-opts">${a.opts.map(([v, t]) => `<button class="btn btn-sm" data-ans="${v}">${t}</button>`).join('')}</div>`
    + (a.lo ? `<div class="ask-scale"><span>${a.lo}</span><span>${a.hi}</span></div>` : '') + `<button class="ask-skip" data-ans="skip">SKIP</button>`;
  show(box, true);
  box.onclick = e => {
    const b = e.target.closest('[data-ans]'); if (!b) return;
    const v = b.dataset.ans; anRec.asked[a.id] = v; anPersist();
    if (v !== 'skip') track('feedback/' + a.id + '-' + v);
    box.innerHTML = v === 'skip' ? '' : `<div class="ask-q">THANKS! THAT HELPS A LOT.</div>` + (AN.FEEDBACK_URL ? `<a class="btn btn-sm btn-alt" href="${AN.FEEDBACK_URL}" target="_blank" rel="noopener">TELL ME MORE</a>` : '');
    if (v === 'skip') show(box, false);
    if (typeof sfx !== 'undefined' && v !== 'skip') sfx.coin();
    if (typeof fitOver === 'function') fitOver();
  };
}
