// Paper Plane — shop.js
// The Hangar (main menu): PLANES · UPGRADES · ABILITY · CUSTOMIZE · PETS · CODEX,
// plus end-of-run progression (XP, levels, mastery, pet levels, stars) and the in-flight ability button.
'use strict';

// ---------- money ----------
const coinHTML = n => `<i class="coin"></i>${fmt(n)}`;
const starHTML = n => `<i class="star"></i>${fmt(n)}`;
const fmt = n => n >= 10000 ? (n / 1000).toFixed(n >= 100000 ? 0 : 1).replace(/\.0$/, '') + 'K' : String(n);
const priceHTML = (c, s) => [c ? coinHTML(c) : '', s ? starHTML(s) : ''].filter(Boolean).join(' ') || 'FREE';
const canPay = (c, s) => save.coins >= (c || 0) && save.stars >= (s || 0);
function pay(c, s){
  c = c || 0; s = s || 0;
  if (!canPay(c, s)){
    const need = [save.coins < c ? (c - save.coins) + ' COINS' : '', save.stars < s ? (s - save.stars) + ' STARS' : ''].filter(Boolean).join(' + ');
    toast('NEED ' + need + ' MORE'); sfx.stall(); return false;
  }
  save.coins -= c; save.stars -= s; sfx.buy(); anPurchase(); return true;
}
const pips = (n, max, cls) => `<div class="pips ${cls || ''}">${Array.from({length:max}, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div>`;
const bar = (k, cls) => `<div class="bar ${cls || ''}"><i style="width:${Math.round(clamp(k, 0, 1) * 100)}%"></i></div>`;

// ---------- unlockables earned by playing (level, badge, sighting, mastery) ----------
function unlockMet(u){
  if (!u) return false;
  if (u.level) return save.lvl >= u.level;
  if (u.badge) return !!save.badges[u.badge];
  if (u.sight) return !!save.sightings[u.sight];
  return false;
}
function unlockText(u){
  if (u.level) return 'REACH LV ' + u.level;
  if (u.badge){ const bd = BADGES.find(q => q.id === u.badge); return 'BADGE: ' + (bd && !(bd.secret && !save.badges[bd.id]) ? bd.name : '???'); }
  if (u.sight) return save.sightings[u.sight] ? 'SIGHTING' : 'A RARE SIGHTING…';
  return 'LOCKED';
}
function grantUnlocks(quiet){
  const got = [];
  for (const t in COSMETICS) for (const it of COSMETICS[t]) if (it.unlock && !save.cos[t][it.id] && unlockMet(it.unlock)){ save.cos[t][it.id] = 1; got.push(it.name); }
  if (got.length){ persist(); if (!quiet) toast('UNLOCKED: ' + got.join(', ')); }
  return got;
}

// ---------- end-of-run progression ----------
// daily = true: a rewarded Daily Flight. It gives player XP only (the Comet has no mastery and pets stay home).
function progressRun(m, earned, daily){
  const lines = [], pd = PD(), P = PLANES[save.plane];
  // player XP
  const xp = Math.round(m * ECON.XP_PER_M + earned * ECON.XP_PER_COIN + (run.nears || 0) * ECON.XP_PER_NEAR + ECON.XP_PER_RUN);
  save.xp += xp;
  while (save.xp >= ECON.LEVEL_XP(save.lvl)){
    save.xp -= ECON.LEVEL_XP(save.lvl); save.lvl++;
    const L = save.lvl, c = ECON.LEVEL_COINS(L); let s = 0, extra = '';
    if (L % ECON.LEVEL_BIG_EVERY === 0){
      s += ECON.LEVEL_BIG_STARS;
      const it = LEVEL_ITEMS[L / ECON.LEVEL_BIG_EVERY - 1];
      if (it && !save.cos[it[0]][it[1]]){ save.cos[it[0]][it[1]] = 1; extra = ' + ' + COSMETICS[it[0]].find(q => q.id === it[1]).name; }
      else s += ECON.LEVEL_BIG_STARS;
    } else if (L % ECON.LEVEL_STARS_EVERY === 0) s += ECON.LEVEL_STARS;
    save.coins += c; save.stars += s;
    lines.push(`<div class="pg up">LEVEL ${L}! <span>${coinHTML(c)}${s ? ' ' + starHTML(s) : ''}${extra}</span></div>`);
  }
  // plane mastery (meters flown with this plane)
  if (!daily && pd.mlv < ECON.MASTERY_MAX){
    pd.mxp += m;
    while (pd.mlv < ECON.MASTERY_MAX && pd.mxp >= ECON.MASTERY_XP(pd.mlv)){
      pd.mxp -= ECON.MASTERY_XP(pd.mlv); pd.mlv++;
      let s = ECON.MASTERY_STARS(pd.mlv), extra = '';
      if (pd.mlv === ECON.MASTERY_PAINT_AT) extra = ' + MASTERY PAINT';
      if (pd.mlv === ECON.MASTERY_MAX){ s += ECON.MASTERY_MAX_STARS; extra = ' + MASTERED!'; pd.mxp = 0; }
      save.stars += s;
      lines.push(`<div class="pg ms">${P.name} MASTERY ${pd.mlv} <span>${starHTML(s)}${extra}</span></div>`);
    }
  }
  // pets level up by flying with them
  for (const id of daily ? [] : save.pets.eq){
    const q = save.pets.own[id]; if (!q || q.lv >= ECON.PET_MAX) continue;
    q.xp += m;
    while (q.lv < ECON.PET_MAX && q.xp >= ECON.PET_XP(q.lv)){ q.xp -= ECON.PET_XP(q.lv); q.lv++; lines.push(`<div class="pg pt">${PETS[id].name} → LV ${q.lv}</div>`); }
    if (q.lv >= ECON.PET_MAX) q.xp = 0;
  }
  grantUnlocks();
  checkBadges();
  persist();
  const stars = save.stars - run.star0;
  const lvlK = save.xp / ECON.LEVEL_XP(save.lvl), mk = pd.mlv >= ECON.MASTERY_MAX ? 1 : pd.mxp / ECON.MASTERY_XP(pd.mlv);
  return `<div class="pg xp"><b>LV ${save.lvl}</b>${bar(lvlK)}<span>+${xp} XP</span></div>
    ${daily ? '' : `<div class="pg xp"><b>${pd.mlv >= ECON.MASTERY_MAX ? '<span class="gold">★ MASTERED</span>' : 'M' + pd.mlv}</b>${bar(mk, 'm')}<span>${P.name}</span></div>`}
    ${lines.slice(0, 4).join('')}${lines.length > 4 ? `<div class="pg">+${lines.length - 4} MORE…</div>` : ''}
    ${stars > 0 ? `<div class="pg st">STARS EARNED ${starHTML(stars)}</div>` : ''}`;
}

// ---------- ability button (bottom-right) + E / Shift ----------
const abBtn = document.createElement('button');
abBtn.id = 'abBtn'; abBtn.className = 'hidden';
abBtn.innerHTML = '<span class="ic"></span><span class="cd"></span><b class="n"></b><small>E</small>';
document.body.appendChild(abBtn);
let abShown = '';
function setupAbBtn(){
  const A = stats.ab, key = A.id + save.plane;
  if (abShown !== key){ abShown = key; const ic = abBtn.querySelector('.ic'); ic.innerHTML = ''; ic.appendChild(iconCanvas(AB_IC[A.id] || 'mystery')); }
  abBtn.title = ABILITIES[A.id].name; show(abBtn, true); updAbBtn();
}
function fireAbility(){
  if (state !== 'fly' || !world || !world.plane.alive) return;
  if (!useAbility(world)){ if (world.ab.charges < 1){ abBtn.classList.remove('no'); void abBtn.offsetWidth; abBtn.classList.add('no'); } }
}
let abLast = '';
function updAbBtn(){
  if (!world || !world.ab) return;
  const st = world.ab, A = stats.ab, ready = st.charges >= 1;
  const k = ready ? 1 : (A.regen > 0 ? st.regenT / A.regen : 0);
  const s = (ready ? 1 : 0) + '|' + st.charges + '|' + Math.round(k * 40);
  if (s === abLast) return; abLast = s;
  abBtn.classList.toggle('ready', ready);
  abBtn.querySelector('.cd').style.background = ready ? 'transparent' : `conic-gradient(transparent ${k * 360}deg, rgba(18,11,34,.7) 0)`;
  abBtn.querySelector('.n').textContent = st.max > 1 || A.regen === 0 ? st.charges : '';
}
abBtn.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); fireAbility(); });
window.addEventListener('keydown', e => { if ((e.code === 'KeyE' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') && !e.repeat && state === 'fly'){ e.preventDefault(); fireAbility(); } }, true);

// ---------- the Hangar ----------
const hg = {root:$('#hangar'), list:$('#hList'), sub:$('#hSub'), coins:$('#hCoins'), stars:$('#hStars'), lvl:$('#hLvl'), xp:$('#hXp'), name:$('#hName'), show:$('#hShow')};
let hTab = 'planes', cosTab = 'paint', cxSub = 'pu', hangarOpen = false, showFy = 0.25;
function openShop(tab){
  if (tab) hTab = tab;
  if (state === 'over'){ show(el.over, false); state = 'title'; titleT = 0; trail.length = 0; }
  hangarOpen = true; grantUnlocks(true); anHangarOpen();
  show(el.title, false); show(el.corner, false); show(hg.root, true); renderHangar();
  requestAnimationFrame(measureShow);
}
function closeShop(){ hangarOpen = false; show(hg.root, false); show(el.title, state === 'title'); show(el.corner, true); refreshTitle(); }
function measureShow(){ const r = hg.show.getBoundingClientRect(); if (r.height > 0) showFy = (r.top + r.height * 0.55) / innerHeight; }
window.addEventListener('resize', () => { if (hangarOpen) measureShow(); });
hg.root.querySelectorAll('.hg-tabs .btn').forEach(bt => bt.addEventListener('click', () => { bt.blur(); sfx.click(); hTab = bt.dataset.h; renderHangar(); hg.list.scrollTop = 0; }));
$('#btnClose').addEventListener('click', e => { e.currentTarget.blur(); sfx.click(); closeShop(); });
$('#btnFly').addEventListener('click', e => { e.currentTarget.blur(); sfx.click(); closeShop(); startRun(); });

function renderHangar(){
  hg.coins.textContent = save.coins; hg.stars.textContent = save.stars;
  hg.lvl.textContent = 'LV ' + save.lvl; hg.xp.style.width = Math.round(save.xp / ECON.LEVEL_XP(save.lvl) * 100) + '%';
  const pd = PD(), P = PLANES[save.plane];
  hg.name.innerHTML = `${P.name} <span class="ml${pd.mlv >= ECON.MASTERY_MAX ? ' gold' : ''}">${pd.mlv >= ECON.MASTERY_MAX ? '★ MASTERED' : 'MASTERY ' + pd.mlv}</span>`;
  hg.root.querySelectorAll('.hg-tabs .btn').forEach(bt => bt.classList.toggle('on', bt.dataset.h === hTab));
  hg.sub.innerHTML = ''; show(hg.sub, false);
  const R = {planes:tabPlanes, upgrades:tabUpgrades, ability:tabAbility, customize:tabCustomize, pets:tabPets, codex:tabCodex}[hTab];
  hg.list.innerHTML = R();
  hg.list.querySelectorAll('[data-prev]').forEach(d => { const [id, paint, decal, sil] = d.dataset.prev.split('|'); d.appendChild(planePreview(id, paint, decal, sil === '1')); });
  hg.list.querySelectorAll('[data-trail]').forEach(d => d.appendChild(trailSwatch(d.dataset.trail)));
  hg.list.querySelectorAll('[data-petic]').forEach(d => { const src = petFrame(d.dataset.petic, 0), c = mk(src.width, src.height); c.getContext('2d').drawImage(src, 0, 0); d.appendChild(c); });
  fillIcons(hg.list);
}
// render a trail style into a small swatch using the real trail renderer
function trailSwatch(style){
  const sw = 84, sh = 30, oT = trail, oix = ix, oiy = iy, t = realT;
  const pts = []; for (let i = 59; i >= 0; i--) pts.push({x:76 - i * 1.15, y:-(Math.sin(i * 0.16 + 1) * 6), t:t - i * 0.0105});
  trail = pts; ix = 0; iy = 15 - (H + 1);
  b.save(); b.clearRect(0, 0, sw, sh); b.beginPath(); b.rect(0, 0, sw, sh); b.clip();
  try { drawTrail(style, t); } catch (e) {}
  b.restore();
  const c = mk(sw, sh); c.getContext('2d').drawImage(buf, 0, 0, sw, sh, 0, 0, sw, sh);
  trail = oT; ix = oix; iy = oiy; return c;
}
function subTabs(items, cur, attr){
  show(hg.sub, true);
  hg.sub.innerHTML = items.map(([id, n]) => `<button class="btn ${id === cur ? 'on' : ''}" data-${attr}="${id}">${n}</button>`).join('');
}
hg.sub.addEventListener('click', e => {
  const bt = e.target.closest('button'); if (!bt) return; bt.blur(); sfx.click();
  if (bt.dataset.cos) cosTab = bt.dataset.cos; if (bt.dataset.cx) cxSub = bt.dataset.cx;
  renderHangar(); hg.list.scrollTop = 0;
});

// PLANES
function tabPlanes(){
  return PLANE_ORDER.map(id => {
    const P = PLANES[id], pd = save.planes[id], own = pd.own, sel = save.plane === id;
    if (P.secret && !own) return `<div class="item lock"><div class="prev" data-prev="${id}|paper|none|1"></div><div class="info"><div class="name">???</div><div class="desc">A secret plane. It can't be bought… it has to be found.</div></div></div>`;
    const bars = ['SPEED', 'GLIDE', 'AGILE'].map((n, i) => `<div>${n}</div>${pips(P.bars[i], 5)}`).join('');
    const ab = ABILITIES[P.ab], m = pd.mlv >= ECON.MASTERY_MAX;
    const label = sel ? 'FLYING' : own ? 'SELECT' : priceHTML(P.cost, P.stars);
    return `<div class="item ${sel ? 'sel' : ''} ${m ? 'mastered' : ''}"><div class="prev" data-prev="${id}|${own ? pd.eq.paint : 'paper'}|${own ? pd.eq.decal : 'none'}"></div>
      <div class="info"><div class="name">${P.name}${m ? ' <span class="gold">★</span>' : ''}</div><div class="desc">${P.desc}${P.hp > 1 ? ' ♥' + P.hp : ''}</div>
      <div class="ab">⚡ ${ab.name}: <span>${ab.desc}</span></div><div class="bars">${bars}</div>
      ${own ? `<div class="mrow">${m ? '<span class="gold">★ MASTERED</span>' : 'MASTERY ' + pd.mlv + '/' + ECON.MASTERY_MAX}${m ? '' : bar(pd.mxp / ECON.MASTERY_XP(pd.mlv), 'm')}</div>` : ''}</div>
      <button class="btn btn-buy ${(!own && !canPay(P.cost, P.stars)) ? 'dis' : ''} ${own && !sel ? 'btn-alt' : ''}" data-plane="${id}" ${sel ? 'disabled' : ''}>${label}</button></div>`;
  }).join('');
}
// UPGRADES (per plane) + workshop (account-wide)
function tabUpgrades(){
  const id = save.plane, pd = PD();
  const rows = STATS.map(S => {
    const lv = pd.st[S.id], max = lv >= ECON.STAT_MAX, c = max ? 0 : statCost(id, lv);
    return `<div class="item"><div class="info"><div class="name">${S.name} <span class="lv">${lv}/${ECON.STAT_MAX}</span></div><div class="desc">${S.desc}</div>${pips(lv, ECON.STAT_MAX, 'ten')}</div>
      <button class="btn btn-buy ${!max && !canPay(c) ? 'dis' : ''}" data-st="${S.id}" ${max ? 'disabled' : ''}>${max ? 'MAX' : coinHTML(c)}</button></div>`;
  }).join('');
  const ws = UPGRADES.map(u => {
    const lv = save.acct[u.id] || 0, max = lv >= u.costs.length, c = max ? 0 : u.costs[lv];
    return `<div class="item"><div class="info"><div class="name">${u.name}</div><div class="desc">${u.desc}</div>${pips(lv, u.costs.length)}</div>
      <button class="btn btn-buy ${!max && !canPay(c) ? 'dis' : ''}" data-up="${u.id}" ${max ? 'disabled' : ''}>${max ? 'MAX' : coinHTML(c)}</button></div>`;
  }).join('');
  return `<div class="sec">${PLANES[id].name} — STATS</div>${rows}<div class="sec">WORKSHOP — ALL PLANES</div>${ws}`;
}
// ABILITY
function tabAbility(){
  const id = save.plane, pd = PD(), A = ABILITIES[PLANES[id].ab], E = abilityParams(PLANES[id].ab, pd.ab);
  const facts = [E.charges > 1 || E.regen === 0 ? `${E.charges} ${E.regen === 0 ? 'PER RUN' : 'CHARGES'}` : '', E.regen ? `RECHARGE ${E.regen.toFixed(1)}s` : '', E.dur ? `LASTS ${E.dur.toFixed(1)}s` : '', A.ups.find(u => u.id === 'cd' && u.stat === 'gap') ? `FIRE RATE ${(1 / E.gap).toFixed(1)}/s` : ''].filter(Boolean).join(' · ');
  const head = `<div class="item abhead"><div class="abic" data-ic="${AB_IC[E.id]}"></div><div class="info"><div class="name">${A.name}</div><div class="desc">${A.desc}</div><div class="facts">${facts}</div><div class="desc">Tap the ⚡ button, or press E / Shift.</div></div></div>`;
  const rows = A.ups.map(u => {
    const lv = pd.ab[u.id] || 0, max = lv >= ECON.AB_MAX, c = max ? 0 : abCost(id, lv) * (u.id === 'u1' || u.id === 'u2' ? 2 : 1);
    return `<div class="item"><div class="info"><div class="name">${u.name}${u.id[0] === 'u' ? ' <span class="uniq">UNIQUE</span>' : ''}</div><div class="desc">${u.desc}</div>${pips(lv, ECON.AB_MAX)}</div>
      <button class="btn btn-buy ${!max && !canPay(c) ? 'dis' : ''}" data-ab="${u.id}" ${max ? 'disabled' : ''}>${max ? 'MAX' : coinHTML(c)}</button></div>`;
  }).join('');
  return head + rows;
}
// CUSTOMIZE
function cosList(t){
  const list = COSMETICS[t].slice();
  if (t === 'paint') list.splice(1, 0, {id:'m_' + save.plane, name:PLANES[save.plane].name + ' MASTERY', mastery:true});
  return list;
}
function tabCustomize(){
  subTabs([['paint', 'PAINT'], ['trail', 'TRAIL'], ['decal', 'DECAL'], ['crash', 'CRASH']], cosTab, 'cos');
  const eq = curEq();
  return cosList(cosTab).map(it => {
    const own = it.mastery ? PD().mlv >= ECON.MASTERY_PAINT_AT : !!save.cos[cosTab][it.id], on = eq[cosTab] === it.id;
    let btn;
    if (own) btn = `<button class="btn btn-buy ${on ? '' : 'btn-alt'}" data-eq="${it.id}" ${on ? 'disabled' : ''}>${on ? 'EQUIPPED' : 'EQUIP'}</button>`;
    else if (it.mastery) btn = `<button class="btn btn-buy dis" disabled>MASTERY ${ECON.MASTERY_PAINT_AT}</button>`;
    else if (it.unlock) btn = `<button class="btn btn-buy dis" disabled>${unlockText(it.unlock)}</button>`;
    else btn = `<button class="btn btn-buy ${canPay(it.c, it.s) ? '' : 'dis'}" data-cos="${it.id}">${priceHTML(it.c, it.s)}</button>`;
    const pv = cosTab === 'paint' ? `<div class="prev" data-prev="${save.plane}|${it.id}|${eq.decal}"></div>` : cosTab === 'decal' ? `<div class="prev" data-prev="${save.plane}|${eq.paint}|${it.id}"></div>` : cosTab === 'trail' ? `<div class="prev sw" data-trail="${it.id}"></div>` : '';
    const tag = it.anim ? '<span class="anim">ANIMATED</span>' : it.s ? '<span class="rare">RARE</span>' : it.unlock ? '<span class="rare">EARNED</span>' : it.mastery ? '<span class="gold">MASTERY</span>' : '';
    return `<div class="item ${on ? 'sel' : ''}">${pv}<div class="info"><div class="name">${it.name} ${tag}</div></div>${btn}</div>`;
  }).join('');
}
// PETS
function tabPets(){
  const sl = save.pets.slots, eq = save.pets.eq;
  const head = `<div class="sec">PET SLOTS ${eq.length}/${sl}</div>` + (sl < 2 ? `<div class="item"><div class="info"><div class="name">SECOND PET SLOT</div><div class="desc">Fly with two pets at once.</div></div>
    <button class="btn btn-buy ${canPay(ECON.SLOT2.coins, ECON.SLOT2.stars) ? '' : 'dis'}" data-slot="2">${priceHTML(ECON.SLOT2.coins, ECON.SLOT2.stars)}</button></div>` : '');
  return head + PET_ORDER.map(id => {
    const P = PETS[id], q = save.pets.own[id], on = eq.includes(id);
    const lvl = q ? `<div class="mrow">LV ${q.lv}/${ECON.PET_MAX}${q.lv < ECON.PET_MAX ? bar(q.xp / ECON.PET_XP(q.lv), 'm') : ' <span class="gold">MAX</span>'}</div>` : '';
    const btn = q ? `<button class="btn btn-buy ${on ? '' : 'btn-alt'}" data-pet="${id}">${on ? 'UNEQUIP' : 'EQUIP'}</button>`
      : `<button class="btn btn-buy ${canPay(P.c, P.s) ? '' : 'dis'}" data-adopt="${id}">${priceHTML(P.c, P.s)}</button>`;
    return `<div class="item ${on ? 'sel' : ''} ${P.legendary ? 'legend' : ''}"><div class="prev pet ${q ? 'idle' : 'sil'}" data-petic="${id}"></div><div class="info"><div class="name">${P.name}${P.legendary ? ' <span class="gold">LEGENDARY</span>' : ''}</div><div class="desc">${P.desc} ${petPower(id, q ? q.lv : 1)}</div>${lvl}</div>${btn}</div>`;
  }).join('');
}
function petPower(id, lv){
  const k = PETS[id].k(lv);
  switch (id){
    case 'hummingbird': return `<span class="pw">Reach ${k}px</span>`;
    case 'butterfly': return `<span class="pw">+${Math.round(k * 100)}% lift</span>`;
    case 'owl': return `<span class="pw">+${Math.round(k * 100)}% warning time</span>`;
    case 'firefly': return `<span class="pw">+${Math.round(k * 100)}% coins</span>`;
    case 'fox': return `<span class="pw">+${k} combo</span>`;
    case 'puppy': return `<span class="pw">${k} hit${k > 1 ? 's' : ''}/run</span>`;
    case 'drone': case 'dragon': return `<span class="pw">Every ${k.toFixed(1)}s</span>`;
  }
  return '';
}
// CODEX (with completion %)
function completion(){
  const cats = [
    ['PLANES', PLANE_ORDER.filter(id => save.planes[id].own).length, PLANE_ORDER.length],
    ['UPGRADES', PLANE_ORDER.reduce((n, id) => n + Object.values(save.planes[id].st).reduce((a, b2) => a + b2, 0) + Object.values(save.planes[id].ab).reduce((a, b2) => a + b2, 0), 0),
      PLANE_ORDER.reduce((n, id) => n + STATS.length * ECON.STAT_MAX + ABILITIES[PLANES[id].ab].ups.length * ECON.AB_MAX, 0)],
    ['MASTERY', PLANE_ORDER.reduce((n, id) => n + save.planes[id].mlv, 0), PLANE_ORDER.length * ECON.MASTERY_MAX],
    ['COSMETICS', Object.keys(COSMETICS).reduce((n, t) => n + COSMETICS[t].filter(it => save.cos[t][it.id]).length, 0), Object.keys(COSMETICS).reduce((n, t) => n + COSMETICS[t].length, 0)],
    ['PETS', PET_ORDER.reduce((n, id) => n + (save.pets.own[id] ? save.pets.own[id].lv : 0), 0), PET_ORDER.length * ECON.PET_MAX],
    ['POWER-UPS', POWERUPS.filter(u => save.codex[u.id]).length, POWERUPS.length],
    ['SIGHTINGS', SIGHTINGS.filter(q => save.sightings[q.id]).length, SIGHTINGS.length],
    ['BADGES', BADGES.filter(q => save.badges[q.id]).length, BADGES.length],
  ];
  return {cats, pct:cats.reduce((s, c) => s + c[1] / c[2], 0) / cats.length * 100};
}
function tabCodex(){
  subTabs([['pu', 'POWER-UPS'], ['sight', 'SIGHTINGS'], ['badge', 'BADGES'], ['all', 'COMPLETION']], cxSub, 'cx');
  const C = completion();
  const head = `<div class="cxprog"><span>${C.pct.toFixed(1)}% COMPLETE</span>${bar(C.pct / 100)}</div>`;
  let html;
  if (cxSub === 'pu') html = POWERUPS.map(u => { const f = !!save.codex[u.id];
    return `<div class="cx ${f ? 'r' + u.rar : 'lock'}"><div class="ic" data-ic="${u.id}" data-sil="${f ? 0 : 1}"></div><div class="nm">${f ? u.name : '???'}</div>${f ? `<div class="rr">${RARITY[u.rar]}</div><div class="ds">${u.desc}</div>` : '<div class="ds">Not found yet</div>'}</div>`; }).join('');
  else if (cxSub === 'sight') html = SIGHTINGS.map(q => { const n = save.sightings[q.id] || 0;
    return `<div class="cx ${n ? 'r2' : 'lock'}"><div class="eye">${n ? '◉' : '?'}</div><div class="nm">${n ? q.name : '???'}</div><div class="ds">${n ? q.desc : 'Keep your eyes open…'}</div>${n ? `<div class="cnt">SEEN ×${n}</div>` : ''}</div>`; }).join('');
  else if (cxSub === 'badge') html = BADGES.map(q => { const f = !!save.badges[q.id], hide = q.secret && !f;
    return `<div class="cx ${f ? 'r3 badge' : 'lock badge'}"><div class="ic" data-ic="${q.ic}" data-sil="${f ? 0 : 1}"></div><div class="nm">${hide ? '???' : q.name}</div><div class="ds">${hide ? 'Secret badge' : q.desc}</div><div class="cnt">${starHTML(q.stars || 0)}</div></div>`; }).join('');
  else return head + C.cats.map(([n, a, b2]) => `<div class="item"><div class="info"><div class="name">${n} <span class="lv">${a}/${b2}</span></div>${bar(a / b2)}</div></div>`).join('') +
    `<div class="item"><div class="info"><div class="name">PLAYER</div><div class="desc">${save.runs} runs · ${fmt(save.st.dist)}m flown · ${save.st.kills} hazards taken out · best ${save.best}m</div></div></div>`;
  return head + `<div class="cxgrid">${html}</div>`;
}

// ---------- buying / equipping ----------
hg.list.addEventListener('click', e => {
  const bt = e.target.closest('button'); if (!bt || bt.disabled) return; bt.blur();
  const d = bt.dataset, pd = PD();
  if (d.plane){
    const id = d.plane, P = PLANES[id];
    if (!save.planes[id].own){ if (!pay(P.cost, P.stars)) return; save.planes[id].own = true; toast(P.name + ' UNLOCKED!'); }
    else sfx.click();
    save.plane = id; trail.length = 0;
  } else if (d.st){
    const lv = pd.st[d.st]; if (lv >= ECON.STAT_MAX || !pay(statCost(save.plane, lv))) return;
    pd.st[d.st] = lv + 1; toast(STATS.find(s => s.id === d.st).name + ' LV ' + (lv + 1) + (d.st === 'dur' && lv + 1 === ECON.STAT_MAX ? ' — EXTRA HIT!' : ''));
  } else if (d.up){
    const u = UPGRADES.find(x => x.id === d.up), lv = save.acct[u.id] || 0; if (lv >= u.costs.length || !pay(u.costs[lv])) return;
    save.acct[u.id] = lv + 1; toast(u.name + ' LV ' + (lv + 1));
  } else if (d.ab){
    const lv = pd.ab[d.ab] || 0; if (lv >= ECON.AB_MAX || !pay(abCost(save.plane, lv) * (d.ab[0] === 'u' ? 2 : 1))) return;
    pd.ab[d.ab] = lv + 1; toast(ABILITIES[PLANES[save.plane].ab].ups.find(u => u.id === d.ab).name + ' LV ' + (lv + 1));
  } else if (d.cos){
    const it = COSMETICS[cosTab].find(q => q.id === d.cos); if (!it || !pay(it.c, it.s)) return;
    save.cos[cosTab][it.id] = 1; pd.eq[cosTab] = it.id; toast(it.name + '!');
  } else if (d.eq){ pd.eq[cosTab] = d.eq; sfx.click(); }
  else if (d.adopt){
    const P = PETS[d.adopt]; if (!pay(P.c, P.s)) return;
    save.pets.own[d.adopt] = {lv:1, xp:0}; toast(P.name + ' JOINED YOU!');
    if (save.pets.eq.length < save.pets.slots) save.pets.eq.push(d.adopt);
  } else if (d.pet){
    const id = d.pet, i = save.pets.eq.indexOf(id);
    if (i >= 0) save.pets.eq.splice(i, 1);
    else { if (save.pets.eq.length >= save.pets.slots) save.pets.eq.shift(); save.pets.eq.push(id); }
    sfx.click();
  } else if (d.slot){ if (!pay(ECON.SLOT2.coins, ECON.SLOT2.stars)) return; save.pets.slots = 2; toast('SECOND PET SLOT!'); }
  persist(); checkBadges(); grantUnlocks(); renderHangar();
});
