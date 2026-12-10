'use strict';
const DIA_URI = "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%2064%2064%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22a%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%23e8fdff%22/%3E%3Cstop%20offset%3D%22.5%22%20stop-color%3D%22%235fe6ff%22/%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%231a7ad8%22/%3E%3C/linearGradient%3E%3ClinearGradient%20id%3D%22b%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%23bff6ff%22/%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%232a9ae8%22/%3E%3C/linearGradient%3E%3C/defs%3E%3Cpath%20d%3D%22M14%208h36l12%2016-30%2034L2%2024z%22%20fill%3D%22url%28%23a%29%22%20stroke%3D%22%230a3a6a%22%20stroke-width%3D%223%22%20stroke-linejoin%3D%22round%22/%3E%3Cpath%20d%3D%22M2%2024h60M14%208l8%2016%2010%2034M50%208l-8%2016-10%2034M22%2024l10-16%2010%2016%22%20fill%3D%22none%22%20stroke%3D%22%230a3a6a%22%20stroke-opacity%3D%22.55%22%20stroke-width%3D%222%22%20stroke-linejoin%3D%22round%22/%3E%3Cpath%20d%3D%22M22%2024h20L32%2058z%22%20fill%3D%22url%28%23b%29%22%20opacity%3D%22.6%22/%3E%3Cpath%20d%3D%22M16%2012l6%208%22%20stroke%3D%22%23fff%22%20stroke-width%3D%223%22%20stroke-linecap%3D%22round%22/%3E%3C/svg%3E";
/* IDIKKALAM v6.6.3 - engine: rig, combat, weapons, projectiles, powers, AI, input, netcode, UI.
   Data (poses, moves, weapons, fighters) lives in data.js; sprite metadata in sprites.js. */
(() => {
const cv = document.getElementById('game');
// opaque canvas: the phone never has to blend the game with anything behind it
let ctx = cv.getContext('2d', { alpha: false }) || cv.getContext('2d');
let W = 0, H = 0, DPR = 1, SC = 1, VW = 1280;
const VH = 720, FLOOR = 592;
// graphics modes. dpr = canvas sharpness cap, fps = fight frame rate, menu = home-screen frame rate, strips = floor depth slices,
// wx = amount of weather, refl = wet-floor reflections, blur = canvas glow strength (0 = off), lit = scene lighting on fighters
const QP = { high: { dpr: 2, fps: 60, menu: 60, lit: 1, strips: 56, wx: 1, refl: 1, blur: 1 },
  auto: { dpr: (navigator.hardwareConcurrency || 4) >= 8 && (navigator.deviceMemory || 8) >= 6 ? 2 : 1.5, fps: 60, menu: 30, lit: 1, strips: 24, wx: .8, refl: 1, blur: .6 },
  saver: { dpr: 1, fps: 30, menu: 20, lit: 0, strips: 0, wx: .3, refl: 0, blur: 0 } };
let Q = QP.auto, QKEY = 'auto', LOWBAT = false;
let DPRCAP = 1.5;
{ const d = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, 'shadowBlur');   // one knob for every canvas glow
  if (d && d.set) Object.defineProperty(CanvasRenderingContext2D.prototype, 'shadowBlur', { configurable: true, get() { return d.get.call(this); }, set(v) { d.set.call(this, v * Q.blur); } }); }
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, DPRCAP);
  W = window.innerWidth; H = window.innerHeight;
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  cv.style.width = W + 'px'; cv.style.height = H + 'px';
  SC = H / VH; VW = W / SC;
}
window.addEventListener('resize', resize); resize();
if (!CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
    r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r);
    this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath();
  };
}

// ---------------------------------------------------------------- utils
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, k) => a + (b - a) * k;
const eOut = k => 1 - Math.pow(1 - k, 3);
const eIn = k => k * k;
const eIO = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const STAGE = 1000, S = 1.42, GRAV = 0.95;
const TORSO = 50, UA = 26, FA = 25, TH = 30, SH = 31;
const INKC = '#1d1d2b';
const OL = '#141418';
const BRAWLER_HEAD = { skin: '#f2a27e', skinD: '#d97a5c', beard: '#8f6656', beardD: '#6e4c40', brow: '#1a1a1a' };

// ---------------------------------------------------------------- sprites
function loadImg(src) { const i = new Image(); i.src = src; return i; }
const HEADS = {}, HURTS = {};
for (const c of CHARS) if (c.head) {
  HEADS[c.id] = loadImg('img/h/' + c.id + '.png');
  if (['warrior', 'woodsman', 'wizard', 'boxer', 'bandit'].includes(c.id)) HURTS[c.id] = loadImg('img/h/' + c.id + '_hurt.png');
}
const HAT = loadImg('img/h/wizard_hat.png');
// weapon geometry: grip pixel, sprite axis angle, reach (units from grip to tip)
const WG = WEAPONS.map((w, i) => {
  const m = SPRITES.weapons[i], c = CLS[w.cls];
  const dx = m.tx - m.gx, dy = m.ty - m.gy, L13 = Math.hypot(dx, dy) || 1, ux = dx / L13, uy = dy / L13;
  const full = L13 / .87, bx = m.gx - ux * full * .13, by = m.gy - uy * full * .13;
  const g = c.grip != null ? c.grip : .13;
  if (w.cls === 'bow') // bows stand upright, held in the middle (sprite 23 includes a horizontal arrow that skews the axis)
    return { img: loadImg('img/w/' + String(i).padStart(2, '0') + '.png'), w: m.w, h: m.h, gx: m.w / 2, gy: m.h / 2, ang: -Math.PI / 2, k: c.k, reach: m.h / 2 * c.k };
  return { img: loadImg('img/w/' + String(i).padStart(2, '0') + '.png'), w: m.w, h: m.h,
    gx: bx + ux * full * g, gy: by + uy * full * g, ang: Math.atan2(uy, ux), k: c.k || .4, reach: full * (1 - g) * (c.k || .4) };
});
const SHIELD_FX = 44;

// ---------------------------------------------------------------- profile (coins, unlocks)
const PKEY = 'kk_profile_v2';
let PROF;
function loadProf() {
  try { PROF = JSON.parse(localStorage.getItem(PKEY)); } catch (e) { PROF = null; }
  if (!PROF || typeof PROF.coins !== 'number') PROF = { coins: 300, chars: ['brawler'], weps: [0], equip: { brawler: -1 }, sel: 0, wins: 0, played: 0 };
  if (!PROF.name) PROF.name = 'PLAYER'; if (!PROF.name2) PROF.name2 = 'PLAYER 2';
  PROF.up = PROF.up || {}; PROF.cards = PROF.cards || {}; PROF.lv = PROF.lv || {}; PROF.skins = PROF.skins || {}; PROF.skin = PROF.skin || {}; if (![1, 3, 5].includes(PROF.rounds)) PROF.rounds = 3; if (!(PROF.table >= 0 && PROF.table < 7)) PROF.table = 0;
  if (typeof PROF.music !== 'number') PROF.music = 40; if (typeof PROF.sfx !== 'number') PROF.sfx = 80;
  if (PROF.sel >= CHARS.length) PROF.sel = 0;
  if (typeof PROF.dia !== 'number') PROF.dia = 0; PROF.bossW = PROF.bossW || {}; if (typeof PROF.spinAt !== 'number') PROF.spinAt = 0;
  PROF.avs = PROF.avs || []; PROF.frs = PROF.frs || []; PROF.renames = PROF.renames || 0; if (typeof PROF.frame !== 'string') PROF.frame = '';
  if (typeof PROF.avatar !== 'string' || !PROF.avatar) PROF.avatar = 'c:' + CHARS[PROF.sel].id;
}
// progress is kept in two places on the device: localStorage (main) + IndexedDB (backup). If the main copy is ever
// wiped by the browser, the next start restores everything from the backup. The browser is also asked to keep the data.
const FRESH = (() => { try { return !localStorage.getItem(PKEY); } catch (e) { return true; } })();
let BACKUP_OK = !FRESH, BACKUP_T = 0;
function idbDo(mode, fn) {
  return new Promise((res, rej) => {
    try {
      const rq = indexedDB.open('idikkalam', 1);
      rq.onupgradeneeded = () => rq.result.createObjectStore('kv');
      rq.onerror = () => rej(rq.error);
      rq.onsuccess = () => { const db = rq.result, tx = db.transaction('kv', mode), r = fn(tx.objectStore('kv'));
        tx.oncomplete = () => { db.close(); res(r && r.result); }; tx.onerror = tx.onabort = () => { db.close(); rej(tx.error); }; };
    } catch (e) { rej(e); }
  });
}
function backupProf() { if (!BACKUP_OK) return; clearTimeout(BACKUP_T); BACKUP_T = setTimeout(() => { const j = JSON.stringify(PROF); idbDo('readwrite', st => st.put(j, 'profile')).catch(() => {}); }, 300); }
function saveProf() { try { localStorage.setItem(PKEY, JSON.stringify(PROF)); } catch (e) {} backupProf(); updCoins(); }
loadProf();
try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) {}
if (FRESH) idbDo('readonly', st => st.get('profile')).then(j => {
  let p = null; try { p = JSON.parse(j); } catch (e) {}
  if (p && typeof p.coins === 'number' && !sessionStorage.getItem('kk_restored')) {   // main copy gone, backup found: bring it back
    sessionStorage.setItem('kk_restored', '1'); localStorage.setItem(PKEY, j); location.reload(); return;
  }
  BACKUP_OK = true; backupProf();
}).catch(() => { BACKUP_OK = true; });
else backupProf();
const owns = i => PROF.chars.includes(CHARS[i].id);
const ownsW = i => i < 0 || PROF.weps.includes(i);
const equipOf = i => { const e = PROF.equip[CHARS[i].id]; return e == null ? CHARS[i].sig : e; };
const upOf = i => PROF.up[CHARS[i].id] || 0;
const skinOf = i => PROF.skin[CHARS[i].id] || 0;
const ownsSkin = (i, k) => k === 0 || (PROF.skins[CHARS[i].id] || []).includes(k);
const upCost = (i, lvl) => Math.round([500, 1200, 2500][lvl] * (1 + CHARS[i].base / 10000) / 50) * 50;
const SKIN_PRICE = 300;
// arenas: [name, reward, CPU level, stage used for the card art, entry fee]. Both players pay the entry fee; the winner gets the reward.
const TABLES = [['Kochi Harbour', 400, 0, 21, 200], ['Alappuzha Backwaters', 5000, 0, 25, 2600], ['Kottayam Market', 20000, 1, 15, 11000],
  ['Thrissur Grounds', 100000, 1, 0, 55000], ['Bengaluru Underground', 250000, 2, 7, 140000], ['Mumbai Arena', 500000, 2, 10, 280000], ['Dubai Kings\' Pit', 1000000, 2, 28, 580000]];
const ACOL = ['#e8742a', '#17a59a', '#2d5ad8', '#2a9a4a', '#7a3ad8', '#d8323a', '#c89a1e'];
const arenaParts = T => { const n = TABLES[T][0], i = n.indexOf(' '); return [n.slice(0, i).toUpperCase(), n.slice(i + 1).toUpperCase()]; };
const arenaImg = T => { const st = (window.STAGES || [])[TABLES[T][3]]; return st ? 'img/bg/' + st.f : ''; };
const CPU_NAMES = ['ARJUN', 'RAHUL', 'VIKRAM', 'AKHIL', 'NIKHIL', 'FAHAD', 'JOJU', 'ANAND', 'KIRAN', 'SANJU', 'ROHAN', 'DEV', 'ARAVIND', 'SHAN', 'VINAY', 'MANU', 'ZAYED', 'KABIR'];
let VSPAID = null;   // table whose stake was paid on the versus screen, before the fight started
const stakeOf = T => TABLES[T][4];
const RESCUE = 250;
function payStake(T) { PROF.coins = Math.max(0, PROF.coins - stakeOf(T)); saveProf(); }
function rescue() { if (PROF.coins < RESCUE) { PROF.coins = RESCUE; saveProf(); toast('OUT OF COINS? HERE ARE ' + RESCUE + ' TO KEEP FIGHTING'); } }
// ---- fighter cards and stars
const CARDBASE = { ROOKIE: 10, SKILLED: 13, VETERAN: 16, ELITE: 22, MASTER: 32, LEGEND: 48, EXCLUSIVE: 56 };
const starMax = C => ({ ROOKIE: 3, SKILLED: 3, VETERAN: 3, ELITE: 4, MASTER: 4, LEGEND: 5, EXCLUSIVE: 5 })[tierOf(C)[1]] || 3;
const cardNeed = (C, star) => CARDBASE[tierOf(C)[1]] + star * 4;          // cards for the next star (or to unlock, at star 0)
const lvOf = i => Math.min(starMax(CHARS[i]), (PROF.lv || {})[CHARS[i].id] | 0);
const cardsOf = i => (PROF.cards || {})[CHARS[i].id] | 0;
const lvReady = i => owns(i) && lvOf(i) < starMax(CHARS[i]) && cardsOf(i) >= cardNeed(CHARS[i], lvOf(i));
function dropCards() {   // 3 cards per win: usually your own fighters, now and then a fighter you don't have yet
  const mine = ORDER.filter(i => owns(i)), others = ORDER.filter(i => !owns(i) && !CHARS[i].dia && (typeof seasonOpen !== 'function' || seasonOpen(CHARS[i].season)));
  const out = [];
  for (let n = 0; n < 3; n++) {
    const rare = others.length && Math.random() < .12, i = rare ? others[Math.random() * others.length | 0] : mine[Math.random() * mine.length | 0];
    if (i == null) continue;
    const C = CHARS[i], id = C.id; PROF.cards[id] = (PROF.cards[id] | 0) + 1;
    let unlocked = false;
    if (!owns(i) && PROF.cards[id] >= cardNeed(C, 0)) { PROF.cards[id] -= cardNeed(C, 0); PROF.chars.push(id); if (C.sig >= 0 && !PROF.weps.includes(C.sig)) PROF.weps.push(C.sig); PROF.equip[id] = C.sig; unlocked = true; }
    out.push({ i, rare: !!rare, unlocked });
  }
  saveProf(); return out;
}
function showCards(list) {
  const box = $('cardsPop'); if (!list || !list.length) return;
  box.innerHTML = '<div class="cpwrap"><h3>CARDS WON</h3><div class="cprow">' + list.map((c, n) => {
    const C = CHARS[c.i], tr = tierOf(C), own = owns(c.i), lv = lvOf(c.i), max = starMax(C), need = own ? cardNeed(C, lv) : cardNeed(C, 0), have = cardsOf(c.i);
    const label = c.unlocked ? 'UNLOCKED!' : !own ? 'NEW FIGHTER CARD' : lv >= max ? 'MAX STARS' : have >= need ? 'UPGRADE READY!' : '+1 CARD';
    return `<div class="xcard ${c.rare ? 'rare' : ''} ${c.unlocked ? 'unl' : ''}" style="--tc:${tr[2]};animation-delay:${.25 + n * .35}s"><div class="xin" style="animation-delay:${.25 + n * .35}s">
      <div class="xback"><b>IDIKKALAM</b></div>
      <div class="xfront"><div class="xtier">${tr[1]}</div><img src="${headSrc(c.i)}" alt=""><div class="xnm">${C.name.toUpperCase()}</div>
        <div class="xst">${'★'.repeat(lv)}<i>${'★'.repeat(Math.max(0, max - lv))}</i></div>
        <div class="xbar"><i style="width:${Math.min(100, have / need * 100)}%"></i><span>${lv >= max && own ? 'MAX' : have + ' / ' + need}</span></div>
        <div class="xlab">${label}</div></div></div></div>`;
  }).join('') + '</div><button class="btn red" data-act="cardsok">COLLECT</button></div>';
  box.style.display = 'flex'; snd('special');
  list.forEach((c, n) => setTimeout(() => snd(c.unlocked || c.rare ? 'bell' : 'coin'), 450 + n * 350));
}
const pickOf = i => ({ ch: i, wp: equipOf(i), up: upOf(i), sk: skinOf(i), lv: lvOf(i) });
// outfit colours: [name, hue, saturation, lightness scale]; skin tones are left alone
const SKINS = [['ORIGINAL'], ['CRIMSON', 356, .68, 1], ['SHADOW', 240, .1, .48], ['GOLD', 44, .78, 1.12], ['FROST', 198, .6, 1.2], ['TOXIC', 96, .62, 1], ['ROYAL', 272, .55, .95]];
const SKIN_SWATCH = ['', '#c0282e', '#26262e', '#e0b030', '#8ad0f4', '#6ad030', '#8a40c8'];
function hexHsl(h) {
  const n = parseInt(h.slice(1), 16), r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  let hh = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(hh * 60 + 360) % 360, s, l];
}
function hslHex(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return '#' + [r, g, b].map(v => Math.round((v + m) * 255).toString(16).padStart(2, '0')).join('');
}
const skinTone = v => { const [h, s, l] = hexHsl(v); return h >= 8 && h <= 40 && s > .2 && s < .8 && l > .45; };
const PALC = {};
function palOf(C, sk) {
  if (!sk || !SKINS[sk]) return C.pal;
  const key = C.id + ':' + sk; if (PALC[key]) return PALC[key];
  const [, hue, sat, lm] = SKINS[sk], o = {};
  for (const k in C.pal) {
    const v = C.pal[k];
    if (typeof v !== 'string' || v[0] !== '#' || v.length !== 7 || skinTone(v)) { o[k] = v; continue; }
    if (k === 'glow') { o[k] = hslHex(hue, sk === 2 ? .7 : .95, .62); continue; }
    const [, s0, l] = hexHsl(v);
    o[k] = hslHex(hue, sat * (s0 < .08 ? .35 : 1), Math.min(.92, l * lm));
  }
  return (PALC[key] = o);
}

// ---------------------------------------------------------------- skeleton
function legOf(hx, th, sh) {
  const k = [hx + Math.sin(th) * TH, 2 + Math.cos(th) * TH], a = th + sh;
  return { k, f: [k[0] + Math.sin(a) * SH, k[1] + Math.cos(a) * SH] };
}
function hipOf(p) {
  if (p.plant === false) return p.hy;
  const a = legOf(5, p.fth, p.fsh), b = legOf(-5, p.bth, p.bsh);
  return -Math.max(a.f[1], b.f[1]) + (p.dy || 0);
}
function mix(a, b, k) {
  const o = {};
  for (const key of KEYS) o[key] = lerp(a[key], b[key], k);
  if (a.plant === b.plant) o.plant = a.plant;
  else { o.plant = false; o.hy = lerp(hipOf(a), hipOf(b), k); }
  return o;
}
function fk(p, wr, wr2) {
  const FL = legOf(5, p.fth, p.fsh), BL = legOf(-5, p.bth, p.bsh);
  const hx = p.dx || 0, hy = p.plant === false ? p.hy : -Math.max(FL.f[1], BL.f[1]) + (p.dy || 0);
  const L = p.lean, sL = Math.sin(L), cL = Math.cos(L);
  const tp = (x, y) => [hx + x * cL - y * sL, hy + x * sL + y * cL];
  const J = { hip: [hx, hy] };
  J.fhip = [hx + 5, hy + 2]; J.bhip = [hx - 5, hy + 2];
  J.fk = [hx + FL.k[0], hy + FL.k[1]]; J.ff = [hx + FL.f[0], hy + FL.f[1]];
  J.bk = [hx + BL.k[0], hy + BL.k[1]]; J.bf = [hx + BL.f[0], hy + BL.f[1]];
  J.neck = tp(0, -TORSO);
  const hr = L + p.head;
  J.head = [J.neck[0] + 2 * Math.cos(hr) + 26 * Math.sin(hr), J.neck[1] + 2 * Math.sin(hr) - 26 * Math.cos(hr)];
  J.fs = tp(9, -TORSO + 8); J.bs = tp(-7, -TORSO + 8);
  J.fe = [J.fs[0] + Math.sin(p.fua) * UA, J.fs[1] + Math.cos(p.fua) * UA];
  J.fh = [J.fe[0] + Math.sin(p.ffa) * FA, J.fe[1] + Math.cos(p.ffa) * FA];
  J.be = [J.bs[0] + Math.sin(p.bua) * UA, J.bs[1] + Math.cos(p.bua) * UA];
  J.bh = [J.be[0] + Math.sin(p.bfa) * FA, J.be[1] + Math.cos(p.bfa) * FA];
  const r1 = wr || 30, r2 = wr2 || 30;
  J.wt = [J.fh[0] + Math.sin(p.wa) * r1, J.fh[1] + Math.cos(p.wa) * r1];
  J.wm = [J.fh[0] + Math.sin(p.wa) * r1 * .55, J.fh[1] + Math.cos(p.wa) * r1 * .55];
  J.wbt = [J.bh[0] + Math.sin(p.wb) * r2, J.bh[1] + Math.cos(p.wb) * r2];
  J.wbm = [J.bh[0] + Math.sin(p.wb) * r2 * .55, J.bh[1] + Math.cos(p.wb) * r2 * .55];
  const r = p.rot || 0;
  if (r) {
    const sr = Math.sin(r), cr = Math.cos(r);
    for (const k in J) { const v = J[k], x = v[0] - hx, y = v[1] - hy; J[k] = [hx + x * cr - y * sr, hy + x * sr + y * cr]; }
  }
  J.lean = L + r; J.headA = hr + r;
  return J;
}
const wcls = f => f.wp >= 0 ? CLS[WEAPONS[f.wp].cls] : CLS.fists;
function frameData(f) {
  const m = MOVES[f.move];
  let sp = 1;
  if (f.wp >= 0 && (m.wep || (m.fist && wcls(f).onFist))) sp = WEAPONS[f.wp].spd;
  return { su: Math.max(2, Math.round(m.su / sp)), ac: m.ac, rc: Math.max(4, Math.round(m.rc / sp)) };
}
function withWeaponIdle(f, p) {
  const c = wcls(f);
  if (c.gwa == null) return p;
  const o = Object.assign({}, p); o.wa = c.gwa; o.wb = c.gwa - .2;
  if (c.twoHand) { o.bua = o.fua - .1; o.bfa = o.ffa - .15; }
  if (c.ranged && !c.hideCd && c !== CLS.staff) { o.fua = 1.0; o.ffa = 1.25; }
  return o;
}
function attackPose(f) {
  const m = MOVES[f.move], t = f.t, fd = frameData(f);
  let base = m.air ? POSE.jump : m.crouch ? POSE.crouch : POSE.guard;
  base = withWeaponIdle(f, base);
  let strike = m.strike;
  if (f.move === 'sp_boxer' && t >= fd.su) {
    const k = t - fd.su;
    strike = k >= 28 ? MOVES.upper.strike : (Math.floor(k / 2.5) % 2 ? MOVES.cross.strike : MOVES.jab.strike);
  }
  if (m.airPose && !f.onGround && t >= fd.su) return m.airPose;
  if (m.toss) return t < 30 ? kf(t, [[0, m.wind], [10, m.lift], [22, m.strike], [30, m.slam]]) : mix(m.slam, base, eIO(clamp((t - 30) / 20, 0, 1)));
  if (m.counter && f.aux && t >= fd.su + fd.ac) { const k = clamp((t - fd.su - fd.ac) / fd.rc, 0, 1); return k < .35 ? m.slash : mix(m.slash, base, eIO((k - .35) / .65)); }
  if (t < fd.su) {
    const k = t / fd.su;
    if (k < .65) return mix(base, m.wind, eOut(k / .65));
    return mix(m.wind, strike, eIn((k - .65) / .35));
  }
  if (t < fd.su + fd.ac) return strike;
  const k = clamp((t - fd.su - fd.ac) / fd.rc, 0, 1);
  return mix(strike, base, eIO(k));
}
function walkPose(ph, back) {
  const s = Math.sin(ph), c = Math.cos(ph);
  return P({ fth: .12 + .5 * s, bth: .05 - .5 * s, fsh: -.3 - .75 * Math.max(0, c), bsh: -.3 - .75 * Math.max(0, -c),
    dy: -2.5 * Math.abs(c), lean: BASE.lean + (back ? -.1 : .06), fua: BASE.fua + .08 * s, bua: BASE.bua - .08 * s });
}
function poseFor(f) {
  const t = f.t;
  let p;
  switch (f.state) {
    case 'idle': {
      const b = Math.sin(f.clk * .11), b2 = Math.sin(f.clk * .055);
      p = Object.assign({}, POSE.guard);
      p.dy = Math.abs(b) * 4.5 + 1; p.fth += Math.abs(b) * .1; p.fsh -= Math.abs(b) * .16; p.bth -= Math.abs(b) * .06; p.bsh -= Math.abs(b) * .12;
      p.lean += b2 * .04; p.fua += b * .07; p.bua -= b * .06; p.ffa += b * .05; p.head += b2 * .05; p.dx = b2 * 2;
      break;
    }
    case 'walk': p = walkPose(f.walkPh, f.walkBack); break;
    case 'crouch': p = mix(POSE.guard, POSE.crouch, eOut(clamp(t / 5, 0, 1))); break;
    case 'block': p = mix(POSE.guard, POSE.block, eOut(clamp(t / 3, 0, 1))); break;
    case 'cblock': p = mix(POSE.crouch, POSE.cblock, eOut(clamp(t / 3, 0, 1))); break;
    case 'blockstun': {
      const b = f.crouchBlk ? POSE.cblock : POSE.block;
      const k = t < 3 ? t / 3 : 1 - (t - 3) / Math.max(1, f.stun - 3);
      p = Object.assign({}, b); p.dx -= 8 * k; p.lean -= .12 * k; break;
    }
    case 'jump': p = f.vy < -6 ? mix(POSE.jumpUp, POSE.jump, clamp((f.vy + 17) / 11, 0, 1)) : POSE.jump; break;
    case 'land': p = mix(POSE.land, POSE.guard, eOut(clamp(t / 7, 0, 1))); break;
    case 'attack': return attackPose(f);
    case 'hit': {
      const h = f.stun > 19 ? POSE.hurt : POSE.hurt2;
      return t < 4 ? mix(POSE.guard, h, eOut(t / 4)) : mix(h, POSE.guard, eIO(clamp((t - 4) / Math.max(1, f.stun - 4), 0, 1)));
    }
    case 'frozen': return POSE.frozen;
    case 'air': p = Object.assign({}, POSE.air); p.rot = -.35 - clamp(t / 28, 0, 1) * .85 - (f.vy > 0 ? .2 : 0); return p;
    case 'down': p = Object.assign({}, POSE.down); if (t < 8) p.hy -= Math.sin(t / 8 * Math.PI) * 6; return p;
    case 'getup': return t < 16 ? mix(POSE.down, POSE.crouch, eIO(t / 16)) : mix(POSE.crouch, POSE.guard, eOut(clamp((t - 16) / 10, 0, 1)));
    case 'dash': p = mix(POSE.dash, POSE.guard, eIn(clamp(t / 16, 0, 1))); break;
    case 'backstep': p = mix(POSE.back, POSE.guard, eIn(clamp(t / 18, 0, 1))); break;
    case 'win': {
      const w = Object.assign({}, POSE.win), b = Math.sin(f.clk * .12);
      w.dy = Math.abs(b) * -6; w.fua += b * .1; return mix(POSE.guard, w, eOut(clamp(t / 12, 0, 1)));
    }
    case 'dizzy': return VP.dizzy(f.clk);
    case 'thrown': { const k = clamp(t / 30, 0, 1); const q = Object.assign({}, POSE.air); q.rot = -Math.PI * 1.05 * eIO(k); q.hy = -70; return q; }
    case 'roll': { const q = Object.assign({}, POSE.crouch); q.plant = false; q.hy = -34; q.rot = -Math.PI * 2 * eIO(clamp(t / 22, 0, 1)); q.head = .6; q.fua = 1.4; q.ffa = 2.6; q.bua = 1.2; q.bfa = 2.6; return q; }
    case 'exec': return execPose(f);
    default: p = POSE.guard;
  }
  return withWeaponIdle(f, p);
}
function fkFor(f) {
  const r = f.wp >= 0 ? WG[f.wp].reach : 30;
  return fk(poseFor(f), r, r);
}

// ---------------------------------------------------------------- audio (synth)
let AC = null, NOISE = null, MASTER = null;
const sfxGain = () => .55 * (PROF.sfx / 100) ** 1.3;
// ---------------------------------------------------------------- music (original tracks; menu loop + random phonk loop per match)
const TRACKS = { menu: ['music/menu.mp3'], fight: ['music/fight1.mp3', 'music/fight2.mp3', 'music/fight3.mp3'] };
const MUSIC = { el: null, kind: null, fading: [], duck: 1, paused: false };
const musicVol = () => .7 * (PROF.music / 100) ** 1.5 * MUSIC.duck;
function playMusic(kind) {
  if (MUSIC.kind === kind && MUSIC.el) return;
  MUSIC.kind = kind;
  if (MUSIC.el) MUSIC.fading.push(MUSIC.el);
  const list = TRACKS[kind], a = new Audio(list[Math.random() * list.length | 0]);
  a.loop = true; a.volume = 0; MUSIC.el = a;
  tryPlay();
}
function tryPlay() {
  const a = MUSIC.el; if (!a || MUSIC.paused || !window.INTRO_DONE || PROF.music <= 0) return;
  const p = a.play(); if (p && p.catch) p.catch(() => {});
}
function musicTick(dt) {
  const a = MUSIC.el, k = Math.min(1, dt / 400);
  if (a) { if (PROF.music > 0 && a.paused && !MUSIC.paused && window.INTRO_DONE) tryPlay(); if (PROF.music <= 0 && !a.paused) a.pause(); a.volume = clamp(a.volume + (musicVol() - a.volume) * k * 3, 0, 1); }
  for (const f of MUSIC.fading) { f.volume = Math.max(0, f.volume - dt / 900); if (f.volume <= 0) f.pause(); }
  MUSIC.fading = MUSIC.fading.filter(f => !f.paused);
}
window.addEventListener('introdone', tryPlay);
window.onAppPause = () => { MUSIC.paused = true; if (MUSIC.el) MUSIC.el.pause(); if (AC && AC.state === 'running') AC.suspend(); };
window.onAppResume = () => { MUSIC.paused = false; if (AC && AC.state === 'suspended') AC.resume(); tryPlay(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) window.onAppPause(); else window.onAppResume(); });
['pointerdown', 'keydown'].forEach(ev => window.addEventListener(ev, tryPlay));
function audioInit() {
  try {
    if (!AC) {
      AC = new (window.AudioContext || window.webkitAudioContext)();
      MASTER = AC.createGain(); MASTER.gain.value = sfxGain(); MASTER.connect(AC.destination);
      NOISE = AC.createBuffer(1, AC.sampleRate, AC.sampleRate);
      const d = NOISE.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (AC.state === 'suspended') AC.resume();
  } catch (e) { AC = null; }
}
function nz(t, dur, type, f0, f1, g, q) {
  const s = AC.createBufferSource(); s.buffer = NOISE;
  const fl = AC.createBiquadFilter(); fl.type = type; fl.Q.value = q || 1;
  fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const gn = AC.createGain(); gn.gain.setValueAtTime(.0001, t); gn.gain.exponentialRampToValueAtTime(g, t + Math.min(.02, dur * .3));
  gn.gain.exponentialRampToValueAtTime(.0001, t + dur);
  s.connect(fl); fl.connect(gn); gn.connect(MASTER); s.start(t, Math.random() * .5); s.stop(t + dur + .05);
}
function tone(t, dur, type, f0, f1, g) {
  const o = AC.createOscillator(); o.type = type;
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  const gn = AC.createGain(); gn.gain.setValueAtTime(g, t); gn.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(gn); gn.connect(MASTER); o.start(t); o.stop(t + dur + .05);
}
function snd(n) {
  if (!AC || AC.state !== 'running' || !n) return;
  const t = AC.currentTime + .005;
  switch (n) {
    case 'whoosh': nz(t, .13, 'bandpass', 700, 2600, .35, 1.4); break;
    case 'whoosh2': nz(t, .2, 'bandpass', 400, 1800, .5, 1.1); break;
    case 'slash': nz(t, .12, 'highpass', 1800, 5000, .35, 2); tone(t, .08, 'sawtooth', 1400, 2400, .03); break;
    case 'slash2': nz(t, .2, 'bandpass', 900, 4200, .5, 1.6); break;
    case 'hit': nz(t, .09, 'lowpass', 3500, 600, .8); tone(t, .12, 'sine', 160, 50, .9); break;
    case 'heavy': nz(t, .16, 'lowpass', 4000, 300, 1); tone(t, .22, 'sine', 120, 35, 1); tone(t, .06, 'square', 300, 80, .25); break;
    case 'cut': nz(t, .1, 'highpass', 2500, 1200, .7); tone(t, .1, 'sine', 200, 70, .6); break;
    case 'block': tone(t, .07, 'square', 1100, 700, .18); nz(t, .06, 'highpass', 3000, 2000, .4); break;
    case 'clang': tone(t, .25, 'triangle', 1500, 1350, .2); tone(t, .2, 'square', 2300, 2100, .06); nz(t, .05, 'highpass', 4000, 3000, .4); break;
    case 'land': nz(t, .1, 'lowpass', 800, 100, .4); tone(t, .1, 'sine', 90, 40, .4); break;
    case 'jump': nz(t, .1, 'bandpass', 500, 1500, .2); break;
    case 'down': nz(t, .25, 'lowpass', 900, 80, .8); tone(t, .3, 'sine', 70, 30, .9); break;
    case 'special': tone(t, .35, 'sawtooth', 180, 900, .18); nz(t, .4, 'bandpass', 300, 3000, .5, 2); break;
    case 'ko': tone(t, 1.1, 'sine', 110, 28, 1); nz(t, .7, 'lowpass', 5000, 100, 1); tone(t, .5, 'triangle', 440, 110, .3); break;
    case 'bell': tone(t, .9, 'triangle', 880, 860, .35); tone(t, .9, 'sine', 1320, 1300, .15); break;
    case 'fight': tone(t, .25, 'square', 330, 330, .12); tone(t + .12, .4, 'square', 494, 494, .12); break;
    case 'dash': nz(t, .15, 'bandpass', 1500, 500, .3); break;
    case 'ui': tone(t, .06, 'triangle', 660, 880, .2); break;
    case 'buy': tone(t, .1, 'triangle', 880, 880, .25); tone(t + .09, .18, 'triangle', 1320, 1320, .25); break;
    case 'gun': nz(t, .12, 'lowpass', 6000, 400, 1); tone(t, .08, 'square', 180, 60, .3); break;
    case 'laser': tone(t, .18, 'sawtooth', 1800, 300, .15); break;
    case 'plasma': tone(t, .25, 'sine', 900, 200, .3); nz(t, .2, 'bandpass', 1500, 600, .3, 3); break;
    case 'bow': tone(t, .1, 'triangle', 300, 120, .3); nz(t, .12, 'bandpass', 2000, 800, .2); break;
    case 'boom': nz(t, .9, 'lowpass', 3000, 60, 1); tone(t, .7, 'sine', 90, 25, 1); break;
    case 'magic': tone(t, .3, 'sine', 600, 1400, .18); tone(t, .3, 'triangle', 900, 1800, .08); break;
    case 'freeze': tone(t, .5, 'triangle', 2400, 1200, .15); nz(t, .3, 'highpass', 5000, 3000, .3); break;
    case 'heal': tone(t, .15, 'sine', 520, 520, .2); tone(t + .12, .15, 'sine', 660, 660, .2); tone(t + .24, .25, 'sine', 880, 880, .2); break;
    case 'smoke': nz(t, .35, 'lowpass', 1200, 200, .5); break;
    case 'jet': nz(t, .6, 'bandpass', 300, 900, .6, .8); break;
    case 'coin': tone(t, .08, 'square', 1300, 1300, .08); tone(t + .07, .15, 'square', 1750, 1750, .08); break;
    case 'burn': nz(t, .1, 'bandpass', 900, 600, .15); break;
    case 'gore': nz(t, .28, 'lowpass', 1400, 160, .9, 1.5); tone(t, .22, 'sine', 95, 38, .8); nz(t + .05, .2, 'bandpass', 700, 300, .5, 4); break;
    case 'scream': tone(t, .9, 'sawtooth', 820, 420, .07); tone(t, .9, 'sawtooth', 1230, 610, .045); nz(t, .8, 'bandpass', 2200, 900, .25, 3); break;
    case 'thunder': nz(t, 1.1, 'lowpass', 5000, 70, 1); tone(t, .5, 'sine', 70, 28, .9); nz(t, .08, 'highpass', 6000, 3000, .6); break;
    case 'heartbeat': tone(t, .12, 'sine', 75, 42, 1); tone(t + .17, .12, 'sine', 66, 38, .8); break;
    case 'drone': tone(t, 2.4, 'sawtooth', 58, 52, .07); tone(t, 2.4, 'sawtooth', 87, 80, .045); nz(t, 2, 'lowpass', 400, 120, .25); break;
    case 'crush': nz(t, .5, 'lowpass', 2500, 70, 1); tone(t, .35, 'sine', 80, 25, 1); tone(t, .08, 'square', 200, 60, .3); break;
    case 'shatter': nz(t, .5, 'highpass', 6000, 2500, .7); for (let i = 0; i < 5; i++) tone(t + i * .04, .25, 'triangle', 2200 + i * 300, 1600 + i * 200, .06); break;
    case 'chain': for (let i = 0; i < 4; i++) tone(t + i * .035, .06, 'square', 1900 - i * 120, 1500, .04); nz(t, .2, 'highpass', 5000, 3000, .3); break;
    case 'swarm': nz(t, 1.1, 'bandpass', 2600, 1900, .28, 7); nz(t, 1.1, 'bandpass', 900, 700, .2, 5); break;
    case 'bones': for (let i = 0; i < 6; i++) tone(t + i * .05, .07, 'triangle', 700 + Math.random() * 900, 400, .14); break;
    case 'sizzle': nz(t, .45, 'highpass', 3000, 7000, .22); break;
    case 'impale': nz(t, .35, 'lowpass', 1800, 90, 1); tone(t, .3, 'sine', 120, 35, 1); nz(t + .03, .25, 'bandpass', 800, 300, .6, 4); break;
    case 'roar': nz(t, .7, 'bandpass', 500, 180, .9, 1.5); tone(t, .6, 'sawtooth', 110, 70, .18); break;
  }
}

// ---------------------------------------------------------------- particles / fx
const COINIMG = new Image(); COINIMG.src = "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%2064%2064%22%3E%3Cdefs%3E%3CradialGradient%20id%3D%22f%22%20cx%3D%22.36%22%20cy%3D%22.3%22%20r%3D%22.85%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%23fff7c2%22/%3E%3Cstop%20offset%3D%22.32%22%20stop-color%3D%22%23ffd63d%22/%3E%3Cstop%20offset%3D%22.75%22%20stop-color%3D%22%23eaa312%22/%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23b06d08%22/%3E%3C/radialGradient%3E%3ClinearGradient%20id%3D%22r%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%23ffeb8f%22/%3E%3Cstop%20offset%3D%22.45%22%20stop-color%3D%22%23d9930f%22/%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%237a4705%22/%3E%3C/linearGradient%3E%3C/defs%3E%3Ccircle%20cx%3D%2232%22%20cy%3D%2232%22%20r%3D%2230%22%20fill%3D%22url%28%23r%29%22%20stroke%3D%22%235a3404%22%20stroke-width%3D%222.5%22/%3E%3Ccircle%20cx%3D%2232%22%20cy%3D%2232%22%20r%3D%2223.5%22%20fill%3D%22url%28%23f%29%22%20stroke%3D%22%23a5660a%22%20stroke-width%3D%222%22/%3E%3Ccircle%20cx%3D%2232%22%20cy%3D%2232%22%20r%3D%2219.5%22%20fill%3D%22none%22%20stroke%3D%22%23fff4a8%22%20stroke-opacity%3D%22.55%22%20stroke-width%3D%221.4%22%20stroke-dasharray%3D%222%202.6%22/%3E%3Cpolygon%20points%3D%2232.0%2C22.0%2034.7%2C29.3%2042.5%2C29.6%2036.4%2C34.4%2038.5%2C41.9%2032.0%2C37.6%2025.5%2C41.9%2027.6%2C34.4%2021.5%2C29.6%2029.3%2C29.3%22%20fill%3D%22%23ffcf2e%22%20stroke%3D%22%239a5a05%22%20stroke-width%3D%221.6%22%20stroke-linejoin%3D%22round%22/%3E%3Cpath%20d%3D%22M15%2024%20A19%2019%200%200%201%2028%2013.5%22%20fill%3D%22none%22%20stroke%3D%22%23fff%22%20stroke-opacity%3D%22.75%22%20stroke-width%3D%223.2%22%20stroke-linecap%3D%22round%22/%3E%3Cpath%20d%3D%22M56%2034%20A24%2024%200%200%201%2046%2052%22%20fill%3D%22none%22%20stroke%3D%22%235a3404%22%20stroke-opacity%3D%22.35%22%20stroke-width%3D%223%22%20stroke-linecap%3D%22round%22/%3E%3C/svg%3E";
const DIAIMG = new Image(); DIAIMG.src = DIA_URI;
let PARTS = [], POOLS = [], SHAKE = 0, FLASH = 0, INKF = 0, SHKT = 0, TS = 1, IMPACT = 0;
const GST = { t: 0, int: 16.7 };
function fx(ev) {
  const col = ev.c || '#fff';
  switch (ev.e) {
    case 'spark': {
      const n = ev.big ? 13 : 8, spikes = [];
      for (let i = 0; i < n; i++) spikes.push({ a: rnd(0, Math.PI * 2), l: rnd(.5, 1) * (ev.big ? 120 : 70), w: rnd(5, ev.big ? 14 : 9) });
      PARTS.push({ k: 'star', x: ev.x, y: ev.y, t: 0, life: ev.big ? 14 : 10, spikes, big: ev.big, col });
      PARTS.push({ k: 'ring', x: ev.x, y: ev.y, t: 0, life: 12, r: ev.big ? 90 : 55, col });
      for (let i = 0; i < (ev.big ? 14 : 7); i++)
        PARTS.push({ k: 'bit', x: ev.x, y: ev.y, vx: ev.d * rnd(2, 12) + rnd(-3, 3), vy: rnd(-12, 2), t: 0, life: rnd(14, 26), s: rnd(3, 7), col });
      if (ev.big) {
        PARTS.push({ k: 'line', x: ev.x, y: ev.y + rnd(-10, 10), len: rnd(500, 800), t: 0, life: 9 });
        PARTS.push({ k: 'line', x: ev.x, y: ev.y + rnd(-40, 40), len: rnd(250, 450), t: 0, life: 7 });
      }
      break;
    }
    case 'small':
      for (let i = 0; i < 4; i++) PARTS.push({ k: 'bit', x: ev.x, y: ev.y, vx: rnd(-3, 3), vy: rnd(-6, -1), t: 0, life: rnd(10, 18), s: rnd(3, 5), col });
      break;
    case 'block':
      PARTS.push({ k: 'ring', x: ev.x, y: ev.y, t: 0, life: 9, r: 45, col: '#bfe8ff' });
      for (let i = 0; i < 6; i++) PARTS.push({ k: 'bit', x: ev.x, y: ev.y, vx: ev.d * rnd(1, 7), vy: rnd(-8, 0), t: 0, life: rnd(8, 14), s: rnd(2, 4), col: '#bfe8ff' });
      break;
    case 'dust':
      for (let i = 0; i < (ev.n || 5); i++)
        PARTS.push({ k: 'dust', x: ev.x + rnd(-20, 20), y: -rnd(4, 18), vx: (ev.d || 0) * rnd(1, 4) + rnd(-1.5, 1.5), vy: -rnd(.2, 1.2), r: rnd(10, 22) * (ev.s || 1), t: 0, life: rnd(22, 38), col: ev.c || '#f4f4f4' });
      break;
    case 'boom': {
      const R = ev.r || 140;
      PARTS.push({ k: 'flash', x: ev.x, y: ev.y, r: R, t: 0, life: 10, col: ev.c || '#fff3b0' });
      for (let i = 0; i < 16; i++) PARTS.push({ k: 'dust', x: ev.x + rnd(-R * .5, R * .5), y: ev.y + rnd(-R * .5, 0), vx: rnd(-4, 4), vy: rnd(-4, -.5), r: rnd(18, 40), t: 0, life: rnd(26, 48), col: i % 3 ? '#5a5a5e' : (ev.c || '#ff9a3d') });
      for (let i = 0; i < 16; i++) PARTS.push({ k: 'bit', x: ev.x, y: ev.y, vx: rnd(-14, 14), vy: rnd(-18, -2), t: 0, life: rnd(18, 32), s: rnd(3, 8), col: ev.c || '#ffcf6a' });
      PARTS.push({ k: 'ring', x: ev.x, y: ev.y, t: 0, life: 14, r: R * 1.3, col: '#fff' });
      SHAKE = Math.max(SHAKE, 18); break;
    }
    case 'smoke':
      for (let i = 0; i < 14; i++) PARTS.push({ k: 'dust', x: ev.x + rnd(-40, 40), y: -rnd(10, 200), vx: rnd(-2, 2), vy: rnd(-1.5, .5), r: rnd(18, 36), t: 0, life: rnd(26, 44), col: '#38343f' });
      break;
    case 'coins':
      for (let i = 0; i < 10; i++) PARTS.push({ k: 'coin', x: ev.x, y: ev.y, vx: rnd(-6, 6), vy: rnd(-14, -5), t: 0, life: rnd(30, 44) });
      break;
    case 'text': PARTS.push({ k: 'text', x: ev.x, y: ev.y, txt: ev.txt, col: ev.c || '#7dff8a', t: 0, life: 50 }); break;
    case 'blood': for (let i = 0; i < ev.n; i++) PARTS.push({ k: 'blood', x: ev.x + rnd(-5, 5), y: ev.y + rnd(-5, 5), vx: ev.d * rnd(.3, ev.sp) + rnd(-ev.sp * .45, ev.sp * .45), vy: -rnd(ev.up * .25, ev.up), t: 0, life: 140, s: rnd(2.5, 6.5) }); break;
    case 'gib': for (let i = 0; i < ev.n; i++) PARTS.push({ k: 'gib', x: ev.x + rnd(-20, 20), y: ev.y + rnd(-30, 30), vx: rnd(-8, 8), vy: rnd(-16, -4), a: rnd(0, 6), va: rnd(-.4, .4), t: 0, life: 900, s: rnd(6, 12), col: Math.random() < .5 ? '#8a0f18' : '#b8323a' }); break;
    case 'flame': PARTS.push({ k: 'flame', x: ev.x, y: ev.y, vx: rnd(-.6, .6), vy: -rnd(1.6, 3.6), t: 0, life: rnd(16, 28), s: rnd(10, 22), col: ev.c }); break;
    case 'ash': PARTS.push({ k: 'bit', x: ev.x, y: ev.y, vx: rnd(-.9, .9), vy: rnd(-1.2, .3), t: 0, life: rnd(40, 70), s: rnd(2, 5), col: ev.c || (Math.random() < .5 ? '#2e2a28' : '#5a5450'), g: .07 }); break;
    case 'drip': PARTS.push({ k: 'bit', x: ev.x, y: ev.y, vx: rnd(-.4, .4), vy: rnd(0, 1), t: 0, life: 44, s: rnd(3, 6), col: ev.c, g: .4 }); break;
    case 'bolt': { const segs = []; let x = ev.x + rnd(-80, 80); for (let y = -1500; y < -60; y += 80) { segs.push([x, y]); x += rnd(-45, 45); } segs.push([ev.x, -10]);
      PARTS.push({ k: 'bolt', x: ev.x, y: 0, segs, t: 0, life: 9, col: ev.c || '#cfefff' }); PARTS.push({ k: 'flash', x: ev.x, y: -30, r: 90, t: 0, life: 8, col: '#ffffff' }); break; }
    case 'spike': PARTS.push({ k: 'spike', x: ev.x + rnd(-14, 14), y: 0, t: 0, life: 22, s: rnd(50, 100), w: rnd(16, 26), col: ev.c }); break;
    case 'quake': for (let i = -3; i <= 3; i++) if (i) PARTS.push({ k: 'spike', x: ev.x + i * 50, y: 0, t: -Math.abs(i) * 2, life: 24, s: 90 - Math.abs(i) * 12, w: 24, col: ev.c }); fx({ e: 'dust', x: ev.x, n: 12, s: 1.5 }); break;
    case 'ring': PARTS.push({ k: 'ring', x: ev.x, y: ev.y, t: 0, life: 16, r: ev.r || 120, col: ev.c }); break;
    case 'pillar': PARTS.push({ k: 'pillar', x: ev.x, y: 0, t: 0, life: 30, w: 100, col: ev.c }); break;
    case 'slashes': for (let i = 0; i < 3; i++) PARTS.push({ k: 'slash', x: ev.x, y: ev.y, a: -.9 + i * .9 + rnd(-.2, .2), t: -i * 3, life: 14, col: ev.c }); break;
    case 'smoke2': PARTS.push({ k: 'dust', x: ev.x, y: -rnd(0, 20), vx: rnd(-.5, .5), vy: -rnd(1, 2.4), r: rnd(10, 22), t: 0, life: 44, col: ev.c }); break;
    case 'shake': SHAKE = Math.max(SHAKE, ev.a); break;
    case 'flash': FLASH = Math.max(FLASH, ev.n); break;
    case 'ink': IMPACT = Math.max(IMPACT, Math.min(1, ev.n / 7)); break;
    case 'snd': snd(ev.s); break;
  }
}
function updParts(k) {
  for (const p of PARTS) {
    p.t += k;
    if (p.t < 0) continue;
    if (p.k === 'bit' || p.k === 'coin') { p.x += p.vx * k; p.y += p.vy * k; p.vy += (p.g != null ? p.g : .7) * k; if (p.y > 0) { p.y = 0; p.vy *= -.4; p.vx *= .6; } }
    else if (p.k === 'blood') {
      p.x += p.vx * k; p.y += p.vy * k; p.vy += .55 * k;
      if (p.y > 0) { p.t = p.life; if (POOLS.length < 160) POOLS.push({ x: p.x, r: p.s * rnd(2, 3.2), t: 0 }); else { const q = POOLS[Math.random() * POOLS.length | 0]; q.r = Math.min(q.r + 1, 60); } }
    } else if (p.k === 'gib') {
      p.x += p.vx * k; p.y += p.vy * k; p.vy += .7 * k; p.a += p.va * k;
      if (p.y > -p.s * .3) { p.y = -p.s * .3; p.vy = p.vy > 3 ? -p.vy * .3 : 0; p.vx *= .6; p.va *= .5; }
    } else if (p.k === 'flame') { p.x += p.vx * k; p.y += p.vy * k; }
    if (p.k === 'dust') { p.x += p.vx * k; p.y += p.vy * k; p.vx *= .96; }
    if (p.k === 'text') p.y -= 1.2 * k;
  }
  for (const q of POOLS) q.t += k;
  PARTS = PARTS.filter(p => p.t < p.life);
  if (PARTS.length > 500) PARTS.splice(0, PARTS.length - 500);
}
function drawParts(ink) {
  for (const p of PARTS) {
    if (p.t < 0) continue;
    const k = p.t / p.life, a = 1 - k, col = ink ? INKC : (p.col || '#fff');
    ctx.globalAlpha = clamp(p.k === 'dust' ? a * .7 : a * 1.4, 0, 1);
    if (p.k === 'star') {
      const g = eOut(Math.min(1, k * 2.2));
      ctx.fillStyle = col;
      for (const s of p.spikes) {
        const l = s.l * (.35 + g * .9), ca = Math.cos(s.a), sa = Math.sin(s.a), w = s.w * (1 - k * .7);
        ctx.beginPath(); ctx.moveTo(p.x - sa * w, p.y + ca * w); ctx.lineTo(p.x + ca * l, p.y + sa * l); ctx.lineTo(p.x + sa * w, p.y - ca * w); ctx.closePath(); ctx.fill();
      }
      if (k < .35) { ctx.fillStyle = ink ? INKC : '#fff'; ctx.beginPath(); ctx.arc(p.x, p.y, (p.big ? 30 : 18) * (1 - k), 0, 7); ctx.fill(); }
    } else if (p.k === 'ring') {
      ctx.strokeStyle = col; ctx.lineWidth = 6 * (1 - k) + 1;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r * eOut(k), 0, 7); ctx.stroke();
    } else if (p.k === 'bit') {
      ctx.fillStyle = col; ctx.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s);
    } else if (p.k === 'line') {
      ctx.fillStyle = col; const h = 5 * (1 - k); ctx.fillRect(p.x - p.len / 2, p.y - h / 2, p.len, h);
    } else if (p.k === 'dust') {
      ctx.fillStyle = ink ? INKC : p.col; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (.6 + k * .8), 0, 7); ctx.fill();
    } else if (p.k === 'flash') {
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (.5 + k), 0, 7); ctx.fill();
    } else if (p.k === 'coin') {
      const sx = Math.max(.12, Math.abs(Math.cos(p.t * .3)));
      if (COINIMG.complete && COINIMG.naturalWidth && !ink) { ctx.save(); ctx.translate(p.x, p.y); ctx.scale(sx, 1); ctx.drawImage(COINIMG, -11, -11, 22, 22); ctx.restore(); }
      else { ctx.fillStyle = ink ? INKC : '#ffd84a'; ctx.strokeStyle = ink ? INKC : '#8a5a08'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(p.x, p.y, 7 * sx + 1, 7, 0, 0, 7); ctx.fill(); ctx.stroke(); }
    } else if (p.k === 'text') {
      ctx.globalAlpha = clamp(a * 2, 0, 1); txtW(p.txt, p.x, p.y, 34, col);
    } else if (p.k === 'blood') {
      ctx.globalAlpha = 1; ctx.fillStyle = ink ? INKC : '#9a0a14'; ctx.beginPath(); ctx.arc(p.x, p.y, p.s * .5, 0, 7); ctx.fill();
    } else if (p.k === 'gib') {
      ctx.globalAlpha = clamp((p.life - p.t) / 60, 0, 1); ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a);
      ctx.fillStyle = col; ctx.strokeStyle = OL; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-p.s, -p.s * .5); ctx.lineTo(p.s * .6, -p.s * .7); ctx.lineTo(p.s, p.s * .4); ctx.lineTo(-p.s * .4, p.s * .6); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    } else if (p.k === 'flame') {
      const s = p.s * (1 - k * .6); ctx.globalAlpha = clamp(a * 1.3, 0, 1); ctx.fillStyle = col;
      ctx.beginPath(); ctx.moveTo(p.x, p.y - s * 1.6); ctx.quadraticCurveTo(p.x + s, p.y, p.x, p.y + s * .6); ctx.quadraticCurveTo(p.x - s, p.y, p.x, p.y - s * 1.6); ctx.fill();
      if (!ink) { ctx.fillStyle = '#fff6c0'; ctx.beginPath(); ctx.arc(p.x, p.y, s * .3, 0, 7); ctx.fill(); }
    } else if (p.k === 'bolt') {
      ctx.globalAlpha = a;
      for (const [w, c2] of [[14, col], [5, ink ? INKC : '#fff']]) { ctx.strokeStyle = c2; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(p.segs[0][0], p.segs[0][1]); for (const s of p.segs) ctx.lineTo(s[0], s[1]); ctx.stroke(); }
    } else if (p.k === 'spike') {
      const e = k < .25 ? eOut(k / .25) : 1 - eIn((k - .25) / .75), h = p.s * e;
      ctx.globalAlpha = 1; ctx.fillStyle = col; ctx.strokeStyle = OL; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(p.x - p.w / 2, 2); ctx.lineTo(p.x, -h); ctx.lineTo(p.x + p.w / 2, 2); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (p.k === 'pillar') {
      ctx.globalAlpha = a * .8; ctx.fillStyle = col; const w = p.w * (1 - k * .7); ctx.fillRect(p.x - w / 2, -1400, w, 1400);
      ctx.fillStyle = ink ? INKC : '#fff'; ctx.fillRect(p.x - w / 6, -1400, w / 3, 1400);
    } else if (p.k === 'slash') {
      ctx.globalAlpha = a; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); const w = 12 * (1 - k);
      ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, 0, 150, w, 0, 0, 7); ctx.fill();
      ctx.fillStyle = ink ? INKC : '#fff'; ctx.beginPath(); ctx.ellipse(0, 0, 120, w * .35, 0, 0, 7); ctx.fill(); ctx.restore();
    }
  }
  ctx.globalAlpha = 1;
}
function txtW(s, x, y, size, col) {
  ctx.save(); ctx.font = `900 ${size}px "Arial Black", Impact, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round'; ctx.strokeStyle = '#111'; ctx.lineWidth = size * .18; ctx.strokeText(s, x, y); ctx.fillStyle = col; ctx.fillText(s, x, y); ctx.restore();
}

// ---------------------------------------------------------------- fighter
const SER = ['x', 'y', 'vx', 'vy', 'facing', 'hp', 'meter', 'state', 't', 'move', 'walkPh', 'walkBack', 'stun', 'crouchBlk', 'inv', 'combo', 'clk', 'onGround', 'ch', 'wp', 'cd', 'buff', 'hitN', 'aux', 'dot', 'dotK', 'frz', 'up', 'sk', 'lv'];
class Fighter {
  constructor(idx, ch, wp, up, sk, lv) { this.idx = idx; this.ch = ch || 0; this.wp = wp == null ? -1 : wp; this.up = up || 0; this.sk = sk || 0; this.lv = clamp(lv | 0, 0, 5); this.meter = 0; this.reset(); }
  get C() {   // card stars: +8% health and +5% power per star
    if (this.boss) return this.boss;
    const b = CHARS[this.ch]; if (!this.lv) return b;
    const key = this.ch * 10 + this.lv; if (this._lc && this._lc.k === key) return this._lc.c;
    const c = Object.assign(Object.create(b), { hp: Math.round(b.hp * (1 + .08 * this.lv)), pow: b.pow * (1 + .05 * this.lv) }); this._lc = { k: key, c }; return c;
  }
  get maxHp() { return this.boss ? this.boss.hp : this.C.hp; }
  reset() {
    this.x = this.idx === 0 ? -230 : 230; this.y = 0; this.vx = 0; this.vy = 0;
    this.facing = this.idx === 0 ? 1 : -1; this.hp = this.maxHp; this.hpShow = this.hp; this.hpDelay = 0;
    this.state = 'idle'; this.t = 0; this.move = null; this.hitDone = false; this.hitN = 0; this.walkPh = 0; this.walkBack = false;
    this.stun = 0; this.crouchBlk = false; this.inv = 0; this.combo = 0; this.clk = 0; this.onGround = true; this.cd = 0; this.buff = 0;
    this.bP = 0; this.bK = 0; this.bS = 0; this.prevF = false; this.prevB = false; this.prevU = false; this.exploded = false;
    this.tapF = -99; this.tapB = -99; this.holdBack = false; this.holdDown = false; this.bounced = false;
    this.trail = []; this.ghosts = []; this.aux = 0; this.dot = 0; this.dotK = 0; this.frz = 0;
  }
  set(st) { this.state = st; this.t = 0; }
  canAct() { return ['idle', 'walk', 'crouch', 'block', 'cblock', 'land'].includes(this.state) && (this.state !== 'land' || this.t > 3); }
  isCrouching() { return this.state === 'crouch' || this.state === 'cblock' || (this.state === 'attack' && MOVES[this.move].crouch) || (this.state === 'blockstun' && this.crouchBlk); }
  start(id) {
    const m = MOVES[id];
    if (m.proj && this.cd > 0) return false;
    this.set('attack'); this.move = id; this.hitDone = false; this.hitN = 0; this.exploded = false; this.trail = []; this.aux = 0;
    if (m.step && this.onGround) this.vx = this.facing * m.step;
    if (m.special) { this.meter = 0; emit({ e: 'snd', s: m.snd || 'special' }); emit({ e: 'flash', n: 4 }); }
    this.sndAt = Math.max(1, frameData(this).su - 3);
    return true;
  }
  weaponMove(kind) { return wcls(this).set[kind]; }
  update(inp, opp, frame) {
    this.clk++; this.t++;
    if (this.inv > 0) this.inv--;
    if (this.cd > 0) this.cd--;
    if (this.buff > 0) this.buff--;
    if (this.dot > 0) { this.dot--; if (this.dot % 20 === 0 && this.hp > 1 && G.phase === 'fight') { this.hp = Math.max(1, this.hp - (this.dotK ? 1.5 : 1)); this.hpDelay = 20; emit({ e: 'small', x: this.x, y: this.y - 120, c: this.dotK ? '#8aff4a' : '#ff8a2a' }); } }
    const toOpp = Math.sign(opp.x - this.x) || this.facing;
    const fwd = toOpp > 0 ? inp.r : inp.l, back = toOpp > 0 ? inp.l : inp.r;
    this.holdBack = (back && !fwd) || !!inp.b; this.holdDown = inp.d;
    if (inp.pP) this.bP = 9; if (inp.pK) this.bK = 9; if (inp.pS) this.bS = 9;
    const fEdge = fwd && !this.prevF, bEdge = back && !this.prevB, uEdge = inp.u && !this.prevU;
    let dash = 0;
    if (fEdge) { if (frame - this.tapF < 13) dash = 1; this.tapF = frame; }
    if (bEdge) { if (frame - this.tapB < 13) dash = -1; this.tapB = frame; }
    this.prevF = fwd; this.prevB = back; this.prevU = inp.u;
    const spd = this.C.spd * (this.wp === 45 ? .92 : 1) * (this.buff > 0 && this.C.pw && this.C.pw.type === 'berserk' ? 1.15 : 1);

    if (this.canAct()) {
      this.facing = toOpp;
      const dist = Math.abs(opp.x - this.x);
      const threat = (opp.state === 'attack' && dist < 380) || G.proj.some(p => p.o !== this.idx && Math.abs(p.x - this.x) < 420);
      if (this.bS && this.meter >= 100) { this.bS = 0; this.start(spOf(this.C)); }
      else if (this.bP) { if (this.start(this.weaponMove(inp.d ? 'd' : fwd ? 'f' : 'w'))) this.bP = 0; }
      else if (this.bK) { this.bK = 0; this.start(inp.d ? 'sweep' : back ? 'hkick' : fwd && Math.abs(opp.x - this.x) < 125 && opp.onGround ? 'grab' : 'fkick'); }
      else if (inp.b) { const st = inp.d ? 'cblock' : 'block'; if (this.state !== st) this.set(st); this.vx = 0; }
      else if (uEdge || (inp.u && this.state !== 'land')) {
        this.set('jump'); this.vy = -17.5; this.onGround = false;
        this.vx = (fwd ? 1 : back ? -1 : 0) * toOpp * 6.2 * spd; emit({ e: 'snd', s: 'jump' }); emit({ e: 'dust', x: this.x, n: 4, s: .7 });
      } else if (dash === 1) { this.set('dash'); this.vx = toOpp * 15 * spd; emit({ e: 'snd', s: 'dash' }); emit({ e: 'dust', x: this.x, d: -toOpp, n: 6 }); }
      else if (dash === -1) { this.set('backstep'); this.vx = -toOpp * 13; this.vy = -6; this.onGround = false; this.inv = 10; emit({ e: 'snd', s: 'dash' }); }
      else if (inp.d) { const st = back ? 'cblock' : 'crouch'; if (this.state !== st) this.set(st); this.vx = 0; }
      else if (back && threat) { if (this.state !== 'block') this.set('block'); this.vx = 0; }
      else if (fwd || back) {
        if (this.state !== 'walk') this.set('walk');
        this.walkBack = !!back;
        this.vx = (fwd ? 4.6 : -3.4) * toOpp * spd;
        this.walkPh += (fwd ? .19 : -.16) * spd;
      } else if (this.state !== 'idle' && this.state !== 'land') this.set('idle');
      else if (this.state === 'land' && this.t > 7) this.set('idle');
    }
    if (this.bP > 0) this.bP--; if (this.bK > 0) this.bK--; if (this.bS > 0) this.bS--;

    switch (this.state) {
      case 'attack': {
        const m = MOVES[this.move], fd = frameData(this), end = fd.su + fd.ac + fd.rc;
        if (this.t === this.sndAt && m.snd && !m.special) emit({ e: 'snd', s: m.snd });
        if (m.dash && this.t < fd.su + fd.ac) {
          if (m.hold && this.t >= fd.su) this.vx = this.facing * m.dash;
          else if (this.t > fd.su * .6) this.vx = this.facing * m.dash * (1 - (this.t - fd.su * .6) / (fd.su * .4 + fd.ac));
          if (m.special && this.t === fd.su) emit({ e: 'dust', x: this.x, d: -this.facing, n: 8, s: 1.2 });
        }
        if (m.hits && this.t >= fd.su && this.t < fd.su + fd.ac && (this.t - fd.su) % m.every === 0) {
          this.hitDone = false; this.hitN = (this.t - fd.su) / m.every;
        }
        if (m.proj) this.fireProj(m, fd, opp);
        specialHook(this, opp, m, fd);
        if (this.state !== 'attack') break;
        if (this.t >= fd.su + fd.ac && this.t < end - 2) {
          const cont = m.next && ((m.chain === 'p' && this.bP) || (m.chain === 'k' && this.bK));
          if (cont) { this.bP = this.bK = 0; this.start(m.next); break; }
          if (this.hitDone && this.bS && this.meter >= 100 && !m.special) { this.bS = 0; this.start(spOf(this.C)); break; }
        }
        if (m.air) { if (this.onGround) { this.set('land'); emit({ e: 'snd', s: 'land' }); } }
        else if (this.t >= end) this.set(this.onGround ? 'idle' : 'jump');
        break;
      }
      case 'hit': case 'blockstun': case 'frozen': if (this.t >= this.stun) this.set('idle'); break;
      case 'dash': if (this.t >= 16) this.set('idle'); break;
      case 'down': if (this.hp > 0 && this.t >= 46) { if (back) { this.set('roll'); this.inv = 24; emit({ e: 'dust', x: this.x, n: 5 }); } else { this.set('getup'); this.inv = 34; } } break;
      case 'roll': this.vx = -this.facing * 8 * (1 - this.t / 24); if (this.t >= 24) this.set('idle'); break;
      case 'getup': if (this.t >= 26) this.set('idle'); break;
      case 'jump':
        if (this.bP) { if (this.start(this.weaponMove('a'))) this.bP = 0; }
        else if (this.bK) { this.bK = 0; this.start('akick'); }
        break;
    }

    // physics
    if (this.state === 'thrown') {
      this.vx = 0; this.vy = 0;
      if (!(opp.state === 'attack' && opp.move === 'toss')) { this.set('air'); this.vy = -4; this.onGround = false; this.bounced = false; }
    } else if (!this.onGround) {
      this.vy += GRAV; this.y += this.vy; this.x += this.vx;
      if (this.y >= 0) {
        this.y = 0;
        if (this.state === 'air') {
          if (this.vy > 8 && !this.bounced) {
            this.bounced = true; this.vy = -this.vy * .32; this.vx *= .6;
            emit({ e: 'dust', x: this.x, n: 9, s: 1.3 }); emit({ e: 'snd', s: 'down' }); emit({ e: 'shake', a: 9 });
          } else { this.onGround = true; this.vy = 0; this.set('down'); this.vx *= .5; this.bounced = false; emit({ e: 'dust', x: this.x, n: 5 }); }
        } else {
          this.onGround = true; this.vy = 0;
          if (this.state === 'jump' || this.state === 'backstep') { this.set('land'); emit({ e: 'snd', s: 'land' }); emit({ e: 'dust', x: this.x, n: 4, s: .8 }); }
          if (this.state === 'attack' && MOVES[this.move].jet) jetLand(this);
        }
      }
    } else {
      this.x += this.vx;
      const m = this.state === 'attack' ? MOVES[this.move] : null, fd = m ? frameData(this) : null;
      if (this.state !== 'walk' && !(m && m.dash && this.t < fd.su + fd.ac)) this.vx *= (this.state === 'down' ? .8 : .84);
      if (this.state === 'walk' && !fwd && !back) this.vx = 0;
    }
    if (!['walk', 'attack', 'hit', 'blockstun'].includes(this.state) && this.onGround && Math.abs(this.vx) < .05) this.vx = 0;
  }
  fireProj(m, fd, opp) {
    const w = WEAPONS[this.wp]; if (!w || !w.pr || !w.pr.k) return;
    const pr = w.pr, burst = !!pr.burst;
    const k = this.t - fd.su;
    if (!(burst ? [0, 4, 8] : [0]).includes(k)) return;
    if (k === 0) this.cd = pr.cd;
    const J = fkFor(this), tip = limbWorld(this, J, 'wt');
    const mult = this.C.pow * (this.buff > 0 ? 1.3 : 1) * w.dmg;
    const base = { o: this.idx, w: this.wp, x: tip[0], y: tip[1], dmg: pr.dmg * mult, life: pr.life || 90, a: 0, g: pr.grav || 0, r: 12, k: pr.k };
    const vy0 = m.air ? 3 : 0;
    const shotSnd = { bullet: 'gun', pellet: 'gun', laser: 'laser', plasma: 'plasma', arrow: 'bow', bolt: 'bow', fireball: 'magic' }[pr.k];
    if (shotSnd) emit({ e: 'snd', s: shotSnd });
    if (pr.k === 'pellet') {
      for (let i = 0; i < pr.pellets; i++) spawnProj(Object.assign({}, base, { vx: this.facing * pr.spd * rnd(.9, 1.05), vy: (i - 2) * 1.4 + vy0, r: 9 }));
      emit({ e: 'spark', x: tip[0], y: tip[1], d: this.facing, c: '#ffd27a' }); this.vx -= this.facing * 4;
    } else if (pr.k === 'bomb') {
      // aim the arc so it lands on the opponent: solve flight time from release height
      const vy = -11, g = .6, T = (-vy + Math.sqrt(vy * vy - 2 * g * tip[1])) / g;
      const vx = this.facing * clamp(Math.abs(opp.x - tip[0]) / T, 2, 14);
      spawnProj(Object.assign({}, base, { vx, vy, g, life: 240, r: 16, fuse: pr.fuse, radius: pr.radius, fire: pr.fire, plasma: pr.plasma }));
    } else {
      spawnProj(Object.assign({}, base, { vx: this.facing * pr.spd, vy: vy0, r: pr.k === 'plasma' || pr.k === 'fireball' ? 18 : 11 }));
      if (pr.k === 'bullet' || pr.k === 'laser' || pr.k === 'plasma') emit({ e: 'small', x: tip[0], y: tip[1], c: ELEM[w.el] });
    }
  }
  ser() { const o = {}; for (const k of SER) o[k] = this[k]; return o; }
  load(o) { for (const k of SER) this[k] = o[k]; }
}

// ---------------------------------------------------------------- fighter powers
function specialHook(f, opp, m, fd) {
  const t = f.t;
  switch (f.move) {
    case 'sp_chef':
      if (t === fd.su + 18) {
        f.hp = Math.min(f.maxHp, f.hp + 25); f.buff = 480;
        emit({ e: 'text', x: f.x, y: -300, txt: '+25 HP', c: '#7dff8a' }); emit({ e: 'snd', s: 'heal' });
      }
      break;
    case 'sp_soldier':
      if (t === fd.su) { f.aux = Math.sign(opp.x - f.x) || f.facing; f.exploded = false; emit({ e: 'snd', s: 'jet' }); emit({ e: 'dust', x: f.x, n: 10, s: 1.3, c: '#ffb04a' }); }
      if (t >= fd.su && t < fd.su + 16 && !f.exploded) {   // jet charge along the ground
        f.vx = f.aux * 22; if (t % 2 === 0) emit({ e: 'dust', x: f.x - f.aux * 40, n: 2, s: .8, c: '#ffb04a' });
        if (Math.abs(opp.x - f.x) < 130 || t === fd.su + 15) { f.exploded = true; f.vx = 0; explode(f, f.x + f.aux * 50, -70, 175, { dmg: 20 * f.C.pow * upB(f), kb: 12, launch: -13, stun: 28, bstun: 16, heavy: 1, special: 1 }, '#ff9a3d'); emit({ e: 'shake', a: 12 }); }
      }
      break;
    case 'sp_woodsman':
      if (t === fd.su) {
        emit({ e: 'snd', s: 'bow' });
        const tx = opp.x + opp.vx * 18;
        for (let i = 0; i < 9; i++)
          spawnProj({ k: 'rain', o: f.idx, w: -1, x: tx + rnd(-90, 90), y: -950 - i * 110, vx: 0, vy: 26, g: 0, life: 120, r: 14, dmg: 4 * f.C.pow * upB(f), over: 1 });
      }
      break;
    case 'sp_wizard':
      if (t === fd.su) {
        const J = fkFor(f), tip = limbWorld(f, J, 'wt');
        spawnProj({ k: 'orb', o: f.idx, w: -1, x: tip[0], y: tip[1], vx: f.facing * 10, vy: 0, g: 0, life: 150, r: 36, dmg: 12 * f.C.pow * upB(f), freeze: 105 });
        emit({ e: 'snd', s: 'freeze' });
      }
      break;
    case 'grab':
      if (t === fd.su && G.phase === 'fight' && opp.hp > 0 && opp.inv <= 0 && opp.onGround && Math.abs(opp.x - f.x) < 125 &&
        ['idle', 'walk', 'block', 'cblock', 'crouch', 'land', 'hit', 'blockstun', 'dash'].includes(opp.state)) {
        f.start('toss'); opp.set('thrown'); opp.onGround = false; opp.facing = -f.facing; opp.vx = 0; opp.dot = 0;
        emit({ e: 'snd', s: 'block' }); emit({ e: 'shake', a: 4 });
      }
      break;
    case 'toss': {
      if (opp.state !== 'thrown') break;
      const k = clamp(t / 30, 0, 1), a = Math.PI * eIO(k), R = 78 * S;
      opp.x = f.x + f.facing * Math.cos(a) * R; opp.y = Math.min(0, -Math.sin(a) * R * 1.5 - 20 * S * (1 - k));
      if (t === 12) emit({ e: 'snd', s: 'whoosh2' });
      if (t >= 30) {
        opp.x = clamp(f.x - f.facing * 95, -STAGE + 60, STAGE - 60); opp.y = 0; opp.onGround = true; opp.set('idle');
        emit({ e: 'dust', x: opp.x, n: 12, s: 1.4 }); emit({ e: 'shake', a: 16 }); emit({ e: 'snd', s: 'down' });
        applyHit(f, opp, { dmg: 13, kb: 2, stun: 24, heavy: 1, unbl: 1, proj: 1 }, [opp.x, -40], -f.facing, f.C.pow);
        if (opp.hp > 0 && G.phase === 'fight') { opp.set('down'); opp.vx = -f.facing * 3; }
      }
      break;
    }
    case 'sp_agent':
      if (t === 1) { emit({ e: 'smoke', x: f.x }); emit({ e: 'snd', s: 'smoke' }); f.inv = fd.su + 2; }
      if (t === fd.su - 3) {
        const side = Math.sign(f.x - opp.x) || 1;
        f.x = clamp(opp.x - side * 100, -STAGE + 70, STAGE - 70);
        f.facing = Math.sign(opp.x - f.x) || 1;
        emit({ e: 'smoke', x: f.x });
      }
      break;
    default: if (f.C.pw) powerHook(f, opp, m, fd);
  }
}
function jetLand(f) {
  if (f.exploded) return;
  f.exploded = true;
  const fd = frameData(f); f.t = fd.su + MOVES[f.move].ac; f.vx = 0;
  if (f.move === 'sp_skyfall') {
    const col = PEL[pwOf(f).el].c;
    emit({ e: 'quake', x: f.x, c: col }); emit({ e: 'snd', s: 'crush' });
    explode(f, f.x, -40, 215, pspec(f, { dmg: 18, kb: 11, launch: -12, stun: 28, bstun: 16 }, true), col, pMult(f));
    return;
  }
  explode(f, f.x + f.facing * 30, -30, 175, { dmg: 20 * f.C.pow * upB(f), kb: 12, launch: -13, stun: 28, bstun: 16, heavy: 1, special: 1 }, '#ff9a3d');
}

// ---------------------------------------------------------------- projectiles
function spawnProj(p) { G.proj.push(p); }
function explode(owner, x, y, R, spec, col, mult) {
  emit({ e: 'boom', x, y, r: R * .8, c: col }); emit({ e: 'snd', s: 'boom' });
  const d = G.f[1 - owner.idx], hb = hurtbox(d);
  if (hb && circRect(x, y, R, hb)) applyHit(owner, d, Object.assign({ proj: 1 }, spec), [clamp(x, hb.x0, hb.x1), clamp(y, hb.y0, hb.y1)], Math.sign(d.x - x) || owner.facing, mult || 1);
}
function updProj() {
  for (const p of G.proj) {
    p.life--;
    if (p.landed) { p.fuse--; if (p.fuse <= 0) { p.life = 0; bombGo(p); } continue; }
    if (p.k === 'zap') { updZap(p); continue; }
    p.vy += p.g; p.x += p.vx; p.y += p.vy;
    p.a = p.k === 'kunai' || p.k === 'bomb' || p.k === 'stone' || p.k === 'giant' ? (p.a || 0) + .4 * Math.sign(p.vx || 1) : Math.atan2(p.vy, p.vx);
    const owner = G.f[p.o], d = G.f[1 - p.o];
    if (PHANDLE[p.k]) { PHANDLE[p.k](p, owner, d); continue; }
    if (p.k === 'bomb' && p.y >= -8) {
      p.y = -8; p.vx = 0; p.vy = 0; p.landed = true;
      if (p.fire || p.fuse <= 0) { p.life = 0; bombGo(p); }
      continue;
    }
    if (p.k === 'rain' && p.y >= 0) { p.life = 0; emit({ e: 'dust', x: p.x, n: 2, s: .5 }); continue; }
    if (Math.abs(p.x) > STAGE + 200 || p.y > 40) { p.life = 0; continue; }
    const hb = hurtbox(d);
    if (hb && circRect(p.x, p.y, p.r, hb)) {
      p.life = 0;
      if (p.k === 'bomb') { bombGo(p); continue; }
      const spec = { dmg: p.dmg, kb: p.k === 'orb' ? 3 : p.k === 'plasma' || p.k === 'fireball' ? 7 : 4, stun: 18, bstun: 10, proj: 1, over: p.over, freeze: p.freeze, special: p.k === 'orb' };
      const el = p.w >= 0 ? ELEM[WEAPONS[p.w].el] : p.k === 'orb' ? '#9fe8ff' : '#fff';
      applyHit(owner, d, spec, [p.x, p.y], Math.sign(p.vx) || owner.facing, 1, el);
    }
  }
  G.proj = G.proj.filter(p => p.life > 0);
  for (const z of G.zones) {
    z.t--;
    const d = G.f[1 - z.o], hb = hurtbox(d);
    if (z.t % 12 === 0 && hb && d.onGround && Math.abs(d.x - z.x) < 95)
      applyHit(G.f[z.o], d, { dmg: 2, kb: 0, stun: 8, bstun: 4, tick: 1, unbl: 1, proj: 1 }, [d.x, -60], Math.sign(d.x - z.x) || 1, 1, '#ffae3d');
  }
  G.zones = G.zones.filter(z => z.t > 0);
}
function bombGo(p) {
  const owner = G.f[p.o];
  if (p.fire) {
    G.zones.push({ x: p.x, t: 150, o: p.o });
    emit({ e: 'snd', s: 'burn' });
    explode(owner, p.x, -40, p.radius, { dmg: p.dmg, kb: 3, stun: 14, bstun: 8 }, '#ff8a2a');
    return;
  }
  explode(owner, p.x, -40, p.radius, { dmg: p.dmg, kb: 9, launch: -10, stun: 24, bstun: 14, heavy: 1 }, p.plasma ? '#86ffd2' : '#ff9a3d');
}

// ---------------------------------------------------------------- game state
let G = null, NETQ = [];
function emit(ev) { fx(ev); if (G && G.mode === 'host') NETQ.push(ev); }
function newGame(mode, opts) {
  opts = opts || {};
  const p0 = opts.p0 || { ch: 0, wp: -1 }, p1 = opts.p1 || { ch: 1, wp: 0 };
  G = { mode, phase: 'intro', phaseT: 0, round: 1, wins: [0, 0], timer: 60 * 60, winner: -1, slowT: 0, hitstop: 0,
    frame: 0, f: [new Fighter(0, p0.ch, p0.wp, p0.up, p0.sk, p0.lv), new Fighter(1, p1.ch, p1.wp, p1.up, p1.sk, p1.lv)], cam: { x: 0, z: 1 }, opts, paused: false,
    proj: [], zones: [], rewarded: false, exec: null, pull: null, executed: -1,
    stage: opts.stage != null ? opts.stage : pickStage(), need: opts.need || 2, table: opts.table != null ? opts.table : null, mid: Math.random() * 1e9 | 0 };
  G.names = opts.names ? opts.names.slice() : ({ cpu: [PROF.name, opts.n1 || 'CPU'], local: [PROF.name, PROF.name2], host: [PROF.name, opts.n1 || 'RIVAL'], guest: [opts.n0 || 'RIVAL', PROF.name] })[mode] || ['', ''];
  G.me = mode === 'guest' ? (opts.me == null ? 1 : opts.me) : mode === 'host' ? (opts.hostIdx == null ? 0 : opts.hostIdx) : mode === 'local' || mode === 'demo' ? -1 : 0;
  const mine = [PROF.avatar, PROF.frame];
  G.avs = opts.avs ? opts.avs : mode === 'cpu' ? [mine, opts.av1 || null] : mode === 'host' ? [mine, opts.av1 || null] : mode === 'guest' ? [opts.av0 || null, mine] : [null, null];
  if (opts.boss != null) applyBoss(G.f[1], opts.boss);
  stageImg(G.stage);
  PARTS = []; POOLS = []; FLASH = 0; INKF = 0; IMPACT = 0;
  return G;
}
function nextRound() {
  G.round++; G.phase = 'intro'; G.phaseT = 0; G.timer = 60 * 60; G.winner = -1; G.proj = []; G.zones = []; G.pull = null; POOLS = [];
  for (const f of G.f) { const m = f.meter; f.reset(); f.meter = m; }
  G.cam.x = 0;
}
function hurtbox(f) {
  if (f.state === 'down' || f.state === 'getup' || f.state === 'thrown' || f.state === 'roll' || f.inv > 0 || f.hp <= 0) return null;
  const w = 36 * S;
  if (f.state === 'air') return { x0: f.x - w, x1: f.x + w, y0: f.y - 130 * S, y1: f.y };
  const top = f.isCrouching() ? -112 * S : -168 * S;
  return { x0: f.x - w, x1: f.x + w, y0: f.y + top, y1: f.y };
}
function limbWorld(f, J, limb) { const p = J[limb]; return [f.x + f.facing * p[0] * S, f.y + p[1] * S]; }
function circRect(cx, cy, r, b) {
  const nx = clamp(cx, b.x0, b.x1), ny = clamp(cy, b.y0, b.y1);
  return (cx - nx) * (cx - nx) + (cy - ny) * (cy - ny) <= r * r;
}
function dmgMult(a, m) {
  let x = a.C.pow * (a.buff > 0 ? 1.3 : 1) * (m.special ? upB(a) : 1);
  if (m.wep && a.wp >= 0) x *= WEAPONS[a.wp].dmg;
  else if (m.fist) {
    if (a.wp >= 0 && wcls(a).onFist) x *= WEAPONS[a.wp].dmg;
    if (a.C.fistBonus) x *= a.C.fistBonus;
  }
  return x;
}
function checkHit(a, d) {
  if (a.state !== 'attack' || a.hitDone) return;
  const m = MOVES[a.move];
  if (m.nohit || m.proj) return;
  const fd = frameData(a);
  if (a.t < fd.su || a.t >= fd.su + fd.ac) return;
  const hb = hurtbox(d); if (!hb) return;
  const J = fkFor(a);
  const limb = m.wl ? (armed(a) ? 'wt' : 'fh') : m.limb;
  const midL = limb === 'fh' ? 'fe' : limb === 'bh' ? 'be' : limb === 'wt' ? 'wm' : limb === 'wbt' ? 'wbm' : 'fk';
  const pt = limbWorld(a, J, limb), mid = limbWorld(a, J, midL);
  let hit = circRect(pt[0], pt[1], m.r * S * .8, hb) || circRect(mid[0], mid[1], m.r * S * .7, hb);
  if (!hit && (m.wep || m.wl)) { const h = limbWorld(a, J, limb === 'wbt' ? 'bh' : 'fh'); hit = circRect(h[0], h[1], 16 * S, hb); }
  if (!hit && m.area && Math.abs(d.x - a.x) < m.area && d.y > a.y - 320) hit = true;
  if (!hit) return;
  let spec = m, mult = dmgMult(a, m), col = m.wep && a.wp >= 0 ? ELEM[WEAPONS[a.wp].el] : '#fff';
  const last = !m.hits || a.hitN === m.hits - 1;
  if (a.C.pw && m.special) {
    spec = pspec(a, m, last); mult = pMult(a); col = PEL[pwOf(a).el].c;
    if (m.hits && last) { spec.launch = spec.launch || -11; spec.kb = Math.max(spec.kb || 0, 7); }
    if (m.hits && !last) spec.light = 1;
  } else if (m.hits && last) spec = Object.assign({}, m, a.move === 'sp_warrior' ? { dmg: 8, kb: 12, launch: -10, heavy: 1 } : { dmg: 10, kb: 6, launch: -12, heavy: 1 });
  applyHit(a, d, spec, pt, a.facing, mult, col);
}
function applyHit(a, d, m, pt, dir, mult, col) {
  if (d.state === 'attack' && !d.aux && d.hp > 0) {
    const dm0 = MOVES[d.move];
    if (dm0 && dm0.counter) { const fd0 = frameData(d); if (d.t >= fd0.su && d.t < fd0.su + dm0.ac) { if (!m.proj) a.hitDone = true; counterStrike(d, a); return; } }
  }
  if (!m.proj) a.hitDone = true;
  const ex = clamp(pt[0], d.x - 40 * S, d.x + 40 * S), ey = pt[1];
  const shield = d.wp >= 0 && WEAPONS[d.wp].cls === 'shield' ? WEAPONS[d.wp].pr.guard : 1;
  const canBlock = ['idle', 'walk', 'block', 'cblock', 'crouch', 'blockstun', 'land'].includes(d.state) && d.onGround && !m.unbl;
  let blocked = canBlock && d.holdBack;
  if (blocked && m.low && !d.holdDown) blocked = false;
  if (blocked && m.over && d.holdDown) blocked = false;
  if (blocked) {
    d.crouchBlk = d.holdDown; d.set('blockstun'); d.stun = Math.round((m.bstun || 10) * (shield < 1 ? .8 : 1)); d.vx = dir * (m.kb || 3) * .75 * shield; d.facing = -dir;
    if (m.special && shield === 1) d.hp = Math.max(1, d.hp - (m.chip != null ? m.chip : 6));
    if (!m.proj) a.vx -= dir * 2.5;
    d.meter = Math.min(100, d.meter + 5); a.meter = Math.min(100, a.meter + 2);
    emit({ e: 'block', x: ex, y: ey, d: dir }); emit({ e: 'snd', s: shield < 1 || (m.wep && a.wp >= 0) ? 'clang' : 'block' }); emit({ e: 'shake', a: 3 });
    G.hitstop = 4; return;
  }
  const comboScale = a.combo >= 3 ? .8 : 1;
  let dmg = Math.max(1, Math.round(m.dmg * mult * comboScale * shield));
  const dm = d.state === 'attack' ? MOVES[d.move] : null;
  const armored = dm && dm.armor && d.hp - dmg > 0;
  if (armored) dmg = Math.max(1, Math.round(dmg * .5));
  d.hp = Math.max(0, d.hp - dmg); d.hpDelay = 30;
  if (m.drain) { const h = Math.round(dmg * m.drain); a.hp = Math.min(a.maxHp, a.hp + h); emit({ e: 'text', x: a.x, y: -300, txt: '+' + h + ' HP', c: '#ff5a6a' }); }
  if (m.pel && d.hp > 0) elemFx(a, d, m, dmg);
  a.meter = Math.min(100, a.meter + dmg * 1.7 * upB(a)); d.meter = Math.min(100, d.meter + dmg * 1.1 * upB(d));
  if (m.tick && d.hp > 0) { emit({ e: 'small', x: d.x, y: -120, c: '#ffae3d' }); if (d.canAct()) { d.set('hit'); d.stun = m.stun; } return; }
  a.combo = (['hit', 'air', 'frozen'].includes(d.state) ? a.combo : 0) + 1;
  d.combo = 0;
  const big = !!m.heavy;
  emit({ e: 'spark', x: ex, y: ey, d: dir, big: big || d.hp <= 0, c: col && col !== '#fff' ? col : undefined });
  const cutting = m.wep && a.wp >= 0 && ['blade', 'great', 'dual', 'dagger', 'pole'].includes(WEAPONS[a.wp].cls);
  emit({ e: 'snd', s: d.hp <= 0 ? 'ko' : big ? 'heavy' : cutting ? 'cut' : 'hit' });
  emit({ e: 'shake', a: d.hp <= 0 ? 22 : big ? 11 : 5 });
  if (m.shock) emit({ e: 'dust', x: ex, n: 7, s: 1.1 });
  G.hitstop = d.hp <= 0 ? 12 : m.light ? 2 : m.special ? 8 : big ? 6 : 4;
  if (m.steal) {
    a.hp = Math.min(a.maxHp, a.hp + 10); a.meter = Math.min(100, a.meter + d.meter); d.meter = 0;
    emit({ e: 'coins', x: ex, y: ey }); emit({ e: 'snd', s: 'coin' }); emit({ e: 'text', x: a.x, y: -300, txt: 'STOLEN!', c: '#ffd84a' });
  }
  if (armored) return;
  d.facing = -dir; d.move = null;
  if (d.hp <= 0) {
    G.winner = a.idx; G.proj = []; G.zones = []; G.pull = null; d.dot = 0;
    if (G.wins[a.idx] + 1 >= G.need) { // match point: the loser is left dazed, waiting to be executed
      d.set('dizzy'); d.vx = dir * 6; G.phase = 'finish'; G.phaseT = 0; G.slowT = 40;
      emit({ e: 'ink', n: 7 }); emit({ e: 'flash', n: 10 }); emit({ e: 'snd', s: 'drone' });
    } else {
      d.set('air'); d.vy = -14; d.vx = dir * 13; d.onGround = false; d.bounced = false;
      G.phase = 'ko'; G.phaseT = 0; G.slowT = 50;
      emit({ e: 'ink', n: 7 }); emit({ e: 'flash', n: 10 });
    }
  } else if (m.freeze) {
    d.set('frozen'); d.stun = m.freeze; d.frz = m.stone ? 1 : 0; d.vx = dir * 2; emit({ e: 'snd', s: m.stone ? 'crush' : 'freeze' }); emit({ e: 'flash', n: 5 });
  } else if (m.launch || !d.onGround) {
    d.set('air'); d.vy = m.launch || -8; d.vx = dir * (m.kb || 4) * .75; d.onGround = false; d.bounced = false;
    if (m.special) { emit({ e: 'ink', n: 6 }); emit({ e: 'flash', n: 8 }); }
  } else {
    d.set('hit'); d.stun = m.stun || 16; d.vx = dir * (m.kb || 3);
  }
}
function pushApart(a, b) {
  if (a.state === 'down' || b.state === 'down' || a.state === 'thrown' || b.state === 'thrown' || a.inv > 0 || b.inv > 0 || G.exec) return;
  if (Math.min(a.y, b.y) < -150) return;
  const min = 46 * S, dx = b.x - a.x;
  if (Math.abs(dx) < min) { const o = (min - Math.abs(dx)) / 2, s = Math.sign(dx) || (a.idx === 0 ? 1 : -1); a.x -= s * o; b.x += s * o; }
}
const NULLIN = { l: false, r: false, u: false, d: false, b: false, pP: false, pK: false, pS: false };
function step() {
  G.frame++;
  for (const f of G.f) { f.px = f.x; f.py = f.y; f.pst = f.state + (f.move || ''); }
  const i0 = SRC[0] ? SRC[0].poll(G, 0) : NULLIN, i1 = SRC[1] ? SRC[1].poll(G, 1) : NULLIN;
  if (G.slowT > 0) G.slowT--;
  if (G.hitstop > 0) {
    G.hitstop--;
    for (const [f, i] of [[G.f[0], i0], [G.f[1], i1]]) { if (i.pP) f.bP = 9; if (i.pK) f.bK = 9; if (i.pS) f.bS = 9; }
    netSend(); return;
  }
  G.phaseT++;
  const fight = G.phase === 'fight';
  const [a, b] = G.f;
  a.update(fight ? i0 : NULLIN, b, G.frame);
  b.update(fight ? i1 : NULLIN, a, G.frame);
  if (fight) { checkHit(a, b); if (G.phase === 'fight') checkHit(b, a); }
  if (G.phase === 'fight') updProj();
  if (G.pull) updPull();
  for (const f of G.f) { const o = G.f[1 - f.idx]; if (!['hit', 'air', 'frozen'].includes(o.state)) f.combo = 0; }
  pushApart(a, b);
  const half = VW / 2 / G.cam.z;
  if (!G.exec) for (const f of G.f) {
    const lo = Math.max(-STAGE + 60, G.cam.x - half + 55), hi = Math.min(STAGE - 60, G.cam.x + half - 55);
    if (f.x < lo) f.x = lo; if (f.x > hi) f.x = hi;
  }
  if (G.phase === 'intro') {
    if (G.phaseT === 30) { const im = stageImg(G.stage); if (im && im.complete && im.naturalWidth) stageBlurred(im); }
    if (G.phaseT === 1) emit({ e: 'snd', s: 'bell' });
    if (G.phaseT === 75) emit({ e: 'snd', s: 'fight' });
    if (G.phaseT >= 110) { G.phase = 'fight'; G.phaseT = 0; }
  } else if (G.phase === 'fight') {
    if (G.mode !== 'demo') G.timer--;
    if (G.timer <= 0) {
      G.phase = 'timeup'; G.phaseT = 0; G.proj = []; G.zones = [];
      const r0 = a.hp / a.maxHp, r1 = b.hp / b.maxHp;
      G.winner = Math.abs(r0 - r1) < .001 ? -1 : r0 > r1 ? 0 : 1;
      emit({ e: 'snd', s: 'bell' });
    }
  } else if (G.phase === 'ko' || G.phase === 'timeup') {
    const loser = G.winner >= 0 ? G.f[1 - G.winner] : null;
    const ready = G.phase === 'timeup' ? G.phaseT > 90 : (loser.state === 'down' && loser.t > 30 && G.slowT <= 0);
    if (ready) {
      if (G.winner >= 0) { G.wins[G.winner]++; const w = G.f[G.winner]; if (w.state !== 'down') { w.set('win'); w.vx = 0; } }
      G.phase = 'roundEnd'; G.phaseT = 0;
    }
  } else if (G.phase === 'finish') {
    const wI = G.winner === 0 ? i0 : i1, auto = SRC[G.winner] instanceof CPU && G.phaseT === 50;
    if (G.phaseT > 15 && (wI.pS || auto)) startExec();
    else if (G.phaseT > 330) { const v = G.f[1 - G.winner]; v.set('air'); v.vy = -6; v.vx = -v.facing * 4; v.onGround = false; v.bounced = false; G.phase = 'ko'; G.phaseT = 0; }
  } else if (G.phase === 'exec') execStep();
  else if (G.phase === 'roundEnd') {
    if (G.phaseT > 150) {
      if (G.wins[0] >= G.need || G.wins[1] >= G.need || (G.mode === 'demo' && G.round >= 3)) {
        if (G.mode === 'demo') { startDemo(); return; }
        G.phase = 'over'; G.phaseT = 0; G.winner = G.wins[0] >= G.need ? 0 : 1;
      } else nextRound();
    }
  }
  netSend();
}

// ---------------------------------------------------------------- CPU AI
class CPU {
  constructor(lv) {
    this.L = [{ react: 24, block: .18, aggr: .3, combo: .25, think: 26, shoot: .25 }, { react: 14, block: .45, aggr: .55, combo: .6, think: 16, shoot: .45 },
      { react: 7, block: .75, aggr: .75, combo: .9, think: 9, shoot: .7 }, { react: 4, block: .9, aggr: .85, combo: 1, think: 5, shoot: .85, boss: 1 }][lv];
    this.hold = { f: 0, b: 0, u: 0, d: 0 }; this.holdT = 0; this.cd = 0; this.blockT = 0;
  }
  poll(G, i) {
    const me = G.f[i], op = G.f[1 - i], L = this.L, o = { l: false, r: false, u: false, d: false, b: false, pP: false, pK: false, pS: false };
    if (G.phase !== 'fight') return o;
    const dir = Math.sign(op.x - me.x) || 1, dist = Math.abs(op.x - me.x), F = dir > 0 ? 'r' : 'l', B = dir > 0 ? 'l' : 'r';
    const ranged = wcls(me).ranged;
    if (op.state === 'attack' && op.t === Math.min(L.react, 10) && dist < 320 && Math.random() < L.block && me.canAct()) {
      const m = MOVES[op.move]; this.blockT = frameData(op).su + m.ac + 6; this.blockLow = !!m.low; this.blockOver = !!m.over;
    }
    const inc = G.proj.find(p => p.o !== i && Math.abs(p.x - me.x) < 260 && Math.sign(me.x - p.x) === Math.sign(p.vx || 0));
    if (inc && this.blockT <= 0 && Math.random() < L.block * .25 && me.canAct()) { this.blockT = 16; this.blockLow = false; this.blockOver = true; }
    if (me.meter >= 100 && me.C.pw && me.C.pw.type === 'counter' && op.state === 'attack' && dist < 330 && me.canAct() && op.t < 4) { o.pS = true; return o; }
    if (this.blockT > 0) { this.blockT--; o[B] = true; o.d = this.blockLow && !this.blockOver; return o; }
    if (me.state === 'attack' && MOVES[me.move].next) {
      const m = MOVES[me.move], fd = frameData(me);
      if (me.t === fd.su + m.ac + 1 && Math.random() < L.combo) { if (m.chain === 'p') o.pP = true; else o.pK = true; }
    }
    if (me.state === 'jump' && me.vy > -4 && dist < 230 && Math.random() < .2) { if (Math.random() < .6) o.pK = true; else o.pP = true; }
    if (this.cd > 0) this.cd--;
    if (this.holdT > 0) {
      this.holdT--;
      if (this.hold.f) o[F] = true; if (this.hold.b) o[B] = true; if (this.hold.d) o.d = true;
      if (this.hold.u) { o.u = true; this.hold.u = 0; }
      return o;
    }
    if (this.cd > 0 || !me.canAct()) return o;
    this.cd = L.think + (Math.random() * 10 | 0);
    this.hold = { f: 0, b: 0, u: 0, d: 0 };
    const r = Math.random();
    if (me.meter >= 100 && me.C.pw) {
      const rng = { cyclone: 210, skyfall: 330, phantom: 380, hurl: 800, dragon: 170, eruption: 700, barrage: 900, thunder: 900, vortex: 600, clone: 700, drain: 300, berserk: 260, hook: 420, meteor: 900, counter: 0, beam: 900, sprint: 520, web: 600, flight: 800, missiles: 950, pounce: 520, swagger: 700 }[me.C.pw.type];
      if (dist < rng && Math.random() < .7) { o.pS = true; return o; }
    } else if (me.meter >= 100) {
      const id = me.C.id, far = ['woodsman', 'wizard', 'soldier', 'agent'].includes(id);
      if ((far && dist < 900) || (id === 'chef' && me.hp < me.maxHp * .8) || (!far && id !== 'chef' && dist < 380)) { if (Math.random() < .7) { o.pS = true; return o; } }
    }
    if (op.state === 'down' || op.state === 'getup') { this.hold.b = dist < 200 ? 1 : 0; this.holdT = 14; return o; }
    if (ranged && me.cd === 0 && dist > 200 && Math.random() < L.shoot) { o.pP = true; return o; }
    if (ranged && dist < 200 && Math.random() < .4) { this.hold.b = 1; this.holdT = 18; return o; }
    if (dist > 220) {
      if (r < .12 * (1 + L.aggr)) { this.hold.u = 1; this.hold.f = 1; this.holdT = 8; }
      else { this.hold.f = 1; this.holdT = 12 + (Math.random() * 18 | 0); }
      return o;
    }
    if (Math.random() < L.aggr) {
      const pick = Math.random();
      if (pick < .4) o.pP = true;
      else if (pick < .6) o.pK = true;
      else if (pick < .72) { o.d = true; o.pK = true; }
      else if (pick < .8) { o.d = true; o.pP = true; }
      else if (pick < .86) { o[F] = true; o.pP = true; }
      else if (pick < .92) { if (dist < 115) { o[F] = true; o.pK = true; } else o.pP = true; }
      else { o[B] = true; o.pK = true; }
    } else if (r < .5) { this.hold.b = 1; this.holdT = 10 + (Math.random() * 16 | 0); }
    else if (r < .65) { this.hold.d = 1; this.hold.b = 1; this.holdT = 10; }
    else if (r < .75) { this.hold.u = 1; this.hold.f = 1; this.holdT = 6; }
    return o;
  }
}

// ---------------------------------------------------------------- input
const KEYSDOWN = {};
window.addEventListener('keydown', e => { KEYSDOWN[e.code] = true; audioInit(); if (e.code === 'Escape') togglePause(); });
window.addEventListener('keyup', e => { KEYSDOWN[e.code] = false; });
const KMAP = [
  { l: ['KeyA'], r: ['KeyD'], u: ['KeyW', 'Space'], d: ['KeyS'], p: ['KeyJ'], k: ['KeyK'], s: ['KeyL'], b: ['KeyH'] },
  { l: ['ArrowLeft'], r: ['ArrowRight'], u: ['ArrowUp'], d: ['ArrowDown'], p: ['Comma', 'Numpad1'], k: ['Period', 'Numpad2'], s: ['Slash', 'Numpad3'], b: ['KeyM', 'Numpad0'] }
];
const TOUCH = { pads: [] };
class Pad {
  constructor(layout, label) { this.layout = layout; this.label = label; this.stick = null; this.btn = { p: 0, k: 0, s: 0, b: 0 }; this.held = { p: null, k: null, s: null, b: null }; }
  geo() {
    const L = this.layout;
    if (L === 'full') return { zone: [0, VW * .46], home: [150, 575], sr: 78,
      b: { p: [VW - 120, 590, 66], k: [VW - 275, 628, 58], s: [VW - 150, 440, 48], b: [VW - 290, 478, 48] } };
    const mir = x => L === 'p2' ? VW - x : x;
    return { zone: L === 'p1' ? [0, VW * .22] : [VW * .78, VW], home: [mir(115), 595], sr: 64,
      b: { p: [mir(VW * .4), 618, 50], k: [mir(VW * .29), 645, 46], s: [mir(VW * .37), 510, 38], b: [mir(VW * .27), 526, 38] }, half: L === 'p1' ? [0, VW / 2] : [VW / 2, VW] };
  }
  down(id, x, y) {
    const g = this.geo();
    for (const k of ['p', 'k', 's', 'b']) { const [bx, by, br] = g.b[k]; if ((x - bx) ** 2 + (y - by) ** 2 < (br * 1.25) ** 2) { this.held[k] = id; this.btn[k]++; return true; } }
    if (!this.stick && ((x >= g.zone[0] && x <= g.zone[1]) || (g.half && x >= g.half[0] && x <= g.half[1]) || (this.layout === 'full' && x < VW * .5))) {
      this.stick = { id, ox: x, oy: y, x, y }; return true;
    }
    return false;
  }
  move(id, x, y) {
    if (this.stick && this.stick.id === id) {
      const g = this.geo(), s = this.stick; s.x = x; s.y = y;
      const dx = x - s.ox, dy = y - s.oy, d = Math.hypot(dx, dy), max = g.sr * 1.25;
      if (d > max) { s.ox = x - dx / d * max; s.oy = y - dy / d * max; }
      return true;
    }
    return false;
  }
  up(id) {
    if (this.stick && this.stick.id === id) this.stick = null;
    for (const k of ['p', 'k', 's', 'b']) if (this.held[k] === id) this.held[k] = null;
  }
  state() {
    const o = { l: false, r: false, u: false, d: false };
    if (this.stick) {
      const g = this.geo(), dx = (this.stick.x - this.stick.ox) / g.sr, dy = (this.stick.y - this.stick.oy) / g.sr;
      if (dx < -.38) o.l = true; if (dx > .38) o.r = true; if (dy < -.55) o.u = true; if (dy > .5) o.d = true;
    }
    return o;
  }
}
class LocalInput {
  constructor(pad, kmaps) { this.pad = pad; this.kmaps = kmaps; this.last = { p: 0, k: 0, s: 0 }; this.kprev = {}; this.kc = { p: 0, k: 0, s: 0 }; }
  raw() {
    const st = this.pad ? this.pad.state() : { l: false, r: false, u: false, d: false };
    const kd = n => this.kmaps.some(m => m[n].some(c => KEYSDOWN[c]));
    for (const n of ['l', 'r', 'u', 'd']) st[n] = st[n] || kd(n);
    const cnt = {};
    for (const n of ['p', 'k', 's']) {
      const k = kd(n); if (k && !this.kprev[n]) this.kc[n]++; this.kprev[n] = k;
      cnt[n] = (this.pad ? this.pad.btn[n] : 0) + this.kc[n];
    }
    return { l: st.l, r: st.r, u: st.u, d: st.d, b: (this.pad ? this.pad.held.b !== null : false) || kd('b'), cP: cnt.p, cK: cnt.k, cS: cnt.s };
  }
  poll() {
    const r = this.raw();
    const o = { l: r.l, r: r.r, u: r.u, d: r.d, b: r.b, pP: r.cP > this.last.p, pK: r.cK > this.last.k, pS: r.cS > this.last.s };
    this.last = { p: r.cP, k: r.cK, s: r.cS }; return o;
  }
}
class RemoteInput {
  constructor() { this.s = { l: false, r: false, u: false, d: false, cP: 0, cK: 0, cS: 0 }; this.last = null; }
  poll() {
    const r = this.s; if (!this.last) this.last = { p: r.cP, k: r.cK, s: r.cS };
    const o = { l: r.l, r: r.r, u: r.u, d: r.d, b: !!r.b, pP: r.cP > this.last.p, pK: r.cK > this.last.k, pS: r.cS > this.last.s };
    this.last = { p: r.cP, k: r.cK, s: r.cS }; return o;
  }
}
let SRC = [null, null], GUEST_IN = null;
const toLogical = e => [e.clientX / SC, e.clientY / SC];
cv.addEventListener('pointerdown', e => {
  audioInit();
  const [x, y] = toLogical(e);
  if (G && !['demo', 'guest', 'host'].includes(G.mode) && !G.paused && G.phase !== 'over' && Math.abs(x - VW / 2) < 34 && y > 78 && y < 128) { togglePause(); return; }
  for (const p of TOUCH.pads) if (p.down(e.pointerId, x, y)) break;
  e.preventDefault();
}, { passive: false });
cv.addEventListener('pointermove', e => { const [x, y] = toLogical(e); for (const p of TOUCH.pads) if (p.move(e.pointerId, x, y)) break; e.preventDefault(); }, { passive: false });
const pup = e => { for (const p of TOUCH.pads) p.up(e.pointerId); };
cv.addEventListener('pointerup', pup); cv.addEventListener('pointercancel', pup); cv.addEventListener('pointerleave', pup);
document.addEventListener('contextmenu', e => e.preventDefault());

// ---------------------------------------------------------------- networking: party rooms (PeerJS, host authoritative)
// The host's phone is the room: it runs every fight and streams it to everyone. Up to 4 friends join. Two fight, the rest
// watch. Winner stays on, the next in line challenges; when everyone has had a go, the last winner lifts the cup.
const NET = { peer: null, conn: null, role: null, oppConn: null };
const ROOM = { code: '', members: [], table: 0, rounds: 3, tour: null, fight: null, cup: null, me: '', phase: 'lobby', vs: null, ready: false };
const ROOM_MAX = 5, PREFIX = 'idikkalam-v4-';
const $ = id => document.getElementById(id);
let KEYN = 0;
function netMsg(t) { $('netMsg').textContent = t; }
function netCleanup() {
  const c = NET.conn, p = NET.peer, mem = ROOM.members.slice();
  NET.peer = null; NET.conn = null; NET.role = null; NET.lastRx = 0; NET.oppConn = null;
  Object.assign(ROOM, { code: '', members: [], tour: null, fight: null, cup: null, me: '', phase: 'lobby', vs: null, ready: false });
  try { if (c) c.close(); } catch (e) {}
  for (const m of mem) try { if (m.conn) m.conn.close(); } catch (e) {}
  try { if (p) p.destroy(); } catch (e) {}
}
function randCode() { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 5; i++) s += A[Math.random() * A.length | 0]; return s; }
const myPick = () => pickOf(PROF.sel);
function meInfo() { return { name: PROF.name, av: PROF.avatar, fr: PROF.frame, uid: PROF.uid, wins: PROF.wins || 0, played: PROF.played || 0, coins: PROF.coins, pick: myPick() }; }
function memSan(d) {
  const p = d.pick || {}, ch = clamp(p.ch | 0, 0, CHARS.length - 1);
  return { name: cleanName(d.name), av: AV.valid(d.av) ? d.av : 'c:' + CHARS[ch].id, fr: AV.validF(d.fr) ? d.fr : '', uid: /^[A-Z2-9]{8}$/.test(d.uid || '') ? d.uid : '', wins: clamp(d.wins | 0, 0, 1e7), played: clamp(d.played | 0, 0, 1e7),
    coins: clamp(d.coins | 0, 0, 1e10), pick: { ch, wp: clamp(p.wp | 0, -1, WEAPONS.length - 1), up: clamp(p.up | 0, 0, 3), sk: clamp(p.sk | 0, 0, SKINS.length - 1), lv: clamp(p.lv | 0, 0, starMax(CHARS[ch])) } };
}
const pubMem = m => ({ key: m.key, name: m.name, av: m.av, fr: m.fr, uid: m.uid, wins: m.wins, played: m.played, coins: m.coins, pick: m.pick, tw: m.tw | 0 });
const memOf = k => ROOM.members.find(m => m.key === k);
const isHost = () => NET.role === 'host';
// ---- host side
function hostRoom(after) {
  if (typeof Peer === 'undefined') { netMsg('Online library failed to load.'); return; }
  netCleanup(); NET.role = 'host';
  const code = randCode();
  netMsg('Creating your room...');
  const peer = new Peer(PREFIX + code, { debug: 0 }); NET.peer = peer;
  peer.on('open', () => {
    Object.assign(ROOM, { code, me: 'H', table: PROF.table, rounds: PROF.rounds, phase: 'lobby', ready: true });
    ROOM.members = [Object.assign({ key: 'H', conn: null, lastRx: Date.now() }, meInfo())];
    netMsg(''); openRoom(); if (after) after();
  });
  peer.on('connection', c => {
    c.on('data', d => hostData(c, d));
    c.on('close', () => hostDrop(c));
  });
  peer.on('error', e => {
    if (e.type === 'unavailable-id') { hostRoom(after); return; }
    if (e.type === 'peer-unavailable') return;   // an invite to an offline friend
    if (!ROOM.ready) { netCleanup(); show('online'); netMsg('Network error: ' + (e.type || e) + '. Check internet and try again.'); }
  });
  peer.on('disconnected', () => { try { peer.reconnect(); } catch (e) {} });
}
function hostData(c, d) {
  if (!d || NET.role !== 'host') return;
  let m = ROOM.members.find(x => x.conn === c);
  if (m) m.lastRx = Date.now();
  if (d.t === 'ping') return;
  if (d.t === 'freq' || d.t === 'facc' || d.t === 'fdec') { frMsg(d, c); return; }
  if (d.t === 'hello') {
    if (m) { Object.assign(m, memSan(d)); roomSync(); return; }
    if (ROOM.members.length >= ROOM_MAX) { try { c.send({ t: 'full' }); } catch (e) {} setTimeout(() => { try { c.close(); } catch (e) {} }, 500); return; }
    m = Object.assign({ key: 'P' + (++KEYN), conn: c, lastRx: Date.now(), tw: 0 }, memSan(d)); ROOM.members.push(m);
    if (ROOM.tour && !ROOM.tour.done) ROOM.tour.list.push(m.key);   // joins the queue of the running tournament
    toast(m.name + ' JOINED THE ROOM'); snd('bell'); roomSync(); return;
  }
  if (!m) return;
  if (d.t === 'me') { const k = memSan(Object.assign({}, m, d)); m.coins = k.coins; m.pick = k.pick; m.wins = k.wins; m.played = k.played; roomSync(); return; }
  if (d.t === 'in') { if (G && G.mode === 'host' && ROOM.fight) { const i = ROOM.fight.indexOf(m.key); if (i >= 0 && SRC[i] instanceof RemoteInput) SRC[i].s = d; } return; }
  if (d.t === 'bye') hostDrop(c);
}
function hostDrop(c) {
  if (NET.role !== 'host') return;
  const i = ROOM.members.findIndex(x => x.conn === c); if (i < 0) return;
  const m = ROOM.members[i]; ROOM.members.splice(i, 1); try { c.close(); } catch (e) {}
  toast(m.name + ' LEFT THE ROOM');
  if (ROOM.fight && ROOM.fight.includes(m.key)) {
    const other = ROOM.fight.find(k => k !== m.key);
    if (G && G.mode === 'host' && G.phase !== 'over' && G.phase !== 'exec') { G.winner = ROOM.fight.indexOf(other); G.phase = 'over'; G.phaseT = 0; }
    else if (ROOM.phase === 'vs') roomCancel(m.name + ' left before the fight.');
  }
  roomSync();
}
setInterval(() => {   // keep-alive: ping everyone, drop anyone silent for 12 s
  if (NET.role !== 'host') return;
  for (const m of ROOM.members.slice()) { if (!m.conn) continue; try { m.conn.send({ t: 'ping' }); } catch (e) {} if (Date.now() - m.lastRx > 12000) hostDrop(m.conn); }
}, 2000);
function roomPublic() { return { t: 'room', code: ROOM.code, table: ROOM.table, rounds: ROOM.rounds, tour: ROOM.tour, fight: ROOM.fight, cup: ROOM.cup, phase: ROOM.phase, members: ROOM.members.map(pubMem) }; }
function roomSync() {
  if (NET.role !== 'host') return;
  const H = memOf('H'); if (H) Object.assign(H, meInfo());
  const msg = roomPublic();
  for (const m of ROOM.members) if (m.conn && m.conn.open) try { m.conn.send(Object.assign({ you: m.key }, msg)); } catch (e) {}
  if (OVL === 'room') renderRoom();
}
function roomStart() {   // a new tournament: everyone in join order
  if (!isHost()) return;
  if (ROOM.members.length < 2) { toast('INVITE AT LEAST ONE FRIEND'); return; }
  ROOM.tour = { list: ROOM.members.map(m => m.key), i: 0, champ: null, done: false, n: 0 }; ROOM.cup = null;
  for (const m of ROOM.members) m.tw = 0;
  roomNext();
}
function roomNext() {
  if (!isHost() || !ROOM.tour) return;
  const T = ROOM.table, tr = ROOM.tour, ok = k => { const m = memOf(k); if (!m) return false; if (m.coins < stakeOf(T)) { toast(m.name + ' NEEDS ' + cfmt(stakeOf(T)) + ' COINS · WATCHING'); return false; } return true; };
  let a = tr.champ && memOf(tr.champ) ? tr.champ : null;
  while (!a && tr.i < tr.list.length) { const k = tr.list[tr.i++]; if (ok(k)) a = k; }
  let b = null;
  while (!b && tr.i < tr.list.length) { const k = tr.list[tr.i++]; if (k !== a && ok(k)) b = k; }
  if (!a || !b) { roomFinish(a); return; }
  ROOM.fight = [a, b]; ROOM.phase = 'vs'; tr.n++;
  const msg = { t: 'vs', T, keys: [a, b], fight: [pubMem(memOf(a)), pubMem(memOf(b))], need: (ROOM.rounds + 1) / 2, stage: pickStage(), n: tr.n, total: Math.max(1, tr.list.length - 1) };
  for (const m of ROOM.members) if (m.conn && m.conn.open) try { m.conn.send(msg); } catch (e) {}
  roomSync(); onVs(msg);
}
function roomFinish(k) {   // tournament over: the last winner lifts the cup
  const tr = ROOM.tour; if (!tr) return;
  tr.done = true; ROOM.fight = null; ROOM.phase = 'lobby';
  const m = k && memOf(k); ROOM.cup = m ? k : null;
  roomSync();
  if (m) { const msg = { t: 'cup', m: pubMem(m) }; for (const x of ROOM.members) if (x.conn && x.conn.open) try { x.conn.send(msg); } catch (e) {} showCup(msg.m); }
}
function roomMatchOver(w) {   // host: a fight ended
  const tr = ROOM.tour, k = ROOM.fight && ROOM.fight[w]; if (!tr || !k) return;
  tr.champ = k; const m = memOf(k); if (m) m.tw = (m.tw | 0) + 1;
  ROOM.fight = null; ROOM.phase = 'lobby';
  setTimeout(() => {
    if (NET.role !== 'host') return;
    if (tr.i >= tr.list.length) roomFinish(k); else roomSync();
    openRoom();
  }, 4600);
}
function roomCancel(why) {
  if (isHost()) { for (const m of ROOM.members) if (m.conn && m.conn.open) try { m.conn.send({ t: 'cancel', why }); } catch (e) {} ROOM.fight = null; ROOM.phase = 'lobby'; if (ROOM.tour && ROOM.tour.n) ROOM.tour.n--; }
  if (VSPAID != null) { PROF.coins += stakeOf(VSPAID); VSPAID = null; saveProf(); }
  for (const t of VS.tm) clearTimeout(t);
  openRoom(); if (why) toast(why.toUpperCase()); roomSync();
}
// ---- everyone: a match is about to start
function onVs(d) {
  const T = clamp(d.T | 0, 0, TABLES.length - 1), A = memSan(d.fight[0]), B = memSan(d.fight[1]);
  ROOM.vs = { T, keys: d.keys, A, B, need: d.need, stage: d.stage }; ROOM.fight = d.keys; ROOM.phase = 'vs';
  const role = d.keys.indexOf(ROOM.me);
  $('cardsPop').style.display = 'none'; $('cupPop').style.display = 'none';
  NET.oppCard = null; NET.oppConn = null;
  if (role >= 0) {
    payStake(T); VSPAID = T; NET.prepaid = true;
    const o = role === 0 ? d.fight[1] : d.fight[0]; NET.oppCard = cardSan({ uid: o.uid, name: o.name, av: o.av, fr: o.fr, ch: CHARS[(o.pick || {}).ch | 0].id, wins: o.wins, played: o.played });
    NET.oppConn = isHost() ? (memOf(d.keys[1 - role]) || {}).conn || null : d.keys[1 - role] === 'H' ? NET.conn : null;
  }
  const me = role === 1 ? B : A, op = role === 1 ? A : B, side = x => ({ name: x.name, ch: x.pick.ch, coins: x.coins, av: [x.av, x.fr] });
  if (G && G.mode !== 'demo') startDemo();
  openVS({ T, mode: isHost() ? 'host' : 'guest', me: side(me), opp: side(op), start: isHost() ? roomPlay : null });
  $('vsBack').style.visibility = isHost() ? 'visible' : 'hidden';
  const tag = `MATCH ${d.n} OF ${d.total}`;
  VS.tm.push(setTimeout(() => { $('vsMsg').textContent = role < 0 ? `${tag} · YOU ARE WATCHING` : isHost() ? tag : tag + ' · WAITING FOR THE HOST TO START...'; }, 2600));
}
function roomPlay() {   // host presses START FIGHTING
  const v = ROOM.vs; if (!v) return;
  VSPAID = null; ROOM.phase = 'match';
  const hostIdx = v.keys.indexOf('H');
  startMatch('host', { table: v.T, p0: v.A.pick, p1: v.B.pick, names: [v.A.name, v.B.name], avs: [[v.A.av, v.A.fr], [v.B.av, v.B.fr]], need: v.need, stage: v.stage, hostIdx });
}
// ---- guest side
function joinRoom(code) {
  code = (code || '').trim().toUpperCase();
  if (code.length !== 5) { netMsg('Enter the 5-letter room code.'); return; }
  if (typeof Peer === 'undefined') { netMsg('Online library failed to load.'); return; }
  netCleanup(); NET.role = 'guest'; netMsg('Connecting...');
  const peer = new Peer({ debug: 0 }); NET.peer = peer;
  peer.on('open', () => {
    const c = peer.connect(PREFIX + code, { serialization: 'json', reliable: false }); NET.conn = c;
    c.on('open', () => { c.send(Object.assign({ t: 'hello' }, meInfo())); netMsg('Joined! Opening the room...'); });
    c.on('data', guestData);
    c.on('close', () => netLost('The host closed the room.'));
  });
  peer.on('error', e => { netMsg(e.type === 'peer-unavailable' ? 'Room ' + code + ' not found. Check the code.' : 'Network error: ' + (e.type || e)); NET.conn = null; });
}
function guestData(d) {
  if (!d) return;
  NET.lastRx = performance.now();
  if (d.t === 'ping') return;
  if (d.t === 'freq' || d.t === 'facc' || d.t === 'fdec') { frMsg(d, NET.conn); return; }
  if (d.t === 'full') { netLost('That room is full (5 players).'); return; }
  if (d.t === 'closed') { netLost('The host closed the room.'); return; }
  if (d.t === 'room') {
    const first = !ROOM.ready;
    Object.assign(ROOM, { code: d.code, table: d.table | 0, rounds: d.rounds | 0, tour: d.tour, fight: d.fight, cup: d.cup, phase: d.phase, me: d.you, ready: true });
    ROOM.members = (d.members || []).map(m => Object.assign({ key: m.key, tw: m.tw | 0 }, memSan(m)));
    if (first || OVL === 'online') openRoom();
    else if (OVL === 'room') renderRoom();
    else if (OVL === 'result' && d.phase === 'lobby') setTimeout(() => { if (OVL === 'result' && NET.role === 'guest') openRoom(); }, 3000);
    return;
  }
  if (d.t === 'vs') { onVs(d); return; }
  if (d.t === 'cancel') { roomCancel(d.why); return; }
  if (d.t === 'cup') { setTimeout(() => showCup(memSan(d.m)), OVL === 'result' ? 2600 : 0); return; }
  if (d.t === 'st' && (!G || G.mode !== 'guest')) {
    const v = ROOM.vs; if (!v) return;
    VSPAID = null; const role = v.keys.indexOf(ROOM.me);
    startMatch('guest', { me: role, p0: v.A.pick, p1: v.B.pick, names: [v.A.name, v.B.name], avs: [[v.A.av, v.A.fr], [v.B.av, v.B.fr]] });
  }
  if (!G || d.t !== 'st' || G.mode !== 'guest') return;
  if (d.g.mid !== G.mid) { G.rewarded = false; G.staked = !!NET.prepaid; NET.prepaid = false; }
  for (const k of GKEYS) G[k] = d.g[k];
  if (G.table != null && !G.staked && G.me >= 0) { G.staked = true; payStake(G.table); }
  const old = G.f.map(f => [f.x, f.y, f.state + (f.move || '')]);
  G.f[0].load(d.f[0]); G.f[1].load(d.f[1]);
  G.f.forEach((f, i) => { f.px = old[i][0]; f.py = old[i][1]; f.pst = old[i][2]; });
  { const now = performance.now(); GST.int = GST.t ? lerp(GST.int, clamp(now - GST.t, 8, 70), .15) : 16.7; GST.t = now; }
  G.proj = d.p; G.zones = d.z;
  for (const ev of d.ev) fx(ev);
}
function netLost(msg) {
  if (!NET.role) return;
  NET.role = null;
  if (VSPAID != null) { PROF.coins += stakeOf(VSPAID); VSPAID = null; NET.prepaid = false; saveProf(); msg += ' Your entry fee was returned.'; }
  else if (G && (G.mode === 'host' || G.mode === 'guest') && G.table != null && G.phase !== 'over' && G.me >= 0 && (G.mode === 'host' || G.staked)) { PROF.coins += stakeOf(G.table); saveProf(); msg += ' Your entry fee was returned.'; }
  netCleanup(); toMenu(); show('online'); resetOnlineUI(); netMsg(msg);
}
function roomLeave() {
  if (isHost()) { for (const m of ROOM.members) if (m.conn && m.conn.open) try { m.conn.send({ t: 'closed' }); } catch (e) {} }
  else if (NET.conn && NET.conn.open) try { NET.conn.send({ t: 'bye' }); } catch (e) {}
  if (VSPAID != null) { PROF.coins += stakeOf(VSPAID); VSPAID = null; saveProf(); }
  setTimeout(() => { netCleanup(); }, 150); NET.role = null;
  startDemo(); show('online'); resetOnlineUI(); netMsg('You left the room.');
}
const GKEYS = ['phase', 'phaseT', 'round', 'wins', 'timer', 'winner', 'slowT', 'hitstop', 'exec', 'pull', 'names', 'stage', 'executed', 'need', 'table', 'mid'];
function netSend() {
  if (G.mode !== 'host' || NET.role !== 'host') { NETQ = []; return; }
  const g = {}; for (const k of GKEYS) g[k] = G[k];
  const p = G.proj.map(q => Object.assign({}, q, { x: Math.round(q.x), y: Math.round(q.y), a: +(q.a || 0).toFixed(2) }));
  const msg = { t: 'st', g, f: [G.f[0].ser(), G.f[1].ser()], p, z: G.zones, ev: NETQ }, fight = ROOM.fight || [];
  for (const m of ROOM.members) {
    if (!m.conn || !m.conn.open) continue;
    if (!fight.includes(m.key) && (G.frame & 1) && !NETQ.length) continue;   // watchers get every other frame
    try { m.conn.send(msg); } catch (e) {}
  }
  NETQ = [];
}
function guestSend() {
  if (!NET.conn || !NET.conn.open || !GUEST_IN) return;
  const r = GUEST_IN.raw(); r.t = 'in';
  try { NET.conn.send(r); } catch (e) {}
}
// ---- the room screen
function openRoom() {
  if (!ROOM.ready) return;
  if (G && G.mode !== 'demo') startDemo();
  $('cardsPop').style.display = 'none';
  show('room'); playMusic('menu'); renderRoom();
}
function renderRoom() {
  const host = isHost(), T = ROOM.table, tr = ROOM.tour, F = ROOM.fight || [];
  $('rmCode').textContent = ROOM.code;
  $('rmArena').innerHTML = `${TABLES[T][0].toUpperCase()} <small>ENTRY <span class="coin"></span>${cfmt(stakeOf(T))} · REWARD <span class="coin"></span>${cfmt(TABLES[T][1])} · BEST OF ${ROOM.rounds}</small>`;
  const nextKeys = [];
  if (tr && !tr.done) { if (tr.champ) nextKeys.push(tr.champ); for (let j = tr.i; j < tr.list.length && nextKeys.length < 2; j++) if (!nextKeys.includes(tr.list[j])) nextKeys.push(tr.list[j]); }
  const slots = [];
  for (let n = 0; n < ROOM_MAX; n++) {
    const m = ROOM.members[n];
    if (!m) { slots.push('<div class="rmslot empty"><div class="rmav"></div><b>WAITING...</b><small>Invite a friend</small></div>'); continue; }
    const C = CHARS[m.pick.ch], tags = [m.key === 'H' ? '<i class="rh">HOST</i>' : '', ROOM.cup === m.key ? '<i class="rc">&#127942; CHAMPION</i>' : '',
      F.includes(m.key) ? '<i class="rf">FIGHTING</i>' : tr && !tr.done && nextKeys.includes(m.key) ? '<i class="rn">NEXT</i>' : '', m.key === ROOM.me ? '<i class="ry">YOU</i>' : ''].join('');
    slots.push(`<div class="rmslot ${m.key === ROOM.me ? 'me' : ''} ${ROOM.cup === m.key ? 'champ' : ''}"><canvas class="rmav" width="128" height="128" data-av="${m.av}" data-fr="${m.fr}"></canvas>
      <b>${m.name}</b><div class="rmch"><img src="${headSrc(m.pick.ch)}" alt="">${C.name.toUpperCase()} <span>${'★'.repeat(m.pick.lv)}</span></div>
      <div class="rmcoin">${m.tw ? `${m.tw} WIN${m.tw > 1 ? 'S' : ''}` : '&nbsp;'}</div><div class="rmtags">${tags}</div></div>`);
  }
  $('rmSlots').innerHTML = slots.join('');
  const n = ROOM.members.length;
  $('rmInfo').textContent = tr && !tr.done ? `TOURNAMENT · MATCH ${tr.n} OF ${Math.max(1, tr.list.length - 1)} DONE · NEXT: ${nextKeys.map(k => (memOf(k) || {}).name || '?').join(' VS ')}`
    : ROOM.cup ? `TOURNAMENT OVER · CHAMPION: ${(memOf(ROOM.cup) || {}).name || '?'} · START A NEW ONE ANY TIME` : `${n} / ${ROOM_MAX} PLAYERS · two fight, everyone else watches · winner stays on`;
  $('rmHostBtns').style.display = host ? '' : 'none'; $('rmGuestMsg').style.display = host ? 'none' : '';
  $('rmGo').textContent = tr && !tr.done ? 'NEXT MATCH' : ROOM.cup ? 'NEW TOURNAMENT' : 'START';
  $('rmGo').disabled = n < 2;
  $('rmLeave').textContent = host ? 'CLOSE ROOM' : 'LEAVE ROOM';
  for (const b of document.querySelectorAll('[data-rmr]')) b.classList.toggle('on', +b.dataset.rmr === ROOM.rounds);
  updCoins();
}
function showCup(m) {
  const box = $('cupPop');
  box.innerHTML = `<div class="cupwrap"><div class="cuprays"></div>
    <svg class="cupsvg" viewBox="0 0 120 130"><defs><linearGradient id="cg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset=".45" stop-color="#f2c23a"/><stop offset="1" stop-color="#a8700c"/></linearGradient></defs>
      <path d="M30 10h60v22c0 22-12 38-30 40-18-2-30-18-30-40z" fill="url(#cg)" stroke="#5a3a04" stroke-width="3"/>
      <path d="M30 16H12c0 18 8 28 22 30M90 16h18c0 18-8 28-22 30" fill="none" stroke="url(#cg)" stroke-width="7" stroke-linecap="round"/>
      <rect x="52" y="72" width="16" height="22" fill="url(#cg)" stroke="#5a3a04" stroke-width="3"/><rect x="36" y="94" width="48" height="12" rx="3" fill="url(#cg)" stroke="#5a3a04" stroke-width="3"/>
      <rect x="28" y="106" width="64" height="14" rx="3" fill="#3a2a14" stroke="#5a3a04" stroke-width="3"/><path d="M44 22l6 12 13 2-9 9 2 13-12-6-12 6 2-13-9-9 13-2z" fill="#fff6c8" opacity=".85"/></svg>
    <canvas class="cupav" width="128" height="128" data-av="${m.av}" data-fr="${m.fr}"></canvas>
    <h2>${m.name}</h2><div class="cupt">TOURNAMENT CHAMPION</div><button class="btn red" data-act="cupok">BACK TO ROOM</button>
    ${Array.from({ length: 26 }, (_, i) => `<i class="conf" style="left:${(i * 37) % 100}%;animation-delay:${(i % 9) * .18}s;background:${['#ffd84a', '#ff5a5a', '#5ad8ff', '#7aff6a', '#ff9ad8'][i % 5]}"></i>`).join('')}</div>`;
  box.style.display = 'flex'; snd('bell'); snd('buy');
}
// ---------------------------------------------------------------- character rendering
function limb2(a, b, c, w1, w2, c1, c2, ol) {
  ctx.strokeStyle = ol;
  ctx.lineWidth = w1 + 7; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
  ctx.lineWidth = w2 + 7; ctx.beginPath(); ctx.moveTo(b[0], b[1]); ctx.lineTo(c[0], c[1]); ctx.stroke();
  ctx.strokeStyle = c1; ctx.lineWidth = w1; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
  ctx.strokeStyle = c2; ctx.lineWidth = w2; ctx.beginPath(); ctx.moveTo(b[0], b[1]); ctx.lineTo(c[0], c[1]); ctx.stroke();
}
function stripeLimb(a, b, w, col) {
  ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'butt'; ctx.setLineDash([5, 6]);
  ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); ctx.restore();
}
function drawShoe(knee, foot, col, ol, big) {
  const ang = Math.atan2(foot[1] - knee[1], foot[0] - knee[0]) - Math.PI / 2;
  ctx.save(); ctx.translate(foot[0], foot[1]); ctx.rotate(ang);
  ctx.fillStyle = col; ctx.strokeStyle = ol; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.roundRect(-7, big ? -9 : -6, 23, big ? 15 : 12, 5); ctx.fill(); ctx.stroke();
  ctx.restore();
}
function drawHand(elbow, hand, c, back, ol, size) {
  const ang = Math.atan2(hand[1] - elbow[1], hand[0] - elbow[0]), s = size || 19;
  ctx.save(); ctx.translate(hand[0], hand[1]); ctx.rotate(ang);
  ctx.fillStyle = back ? c.handD : c.hand; ctx.strokeStyle = ol; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.roundRect(-s * .42, -s / 2, s, s, s * .32); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = c.handD; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(s * .32, -s * .3); ctx.lineTo(s * .32, s * .3); ctx.stroke();
  ctx.restore();
}
function drawBrawlerHead(J, ko, hurt, ink) {
  const pal = ink ? { skin: INKC, skinD: INKC, beard: INKC, beardD: INKC, brow: INKC } : BRAWLER_HEAD, ol = ink ? INKC : OL;
  ctx.save(); ctx.translate(J.head[0], J.head[1]); ctx.rotate(J.headA);
  ctx.lineWidth = 3.5; ctx.strokeStyle = ol;
  ctx.fillStyle = pal.skin; ctx.beginPath(); ctx.arc(-13, 3, 7.5, 0, 7); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.roundRect(-25, -33, 54, 64, 21); ctx.fillStyle = pal.skin; ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = pal.skinD; ctx.fillRect(-25, -33, 9, 64);
  ctx.fillStyle = pal.beard; ctx.beginPath(); ctx.moveTo(-26, 2); ctx.lineTo(10, 6); ctx.lineTo(32, 0); ctx.lineTo(32, 34); ctx.lineTo(-26, 34); ctx.closePath(); ctx.fill();
  ctx.fillStyle = pal.beardD; for (let i = 0; i < 12; i++) ctx.fillRect(-18 + (i * 37 % 46), 9 + (i * 13 % 18), 2.2, 2.2);
  if (!ink) { ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(-4, -24, 12, 5, -.15, 0, 7); ctx.fill(); }
  ctx.restore();
  ctx.beginPath(); ctx.roundRect(-25, -33, 54, 64, 21); ctx.stroke();
  ctx.fillStyle = pal.skin; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(29, 2, 5, -1.6, 1.6); ctx.fill(); ctx.stroke();
  ctx.fillStyle = pal.brow; ctx.beginPath();
  if (hurt) { ctx.moveTo(4, -17); ctx.lineTo(30, -12); ctx.lineTo(30, -5); ctx.lineTo(4, -9); } else { ctx.moveTo(2, -17); ctx.lineTo(31, -11); ctx.lineTo(31, -2); ctx.lineTo(4, -8); }
  ctx.closePath(); ctx.fill();
  if (ko) { ctx.strokeStyle = pal.brow; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(16, -4); ctx.lineTo(24, 4); ctx.moveTo(24, -4); ctx.lineTo(16, 4); ctx.stroke(); }
  else if (hurt) { ctx.strokeStyle = pal.brow; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(15, 0); ctx.lineTo(25, -1); ctx.stroke(); }
  else { ctx.beginPath(); ctx.arc(21, 0, 3.2, 0, 7); ctx.fill(); }
  ctx.strokeStyle = ol; ctx.lineWidth = 2.5; ctx.beginPath();
  if (hurt || ko) { ctx.ellipse(18, 16, 4.5, 3.5, 0, 0, 7); ctx.fillStyle = ink ? INKC : '#3a1a1a'; ctx.fill(); } else { ctx.moveTo(12, 16); ctx.lineTo(25, 15); }
  ctx.stroke();
  ctx.restore();
}
function drawSpriteHead(J, C, hurt) {
  const im = (hurt && HURTS[C.id]) || HEADS[C.id];
  if (!im || !im.complete || !im.naturalWidth) return;
  const hd = C.head, s = hd.h / im.naturalHeight;
  ctx.save(); ctx.translate(J.head[0], J.head[1]); ctx.rotate(J.headA * .8);
  ctx.drawImage(im, -im.naturalWidth * s / 2 + hd.ox, -im.naturalHeight * s / 2 + hd.oy, im.naturalWidth * s, im.naturalHeight * s);
  if (hd.hat && HAT.complete && HAT.naturalWidth) {
    const hs = hd.hat.h / HAT.naturalHeight;
    ctx.drawImage(HAT, -HAT.naturalWidth * hs / 2 + hd.hat.ox, -HAT.naturalHeight * hs / 2 + hd.hat.oy, HAT.naturalWidth * hs, HAT.naturalHeight * hs);
  }
  ctx.restore();
}
function drawTorso(J, C, c, ol) {
  ctx.save(); ctx.translate(J.hip[0], J.hip[1]); ctx.rotate(J.lean);
  ctx.lineWidth = 3.5; ctx.strokeStyle = ol;
  const wide = C.body === 'chef' ? 5 : 0;
  const body = () => { ctx.beginPath(); ctx.roundRect(-21 - wide, -TORSO - 7, 44 + wide * 2, TORSO + 17, 15 + wide); };
  if (C.gen) { LOOKS.skirt(ctx, C.body, c); ctx.lineWidth = 3.5; ctx.strokeStyle = ol; }
  if (C.body === 'robe') {
    ctx.fillStyle = c.torsoD; ctx.beginPath(); ctx.moveTo(-22, -6); ctx.lineTo(25, -6); ctx.lineTo(36, 58); ctx.quadraticCurveTo(3, 66, -32, 58); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = c.torso; ctx.beginPath(); ctx.moveTo(-14, -6); ctx.lineTo(25, -6); ctx.lineTo(36, 58); ctx.quadraticCurveTo(14, 63, -10, 60); ctx.closePath(); ctx.fill();
  }
  body(); ctx.fillStyle = c.torso; ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = c.hi; ctx.fillRect(-21 - wide, -TORSO - 7, 7, TORSO + 17);
  switch (C.body) {
    case 'jacket':
      ctx.fillStyle = c.shirt; ctx.fillRect(9, -TORSO - 4, 11, TORSO + 14);
      ctx.strokeStyle = ol; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(8, -TORSO - 4); ctx.lineTo(13, -TORSO + 22); ctx.lineTo(8, 10); ctx.stroke();
      ctx.fillStyle = c.torsoD; ctx.fillRect(-21, 4, 44, 6); break;
    case 'armor':
      ctx.fillStyle = c.acc; ctx.strokeStyle = ol; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.roundRect(-10, -TORSO + 2, 30, 26, 9); ctx.fill(); ctx.stroke();
      ctx.fillStyle = c.accD; ctx.fillRect(-10, -TORSO + 18, 30, 6);
      ctx.fillStyle = '#5a3a22'; ctx.fillRect(-22, -4, 46, 7); ctx.fillStyle = '#c9a24a'; ctx.fillRect(8, -4, 7, 7); break;
    case 'chef':
      ctx.fillStyle = c.acc; ctx.strokeStyle = ol; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.roundRect(1, -TORSO + 8, 30, TORSO + 14, 6); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(4, -TORSO + 8); ctx.lineTo(-2, -TORSO - 6); ctx.stroke();
      ctx.fillStyle = c.torsoD; ctx.fillRect(-26, -TORSO - 7, 12, TORSO + 17); break;
    case 'soldier':
      ctx.fillStyle = c.hi; ctx.strokeStyle = ol; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.roundRect(-8, -TORSO, 30, 28, 10); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-8, -TORSO + 36); ctx.lineTo(22, -TORSO + 36); ctx.moveTo(-8, -TORSO + 44); ctx.lineTo(22, -TORSO + 44); ctx.stroke();
      ctx.fillStyle = c.acc; ctx.fillRect(-22, -3, 46, 9); ctx.fillStyle = '#555'; ctx.fillRect(10, -2, 8, 7); break;
    case 'hunter':
      ctx.strokeStyle = c.acc; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-18, -TORSO - 2); ctx.lineTo(22, -6); ctx.stroke();
      ctx.fillStyle = c.acc; ctx.fillRect(-22, -3, 46, 7); ctx.fillStyle = '#8a6a3e'; ctx.strokeStyle = ol; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(10, -2, 12, 13, 3); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = c.torsoD; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(12, -TORSO - 4); ctx.lineTo(12, -8); ctx.stroke(); break;
    case 'robe':
      ctx.strokeStyle = c.torsoD; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(10, -TORSO - 4); ctx.lineTo(14, 10); ctx.stroke();
      ctx.fillStyle = '#c9a24a'; ctx.fillRect(-22, -5, 46, 5); break;
    case 'bare':
      ctx.strokeStyle = c.torsoD; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(6, -TORSO + 14, 11, .2, 2.6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(8, -TORSO + 28); ctx.lineTo(8, -8); ctx.moveTo(2, -TORSO + 32); ctx.lineTo(14, -TORSO + 32); ctx.moveTo(2, -TORSO + 40); ctx.lineTo(14, -TORSO + 40); ctx.stroke();
      ctx.fillStyle = c.acc; ctx.fillRect(-22, -6, 46, 8); ctx.fillStyle = '#242428'; ctx.fillRect(-22, 2, 46, 10); break;
    case 'stripes':
      ctx.fillStyle = c.acc; for (let y = -TORSO - 7; y < 12; y += 12) ctx.fillRect(-25, y, 50, 6);
      ctx.fillStyle = '#3a2a1e'; ctx.fillRect(-22, 2, 46, 6); break;
    default: LOOKS.torso(ctx, C.body, c, TORSO);
  }
  ctx.restore();
  body(); ctx.strokeStyle = ol; ctx.lineWidth = 3.5; ctx.stroke();
  ctx.restore();
}
function drawWeaponAt(f, J, front, ink) {
  if (f.wp < 0) return;
  const w = WEAPONS[f.wp], c = CLS[w.cls], g = WG[f.wp];
  if (!g.img.complete || !g.img.naturalWidth) return;
  if (c.onFist || c.onArm) return;
  if (!front && !c.dual) return;
  if (c.hideCd && f.cd > 0) return;
  const hand = front ? J.fh : J.bh, tip = front ? J.wt : J.wbt;
  const a = Math.atan2(tip[1] - hand[1], tip[0] - hand[0]);
  ctx.save(); ctx.translate(hand[0], hand[1]);
  if (ink) ctx.filter = 'brightness(0)';
  if (c.center) { ctx.rotate(a + Math.PI / 2); const s = 34 / Math.max(g.w, g.h); ctx.drawImage(g.img, -g.w * s / 2, -g.h * s / 2 - 6, g.w * s, g.h * s); }
  else {
    ctx.rotate(a - g.ang); ctx.scale(g.k, g.k);
    if (!ink && ['laser', 'plasma', 'fire', 'ice'].includes(w.el)) { ctx.shadowColor = ELEM[w.el]; ctx.shadowBlur = 14; }
    ctx.drawImage(g.img, -g.gx, -g.gy);
  }
  ctx.restore();
}
function drawOnHand(f, J, ink) {
  const w = f.wp >= 0 ? WEAPONS[f.wp] : null, c = w ? CLS[w.cls] : null;
  const shieldFx = f.state === 'attack' && f.move === 'sp_warrior';
  if (!(c && (c.onFist || c.onArm)) && !shieldFx) return;
  const id = shieldFx && !(c && c.onArm) ? SHIELD_FX : f.wp, g = WG[id];
  if (!g.img.complete || !g.img.naturalWidth) return;
  ctx.save(); ctx.translate(J.fh[0], J.fh[1]);
  if (ink) ctx.filter = 'brightness(0)';
  if (CLS[WEAPONS[id].cls].onArm) { const s = 66 / Math.max(g.w, g.h); ctx.drawImage(g.img, -g.w * s / 2 + 6, -g.h * s / 2 - 4, g.w * s, g.h * s); }
  else { const ang = Math.atan2(J.fh[1] - J.fe[1], J.fh[0] - J.fe[0]); ctx.rotate(ang + Math.PI / 2); const s = 30 / Math.max(g.w, g.h); ctx.drawImage(g.img, -g.w * s / 2, -g.h * s / 2, g.w * s, g.h * s); }
  ctx.restore();
}
function drawDrumstick(J) {
  ctx.save(); ctx.translate(J.fh[0], J.fh[1]); ctx.rotate(-.6);
  ctx.fillStyle = '#f3eee0'; ctx.strokeStyle = OL; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(-4, 4, 8, 22, 3); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#9a4a22'; ctx.beginPath(); ctx.ellipse(0, -8, 15, 18, 0, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.beginPath(); ctx.ellipse(-5, -14, 5, 7, 0, 0, 7); ctx.fill();
  ctx.restore();
}
const INKPAL = new Proxy({}, { get: () => INKC });
function drawHeadOf(J, C, st, ink) {
  if (C.head) { if (ink) { ctx.save(); ctx.filter = 'brightness(0)'; drawSpriteHead(J, C, st.hurt); ctx.restore(); } else drawSpriteHead(J, C, st.hurt); }
  else if (C.look) { ctx.save(); if (ink) ctx.filter = 'brightness(0)'; ctx.translate(J.head[0], J.head[1]); ctx.rotate(J.headA * .8); ctx.scale(LOOKS.SCALE, LOOKS.SCALE); LOOKS.head(ctx, C, st); ctx.restore(); }
  else drawBrawlerHead(J, st.ko, st.hurt, ink);
}
// f: fighter-like {x,y,facing,hp,state,ch,wp,t,move,cd}; opts {ink, tint, alpha, glow}
function drawFighter(f, J, opts) {
  opts = opts || {};
  const C = CHARS[f.ch], ink = opts.ink;
  const PAL = palOf(C, f.sk), c = ink ? INKPAL : PAL, ol = ink ? INKC : OL;
  ctx.save(); ctx.translate(f.x, f.y); { const z = f.sz || 1; ctx.scale(f.facing * S * z * (opts.spinX != null ? opts.spinX : 1), S * z); }
  if (opts.clip) { ctx.beginPath(); opts.clip(ctx); ctx.clip(); }
  if (opts.xf) { const x = opts.xf; ctx.translate(x.px + (x.dx || 0), x.py + (x.dy || 0)); if (x.r) ctx.rotate(x.r); if (x.sx || x.sy) ctx.scale(x.sx || 1, x.sy || 1); ctx.translate(-x.px, -x.py); }
  if (opts.alpha != null) ctx.globalAlpha *= opts.alpha;
  let filt = opts.filter || '';
  if (opts.tint && !ink) filt += ' grayscale(.85) brightness(.8) contrast(1.1)';
  if (filt) ctx.filter = filt;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (opts.glowCol) { ctx.shadowColor = opts.glowCol; ctx.shadowBlur = 25; }
  else if (opts.glow && !ink) { ctx.shadowColor = PAL.glow; ctx.shadowBlur = 25; }
  const ko = opts.face === 'ko' || (f.hp <= 0 && (f.state === 'down' || f.state === 'air'));
  const hurt = !!opts.face || ['hit', 'air', 'down', 'frozen', 'dizzy'].includes(f.state);
  const st = { hurt, ko, clk: f.clk || 0 };
  if (opts.onlyHead) { drawHeadOf(J, C, st, ink); ctx.restore(); return; }
  const wc = f.wp >= 0 && !opts.noWeapon ? CLS[WEAPONS[f.wp].cls] : null;
  // back accessories
  if (C.gen) { ctx.save(); if (ink) ctx.filter = 'brightness(0)'; LOOKS.back(ctx, C, f, J, PAL); ctx.restore(); }
  if (C.body === 'hunter') {
    ctx.save(); ctx.translate(J.hip[0], J.hip[1]); ctx.rotate(J.lean);
    ctx.strokeStyle = ol; ctx.lineWidth = 17; ctx.beginPath(); ctx.moveTo(-14, -6); ctx.lineTo(-26, -TORSO - 14); ctx.stroke();
    ctx.strokeStyle = ink ? INKC : '#6b4a2e'; ctx.lineWidth = 11; ctx.beginPath(); ctx.moveTo(-14, -6); ctx.lineTo(-26, -TORSO - 14); ctx.stroke();
    ctx.fillStyle = ink ? INKC : '#c0392b';
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-30 + i * 6, -TORSO - 14); ctx.lineTo(-34 + i * 6, -TORSO - 30); ctx.lineTo(-24 + i * 6, -TORSO - 22); ctx.closePath(); ctx.fill(); }
    ctx.restore();
  } else if (C.body === 'soldier') {
    ctx.save(); ctx.translate(J.hip[0], J.hip[1]); ctx.rotate(J.lean);
    ctx.fillStyle = ink ? INKC : '#3a3f4a'; ctx.strokeStyle = ol; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.roundRect(-38, -TORSO - 2, 22, 40, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = ink ? INKC : '#22252c'; ctx.fillRect(-36, -TORSO + 38, 7, 8); ctx.fillRect(-26, -TORSO + 38, 7, 8);
    if (f.state === 'attack' && f.move === 'sp_soldier' && !f.onGround && !ink) {
      ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.moveTo(-37, -TORSO + 46); ctx.lineTo(-27, -TORSO + 46); ctx.lineTo(-32 + rnd(-3, 3), -TORSO + 80 + rnd(0, 20)); ctx.fill();
      ctx.fillStyle = '#fff3c0'; ctx.beginPath(); ctx.moveTo(-35, -TORSO + 46); ctx.lineTo(-29, -TORSO + 46); ctx.lineTo(-32, -TORSO + 64); ctx.fill();
    }
    ctx.restore();
  }
  // back arm + back weapon
  limb2(J.bs, J.be, J.bh, 20, C.body === 'robe' ? 22 : 18, c.sleeveD, c.foreD || c.sleeveD, ol);
  if (C.body === 'stripes') stripeLimb(J.bs, J.be, 20, c.acc);
  if (wc && wc.dual) drawWeaponAt(f, J, false, ink);
  drawHand(J.be, J.bh, c, true, ol, C.body === 'bare' && !C.gen ? 25 : 19);
  // legs
  const shinC = c.shin || c.legs, shinD = c.shinD || c.legsD;
  limb2(J.bhip, J.bk, J.bf, 19, 17, c.legsD, shinD, ol); drawShoe(J.bk, J.bf, c.shoe, ol, C.body === 'armor');
  limb2(J.fhip, J.fk, J.ff, 19, 17, c.legs, shinC, ol); drawShoe(J.fk, J.ff, c.shoe, ol, C.body === 'armor');
  if (C.body === 'armor') {
    ctx.fillStyle = c.acc; ctx.strokeStyle = ol; ctx.lineWidth = 3;
    for (const k of [J.bk, J.fk]) { ctx.beginPath(); ctx.arc(k[0], k[1], 8, 0, 7); ctx.fill(); ctx.stroke(); }
    ctx.save(); ctx.translate(J.hip[0], J.hip[1]); ctx.rotate(J.lean);
    ctx.beginPath(); ctx.moveTo(-19, 4); ctx.lineTo(1, 4); ctx.lineTo(-1, 24); ctx.lineTo(-15, 22); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(4, 4); ctx.lineTo(23, 4); ctx.lineTo(21, 22); ctx.lineTo(6, 24); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  drawTorso(J, C, c, ol);
  if (C.gen) { LOOKS.front(ctx, C, f, J, c); LOOKS.pads(ctx, C, J, c); }
  if (C.body === 'armor' || C.body === 'soldier') {
    ctx.fillStyle = C.body === 'armor' ? c.acc : c.hi; ctx.strokeStyle = ol; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.ellipse(J.fs[0] - 2, J.fs[1] + 2, 13, 11, 0, 0, 7); ctx.fill(); ctx.stroke();
  }
  // head
  if (!opts.noHead) drawHeadOf(J, C, st, ink);
  else if (opts.stump) {
    ctx.save(); ctx.translate(J.neck[0], J.neck[1]); ctx.rotate(J.lean); ctx.fillStyle = '#7a0a12'; ctx.strokeStyle = OL; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, -2, 12, 6, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#e8dcc8'; ctx.beginPath(); ctx.arc(1, -2, 3, 0, 7); ctx.fill(); ctx.restore();
  }
  // front arm + weapon
  limb2(J.fs, J.fe, J.fh, 21, C.body === 'robe' ? 24 : 19, c.sleeve, c.fore || c.sleeve, ol);
  if (C.body === 'stripes') stripeLimb(J.fs, J.fe, 21, c.acc);
  if (!ink && C.body !== 'bare' && C.body !== 'stripes') {
    ctx.strokeStyle = c.hi; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(J.fs[0] - 3, J.fs[1] - 3); ctx.lineTo(lerp(J.fs[0], J.fe[0], .7) - 3, lerp(J.fs[1], J.fe[1], .7) - 3); ctx.stroke();
  }
  const eating = f.state === 'attack' && f.move === 'sp_chef';
  if (eating) drawDrumstick(J);
  else if (!opts.noWeapon) drawWeaponAt(f, J, true, ink);
  if (!(wc && wc.onFist)) drawHand(J.fe, J.fh, c, false, ol, C.body === 'bare' && !C.gen ? 26 : 19);
  if (!eating && !opts.noWeapon) drawOnHand(f, J, ink);
  ctx.restore();
}

// ---------------------------------------------------------------- v3: power archetypes (new fighters)
function spOf(C) { return C.pw ? 'sp_' + C.pw.type : 'sp_' + C.id; }
function pwOf(f) { return f.C.pw || { type: '', el: 'fire', lvl: 1 }; }
function pMult(f) { const p = f.C.pw; return f.C.pow * (f.buff > 0 ? 1.3 : 1) * (1 + .12 * ((p ? p.lvl : 1) - 1)) * upB(f); }
function upB(f) { return 1 + .1 * (f.up || 0); }
function armed(f) { if (f.wp < 0) return false; const c = wcls(f); return !c.onFist && !c.onArm; }
// hit spec for a power hit: element rules on top of the base numbers
function pspec(f, o, fin) {
  const el = pwOf(f).el, s = Object.assign({ special: 1, pel: el, stun: 22, bstun: 12, heavy: 1, chip: 2 }, o);
  if (el === 'shadow' || el === 'void') s.unbl = 1;
  if (el === 'wind' || el === 'water') s.kb = (s.kb || 4) * 1.6;
  if (el === 'plasma') s.dmg = (s.dmg || 0) * 1.12;
  if (fin) {
    if (el === 'ice') s.freeze = 55;
    if (el === 'stone') { s.freeze = 85; s.stone = 1; }
    if (el === 'earth') s.launch = Math.min(s.launch || -8, -14);
    if (el === 'lightning') s.stun += 14;
  }
  return s;
}
function elemFx(a, d, m, dmg) {
  switch (m.pel) {
    case 'fire': d.dot = 120; d.dotK = 0; break;
    case 'poison': d.dot = 160; d.dotK = 1; break;
    case 'blood': a.hp = Math.min(a.maxHp, a.hp + Math.max(1, Math.round(dmg * .35))); break;
    case 'holy': a.hp = Math.min(a.maxHp, a.hp + 3); break;
  }
}
function powerHook(f, opp, m, fd) {
  const t = f.t, su = fd.su, p = pwOf(f), col = PEL[p.el].c, mul = pMult(f);
  const tipW = () => limbWorld(f, fkFor(f), armed(f) ? 'wt' : 'fh');
  const base = { o: f.idx, w: armed(f) ? f.wp : -1, el: p.el, g: 0, vy: 0 };
  switch (p.type) {
    case 'cyclone':
      if (t === su) emit({ e: 'ring', x: f.x, y: f.y - 120, r: 170, c: col });
      if (t >= su && t < su + m.ac && (t - su) % 7 === 0) emit({ e: 'snd', s: 'slash' });
      break;
    case 'skyfall':
      if (t === su) { const x = f.x + f.facing * 90; emit({ e: 'quake', x, c: col }); emit({ e: 'snd', s: 'crush' }); emit({ e: 'shake', a: 14 }); emit({ e: 'dust', x, n: 14, s: 1.6 }); explode(f, x, -40, 230, pspec(f, { dmg: 18, kb: 11, launch: -12, stun: 28, bstun: 16 }, true), col, mul); }
      break;
    case 'phantom':
      if (t === su) { f.aux = Math.sign(opp.x - f.x) || f.facing; f.inv = 26; emit({ e: 'snd', s: 'dash' }); emit({ e: 'dust', x: f.x, d: -f.aux, n: 6 }); }
      if (t >= su && t < su + 12) f.vx = f.aux * 36;
      if (t === su + 12) f.vx = 0;
      if (t === su + 24 && opp.hp > 0 && Math.sign(opp.x - f.x) === -f.aux && Math.abs(opp.x - f.x) < 460) {
        emit({ e: 'slashes', x: opp.x, y: opp.y - 130, c: col }); emit({ e: 'snd', s: 'slash2' });
        if (hurtbox(opp)) applyHit(f, opp, pspec(f, { dmg: 19, kb: 6, launch: -9, unbl: 1, proj: 1 }, true), [opp.x, opp.y - 130], Math.sign(opp.x - f.x), mul, col);
      }
      break;
    case 'hurl':
      if (t === su) { const tp = tipW(); spawnProj(Object.assign({}, base, { k: 'giant', x: tp[0], y: Math.min(tp[1], -120), vx: f.facing * 15, life: 140, r: 46, dmg: 14 * mul, ret: 40 })); emit({ e: 'snd', s: 'whoosh2' }); }
      break;
    case 'dragon':
      if (t === su) { f.vx = f.facing * 9; emit({ e: 'pillar', x: f.x + f.facing * 90, c: col }); emit({ e: 'snd', s: 'whoosh2' }); }
      break;
    case 'eruption':
      if (t === su) { spawnProj(Object.assign({}, base, { k: 'wave', x: f.x + f.facing * 70, y: 0, vx: f.facing * 13, life: 80, r: 40, dmg: 15 * mul })); emit({ e: 'shake', a: 10 }); emit({ e: 'snd', s: 'boom' }); }
      break;
    case 'barrage':
      if (t === su) {
        const tx = opp.x + opp.vx * 16;
        for (let i = 0; i < 7; i++) spawnProj(Object.assign({}, base, { k: 'wrain', x: tx + (i - 3) * 34 + rnd(-8, 8), y: -900 - i * 80, vy: 25, vx: 0, life: 150, r: 22, dmg: 3.6 * mul }));
        emit({ e: 'snd', s: 'magic' });
      }
      break;
    case 'thunder':
      if (t === su) { for (let i = 0; i < 3; i++) spawnProj(Object.assign({}, base, { k: 'zap', x: opp.x, y: 0, vx: 0, life: 999, r: 80, delay: 18 + i * 20, dmg: 7 * mul, last: i === 2 ? 1 : 0 })); emit({ e: 'snd', s: 'magic' }); }
      break;
    case 'vortex':
      if (t === su) { spawnProj(Object.assign({}, base, { k: 'vortex', x: f.x + f.facing * 170, y: -120, vx: f.facing * 4.5, life: 120, r: 70, dmg: 2.2 * mul, fin: 12 * mul })); emit({ e: 'snd', s: 'drone' }); }
      break;
    case 'clone':
      if (t === su) { spawnProj(Object.assign({}, base, { k: 'clone', ch: f.ch, wp: f.wp, sk: f.sk, fc: f.facing, x: f.x + f.facing * 20, y: -120, vx: f.facing * 17, life: 70, r: 60, dmg: 17 * mul })); emit({ e: 'snd', s: 'dash' }); emit({ e: 'smoke', x: f.x }); }
      break;
    case 'berserk':
      if (t === su) {
        f.buff = 480; emit({ e: 'ring', x: f.x, y: f.y - 120, r: 230, c: col }); emit({ e: 'shake', a: 12 }); emit({ e: 'snd', s: 'roar' });
        if (opp.hp > 0 && Math.abs(opp.x - f.x) < 250 && hurtbox(opp)) applyHit(f, opp, pspec(f, { dmg: 6, kb: 13, unbl: 1, proj: 1 }, false), [opp.x, opp.y - 120], Math.sign(opp.x - f.x) || f.facing, mul, col);
      }
      break;
    case 'hook':
      if (t === su) { const tp = tipW(); spawnProj(Object.assign({}, base, { k: 'hook', x: tp[0], y: tp[1], vx: f.facing * 26, life: 26, r: 28, dmg: 4 * mul })); emit({ e: 'snd', s: 'chain' }); }
      break;
    case 'meteor':
      if (t === su) {
        for (let i = 0; i < 3; i++) {
          const tx = opp.x + opp.vx * 20 + (i - 1) * 60, x0 = tx - f.facing * (420 + i * 80), y0 = -1100 - i * 260;
          spawnProj(Object.assign({}, base, { k: 'meteor', x: x0, y: y0, vx: (tx - x0) / ((-24 - y0) / 20), vy: 20, life: 200, r: 34, dmg: 8 * mul }));
        }
        emit({ e: 'snd', s: 'magic' });
      }
      break;
    case 'counter':
      if (t === su) emit({ e: 'ring', x: f.x, y: f.y - 120, r: 110, c: col });
      break;
    case 'sprint':   // Vajra: zig-zag through the enemy at blur speed
      if (t === su) { f.aux = Math.sign(opp.x - f.x) || f.facing; f.inv = m.ac + 8; f.seg = -1; emit({ e: 'snd', s: 'dash' }); emit({ e: 'ring', x: f.x, y: f.y - 120, r: 140, c: col }); }
      if (t >= su && t < su + m.ac) {
        const k = t - su, j = (k / 9) | 0;
        if (j !== f.seg) { f.seg = j; f.tx = clamp(opp.x + (j % 2 === 0 ? f.aux : -f.aux) * 150, -STAGE + 50, STAGE - 50); emit({ e: 'snd', s: 'whoosh' }); }
        f.x = lerp(f.x, f.tx, .5); f.vx = 0; f.facing = Math.sign(opp.x - f.x) || f.facing;
        if (k % 3 === 0) emit({ e: 'small', x: f.x, y: f.y - 60 - (k * 37 % 140), c: col });
        if (k % 9 === 5 && opp.hp > 0 && Math.abs(opp.x - f.x) < 300 && hurtbox(opp)) {
          const last = k + 9 >= m.ac;
          applyHit(f, opp, pspec(f, { dmg: last ? 10 : 4, kb: last ? 8 : 1, stun: 22, bstun: 8, unbl: 1, proj: 1, light: last ? 0 : 1, launch: last ? -14 : 0 }, last), [opp.x, opp.y - 140], f.facing, mul, col);
        }
      }
      break;
    case 'web':      // Silk Viper: silk strand that wraps and yanks
      if (t === su) { const tp = limbWorld(f, fkFor(f), 'fh'); spawnProj(Object.assign({}, base, { k: 'web', w: -1, x: tp[0], y: tp[1], vx: f.facing * 27, life: 30, r: 30, dmg: 3 * mul })); emit({ e: 'snd', s: 'whoosh2' }); }
      break;
    case 'flight':   // Aethon: fly up, sweep eye-lasers over the floor
      if (t === su) { emit({ e: 'snd', s: 'magic' }); emit({ e: 'ring', x: f.x, y: f.y - 230, r: 90, c: '#ff8a3a' }); }
      if (t > su && t < su + m.ac) {
        f.vx = 0; f.facing = Math.sign(opp.x - f.x) || f.facing;
        const k = t - su - 14, span = m.ac - 14;
        if (k >= 0) {
          const bx = opp.x + lerp(-170, 170, clamp(k / span, 0, 1)) * f.facing; f.laser = { x: bx, f: G.frame };
          if (k % 6 === 0) {
            if (k % 12 === 0) emit({ e: 'snd', s: 'laser' });
            emit({ e: 'small', x: bx, y: -6, c: '#ff8a3a' });
            if (opp.hp > 0 && Math.abs(opp.x - bx) < 80 && hurtbox(opp)) { const last = k + 6 >= span; applyHit(f, opp, pspec(f, { dmg: 3.6, kb: last ? 9 : 1, stun: 16, bstun: 6, proj: 1, over: 1, light: last ? 0 : 1, launch: last ? -10 : 0 }, last), [opp.x, opp.y - 70], f.facing, mul, '#ff6a3a'); }
          }
        }
      }
      if (t >= su + m.ac) f.laser = null;
      break;
    case 'missiles': // Volt Knight: six homing micro-missiles
      if (t === su) { for (let i = 0; i < 6; i++) spawnProj(Object.assign({}, base, { k: 'missile', w: -1, x: f.x - f.facing * 18 + (i % 2 ? -14 : 14), y: f.y - 230, vx: -f.facing * (1.5 + i * .6), vy: -9 - i * 1.4, life: 170, r: 22, dmg: 4.2 * mul, wait: i * 5, sp: 9 })); emit({ e: 'snd', s: 'jet' }); emit({ e: 'smoke', x: f.x }); }
      break;
    case 'pounce':   // Velan: tiger leap with a spear strike
      if (t === su) { f.aux = Math.sign(opp.x - f.x) || f.facing; f.hit2 = 0; emit({ e: 'snd', s: 'roar' }); emit({ e: 'dust', x: f.x, n: 10, s: 1.3 }); }
      if (t >= su && t < su + 16 && !f.hit2) { f.vx = f.aux * 26; if (t % 2 === 0) emit({ e: 'dust', x: f.x - f.aux * 40, n: 2, s: .7 }); }
      if (f.hit2 || t >= su + 16) f.vx = 0;
      if (t > su && t < su + m.ac && !f.hit2 && opp.hp > 0 && Math.abs(opp.x - f.x) < 160 && Math.abs(opp.y - f.y) < 220 && hurtbox(opp)) {
        f.hit2 = 1; applyHit(f, opp, pspec(f, { dmg: 17, kb: 6, stun: 40, launch: -6, proj: 1 }, true), [opp.x, opp.y - 120], f.facing, mul, col);
        emit({ e: 'slashes', x: opp.x, y: opp.y - 140, c: '#ff9a2a' }); emit({ e: 'slashes', x: opp.x + 24, y: opp.y - 100, c: '#ffcf6a' }); emit({ e: 'snd', s: 'slash2' });
      }
      break;
    case 'swagger':  // Shades: shades on, enemy frozen in fear, strut, home-run swing
      if (t === 14) { emit({ e: 'spark', x: f.x + f.facing * 12, y: f.y - 262, c: '#ffffff', d: f.facing }); emit({ e: 'snd', s: 'magic' }); }
      if (t === 18 && opp.hp > 0 && Math.abs(opp.x - f.x) < 760 && hurtbox(opp)) applyHit(f, opp, pspec(f, { dmg: 1, kb: 0, stun: 64, bstun: 30, unbl: 1, proj: 1, light: 1, heavy: 0 }, false), [opp.x, opp.y - 210], f.facing, 1, '#ffffff');
      if (t > 18 && t < su) { f.facing = Math.sign(opp.x - f.x) || f.facing; f.vx = Math.abs(opp.x - f.x) > 165 ? f.facing * Math.min(16, (Math.abs(opp.x - f.x) - 150) / 4 + 4) : 0; }
      if (t === su) {
        f.vx = 0; emit({ e: 'snd', s: 'heavy' });
        if (opp.hp > 0 && Math.abs(opp.x - f.x) < 270 && hurtbox(opp)) { applyHit(f, opp, pspec(f, { dmg: 20, kb: 22, launch: -17, stun: 30, unbl: 1, proj: 1 }, true), [opp.x, opp.y - 140], f.facing, mul, col); emit({ e: 'snd', s: 'bell' }); emit({ e: 'shake', a: 16 }); }
      }
      break;
    case 'beam':
      if (t >= su && t < su + m.ac && (t - su) % 6 === 0 && opp.hp > 0) {
        if ((t - su) % 12 === 0) emit({ e: 'snd', s: 'laser' });
        const tp = tipW(), hb = hurtbox(opp);
        if (hb && Math.sign(opp.x - tp[0]) === f.facing && tp[1] > hb.y0 - 30 && tp[1] < hb.y1 + 30) {
          const last = t + 6 >= su + m.ac;
          applyHit(f, opp, pspec(f, { dmg: 3, kb: last ? 9 : 2, stun: 14, bstun: 6, proj: 1, light: last ? 0 : 1, launch: last ? -8 : 0 }, last), [clamp(tp[0], hb.x0, hb.x1), tp[1]], f.facing, mul, col);
        }
      }
      break;
  }
}
// projectile behaviours for the power archetypes
const PHANDLE = {
  giant(p, o, d) {
    p.age = (p.age || 0) + 1;
    if (p.age === p.ret || Math.abs(p.x) > STAGE + 150) { p.vx = -Math.sign(p.vx) * Math.abs(p.vx); p.age = Math.max(p.age, p.ret); p.hitCd = 0; }
    if (p.age > p.ret && Math.abs(p.x - o.x) < 60) { p.life = 0; return; }
    if (p.hitCd > 0) p.hitCd--;
    const hb = hurtbox(d);
    if (!p.hitCd && hb && circRect(p.x, p.y, p.r, hb)) { p.hitCd = 30; applyHit(o, d, pspec(o, { dmg: p.dmg, kb: 7, launch: p.age > p.ret ? -10 : 0, proj: 1 }, p.age > p.ret), [p.x, p.y], Math.sign(p.vx) || o.facing, 1, PEL[p.el].c); }
  },
  wave(p, o, d) {
    p.y = 0;
    if (G.frame % 3 === 0) emit({ e: 'spike', x: p.x, c: PEL[p.el].c });
    if (Math.abs(p.x) > STAGE + 100) { p.life = 0; return; }
    const hb = hurtbox(d);
    if (!p.spent && hb && Math.abs(d.x - p.x) < 60 && d.y > -70) { p.spent = 1; applyHit(o, d, pspec(o, { dmg: p.dmg, kb: 6, launch: -11, low: 1, proj: 1 }, true), [d.x, -40], Math.sign(p.vx), 1, PEL[p.el].c); }
  },
  wrain(p, o, d) {
    if (p.y >= 0) { p.life = 0; emit({ e: 'dust', x: p.x, n: 2, s: .5 }); return; }
    const hb = hurtbox(d);
    if (hb && circRect(p.x, p.y, p.r, hb)) { p.life = 0; applyHit(o, d, pspec(o, { dmg: p.dmg, kb: 2, stun: 16, bstun: 8, over: 1, proj: 1, light: 1, heavy: 0 }, false), [p.x, p.y], Math.sign(d.x - o.x) || 1, 1, PEL[p.el].c); }
  },
  vortex(p, o, d) {
    p.vx *= .985;
    if (d.hp > 0 && d.state !== 'down' && d.inv <= 0 && Math.abs(d.x - p.x) < 480 && Math.abs(d.x - p.x) > 10) d.x += Math.sign(p.x - d.x) * Math.min(3.8, Math.abs(p.x - d.x));
    p.tk = (p.tk || 0) + 1;
    const hb = hurtbox(d);
    if (p.tk % 14 === 0 && hb && circRect(p.x, p.y, p.r, hb)) applyHit(o, d, pspec(o, { dmg: p.dmg, kb: 0, stun: 16, bstun: 6, proj: 1, light: 1, heavy: 0 }, false), [p.x, p.y], Math.sign(d.x - p.x) || 1, 1, PEL[p.el].c);
    if (p.life <= 1) { p.life = 0; explode(o, p.x, p.y, 160, pspec(o, { dmg: p.fin, kb: 9, launch: -11, stun: 24, bstun: 12 }, true), PEL[p.el].c); }
  },
  clone(p, o, d) {
    if (Math.abs(p.x) > STAGE + 150) { p.life = 0; return; }
    const hb = hurtbox(d);
    if (!p.spent && hb && circRect(p.x, p.y, p.r, hb)) { p.spent = 1; p.vx *= .3; p.life = Math.min(p.life, 25); applyHit(o, d, pspec(o, { dmg: p.dmg, kb: 9, launch: -12, proj: 1 }, true), [d.x, p.y], Math.sign(p.vx) || o.facing, 1, PEL[p.el].c); }
  },
  hook(p, o, d) {
    const hb = hurtbox(d);
    if (hb && circRect(p.x, p.y, p.r, hb)) {
      p.life = 0;
      applyHit(o, d, pspec(o, { dmg: p.dmg, kb: 0, stun: 60, bstun: 14, proj: 1, heavy: 0 }, false), [p.x, p.y], Math.sign(p.vx), 1, PEL[p.el].c);
      if (d.state === 'hit' && o.state === 'attack' && o.move === 'sp_hook') { G.pull = { a: o.idx, d: d.idx, t: 16 }; emit({ e: 'snd', s: 'chain' }); }
    }
  },
  web(p, o, d) {
    const hb = hurtbox(d);
    if (hb && circRect(p.x, p.y, p.r, hb)) {
      p.life = 0; d.webT = 80;
      applyHit(o, d, pspec(o, { dmg: p.dmg, kb: 0, stun: 64, bstun: 14, proj: 1, heavy: 0 }, false), [p.x, p.y], Math.sign(p.vx), 1, '#ffffff');
      if (d.state === 'hit' && o.state === 'attack' && o.move === 'sp_web') { G.pull = { a: o.idx, d: d.idx, t: 16, web: 1 }; emit({ e: 'snd', s: 'whoosh2' }); }
    }
  },
  missile(p, o, d) {
    p.age = (p.age || 0) + 1;
    if (p.age < 14 + p.wait) p.vy += .3;
    else {
      const a0 = Math.atan2(p.vy, p.vx), a1 = Math.atan2(d.y - 110 - p.y, d.x - p.x); let da = a1 - a0;
      while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
      const na = a0 + clamp(da, -.15, .15); p.sp = Math.min(19, p.sp + .5); p.vx = Math.cos(na) * p.sp; p.vy = Math.sin(na) * p.sp;
    }
    if (G.frame % 2 === 0) PARTS.push({ k: 'bit', x: p.x, y: p.y, vx: rnd(-.5, .5), vy: rnd(-.8, 0), t: 0, life: 22, s: rnd(5, 8), col: '#b8b8c0', g: -.02 });
    const hb = hurtbox(d);
    if ((hb && circRect(p.x, p.y, p.r, hb)) || p.y >= -12 || p.life <= 1 || Math.abs(p.x) > STAGE + 250) { p.life = 0; explode(o, p.x, Math.min(p.y, -20), 75, pspec(o, { dmg: p.dmg, kb: 4, launch: -6, stun: 18, bstun: 10, over: 1 }, false), '#ff9a3d'); }
  },
  meteor(p, o, d) {
    const hb = hurtbox(d);
    if (p.y >= -24 || (hb && circRect(p.x, p.y, p.r, hb))) { p.life = 0; explode(o, p.x, Math.min(p.y, -30), 125, pspec(o, { dmg: p.dmg, kb: 8, launch: -9, stun: 22, bstun: 12, over: 1 }, false), PEL[p.el].c); }
  }
};
function updZap(p) {
  const o = G.f[p.o], d = G.f[1 - p.o];
  p.delay--;
  if (p.delay > 12) p.x = lerp(p.x, d.x, .2);
  if (p.delay > 0) return;
  p.life = 0;
  emit({ e: 'bolt', x: p.x, c: PEL[p.el].c }); emit({ e: 'snd', s: 'thunder' }); emit({ e: 'shake', a: 10 }); emit({ e: 'flash', n: 3 });
  const hb = hurtbox(d);
  if (hb && Math.abs(d.x - p.x) < 80) applyHit(o, d, pspec(o, { dmg: p.dmg, kb: 3, stun: 20, bstun: 10, over: 1, proj: 1 }, !!p.last), [d.x, d.y - 150], Math.sign(d.x - o.x) || 1, 1, PEL[p.el].c);
}
function updPull() {
  const q = G.pull, a = G.f[q.a], d = G.f[q.d];
  q.t--;
  if (d.hp > 0 && d.state === 'hit') { d.x = lerp(d.x, a.x + a.facing * 100, .28); d.vx = 0; d.t = Math.min(d.t, 4); }
  if (q.t <= 0) { G.pull = null; if (a.state === 'attack' && (a.move === 'sp_hook' || a.move === 'sp_web') && d.hp > 0) { a.facing = Math.sign(d.x - a.x) || a.facing; a.start('sp_hookfin'); } }
}
function counterStrike(d, a) {
  const fd = frameData(d), col = PEL[pwOf(d).el].c, side = Math.sign(a.x - d.x) || d.facing;
  d.aux = 1; d.t = fd.su + MOVES[d.move].ac;
  d.x = clamp(a.x + side * 95, -STAGE + 70, STAGE - 70); d.facing = -side;
  emit({ e: 'smoke', x: d.x }); emit({ e: 'flash', n: 6 }); emit({ e: 'snd', s: 'slash2' }); emit({ e: 'slashes', x: a.x, y: a.y - 130, c: col });
  applyHit(d, a, pspec(d, { dmg: 24, kb: 10, launch: -12, unbl: 1, proj: 1 }, true), [a.x, a.y - 130], -side, pMult(d), col);
}

// ---------------------------------------------------------------- v3: stage backgrounds
const STAGE_IMG = {};
let lastStage = -1;
function stageImg(i) { const L = window.STAGES || []; if (!L.length || i == null || i < 0) return null; i %= L.length; return STAGE_IMG[i] || (STAGE_IMG[i] = loadImg('img/bg/' + L[i].f)); }
function pickStage() {
  const n = (window.STAGES || []).length; if (!n) return -1;
  let s = Math.random() * n | 0; if (n > 1 && s === lastStage) s = (s + 1 + (Math.random() * (n - 1) | 0)) % n;
  lastStage = s; return s;
}
// background images are 1800x800 with the floor line at 75% height; drawn in screen space with mild parallax
const stCur = () => G && (window.STAGES || [])[((G.stage % (window.STAGES || []).length) + (window.STAGES || []).length) % ((window.STAGES || []).length || 1)];
const stFy = () => { const S = stCur(); return S && S.fy ? S.fy : .75; };
function drawStage(sx, sy, C) {
  const im = stageImg(G.stage); if (!im || !im.complete || !im.naturalWidth) return false;
  if (C) {   // cinematic: background slides at its own depth as the camera orbits, softly out of focus
    const z = 1.2 * (1 + (C.z - 1) * .4), W2 = 1800 * z, H2 = W2 * im.naturalHeight / im.naturalWidth, fy = stFy();
    const off = C.fx * .3 + Math.sin(C.yaw) * 620;
    ctx.drawImage(stageBlurred(im), VW / 2 - off * z - W2 / 2 + sx * .5, FLOOR - H2 * fy + (C.h - 100) * C.z * .35 + sy * .5, W2, H2);
    return true;
  }
  const S = stCur(), hz = S && S.hz || 0, fy = stFy(), z = 1.15 * (1 + (G.cam.z - 1) * .35), iw = im.naturalWidth, ih = im.naturalHeight;
  // wide enough that the fastest-moving foreground strip never shows an edge
  const camMax = Math.max(0, STAGE - VW / 2 / 1.12), k = Math.max(z * 1800, VW + camMax * 1.2 + 60) / iw, Wd = iw * k;
  const top = FLOOR - ih * fy * k + sy * .5, x0 = VW / 2 - Wd / 2 + sx * .5, cx = G.cam.x, ph = .3 * z;
  if (!hz || hz >= fy || !Q.strips) { ctx.drawImage(im, x0 - cx * ph, top, Wd, ih * k); return true; }
  // sky and buildings: far away, slow
  const hy = ih * hz; ctx.drawImage(im, 0, 0, iw, hy, x0 - cx * ph, top, Wd, hy * k + 1);
  // ground plane in thin strips: each slides by its depth, so the floor right under the fighters moves exactly with them
  // (gentle: pictures have walls and props standing in the floor area, so a full ground-plane shear would bend them)
  const N = Q.strips, rows = ih - hy, pf = ph * 1.5;
  for (let j = 0; j < N; j++) {
    const a = hy + rows * j / N, b = hy + rows * (j + 1) / N, t = Math.min(1.1, ((a + b) / 2 / ih - hz) / (fy - hz));
    ctx.drawImage(im, 0, a, iw, b - a, x0 - cx * (ph + (pf - ph) * t * t), top + a * k, Wd, (b - a) * k + 1);
  }
  return true;
}
// ---------------------------------------------------------------- v5.9 live weather for each stage
const WXS = { stage: -1, kind: '', P: [], F: [], t: 0, spr: {} };
function wxSprite(col, soft) {
  const id = col + soft; if (WXS.spr[id]) return WXS.spr[id];
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, col); g.addColorStop(soft ? .2 : .35, col + (soft ? '99' : 'cc')); g.addColorStop(1, col + '00'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return (WXS.spr[id] = c);
}
function wxInit(S) {
  const kind = S.wx || '', R = Math.random, P = [], F = [];
  const mk = (n, f, arr) => { n = Math.max(arr === F ? 0 : 2, Math.round(n * Q.wx)); for (let i = 0; i < n; i++) arr.push(f(i)); };
  if (kind === 'rain') { mk(80, () => ({ x: R() * VW, y: R() * VH, d: .4 + R() * .5, l: 14 + R() * 18 }), P); mk(18, () => ({ x: R() * VW, y: R() * VH, d: 1.1 + R() * .5, l: 30 + R() * 26 }), F); }
  if (kind === 'embers') { mk(46, () => ({ x: R() * VW, y: R() * VH, d: .4 + R() * .7, ph: R() * 7, s: 2 + R() * 3 }), P); mk(8, () => ({ x: R() * VW, y: R() * VH, d: 1.2 + R() * .6, ph: R() * 7, s: 5 + R() * 4 }), F); }
  if (kind === 'snow') { mk(80, () => ({ x: R() * VW, y: R() * VH, d: .3 + R() * .7, ph: R() * 7, s: 1.5 + R() * 2.5 }), P); mk(10, () => ({ x: R() * VW, y: R() * VH, d: 1.3 + R() * .6, ph: R() * 7, s: 5 + R() * 4 }), F); }
  if (kind === 'petals') { mk(28, () => ({ x: R() * VW, y: R() * VH, d: .5 + R() * .6, ph: R() * 7, r: R() * 7 }), P); mk(6, () => ({ x: R() * VW, y: R() * VH, d: 1.3 + R() * .5, ph: R() * 7, r: R() * 7 }), F); }
  if (kind === 'fireflies') mk(30, () => ({ x: R() * VW, y: VH * (.35 + R() * .6), d: .5 + R() * .8, ph: R() * 7, vx: R() - .5, vy: R() - .5 }), P);
  if (kind === 'dust') mk(40, () => ({ x: R() * VW, y: R() * VH, d: .4 + R() * .8, ph: R() * 7 }), P);
  if (kind === 'stars') mk(50, () => ({ x: R() * VW, y: R() * VH * .55, d: .2 + R() * .3, ph: R() * 7 }), P);
  if (kind === 'mist' || kind === 'spray') { mk(6, i => ({ x: R() * VW * 1.4 - VW * .2, y: VH * (.52 + R() * .3), d: .4 + R() * .4, w: 380 + R() * 420, h: 90 + R() * 70 }), P); mk(3, () => ({ x: R() * VW * 1.4 - VW * .2, y: VH * (.86 + R() * .1), d: 1.2, w: 520 + R() * 380, h: 70 + R() * 40 }), F); }
  if (kind === 'spray') mk(34, () => ({ x: R() * VW, y: R() * VH, d: .4 + R() * .8, ph: R() * 7 }), P);
  WXS.kind = kind; WXS.P = P; WXS.F = F;
}
function drawWeather(front) {
  const S = stCur(); if (!S || !G) return;
  if (WXS.stage !== G.stage) { WXS.stage = G.stage; wxInit(S); }
  const now = performance.now(), lk = front ? 'lf' : 'lb', dt = clamp(((now - (WXS[lk] || now)) / 16.67) * (typeof TS === 'number' ? TS : 1), 0, 3);
  WXS[lk] = now; if (!front) WXS.t += dt;
  const t = WXS.t, kind = WXS.kind, L = front ? WXS.F : WXS.P, camx = G.cam.x * G.cam.z;
  const wrap = (p, m) => { p.x = ((p.x % (VW + 2 * m)) + VW + 2 * m) % (VW + 2 * m) - m; p.y = ((p.y % (VH + 2 * m)) + VH + 2 * m) % (VH + 2 * m) - m; };
  const sxp = p => p.x - (camx * p.d) % VW;   // drift with the camera by depth
  ctx.save();
  if (kind === 'rain') {
    ctx.strokeStyle = front ? 'rgba(200,225,255,.38)' : 'rgba(180,210,255,.26)'; ctx.lineCap = 'round';
    for (const p of L) { if (!front) { p.y += 24 * p.d * dt; p.x -= 4 * p.d * dt; } else { p.y += 30 * dt; p.x -= 5 * dt; } wrap(p, 60);
      const x = sxp(p); ctx.lineWidth = front ? 2.2 : 1 + p.d; ctx.beginPath(); ctx.moveTo(x, p.y); ctx.lineTo(x + p.l * .16, p.y - p.l); ctx.stroke(); }
  } else if (kind === 'embers') {
    ctx.globalCompositeOperation = 'lighter'; const sp = wxSprite('#ff8a2a', 0);
    for (const p of L) { p.y -= (.7 + p.d) * dt; p.x += Math.sin(t * .03 + p.ph) * .6 * dt; wrap(p, 40);
      const a = .45 + .45 * Math.sin(t * .2 + p.ph * 3), r = p.s * (front ? 3 : 2.4); ctx.globalAlpha = a; ctx.drawImage(sp, sxp(p) - r, p.y - r, r * 2, r * 2); }
  } else if (kind === 'snow') {
    const sp = wxSprite('#ffffff', 1);
    for (const p of L) { p.y += (.5 + p.d * .9) * dt; p.x += Math.sin(t * .02 + p.ph) * .5 * dt - .2 * dt; wrap(p, 40);
      const r = p.s * (front ? 2.2 : 1.6); ctx.globalAlpha = front ? .7 : .85; ctx.drawImage(sp, sxp(p) - r, p.y - r, r * 2, r * 2); }
  } else if (kind === 'petals') {
    ctx.fillStyle = G.stage === 0 ? '#d8303a' : '#ffb2c8';
    for (const p of L) { p.y += (.6 + p.d * .5) * dt; p.x += (.9 + Math.sin(t * .025 + p.ph)) * dt; p.r += .05 * dt; wrap(p, 40);
      const r = front ? 9 : 4 + p.d * 3; ctx.globalAlpha = front ? .75 : .85; ctx.save(); ctx.translate(sxp(p), p.y); ctx.rotate(p.r); ctx.scale(1, Math.abs(Math.sin(p.r * 1.3)) * .7 + .3);
      ctx.beginPath(); ctx.ellipse(0, 0, r, r * .55, 0, 0, 7); ctx.fill(); ctx.restore(); }
  } else if (kind === 'fireflies') {
    ctx.globalCompositeOperation = 'lighter'; const sp = wxSprite('#d8ff6a', 0);
    for (const p of L) { p.x += (p.vx + Math.sin(t * .02 + p.ph)) * .5 * dt; p.y += (p.vy + Math.cos(t * .017 + p.ph)) * .35 * dt; wrap(p, 30);
      const a = Math.max(0, Math.sin(t * .05 + p.ph * 4)), r = 6 + p.d * 6; ctx.globalAlpha = a * .9; ctx.drawImage(sp, sxp(p) - r, p.y - r, r * 2, r * 2); }
  } else if (kind === 'dust' || kind === 'spray') {
    const sp = wxSprite(kind === 'spray' ? '#e8f6ff' : '#ffe2b0', 1);
    for (const p of L) { if (p.w) continue; p.x += (.25 + p.d * .3) * dt; p.y += Math.sin(t * .02 + p.ph) * .2 * dt + (kind === 'spray' ? .5 * dt : 0); wrap(p, 30);
      const r = 2 + p.d * 3; ctx.globalAlpha = (kind === 'spray' ? .35 : .3) * (.6 + .4 * Math.sin(t * .04 + p.ph)); ctx.drawImage(sp, sxp(p) - r, p.y - r, r * 2, r * 2); }
  } else if (kind === 'stars') {
    const sp = wxSprite('#cfe8ff', 0); ctx.globalCompositeOperation = 'lighter';
    for (const p of L) { const a = .3 + .7 * Math.abs(Math.sin(t * .03 + p.ph * 5)), r = 2 + a * 3; ctx.globalAlpha = a; ctx.drawImage(sp, sxp(p) - r, p.y - r, r * 2, r * 2); }
  }
  if (kind === 'mist' || kind === 'spray') {
    const sp = wxSprite(S.fog || '#8090a0', 1); ctx.globalCompositeOperation = 'source-over';
    for (const p of L) { if (!p.w) continue; p.x += (front ? .5 : .22) * p.d * dt; if (p.x - camx * p.d * .3 > VW + p.w / 2) p.x -= VW + p.w * 1.2;
      ctx.globalAlpha = front ? .14 : .2; ctx.drawImage(sp, p.x - camx * p.d * .3 - p.w / 2, p.y - p.h / 2, p.w, p.h); }
  }
  ctx.restore();
}
function drawPools() {
  ctx.fillStyle = '#560008';
  for (const p of POOLS) { const g = .4 + .6 * Math.min(1, p.t / 12); ctx.globalAlpha = .88; ctx.beginPath(); ctx.ellipse(p.x, 3, p.r * g, p.r * .26 * g, 0, 0, 7); ctx.fill(); }
  ctx.globalAlpha = 1;
}

// ---------------------------------------------------------------- v3: executions (finishers after the match-winning KO)
const VP = {
  dizzy: t => { const s = Math.sin(t * .09), s2 = Math.sin(t * .053); return P({ lean: -.1 + s * .1, head: .35 + s2 * .22, dx: s * 4, fua: .15 + s * .12, ffa: .55, bua: -.1, bfa: .4, fth: .3, fsh: -.45, bth: -.25, bsh: -.3, wa: 1.2 }); },
  stiff: t => P({ lean: -.12 + Math.sin(t * 1.3) * .03, head: -.15, fua: .5 + Math.sin(t * .9) * .25, ffa: .9, bua: .3 + Math.cos(t * 1.1) * .25, bfa: .7, fth: .3, fsh: -.4, bth: -.25, bsh: -.3 }),
  kneel: PC({ lean: .55, head: .5, fua: -.05, ffa: .1, bua: -.2, bfa: 0, wa: .6, fth: 1.5, fsh: -1.5, bth: .15, bsh: -2.6 }),
  fallF: P({ plant: false, hy: -22, rot: 1.5, lean: 0, head: .1, fth: .05, fsh: -.1, bth: -.05, bsh: -.1, fua: .7, ffa: .9, bua: .5, bfa: .6, wa: 1.2 }),
  agony: t => P({ lean: -.3 + Math.sin(t * .45) * .15, head: -.6 + Math.sin(t * .7) * .25, fua: 2.5 + Math.sin(t * .6) * .45, ffa: 3.0, bua: 2.1 + Math.cos(t * .5) * .45, bfa: 2.7, dx: Math.sin(t * .9) * 3 }),
  reach: t => P({ lean: -.1, head: -.55, fua: 2.8 + Math.sin(t * .3) * .3, ffa: 3.1, bua: 2.6 + Math.cos(t * .35) * .3, bfa: 3.0 }),
  limp: P({ plant: false, hy: -62, lean: -.6, head: .9, fua: .15, ffa: .1, bua: -.15, bfa: 0, fth: .35, fsh: -.35, bth: -.25, bsh: -.25 }),
  scream: t => P({ lean: -.4, head: -.75, fua: -.5 + Math.sin(t * .8) * .1, ffa: -.2, bua: -.8 + Math.sin(t * .7) * .1, bfa: -.3, dx: Math.sin(t * 1.7) * 1.5 })
};
const XP = {
  hwind: P({ lean: -.25, dx: -6, fua: 2.2, ffa: 2.7, wa: 4.4, bua: .2, bfa: 1.6 }),
  hstrike: P(Object.assign({ lean: .45, dx: 16, fua: 1.95, ffa: 1.85, wa: 1.75, bua: -.4, bfa: .5 }, LUNGE_L)),
  raise: RAISE,
  point: P(Object.assign({ lean: .2, fua: 1.5, ffa: 1.6, wa: 1.6, bua: .2, bfa: 1.4 }, STEP_L)),
  fist: P(Object.assign({ lean: .1, head: -.2, fua: 1.9, ffa: 2.9, wa: 2.4, bua: .2, bfa: 1.4 }, STEP_L)),
  pointDown: P({ lean: .35, fua: 1.0, ffa: 1.0, wa: .9, bua: .3, bfa: 1.6 }),
  hold: P({ lean: -.08, head: -.2, bua: 1.75, bfa: 1.95, fua: .7, ffa: 2.2, wa: 2.2 }),
  squeeze: P({ lean: -.05, head: -.25, bua: 1.85, bfa: 1.95, fua: .7, ffa: 2.2, wa: 2.2 })
};
const GD = f => withWeaponIdle(f, POSE.guard);
const ICEF = 'grayscale(.6) brightness(1.3) sepia(.4) hue-rotate(160deg) saturate(2.2)';
const STONEF = 'grayscale(1) brightness(.82) contrast(1.15)';
function kf(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) { const [t0, a] = keys[i - 1], [t1, b] = keys[i]; return mix(a, b, eIO((t - t0) / (t1 - t0))); }
  return keys[keys.length - 1][1];
}
// deterministic piece physics: same result on host and guest for the same t
function sim(p, t) {
  let x = 0, y = 0, r = 0, vx = p.vx, vy = p.vy, vr = p.vr || 0; const g = p.g == null ? .8 : p.g;
  for (let i = 0; i < t; i++) {
    x += vx; y += vy; r += vr; vy += g;
    if (p.py + y > p.floor) { y = p.floor - p.py; if (vy > 3) { vy *= -.3; vx *= .5; vr *= .5; } else { vy = 0; vx *= .75; vr *= .6; } }
  }
  return { dx: x, dy: y, r };
}
function srand(seed) { let s = (seed >>> 0) || 7; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const EXC = { seed: null };
function exCache(E) { if (EXC.seed !== E.seed) { for (const k in EXC) delete EXC[k]; EXC.seed = E.seed; } return EXC; }
const vvOf = v => ({ sk: v.sk, x: v.x, y: v.y, facing: v.facing, ch: v.ch, wp: -1, hp: 0, state: 'exec', t: 0, move: null, cd: 0, clk: v.clk, vx: 0 });
const Jof = p => fk(p, 30, 30);
const lw = (v, x, y) => [v.x + v.facing * x * S, v.y + y * S];
const bleed = (x, y, n, d, sp, up) => emit({ e: 'blood', x, y, n: n || 6, d: d || 0, sp: sp || 4, up: up || 8 });
const sfx = s => emit({ e: 'snd', s });
// renders a frozen pose to an offscreen canvas (local x -140..140, y -270..30 at 2px per unit) so it can be cut into pieces
function snapFighter(f, J, filter, extra) {
  const c2 = document.createElement('canvas'); c2.width = 560; c2.height = 600;
  const x2 = c2.getContext('2d'), save = ctx; ctx = x2;
  x2.setTransform(2 / S, 0, 0, 2 / S, 280, 540);
  try { drawFighter(Object.assign({}, f, { x: 0, y: 0, facing: 1 }), J, { filter, noWeapon: 1, face: 'hurt' }); if (extra) extra(x2); } finally { ctx = save; }
  return c2;
}
const fleshCut = (x0, y0, x1, y1, w) => x2 => {
  x2.save(); x2.scale(S, S); x2.globalCompositeOperation = 'source-atop'; x2.lineCap = 'round';
  x2.strokeStyle = '#6a0610'; x2.lineWidth = w + 3; x2.beginPath(); x2.moveTo(x0, y0); x2.lineTo(x1, y1); x2.stroke();
  x2.strokeStyle = '#c8303a'; x2.lineWidth = w * .45; x2.stroke(); x2.restore();
};
function drawPiece(v, snap, x0, y0, w, h, px, py, dx, dy, r, alpha) {
  ctx.save(); ctx.translate(v.x, v.y); ctx.scale(v.facing * S, S);
  ctx.translate(px + dx, py + dy); if (r) ctx.rotate(r);
  if (alpha != null) ctx.globalAlpha *= alpha;
  ctx.drawImage(snap, 280 + x0 * 2, 540 + y0 * 2, w * 2, h * 2, x0 - px, y0 - py, w, h);
  ctx.restore();
}
function boneShape(L) {
  for (const [c2, w] of [[OL, 9], ['#ece4cf', 5]]) { ctx.strokeStyle = c2; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(-L / 2, 0); ctx.lineTo(L / 2, 0); ctx.stroke(); }
  ctx.fillStyle = '#ece4cf'; ctx.strokeStyle = OL; ctx.lineWidth = 2;
  for (const x of [-L / 2, L / 2]) for (const y of [-3, 3]) { ctx.beginPath(); ctx.arc(x, y, 3.6, 0, 7); ctx.fill(); ctx.stroke(); }
}
function drawSkullAt(x, y, s, rot, alpha) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.scale(s, s); if (alpha != null) ctx.globalAlpha *= alpha;
  ctx.fillStyle = '#ece4cf'; ctx.strokeStyle = OL; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, -6, 21, 0, 7); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.roundRect(2, 6, 20, 14, 4); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#16121a'; ctx.beginPath(); ctx.ellipse(11, -5, 6, 7, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(-4, -5, 4, 6, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.moveTo(18, 2); ctx.lineTo(22, 8); ctx.lineTo(15, 8); ctx.fill();
  ctx.strokeStyle = '#16121a'; ctx.lineWidth = 1.5; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(6 + i * 4, 10); ctx.lineTo(6 + i * 4, 18); ctx.stroke(); }
  ctx.restore();
}
function drawSkull(x, y, s, rot, alpha) { ctx.save(); ctx.translate(x, y); ctx.scale(S, S); drawSkullAt(0, 0, s, rot, alpha); ctx.restore(); }
function drawSkeleton(v, J, alpha, xray) {
  if (alpha <= 0) return;
  ctx.save(); ctx.translate(v.x, v.y); ctx.scale(v.facing * S, S); ctx.globalAlpha *= alpha; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const bone = xray ? '#eafcff' : '#ece4cf';
  if (xray) { ctx.shadowColor = '#9fe8ff'; ctx.shadowBlur = 18; }
  const seg = (a, b, w) => {
    for (const [c2, lw2] of [[OL, w + 5], [bone, w]]) { ctx.strokeStyle = c2; ctx.lineWidth = lw2; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
    ctx.fillStyle = bone; ctx.strokeStyle = OL; ctx.lineWidth = 2; for (const p of [a, b]) { ctx.beginPath(); ctx.arc(p[0], p[1], w * .75, 0, 7); ctx.fill(); ctx.stroke(); }
  };
  seg(J.bs, J.be, 5); seg(J.be, J.bh, 4); seg(J.bhip, J.bk, 6); seg(J.bk, J.bf, 5);
  ctx.save(); ctx.translate(J.hip[0], J.hip[1]); ctx.rotate(J.lean);
  for (let i = 0; i < 4; i++) for (const [c2, w] of [[OL, 6], [bone, 3]]) { ctx.strokeStyle = c2; ctx.lineWidth = w; ctx.beginPath(); ctx.ellipse(2, -TORSO + 12 + i * 8, 17 - i * 1.5, 5, 0, -Math.PI / 2, Math.PI / 2); ctx.stroke(); }
  ctx.fillStyle = bone; ctx.strokeStyle = OL; ctx.lineWidth = 2.5;
  for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.ellipse(0, -4 - i * 7.2, 4.5, 3.4, 0, 0, 7); ctx.fill(); ctx.stroke(); }
  ctx.beginPath(); ctx.ellipse(0, 0, 13, 7, 0, 0, 7); ctx.fill(); ctx.stroke();
  ctx.restore();
  seg(J.fhip, J.fk, 6); seg(J.fk, J.ff, 5); seg(J.fs, J.fe, 5); seg(J.fe, J.fh, 4);
  drawSkullAt(J.head[0], J.head[1], 1, J.headA);
  ctx.restore();
}
function drawBonePile(v, k) {
  ctx.save(); ctx.translate(v.x, v.y); ctx.scale(v.facing * S, S);
  const drop = (1 - eOut(k)) * 50;
  for (const [x, y, a] of [[-40, -6, .2], [-10, -5, -.3], [22, -8, .9], [-26, -12, 1.4], [8, -4, -1.2], [38, -5, .1], [-52, -4, -.6]]) { ctx.save(); ctx.translate(x, y - drop * (1 + Math.abs(x) / 60)); ctx.rotate(a); boneShape(30); ctx.restore(); }
  for (let i = 0; i < 3; i++) for (const [c2, w] of [[OL, 6], ['#ece4cf', 3]]) { ctx.strokeStyle = c2; ctx.lineWidth = w; ctx.beginPath(); ctx.ellipse(-12 + i * 9, -10 - drop, 12, 7, -.4, Math.PI, Math.PI * 2); ctx.stroke(); }
  drawSkullAt(16, -20 - drop * 1.4, .85, .5);
  ctx.restore();
}
function drawAshPile(v, k) {
  if (k <= 0) return;
  ctx.save(); ctx.fillStyle = '#26221f'; ctx.strokeStyle = '#0e0c0b'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(v.x, 2, 90 * k, 30 * k, 0, Math.PI, 0); ctx.fill(); ctx.stroke(); ctx.restore();
  drawSkull(v.x + v.facing * 12 * S, -26 * k - 4, .85, .4 * v.facing, k);
}
function drawDustPile(x, k) {
  if (k <= 0) return;
  ctx.fillStyle = '#7a7672'; ctx.strokeStyle = '#3a3836'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(x, 2, 95 * k, 34 * k, 0, Math.PI, 0); ctx.fill(); ctx.stroke();
}
function drawPortal(x, pr, kind) {
  const rim = kind === 'tentacles' ? '#2ad8c0' : '#b03aff';
  ctx.save(); ctx.translate(x, 2); ctx.scale(1, .22);
  const g = ctx.createRadialGradient(0, 0, 10, 0, 0, 200 * pr);
  g.addColorStop(0, '#000'); g.addColorStop(.72, '#07020c'); g.addColorStop(.9, rim); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.shadowColor = rim; ctx.shadowBlur = 30; ctx.beginPath(); ctx.arc(0, 0, 200 * pr, 0, 7); ctx.fill();
  ctx.restore();
}
function drawTendrils(v, t, pr, kind, sink) {
  const tent = kind === 'tentacles', col = tent ? '#1f6a5e' : '#1a0c22', grow = clamp((t - 54) / 30, 0, 1) * pr;
  ctx.save(); ctx.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const bx = v.x + (i - 3) * 34 * pr, h = (110 + (i % 3) * 50) * S * grow, w = Math.sin(t * .18 + i * 1.3) * 26;
    const tipY = Math.min(-h + sink * S * .85, -10), tx = v.x + (i - 3) * 9 + w * .5;
    ctx.beginPath(); ctx.moveTo(bx, 6); ctx.bezierCurveTo(bx + w, -h * .35, tx - w, tipY + h * .3, tx, tipY);
    ctx.strokeStyle = OL; ctx.lineWidth = 17; ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = 11; ctx.stroke();
    if (tent) { ctx.fillStyle = '#7fe0c8'; for (let j = 1; j < 4; j++) { const q = j / 4; ctx.beginPath(); ctx.arc(lerp(bx, tx, q) + Math.sin(q * 3 + i) * 6, lerp(6, tipY, q), 2.5, 0, 7); ctx.fill(); } }
    else { ctx.strokeStyle = OL; ctx.lineWidth = 4; for (let j = -1; j <= 1; j++) { ctx.beginPath(); ctx.moveTo(tx, tipY); ctx.lineTo(tx + j * 9 + w * .1, tipY - 14); ctx.stroke(); } }
  }
  ctx.restore();
}
function drawCrack(x0, x1, k) {
  if (k <= 0) return;
  ctx.save(); ctx.strokeStyle = '#120a06'; ctx.lineWidth = 6; ctx.shadowColor = '#ff7a2a'; ctx.shadowBlur = 14; ctx.beginPath(); ctx.moveTo(x0, 3);
  const n = 10; for (let i = 1; i <= n * k; i++) ctx.lineTo(lerp(x0, x1, i / n), 3 + (i % 2 ? -4 : 5)); ctx.stroke(); ctx.restore();
}
function drawSpike(x, w, h, tilt, blood) {
  if (h <= 1) return;
  const tx = x + tilt * h;
  ctx.beginPath(); ctx.moveTo(x - w / 2, 4); ctx.lineTo(tx, -h); ctx.lineTo(x + w / 2, 4); ctx.closePath();
  ctx.fillStyle = '#3a3440'; ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 4; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + w * .05, 4); ctx.lineTo(tx, -h); ctx.lineTo(x + w / 2, 4); ctx.closePath(); ctx.fillStyle = '#5a5262'; ctx.fill();
  if (blood) {
    ctx.strokeStyle = '#8a0a14'; ctx.lineCap = 'round';
    for (const [o, w2, L] of [[0, 7, .55], [.06, 4, .4]]) { ctx.lineWidth = w2; ctx.beginPath(); ctx.moveTo(lerp(x, tx, .8) + o * w, -h * .8); ctx.lineTo(lerp(x, tx, .8 - L * blood) + o * w, -h * (.8 - L * blood)); ctx.stroke(); }
  }
}
function drawHeart(x, y, r) {
  ctx.save(); ctx.translate(x, y); ctx.scale(r / 16, r / 16);
  ctx.fillStyle = '#7a0a14'; ctx.fillRect(-4, -21, 5, 9); ctx.fillRect(3, -19, 4, 7);
  ctx.beginPath(); ctx.moveTo(0, 14); ctx.bezierCurveTo(-18, 2, -16, -14, -6, -14); ctx.bezierCurveTo(-1, -14, 0, -9, 0, -7); ctx.bezierCurveTo(0, -9, 1, -14, 6, -14); ctx.bezierCurveTo(16, -14, 18, 2, 0, 14); ctx.closePath();
  ctx.fillStyle = '#a3101e'; ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.strokeStyle = '#5a0610'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-4, -12); ctx.quadraticCurveTo(-8, -2, -2, 6); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(-7, -7, 3, 4, 0, 0, 7); ctx.fill();
  ctx.restore();
}
function drawGiant(w, x, yb, a) {
  ctx.save(); ctx.globalAlpha *= a;
  const ok = w.wp >= 0 && !['bomb', 'shield', 'fist'].includes(WEAPONS[w.wp].cls) && WG[w.wp].img.complete && WG[w.wp].img.naturalWidth;
  ctx.translate(x, yb);
  if (ok) {
    const g = WG[w.wp], m = SPRITES.weapons[w.wp], s = 520 / Math.max(g.w, g.h);
    ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 20;
    ctx.rotate(Math.PI / 2 - Math.atan2(m.ty - m.gy, m.tx - m.gx)); ctx.drawImage(g.img, -m.tx * s, -m.ty * s, g.w * s, g.h * s);
  } else {
    ctx.fillStyle = '#6a625a'; ctx.strokeStyle = OL; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.roundRect(-100, -300, 200, 300, 46); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 4; for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-100 + i * 50, -12); ctx.lineTo(-100 + i * 50, -90); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,255,255,.15)'; ctx.fillRect(-80, -280, 30, 220);
  }
  ctx.restore();
}
function drawPuddle(x, r, t) {
  ctx.save(); ctx.translate(x, 3); ctx.scale(1, .25);
  ctx.fillStyle = '#3e6a12'; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
  ctx.fillStyle = '#6aa81e'; ctx.beginPath(); ctx.arc(-r * .15, -r * .1, r * .7, 0, 7); ctx.fill();
  ctx.strokeStyle = '#b6ff6a'; ctx.lineWidth = 3;
  for (let i = 0; i < 5; i++) { const ph = (t * .05 + i * .37) % 1; ctx.globalAlpha = 1 - ph; ctx.beginPath(); ctx.arc(Math.sin(i * 2.3) * r * .6, Math.cos(i * 1.7) * r * .4, 6 + ph * 10, 0, 7); ctx.stroke(); }
  ctx.restore();
}
function drawCritter(kind, x, y, s, ph, dir) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s * (dir < 0 ? -1 : 1), s);
  const f = Math.sin(ph);
  if (kind === 'scarab') {
    ctx.fillStyle = '#26361a'; ctx.strokeStyle = '#d8a93a'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(0, 0, 10, 7, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(200,230,255,.4)'; ctx.beginPath(); ctx.ellipse(-4, -6 - f * 3, 8, 3, -.5, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(4, -6 + f * 3, 8, 3, .5, 0, 7); ctx.fill();
  } else {
    ctx.fillStyle = kind === 'crow' ? '#141418' : '#1c1420';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-17, -12 * f - 3); ctx.lineTo(-7, 3); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(17, -12 * f - 3); ctx.lineTo(7, 3); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, 0, kind === 'crow' ? 9 : 6, 5, 0, 0, 7); ctx.fill();
    if (kind === 'crow') { ctx.fillStyle = '#d8a93a'; ctx.beginPath(); ctx.moveTo(8, -1); ctx.lineTo(15, 1); ctx.lineTo(8, 2); ctx.fill(); }
    else { ctx.fillStyle = '#ff2a2a'; ctx.fillRect(2, -2, 2, 2); ctx.beginPath(); ctx.moveTo(-3, -4); ctx.lineTo(-1, -9); ctx.lineTo(1, -4); ctx.fill(); }
  }
  ctx.restore();
}
function drawSwarm(E, v, w) {
  const C = exCache(E), t = E.t;
  if (!C.sw) { const r = srand(E.seed + 7); C.sw = []; for (let i = 0; i < 44; i++) C.sw.push({ ti: 34 + i * 1.6, R: 30 + r() * 85, w: (.07 + r() * .07) * (r() < .5 ? 1 : -1), ph: r() * 6.28, yo: 20 + r() * 190, sx: w.x - w.facing * (100 + r() * 300), sy: -500 - r() * 300, s: .8 + r() * .5 }); }
  for (let i = 0; i < C.sw.length; i++) {
    const b = C.sw[i]; if (t < b.ti) continue;
    const a = eIO(clamp((t - b.ti) / 28, 0, 1)), ox = v.x + Math.cos(b.ph + t * b.w) * b.R * 1.3, oy = v.y - b.yo + Math.sin(b.ph + t * b.w * 1.3) * b.R * .4;
    let x = lerp(b.sx, ox, a), y = lerp(b.sy, oy, a);
    if (t > 168) { const q = (t - 168) / 30; y -= q * q * 700; x += Math.sin(b.ph) * q * 300; }
    if (y < -1300) continue;
    drawCritter(E.v || 'bat', x, y, b.s, t * .9 + i * 2, -Math.sin(b.ph + t * b.w) * Math.sign(b.w));
  }
}
function execPose(f) {
  const E = G.exec; if (!E) return POSE.guard;
  const X = EX[E.k], t = Math.min(E.t, X.len);
  if (f.idx === E.w) return t < 24 ? walkPose(t * .26) : X.w(t, f);
  return X.v(t);
}
function startExec() {
  const w = G.f[G.winner], v = G.f[1 - G.winner], X = w.C.ex || ['behead', 'Executed'];
  G.exec = { k: X[0], n: X[1], v: X[2] || '', t: 0, w: w.idx, seed: (Math.random() * 1e9) | 0, ax: w.x };
  G.phase = 'exec'; G.phaseT = 0; G.slowT = 0;
  for (const f of G.f) { f.set('exec'); f.vx = 0; f.vy = 0; f.y = 0; f.onGround = true; f.trail = []; f.ghosts = []; f.buff = 0; f.dot = 0; f.inv = 0; }
  w.facing = Math.sign(v.x - w.x) || w.facing; v.facing = -w.facing;
  emit({ e: 'snd', s: 'special' }); emit({ e: 'flash', n: 5 });
}
function execStep() {
  const E = G.exec, X = EX[E.k], w = G.f[E.w], v = G.f[1 - E.w];
  if (E.t >= X.len) return;
  E.t++;
  if (E.t <= 24) w.x = lerp(E.ax, v.x - w.facing * X.gap, eIO(E.t / 24));
  if (X.wx) { const x = X.wx(E, w, v); if (x != null) w.x = x; }
  if (E.t === X.key) { G.slowT = 36; emit({ e: 'flash', n: 3 }); }
  X.upd(E, w, v);
  if (E.t >= X.len) { w.y = 0; G.wins[E.w]++; w.set('win'); G.phase = 'roundEnd'; G.phaseT = 0; G.executed = E.w; }
}
// each finisher: gap (winner distance), len (frames), w(t) winner pose, v(t) victim pose, upd (host: sounds/fx), draw (victim), front (drawn over both)
const EX = {
  behead: {
    gap: 128, len: 240,
    w(t, f) { const [a, b] = armed(f) ? [XP.hwind, XP.hstrike] : [MOVES.upper.wind, MOVES.upper.strike]; return kf(t, [[24, GD(f)], [40, a], [45, a], [50, b], [92, b], [130, GD(f)]]); },
    v(t) { return t < 50 ? VP.dizzy(t) : kf(t, [[50, VP.dizzy(50)], [58, VP.stiff(t)], [100, VP.stiff(t)], [118, VP.kneel], [134, VP.fallF]]); },
    head(t, J0) { return sim({ vx: -2.6, vy: -13, vr: -.25, py: J0.head[1], floor: -24, g: .75 }, t - 50); },
    upd(E, w, v) {
      const t = E.t;
      if (t === 44) sfx('whoosh2');
      if (t === 50) { sfx('slash2'); sfx('gore'); emit({ e: 'shake', a: 14 }); emit({ e: 'flash', n: 5 }); const J = Jof(this.v(50)), n = lw(v, J.neck[0], J.neck[1] - 6); bleed(n[0], n[1], 26, -v.facing, 6, 14); }
      if (t > 50 && t < 150 && t % 2 === 0) { const J = Jof(this.v(t)), n = lw(v, J.neck[0], J.neck[1]), k = 1 - (t - 50) / 100; bleed(n[0], n[1], Math.ceil(3 * k), -v.facing * .4, 2.5, 4 + 11 * k); }
      if (t > 50 && t < 96 && t % 3 === 0) { const J0 = Jof(this.v(50)), s = this.head(t, J0), h = lw(v, J0.head[0] + s.dx, J0.head[1] + s.dy); bleed(h[0], h[1], 1, 0, 1, 1); }
      if (t === 134) { sfx('down'); emit({ e: 'dust', x: v.x + v.facing * 50, n: 7 }); }
    },
    draw(E, v) {
      const t = E.t, f = vvOf(v), J = Jof(this.v(t));
      if (t < 50) return drawFighter(f, J, { face: 'hurt', noWeapon: 1 });
      drawFighter(f, J, { noHead: 1, stump: 1, noWeapon: 1 });
      const J0 = Jof(this.v(50)), s = this.head(t, J0);
      drawFighter(f, J0, { onlyHead: 1, face: 'ko', xf: { px: J0.head[0], py: J0.head[1], dx: s.dx, dy: s.dy, r: s.r } });
    }
  },
  bisect: {
    gap: 140, len: 240,
    w(t, f) { return kf(t, [[24, GD(f)], [38, MOVES.h1.wind], [45, MOVES.h1.wind], [50, MOVES.h1.strike], [100, MOVES.h1.strike], [140, GD(f)]]); },
    v(t) { return VP.dizzy(Math.min(t, 50)); },
    fall(t) { return eIn(clamp((t - 74) / 36, 0, 1)); },
    upd(E, w, v) {
      const t = E.t;
      if (t === 44) sfx('whoosh2');
      if (t === 50) { sfx('slash2'); sfx('gore'); emit({ e: 'shake', a: 16 }); emit({ e: 'flash', n: 6 }); for (let i = 0; i < 8; i++) { const p = lw(v, 4, -14 - i * 24); bleed(p[0], p[1], 3, i % 2 ? 1 : -1, 3, 5); } }
      if (t > 56 && t < 110 && t % 2 === 0) { const k = this.fall(t); for (const s of [1, -1]) { const p = lw(v, 4 + s * 140 * Math.sin(1.5 * k), -150 * Math.cos(1.5 * k) - 20); bleed(p[0], p[1], 2, s * v.facing * .6, 3, 6); } }
      if (t === 110) { sfx('down'); emit({ e: 'dust', x: v.x, n: 10, s: 1.2 }); emit({ e: 'shake', a: 9 }); bleed(v.x, -8, 30, 0, 8, 5); }
    },
    draw(E, v) {
      const t = E.t, f = vvOf(v);
      if (t < 50) return drawFighter(f, Jof(this.v(t)), { face: 'hurt', noWeapon: 1 });
      const C = exCache(E); if (!C.snap) C.snap = snapFighter(f, Jof(this.v(50)), '', fleshCut(4, -280, 4, 40, 7));
      const k = this.fall(t), sep = clamp((t - 50) / 22, 0, 1) * 3;
      drawPiece(v, C.snap, 4, -270, 136, 300, 26, 0, sep, 0, 1.5 * k);
      drawPiece(v, C.snap, -140, -270, 144, 300, -18, 0, -sep, 0, -1.5 * k);
    }
  },
  halve: {
    gap: 136, len: 240,
    w(t, f) { const [a, b] = armed(f) ? [MOVES.b3.wind, MOVES.b3.strike] : [MOVES.hkick.wind, MOVES.hkick.strike]; return kf(t, [[24, GD(f)], [40, a], [45, a], [50, b], [92, b], [130, GD(f)]]); },
    v(t) { return VP.dizzy(Math.min(t, 50)); },
    cy() { return Jof(this.v(50)).hip[1] - 10; },
    top(t) { const k = clamp((t - 64) / 30, 0, 1), cy = this.cy(); return { dx: -50 * eOut(k), dy: (-16 - cy) * eIn(k), r: -1.45 * eIn(k) }; },
    legs(t) { return -1.45 * eIn(clamp((t - 126) / 22, 0, 1)); },
    upd(E, w, v) {
      const t = E.t, cy = this.cy();
      if (t === 44) sfx('whoosh2');
      if (t === 50) { sfx('slash2'); sfx('gore'); emit({ e: 'shake', a: 15 }); emit({ e: 'flash', n: 6 }); const p = lw(v, 0, cy); bleed(p[0], p[1], 24, -v.facing, 7, 6); }
      if (t > 56 && t < 126 && t % 2 === 0) { const p = lw(v, 0, cy); bleed(p[0], p[1], 2, -v.facing * .3, 2, 9 * (1 - (t - 56) / 80) + 3); }
      if (t === 94) { sfx('down'); emit({ e: 'dust', x: v.x - v.facing * 60, n: 7 }); bleed(v.x - v.facing * 60, -10, 18, 0, 6, 4); }
      if (t === 148) { sfx('down'); emit({ e: 'dust', x: v.x - v.facing * 30, n: 6 }); }
    },
    draw(E, v) {
      const t = E.t, f = vvOf(v);
      if (t < 50) return drawFighter(f, Jof(this.v(t)), { face: 'hurt', noWeapon: 1 });
      const C = exCache(E), cy = this.cy();
      if (!C.snap) C.snap = snapFighter(f, Jof(this.v(50)), '', fleshCut(-140, cy, 140, cy, 7));
      const sep = clamp((t - 50) / 14, 0, 1) * 3, tp = this.top(t);
      drawPiece(v, C.snap, -140, cy, 280, 30 - cy, -16, 0, 0, 0, this.legs(t));
      drawPiece(v, C.snap, -140, -270, 280, cy + 270, 0, cy, tp.dx, tp.dy - sep, tp.r);
    }
  },
  shatter: {
    gap: 250, len: 270,
    wx(E, w, v) { const t = E.t; return t >= 96 && t <= 112 ? lerp(v.x - w.facing * 250, v.x - w.facing * 100, eIO((t - 96) / 16)) : null; },
    w(t, f) { const a = armed(f) ? MOVES.b3.wind : MOVES.hkick.wind, s = armed(f) ? MOVES.b3.strike : MOVES.hkick.strike; return kf(t, [[24, GD(f)], [36, MOVES.cast.wind], [46, MOVES.cast.strike], [92, MOVES.cast.strike], [98, POSE.dash], [108, a], [114, s], [150, s], [190, GD(f)]]); },
    v(t) { return t < 46 ? VP.dizzy(t) : VP.agony(46 + 30 * eOut(clamp((t - 46) / 44, 0, 1))); },
    upd(E, w, v) {
      const t = E.t, ice = E.v !== 'stone', c = ice ? '#bfefff' : '#9a968c';
      if (t === 46) sfx(ice ? 'freeze' : 'crush');
      if (t > 46 && t < 92 && t % 3 === 0) emit({ e: 'small', x: v.x + rnd(-40, 40), y: v.y - rnd(0, 230 * (t - 46) / 44), c });
      if (t === 114) { sfx('shatter'); emit({ e: 'shake', a: 18 }); emit({ e: 'flash', n: 6 }); emit({ e: 'boom', x: v.x, y: v.y - 140, r: 90, c }); for (let i = 0; i < 4; i++) emit({ e: 'small', x: v.x + rnd(-30, 30), y: v.y - rnd(40, 220), c }); bleed(v.x, v.y - 120, 10, -v.facing, 6, 8); }
      if (t === 132) sfx('bones');
    },
    draw(E, v) {
      const t = E.t, f = vvOf(v), ice = E.v !== 'stone', J = Jof(this.v(Math.min(t, 114))), filt = ice ? ICEF : STONEF;
      if (t < 114) {
        drawFighter(f, J, { face: 'hurt', noWeapon: 1 });
        const k = clamp((t - 46) / 44, 0, 1); if (k <= 0) return;
        const top = lerp(20, -270, k);
        drawFighter(f, J, { face: 'hurt', noWeapon: 1, filter: filt, clip: x => x.rect(-150, top, 300, 320) });
        if (ice) {
          ctx.save(); ctx.translate(v.x, v.y); ctx.scale(v.facing * S, S); ctx.beginPath(); ctx.rect(-150, top, 300, 320); ctx.clip();
          ctx.fillStyle = 'rgba(200,245,255,.3)'; ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(-62, -230, 132, 234, 18); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(-40, -200); ctx.lineTo(-20, -150); ctx.moveTo(30, -90); ctx.lineTo(50, -50); ctx.stroke(); ctx.restore();
        }
        return;
      }
      const C = exCache(E);
      if (!C.snap) C.snap = snapFighter(f, J, filt, ice ? x => { x.save(); x.scale(S, S); x.fillStyle = 'rgba(200,245,255,.35)'; x.beginPath(); x.roundRect(-62, -230, 132, 234, 18); x.fill(); x.restore(); } : null);
      if (!C.chunks) { const r = srand(E.seed); C.chunks = []; for (let cx = 0; cx < 4; cx++) for (let cy = 0; cy < 6; cy++) C.chunks.push({ x0: -66 + cx * 34, y0: -240 + cy * 40, w: 34, h: 40, vx: -(1 + r() * 6) + (cx - 1.5) * 1.2, vy: -(2 + r() * 9) * (1 - cy / 9), vr: (r() - .5) * .5 }); }
      for (const ch of C.chunks) { const s = sim({ vx: ch.vx, vy: ch.vy, vr: ch.vr, py: ch.y0 + ch.h / 2, floor: -14, g: .8 }, t - 114); drawPiece(v, C.snap, ch.x0, ch.y0, ch.w, ch.h, ch.x0 + ch.w / 2, ch.y0 + ch.h / 2, s.dx, s.dy, s.r); }
    }
  },
  incinerate: {
    gap: 240, len: 270,
    w(t, f) { return kf(t, [[24, GD(f)], [36, MOVES.sp_barrage.wind], [44, XP.raise], [52, XP.point], [150, XP.point], [190, GD(f)]]); },
    v(t) { if (t < 50) return VP.dizzy(t); if (t < 130) return VP.agony(t); return kf(t, [[130, VP.agony(130)], [150, VP.kneel]]); },
    cols(E) { return E.v === 'holy' ? ['#fff6c8', '#ffd84a'] : ['#ff7a1a', '#ffd34a']; },
    upd(E, w, v) {
      const t = E.t, [c1, c2] = this.cols(E);
      if (t === 52) { emit({ e: 'boom', x: v.x, y: v.y - 120, r: 110, c: c1 }); sfx('boom'); sfx('scream'); }
      if (t >= 52 && t < 175 && t % 2 === 0) emit({ e: 'flame', x: v.x + rnd(-45, 45), y: v.y - rnd(0, t < 150 ? 230 : 120), c: t % 4 ? c1 : c2 });
      if (t >= 52 && t < 150 && t % 9 === 0) sfx('burn');
      if (t >= 160 && t < 225 && t % 2 === 0) emit({ e: 'ash', x: v.x + rnd(-45, 45), y: v.y - rnd(0, 140 * (1 - (t - 160) / 65)) });
      if (t === 165) sfx('smoke');
    },
    draw(E, v) {
      const t = E.t, f = vvOf(v), J = Jof(this.v(Math.min(t, 160))), k = clamp((t - 52) / 90, 0, 1);
      const filt = k ? `brightness(${1 - .88 * k}) sepia(${.7 * k}) saturate(${1 - .6 * k})` : '';
      if (t < 160) return drawFighter(f, J, { face: 'hurt', noWeapon: 1, filter: filt });
      const kk = clamp((t - 160) / 60, 0, 1);
      if (kk < 1) drawFighter(f, J, { noWeapon: 1, face: 'ko', filter: filt, clip: x => x.rect(-150, lerp(-260, 10, kk), 300, 320) });
      drawAshPile(v, kk);
    }
  },
  explode: {
    gap: 96, len: 250,
    wx(E, w, v) { const t = E.t; return t >= 62 && t <= 84 ? lerp(v.x - w.facing * 96, v.x - w.facing * 190, eIO((t - 62) / 22)) : null; },
    w(t, f) { const [a, b] = armed(f) ? [MOVES.p1.wind, MOVES.bf.strike] : [MOVES.cross.wind, MOVES.cross.strike]; return kf(t, [[24, GD(f)], [38, a], [42, a], [46, b], [62, b], [84, GD(f)]]); },
    v(t) { return t < 46 ? VP.dizzy(t) : VP.scream(t); },
    swell(t) { const k = clamp((t - 50) / 60, 0, 1); return 1 + .28 * eIn(k) + Math.sin(t * 1.3) * .035 * k; },
    upd(E, w, v) {
      const t = E.t;
      if (t === 46) { sfx('hit'); emit({ e: 'spark', x: v.x - v.facing * 10, y: v.y - 140, d: -v.facing, c: '#ff6a5a' }); }
      if ([58, 74, 86, 95, 101, 105].includes(t)) sfx('heartbeat');
      if (t === 110) { sfx('boom'); sfx('gore'); emit({ e: 'boom', x: v.x, y: v.y - 120, r: 150, c: '#c0101a' }); emit({ e: 'shake', a: 26 }); emit({ e: 'flash', n: 8 }); bleed(v.x, v.y - 130, 60, 0, 12, 18); emit({ e: 'gib', x: v.x, y: v.y - 120, n: 16 }); }
    },
    draw(E, v) {
      const t = E.t, f = vvOf(v);
      if (t < 110) {
        const k = clamp((t - 50) / 60, 0, 1), s = this.swell(t);
        return drawFighter(f, Jof(this.v(t)), { face: 'hurt', noWeapon: 1, xf: { px: 0, py: -95, sx: s * (1 + .05 * k), sy: s }, filter: k ? `saturate(${1 + k}) brightness(${1 + .25 * k})` : '', glowCol: k > .35 ? '#ff2a2a' : null });
      }
      const C = exCache(E);
      if (!C.snap) C.snap = snapFighter(f, Jof(this.v(110)), 'saturate(1.5) brightness(.85)');
      if (!C.chunks) { const r = srand(E.seed); C.chunks = []; for (let cx = 0; cx < 5; cx++) for (let cy = 0; cy < 7; cy++) C.chunks.push({ x0: -70 + cx * 28, y0: -240 + cy * 34, w: 28, h: 34, vx: (cx - 2) * (.8 + r() * 1.8) + (r() - .5) * 3, vy: -(6 + r() * 14), vr: (r() - .5) * .8 }); }
      for (const ch of C.chunks) { const s = sim({ vx: ch.vx, vy: ch.vy, vr: ch.vr, py: ch.y0 + ch.h / 2, floor: -10, g: .85 }, t - 110); drawPiece(v, C.snap, ch.x0, ch.y0, ch.w, ch.h, ch.x0 + ch.w / 2, ch.y0 + ch.h / 2, s.dx, s.dy, s.r); }
    }
  },
  impale: {
    gap: 220, len: 270,
    w(t, f) { return kf(t, [[24, GD(f)], [38, MOVES.h1.wind], [44, MOVES.h1.wind], [50, MOVES.sp_eruption.strike], [150, MOVES.sp_eruption.strike], [190, GD(f)]]); },
    v(t) { return t < 64 ? VP.dizzy(t) : VP.limp; },
    lift(t) { return t < 64 ? 0 : 115 * eOut(clamp((t - 64) / 8, 0, 1)); },
    spk(t) { return t < 62 ? 0 : eOut(clamp((t - 62) / 7, 0, 1)); },
    upd(E, w, v) {
      const t = E.t;
      if (t === 50) { sfx('heavy'); emit({ e: 'shake', a: 10 }); }
      if (t > 50 && t < 62 && t % 2 === 0) emit({ e: 'dust', x: lerp(w.x, v.x, (t - 50) / 12), n: 2, s: .7 });
      if (t === 64) { sfx('impale'); emit({ e: 'shake', a: 22 }); emit({ e: 'flash', n: 5 }); const p = lw(v, 0, -250); bleed(p[0], p[1], 34, 0, 5, 12); }
      if (t > 70 && t % 5 === 0) { const p = lw(v, rnd(-8, 8), -190); bleed(p[0], p[1], 1, 0, .5, .5); }
    },
    draw(E, v, w) {
      const t = E.t, f = vvOf(v), L = this.lift(t), k = this.spk(t);
      if (t >= 50) drawCrack(w.x + w.facing * 60, v.x, clamp((t - 50) / 12, 0, 1));
      if (k > 0) { drawSpike(v.x - v.facing * 70, 34, 200 * k, -.28 * v.facing); drawSpike(v.x + v.facing * 80, 30, 150 * k, .3 * v.facing); }
      drawFighter(f, Jof(this.v(t)), { face: t < 64 ? 'hurt' : 'ko', noWeapon: 1, xf: { px: 0, py: -100, dy: -L, r: -.12 * k } });
    },
    front(E, v) { const t = E.t, k = this.spk(t); if (k > 0) drawSpike(v.x, 46, (this.lift(t) + 220) * S * k, 0, t > 64 ? clamp((t - 64) / 60, 0, 1) : 0); }
  },
  crush: {
    gap: 170, len: 240,
    w(t, f) { return kf(t, [[24, GD(f)], [34, MOVES.sp_barrage.wind], [42, XP.raise], [66, XP.raise], [72, MOVES.sp_eruption.strike], [150, MOVES.sp_eruption.strike], [190, GD(f)]]); },
    v(t) { return VP.dizzy(Math.min(t, 62)); },
    upd(E, w, v) {
      const t = E.t;
      if (t === 44) sfx('whoosh2');
      if (t === 62) { sfx('crush'); sfx('gore'); emit({ e: 'shake', a: 30 }); emit({ e: 'flash', n: 6 }); emit({ e: 'dust', x: v.x, n: 16, s: 1.6 }); bleed(v.x, -14, 50, 0, 13, 6); emit({ e: 'gib', x: v.x, y: -20, n: 8 }); }
    },
    draw(E, v) {
      const t = E.t, f = vvOf(v);
      if (t < 62) drawFighter(f, Jof(this.v(t)), { face: 'hurt', noWeapon: 1 });
      else drawFighter(f, Jof(this.v(62)), { face: 'ko', noWeapon: 1, xf: { px: 0, py: 0, sx: 1.6, sy: .1 } });
    },
    front(E, v, w) {
      const t = E.t; if (t < 40) return;
      const k = clamp((t - 40) / 22, 0, 1), a = t > 170 ? 1 - clamp((t - 170) / 30, 0, 1) : 1;
      if (a > 0) drawGiant(w, v.x, lerp(-1100, 0, eIn(k)) - (t > 170 ? (t - 170) * 10 : 0), a);
    }
  },
  soul: {
    gap: 240, len: 260,
    w(t, f) { return kf(t, [[24, GD(f)], [38, XP.point], [146, XP.point], [156, XP.fist], [200, XP.fist], [230, GD(f)]]); },
    v(t) { return t < 40 ? VP.dizzy(t) : VP.scream(t); },
    upd(E, w, v) {
      const t = E.t;
      if (t === 40) sfx('scream'); if (t === 46) sfx('drone');
      if (t === 146) { sfx('magic'); emit({ e: 'flash', n: 4 }); const h = limbWorld(w, fkFor(w), 'fh'); emit({ e: 'ring', x: h[0], y: h[1], r: 90, c: '#9fe8ff' }); }
      if (t >= 150 && t < 215 && t % 2 === 0) emit({ e: 'ash', x: v.x + rnd(-40, 40), y: v.y - rnd(0, 230 * (1 - (t - 150) / 65)), c: '#8a8a88' });
    },
    draw(E, v) {
      const t = E.t, f = vvOf(v), J = Jof(this.v(Math.min(t, 150))), k = clamp((t - 40) / 110, 0, 1);
      const filt = k ? `grayscale(${k}) brightness(${1 - .5 * k}) contrast(${1 + .3 * k})` : '';
      if (t < 150) return drawFighter(f, J, { face: 'hurt', noWeapon: 1, filter: filt, xf: { px: 0, py: 0, sx: 1 - .14 * k, sy: 1 - .05 * k } });
      const kk = clamp((t - 150) / 60, 0, 1);
      if (kk < 1) drawFighter(f, J, { face: 'ko', noWeapon: 1, filter: filt, clip: x => x.rect(-150, lerp(-260, 10, kk), 300, 320), xf: { px: 0, py: 0, sx: .86, sy: .95 } });
      drawDustPile(v.x, kk);
    },
    front(E, v, w) {
      const t = E.t; if (t < 48 || t >= 146) return;
      const s = clamp((t - 48) / 98, 0, 1), h = limbWorld(w, fkFor(w), 'fh');
      const g = { x: lerp(v.x, h[0], eIn(s)), y: lerp(v.y - 10, h[1] + 70 * (1 - s), eIn(s)) - Math.sin(s * Math.PI) * 60, facing: v.facing, ch: v.ch, sk: v.sk, wp: -1, hp: 1, state: 'x', t: 0, clk: v.clk };
      drawFighter(g, Jof(VP.reach(t)), { alpha: .6 * (1 - s * .4), filter: 'grayscale(1) brightness(2.3)', glowCol: '#9fe8ff', noWeapon: 1, face: 'hurt', xf: { px: 0, py: -100, sx: 1 - s * .8, sy: (1 - s * .8) * (1 + Math.sin(t * .4) * .06) } });
    }
  },
  lightning: {
    gap: 240, len: 250,
    w(t, f) { return kf(t, [[24, GD(f)], [36, MOVES.sp_barrage.wind], [42, XP.raise], [140, XP.raise], [175, GD(f)]]); },
    v(t) { return t < 40 ? VP.dizzy(t) : VP.agony(t * 1.5); },
    xr(t) { return t >= 40 && t <= 136 && (t - 40) % 12 < 5; },
    upd(E, w, v) {
      const t = E.t;
      if (t >= 40 && t <= 136 && (t - 40) % 12 === 0) { emit({ e: 'bolt', x: v.x, c: '#cfefff' }); sfx('thunder'); emit({ e: 'shake', a: 8 }); emit({ e: 'flash', n: 3 }); if (t === 52) sfx('scream'); }
      if (t === 136) { sfx('boom'); emit({ e: 'boom', x: v.x, y: v.y - 120, r: 120, c: '#cfefff' }); for (let i = 0; i < 20; i++) emit({ e: 'ash', x: v.x + rnd(-40, 40), y: v.y - rnd(20, 220) }); }
      if (t === 150) sfx('bones');
    },
    draw(E, v) {
      const t = E.t, f = vvOf(v), J = Jof(this.v(Math.min(t, 136)));
      if (t <= 136) {
        if (this.xr(t)) { drawFighter(f, J, { noWeapon: 1, face: 'hurt', filter: 'grayscale(1) brightness(2.2)', alpha: .35 }); drawSkeleton(v, J, 1, true); }
        else { const k = clamp((t - 40) / 96, 0, 1); drawFighter(f, J, { face: 'hurt', noWeapon: 1, filter: k ? `brightness(${1 - .75 * k}) sepia(${.5 * k})` : '' }); }
        return;
      }
      drawBonePile(v, clamp((t - 137) / 14, 0, 1));
    }
  },
  abyss: {
    gap: 230, len: 270,
    w(t, f) { return kf(t, [[24, GD(f)], [38, XP.pointDown], [220, XP.pointDown], [250, GD(f)]]); },
    v(t) { return t < 60 ? VP.dizzy(t) : VP.reach(t); },
    sink(t) { return 280 * eIn(clamp((t - 84) / 116, 0, 1)); },
    portal(t) { if (t < 44) return 0; if (t > 215) return 1 - clamp((t - 215) / 25, 0, 1); return eOut(clamp((t - 44) / 20, 0, 1)); },
    upd(E, w, v) {
      const t = E.t;
      if (t === 44) sfx('drone'); if (t === 84 || t === 140) sfx('scream');
      if (t === 202) { sfx('gore'); bleed(v.x, -6, 16, 0, 4, 9); }
      if (t > 50 && t < 210 && t % 6 === 0) emit({ e: 'smoke2', x: v.x + rnd(-120, 120), c: E.v === 'tentacles' ? '#0e2a2a' : '#1a0a24' });
    },
    draw(E, v) {
      const t = E.t, f = vvOf(v), pr = this.portal(t);
      if (pr > 0) drawPortal(v.x, pr, E.v);
      if (t < 205) drawFighter(f, Jof(this.v(t)), { face: 'hurt', noWeapon: 1, clip: x => x.rect(-220, -420, 440, 420), xf: { px: 0, py: 0, dy: this.sink(t) } });
    },
    front(E, v) { const t = E.t, pr = this.portal(t); if (pr > 0 && t > 54 && t < 230) drawTendrils(v, t, pr, E.v, this.sink(t)); }
  },
  melt: {
    gap: 240, len: 260,
    w(t, f) { return kf(t, [[24, GD(f)], [36, MOVES.throw.wind], [42, MOVES.throw.strike], [80, MOVES.throw.strike], [110, GD(f)]]); },
    v(t) { return t < 52 ? VP.dizzy(t) : VP.agony(t); },
    k(t) { return clamp((t - 52) / 130, 0, 1); },
    upd(E, w, v) {
      const t = E.t, k = this.k(t);
      if (t === 42) sfx('whoosh');
      if (t === 52) { sfx('sizzle'); sfx('scream'); for (let i = 0; i < 3; i++) emit({ e: 'small', x: v.x, y: v.y - 140, c: '#9aff4a' }); }
      if (t > 52 && t < 182 && t % 3 === 0) emit({ e: 'drip', x: v.x + rnd(-40, 40) * (1 + k), y: v.y - rnd(0, 210 * (1 - k)), c: t % 2 ? '#8aff4a' : '#5a8a1a' });
      if (t > 52 && t < 182 && t % 14 === 0) sfx('sizzle');
    },
    draw(E, v, w) {
      const t = E.t, f = vvOf(v), k = this.k(t);
      if (t >= 42 && t < 52) {
        const s = (t - 42) / 10, h = limbWorld(w, fkFor(w), 'fh'), x = lerp(h[0], v.x, s), y = lerp(h[1], v.y - 150, s) - Math.sin(s * Math.PI) * 80;
        ctx.save(); ctx.shadowColor = '#8aff4a'; ctx.shadowBlur = 20; ctx.fillStyle = '#8aff4a'; ctx.beginPath(); ctx.arc(x, y, 14, 0, 7); ctx.fill(); ctx.restore();
      }
      if (t >= 52) drawPuddle(v.x, 30 + 120 * eOut(k), t);
      if (t < 186) drawFighter(f, Jof(this.v(t)), { face: 'hurt', noWeapon: 1, filter: k ? `sepia(${k}) hue-rotate(${55 * k}deg) saturate(${1 + 1.5 * k}) brightness(${1 - .35 * k})` : '', xf: { px: 0, py: 0, sx: 1 + .8 * eIn(k), sy: 1 - .95 * eIn(k) } });
      if (t > 168) drawSkull(v.x + v.facing * 8, -10 + Math.sin(t * .08) * 3, .9, .4 * v.facing, clamp((t - 168) / 20, 0, 1));
    }
  },
  heart: {
    gap: 76, len: 260,
    wx(E, w, v) { const t = E.t; return t >= 86 && t <= 108 ? lerp(v.x - w.facing * 76, v.x - w.facing * 185, eIO((t - 86) / 22)) : null; },
    w(t, f) { return kf(t, [[24, GD(f)], [38, MOVES.cross.wind], [42, MOVES.cross.wind], [46, MOVES.cross.strike], [84, MOVES.cross.strike], [100, XP.hold], [158, XP.hold], [163, XP.squeeze], [190, XP.squeeze], [225, GD(f)]]); },
    look: P({ lean: .15, head: .95, fua: .35, ffa: .7, bua: .25, bfa: .6 }),
    v(t) { if (t < 46) return VP.dizzy(t); if (t < 84) return VP.stiff(t); return kf(t, [[84, VP.stiff(84)], [96, this.look], [128, this.look], [146, VP.kneel], [166, VP.fallF]]); },
    chest(v, J) { return lw(v, lerp(J.hip[0], J.neck[0], .62) + 4, lerp(J.hip[1], J.neck[1], .62)); },
    upd(E, w, v) {
      const t = E.t;
      if (t === 46) { sfx('gore'); sfx('heavy'); emit({ e: 'shake', a: 12 }); const c = this.chest(v, Jof(this.v(46))); bleed(c[0], c[1], 20, -v.facing, 6, 7); }
      if (t > 46 && t < 84 && t % 4 === 0) { const c = this.chest(v, Jof(this.v(t))); bleed(c[0], c[1], 2, -v.facing, 2, 3); }
      if (t === 84) { sfx('gore'); const c = this.chest(v, Jof(this.v(84))); bleed(c[0], c[1], 26, v.facing, 7, 8); }
      if (t > 84 && t < 160 && (t - 84) % 22 === 0) sfx('heartbeat');
      if (t > 86 && t < 140 && t % 4 === 0) { const c = this.chest(v, Jof(this.v(t))); bleed(c[0], c[1], 1, 0, 1, 1); }
      if (t === 163) { sfx('gore'); const h = limbWorld(w, fkFor(w), 'bh'); bleed(h[0], h[1], 34, 0, 6, 6); emit({ e: 'shake', a: 8 }); }
      if (t === 166) { sfx('down'); emit({ e: 'dust', x: v.x + v.facing * 50, n: 7 }); }
    },
    draw(E, v) {
      const t = E.t, f = vvOf(v), J = Jof(this.v(t));
      drawFighter(f, J, { face: t > 90 ? 'ko' : 'hurt', noWeapon: 1 });
      if (t >= 84 && t < 166) { const c = this.chest(v, J); ctx.fillStyle = '#3a0006'; ctx.strokeStyle = '#7a0a12'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(c[0], c[1], 10, 12, 0, 0, 7); ctx.fill(); ctx.stroke(); }
    },
    front(E, v, w) {
      const t = E.t; if (t < 84 || t >= 166) return;
      const h = limbWorld(w, fkFor(w), 'bh'), beat = 1 + Math.max(0, Math.sin(t * .28)) * .2, sq = t > 158 ? Math.max(0, 1 - (t - 158) / 6) : 1;
      if (sq > 0) drawHeart(h[0] + w.facing * 6, h[1] - 10, 24 * beat * sq);
    }
  },
  swarm: {
    gap: 240, len: 280,
    w(t, f) { return kf(t, [[24, GD(f)], [36, MOVES.sp_barrage.wind], [42, XP.raise], [170, XP.raise], [200, GD(f)]]); },
    v(t) { return t < 50 ? VP.dizzy(t) : VP.agony(t); },
    upd(E, w, v) {
      const t = E.t;
      if (t >= 40 && t < 170 && (t - 40) % 26 === 0) sfx('swarm');
      if (t === 60) sfx('scream');
      if (t > 70 && t < 160 && t % 3 === 0) { const p = lw(v, rnd(-30, 30), -rnd(20, 200)); bleed(p[0], p[1], 2, rnd(-1, 1), 3, 4); }
      if (t === 202) sfx('bones');
    },
    draw(E, v) {
      const t = E.t, f = vvOf(v), J = Jof(this.v(Math.min(t, 165))), k = clamp((t - 75) / 80, 0, 1);
      if (t < 200) { drawSkeleton(v, J, k); if (k < 1) drawFighter(f, J, { face: 'hurt', noWeapon: 1, alpha: 1 - k }); }
      else drawBonePile(v, clamp((t - 200) / 14, 0, 1));
    },
    front(E, v, w) { drawSwarm(E, v, w); }
  }
};
const EXKEY = { behead: 50, bisect: 50, halve: 50, shatter: 114, incinerate: 52, explode: 110, impale: 64, crush: 62, soul: 146, lightning: 136, abyss: 120, melt: 52, heart: 46, swarm: 120 };
for (const k in EXKEY) EX[k].key = EXKEY[k];
// ---------------------------------------------------------------- v3.8: helpers + props for the 45 new finishers
const fallK = (t, a, d) => clamp((t - a) / d, 0, 1);
function vdraw(v, J, o) { drawFighter(vvOf(v), J, Object.assign({ noWeapon: 1, face: 'hurt' }, o || {})); }
function inLocal(v, fn) { ctx.save(); ctx.translate(v.x, v.y); ctx.scale(v.facing * S, S); try { fn(); } finally { ctx.restore(); } }
function snapOnce(E, key, v, J, filter, extra) { const C = exCache(E); return C[key] || (C[key] = snapFighter(vvOf(v), J, filter, extra)); }
// a polygon-shaped piece of a frozen victim snapshot, moved/rotated about a pivot (all in victim-local units)
function drawPoly(v, snap, pts, px, py, dx, dy, r, alpha) {
  ctx.save(); ctx.translate(v.x, v.y); ctx.scale(v.facing * S, S); ctx.translate(px + dx, py + dy); if (r) ctx.rotate(r); ctx.translate(-px, -py);
  if (alpha != null) ctx.globalAlpha *= alpha;
  ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.closePath(); ctx.clip();
  ctx.drawImage(snap, 0, 0, 560, 600, -140, -270, 280, 300); ctx.restore();
}
function polyCentroid(p) { let x = 0, y = 0; for (let i = 0; i < p.length; i += 2) { x += p[i]; y += p[i + 1]; } return [x / (p.length / 2), y / (p.length / 2)]; }
function gridChunks(E, key, cols, rows, x0, y0, w, h, vel) {
  const C = exCache(E); if (C[key]) return C[key];
  const r = srand(E.seed + key.length * 131), out = [], cw = w / cols, ch = h / rows;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) out.push(Object.assign({ x0: x0 + i * cw, y0: y0 + j * ch, w: cw, h: ch, i, j }, vel(r, i, j, cols, rows)));
  return (C[key] = out);
}
function drawChunks(v, snap, chunks, tt) {
  for (const c of chunks) {
    const lt = tt - (c.delay || 0); if (c.hide != null && tt > c.hide) continue;
    const s = lt > 0 ? sim({ vx: c.vx, vy: c.vy, vr: c.vr, py: c.y0 + c.h / 2, floor: c.floor != null ? c.floor : -c.h / 2, g: c.g }, lt) : { dx: 0, dy: 0, r: 0 };
    drawPiece(v, snap, c.x0, c.y0, c.w, c.h, c.x0 + c.w / 2, c.y0 + c.h / 2, s.dx, s.dy, s.r, c.alpha);
  }
}
function torsoPt(J, k, off) { const a = J.lean; return [lerp(J.hip[0], J.neck[0], k) + Math.cos(a) * (off || 0), lerp(J.hip[1], J.neck[1], k) + Math.sin(a) * (off || 0)]; }
function wounds(v, J, pts, r, upto) {
  inLocal(v, () => { ctx.fillStyle = '#4a0006'; ctx.strokeStyle = '#a3101e'; ctx.lineWidth = 1.5;
    pts.forEach((q, i) => { if (upto != null && i >= upto) return; const p = q[0] === 'head' ? [J.head[0] + q[1], J.head[1] + q[2]] : torsoPt(J, q[0], q[1]); ctx.beginPath(); ctx.arc(p[0], p[1], r || 3.4, 0, 7); ctx.fill(); ctx.stroke(); }); });
}
function drawArrowAt(x, y, ang, L, stuck) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  if (stuck) { ctx.strokeStyle = OL; ctx.lineWidth = 4.5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(L, 0); ctx.stroke(); ctx.strokeStyle = '#a07a48'; ctx.lineWidth = 2.5; ctx.stroke(); ctx.fillStyle = '#e8e4dc'; for (const s2 of [-1, 1]) { ctx.beginPath(); ctx.moveTo(L - 10, 0); ctx.lineTo(L - 2, s2 * 7); ctx.lineTo(L + 4, s2 * 7); ctx.lineTo(L, 0); ctx.closePath(); ctx.fill(); } ctx.fillStyle = '#5a0610'; ctx.beginPath(); ctx.arc(0, 0, 3.5, 0, 7); ctx.fill(); ctx.restore(); return; }
  ctx.strokeStyle = OL; ctx.lineWidth = 4.5; ctx.beginPath(); ctx.moveTo(-3, 0); ctx.lineTo(L, 0); ctx.stroke(); ctx.strokeStyle = '#a07a48'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = '#d0402e'; ctx.beginPath(); ctx.moveTo(L - 2, 0); ctx.lineTo(L + 9, -6); ctx.lineTo(L + 5, 0); ctx.lineTo(L + 9, 6); ctx.closePath(); ctx.fill(); ctx.restore();
}
function drawBeam(x, w, col, a, top) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; const g = ctx.createLinearGradient(x - w, 0, x + w, 0);
  g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.3, col); g.addColorStop(.5, '#ffffff'); g.addColorStop(.7, col); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; const y0 = top == null ? -2400 : top; ctx.fillRect(x - w, y0, w * 2, -y0 + 8); ctx.restore();
}
function drawZap(x0, y0, x1, y1, col, w) {
  ctx.save(); ctx.shadowColor = col; ctx.shadowBlur = 16; ctx.lineCap = 'round';
  for (const [c, lw2] of [[col, w || 6], ['#fff', (w || 6) * .35]]) {
    ctx.strokeStyle = c; ctx.lineWidth = lw2; ctx.beginPath(); ctx.moveTo(x0, y0);
    for (let i = 1; i < 9; i++) { const k = i / 9; ctx.lineTo(lerp(x0, x1, k) + rnd(-14, 14), lerp(y0, y1, k) + rnd(-14, 14)); }
    ctx.lineTo(x1, y1); ctx.stroke();
  }
  ctx.restore();
}
function shapeFill(pts, fill, lw, stroke) { ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); if (lw !== 0) { ctx.lineWidth = lw || 4; ctx.strokeStyle = stroke || OL; ctx.stroke(); } }
function rrect(x, y, w, h, r, fill, lw) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fillStyle = fill; ctx.fill(); if (lw !== 0) { ctx.lineWidth = lw || 4; ctx.strokeStyle = OL; ctx.stroke(); } }
// world-space props ---------------------------------------------------------
function propGuillotine(v, k, t, layer, J) {
  inLocal(v, () => {
    const nx = J.neck[0], ny = J.neck[1], off = -900 * (1 - k);
    ctx.translate(nx, off);
    if (layer === 'back') { for (const x of [-48, 48]) rrect(x - 8, -270, 16, 270, 3, '#5a3a22'); rrect(-60, -282, 120, 20, 4, '#4a2e1a'); return; }
    const by = t < 90 ? -255 : lerp(-255, ny - 14, eIn(fallK(t, 90, 6)));
    shapeFill([-40, by, 40, by - 14, 40, by + 22, -40, by + 34], '#c8ccd4', 3);
    rrect(-42, by - 30, 84, 18, 3, '#3a3a40', 3);
    rrect(-48, ny - 8, 96, 16, 4, '#6a4a2e', 3);
  });
}
function propCauldron(x, rise, t) {
  ctx.save(); ctx.translate(x, 0);
  const h = 170 * rise;
  for (let i = 0; i < 5; i++) { ctx.fillStyle = i % 2 ? '#ff8a2a' : '#ffd34a'; const fx = -70 + i * 35, fh = 30 + Math.sin(t * .4 + i) * 10; ctx.beginPath(); ctx.moveTo(fx - 14, 0); ctx.quadraticCurveTo(fx, -fh, fx + 14, 0); ctx.fill(); }
  ctx.beginPath(); ctx.ellipse(0, -h * .55, 135, h * .55, 0, 0, Math.PI); ctx.lineTo(-135, -h * .55); ctx.closePath();
  ctx.fillStyle = '#26262c'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = OL; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(-100, -h * .5, 26, h * .4);
  ctx.beginPath(); ctx.ellipse(0, -h * .55 - 2, 140, 22 * rise, 0, 0, 7); ctx.fillStyle = '#3a3a42'; ctx.fill(); ctx.stroke();
  ctx.restore();
}
function cauldronSoup(x, rise, t) {
  const h = 170 * rise; ctx.save(); ctx.translate(x, -h * .55 - 2);
  ctx.beginPath(); ctx.ellipse(0, 0, 128, 16 * rise, 0, 0, 7); ctx.fillStyle = '#7a3a12'; ctx.fill();
  ctx.strokeStyle = '#d0702a'; ctx.lineWidth = 3;
  for (let i = 0; i < 6; i++) { const ph = (t * .05 + i * .29) % 1; ctx.globalAlpha = 1 - ph; ctx.beginPath(); ctx.arc(Math.sin(i * 2.1) * 90, 0, 5 + ph * 12, 0, 7); ctx.stroke(); }
  ctx.restore();
}
function propAnchor(x, y, a) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a || 0);
  rrect(-10, -240, 20, 230, 5, '#4a4e58', 5); rrect(-46, -228, 92, 18, 6, '#4a4e58', 5);
  ctx.beginPath(); ctx.arc(0, -258, 20, 0, 7); ctx.lineWidth = 9; ctx.strokeStyle = OL; ctx.stroke(); ctx.lineWidth = 5; ctx.strokeStyle = '#6a6e78'; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-90, -70); ctx.quadraticCurveTo(-80, 0, 0, -6); ctx.quadraticCurveTo(80, 0, 90, -70);
  ctx.lineWidth = 22; ctx.strokeStyle = OL; ctx.stroke(); ctx.lineWidth = 14; ctx.strokeStyle = '#4a4e58'; ctx.stroke();
  for (const sx of [-1, 1]) shapeFill([sx * 90, -70, sx * 110, -95, sx * 72, -82], '#5a5e68', 4);
  ctx.restore();
}
function propChain(x0, y0, x1, y1) {
  ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = OL; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  ctx.strokeStyle = '#8a8e98'; ctx.lineWidth = 6; ctx.setLineDash([12, 6]); ctx.stroke(); ctx.restore();
}
function propRock(x, h, w, side) {
  const pts = [x - w / 2, 4, x - w / 2 + 6, -h * .7, x - w * .2, -h, x + w * .3, -h * .92, x + w / 2, -h * .6, x + w / 2 - 4, 4];
  shapeFill(pts, '#5a5048', 5); shapeFill([x + side * w * .1, 4, x - w * .2, -h, x + w * .3, -h * .92, x + w / 2 * side, -h * .6, x + side * w / 2, 4], '#6e6258', 0);
}
function propFoot(x, yb, a) {
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, yb);
  rrect(-150, -90, 300, 92, 40, '#9ad0ea', 6); rrect(-70, -520, 140, 450, 40, '#9ad0ea', 6);
  for (let i = 0; i < 4; i++) rrect(80 + i * 4 - 150 * 0, -86 + i * 22, 70 - i * 8, 22, 10, '#b8e2f4', 4);
  ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fillRect(-50, -500, 26, 420); ctx.restore();
}
function propPress(x, yb) {
  ctx.save(); ctx.translate(x, yb);
  rrect(-34, -2400, 68, 2400 - 120, 6, '#6a6e78', 5); ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.fillRect(-20, -2390, 10, 2260);
  rrect(-130, -124, 260, 124, 10, '#3a3e48', 6); ctx.fillStyle = '#d8a93a'; for (let i = 0; i < 6; i++) ctx.fillRect(-120 + i * 44, -40, 22, 14);
  ctx.restore();
}
function propSword(x, ytip, a) {
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, ytip); ctx.shadowColor = '#fff2b0'; ctx.shadowBlur = 30;
  shapeFill([0, 0, -26, -60, -26, -620, 26, -620, 26, -60], '#f8f4ff', 5); shapeFill([0, -20, -8, -70, -8, -600, 8, -600, 8, -70], '#ffffff', 0);
  rrect(-90, -650, 180, 30, 10, '#ffd84a', 5); rrect(-16, -770, 32, 120, 8, '#d8a93a', 5); ctx.beginPath(); ctx.arc(0, -786, 22, 0, 7); ctx.fillStyle = '#ffd84a'; ctx.fill(); ctx.stroke();
  ctx.restore();
}
function propUFO(x, y, t) {
  ctx.save(); ctx.translate(x, y + Math.sin(t * .1) * 6);
  ctx.beginPath(); ctx.ellipse(0, -30, 70, 50, 0, Math.PI, 0); ctx.fillStyle = 'rgba(170,240,255,.75)'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = OL; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(0, 0, 190, 42, 0, 0, 7); ctx.fillStyle = '#8a94a8'; ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(0, 12, 120, 18, 0, 0, 7); ctx.fillStyle = '#4a5468'; ctx.fill();
  for (let i = 0; i < 7; i++) { ctx.fillStyle = (Math.floor(t / 6) + i) % 2 ? '#ffe94a' : '#62ffd8'; ctx.beginPath(); ctx.arc(-150 + i * 50, 4, 8, 0, 7); ctx.fill(); }
  ctx.restore();
}
function propJaw(x, open, rise, upper) {
  ctx.save(); ctx.translate(x, 30 - 330 * rise); const s = upper ? -1 : 1;
  ctx.rotate(s * -open);
  const body = upper ? [-170, 0, -150, -150, 40, -210, 200, -150, 230, 0] : [-170, 0, -140, 90, 60, 120, 220, 70, 230, 0];
  shapeFill(body, '#7a1e1e', 6);
  ctx.fillStyle = '#f4ecd8'; ctx.strokeStyle = OL; ctx.lineWidth = 2.5;
  for (let i = 0; i < 9; i++) { const tx = -140 + i * 42; ctx.beginPath(); ctx.moveTo(tx, 0); ctx.lineTo(tx + 14, upper ? 42 : -42); ctx.lineTo(tx + 28, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  if (upper) { ctx.save(); ctx.shadowColor = '#ffd84a'; ctx.shadowBlur = 16; ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.ellipse(110, -150, 26, 12, -.3, 0, 7); ctx.fill(); ctx.restore(); }
  ctx.restore();
}
function propBox(v, a) {
  inLocal(v, () => { ctx.globalAlpha *= a; const draw = () => { ctx.beginPath(); ctx.roundRect(-66, -150, 136, 152, 8); };
    draw(); ctx.fillStyle = '#5a2a8a'; ctx.fill(); ctx.save(); draw(); ctx.clip();
    ctx.fillStyle = '#3aa84a'; for (let i = -3; i < 5; i++) { ctx.save(); ctx.translate(i * 40, -75); ctx.rotate(.6); ctx.fillRect(-8, -150, 16, 300); ctx.restore(); }
    ctx.fillStyle = '#ffd84a'; for (const [x, y] of [[-36, -120], [30, -40], [-20, -30], [40, -110]]) { ctx.beginPath(); for (let k = 0; k < 10; k++) { const r2 = k % 2 ? 5 : 12, an = k * Math.PI / 5; ctx.lineTo(x + Math.cos(an) * r2, y + Math.sin(an) * r2); } ctx.fill(); }
    ctx.restore(); draw(); ctx.lineWidth = 5; ctx.strokeStyle = OL; ctx.stroke(); });
}
function propPumpkin(cx, cy, s, glowK) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
  rrect(-5, -60, 10, 20, 3, '#4a6a2a', 3);
  for (const [ox, c] of [[-22, '#c8601e'], [22, '#d86a22'], [0, '#e8782a']]) { ctx.beginPath(); ctx.ellipse(ox, 0, 30, 42, 0, 0, 7); ctx.fillStyle = c; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = OL; ctx.stroke(); }
  ctx.save(); ctx.shadowColor = '#ffb030'; ctx.shadowBlur = 20 * glowK; ctx.fillStyle = glowK > .5 ? '#ffe070' : '#ffb030';
  for (const ex of [-16, 16]) { ctx.beginPath(); ctx.moveTo(ex - 10, -4); ctx.lineTo(ex, -20); ctx.lineTo(ex + 10, -4); ctx.closePath(); ctx.fill(); }
  ctx.beginPath(); ctx.moveTo(-26, 12); for (let i = 0; i <= 8; i++) ctx.lineTo(-26 + i * 6.5, i % 2 ? 22 : 12); ctx.lineTo(26, 26); ctx.lineTo(-26, 26); ctx.closePath(); ctx.fill();
  ctx.restore(); ctx.restore();
}
function propDoll(x, y, pins) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = '#b89a6a'; ctx.strokeStyle = OL; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(0, -18, 9, 0, 7); ctx.fill(); ctx.stroke(); rrect(-7, -10, 14, 20, 4, '#b89a6a', 2.5);
  for (const [lx, ly, a] of [[-9, -6, -.9], [9, -6, .9], [-4, 12, -.2], [4, 12, .2]]) { ctx.save(); ctx.translate(lx, ly); ctx.rotate(a); rrect(-2.5, 0, 5, 12, 2, '#b89a6a', 2); ctx.restore(); }
  ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-4, -20); ctx.lineTo(-1, -17); ctx.moveTo(-1, -20); ctx.lineTo(-4, -17); ctx.moveTo(2, -20); ctx.lineTo(5, -17); ctx.moveTo(5, -20); ctx.lineTo(2, -17); ctx.stroke();
  const P2 = [[0, -2, -2.4], [-9, -6, -1.6], [4, 14, .5], [0, -20, -1.2]];
  for (let i = 0; i < pins; i++) { const [px, py, a] = P2[i]; ctx.strokeStyle = '#d8d8e0'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + Math.cos(a) * 18, py + Math.sin(a) * 18); ctx.stroke(); ctx.fillStyle = '#d0202a'; ctx.beginPath(); ctx.arc(px + Math.cos(a) * 18, py + Math.sin(a) * 18, 3, 0, 7); ctx.fill(); }
  ctx.restore();
}
function propSerpent(pts, w, col) {
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.shadowColor = col; ctx.shadowBlur = 18;
  for (const [c, lw2] of [[OL, w + 8], [col, w], ['#fff6c8', w * .3]]) { ctx.strokeStyle = c; ctx.lineWidth = lw2; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (const p of pts) ctx.lineTo(p[0], p[1]); ctx.stroke(); }
  const h = pts[pts.length - 1], h0 = pts[pts.length - 2] || h, a = Math.atan2(h[1] - h0[1], h[0] - h0[0]);
  ctx.translate(h[0], h[1]); ctx.rotate(a); shapeFill([-10, -26, 60, -14, 78, 0, 60, 14, -10, 26], col, 5);
  ctx.fillStyle = '#ff2a2a'; ctx.beginPath(); ctx.arc(30, -10, 5, 0, 7); ctx.fill();
  shapeFill([-6, -22, -40, -50, -20, -18], '#fff6c8', 3); ctx.restore();
}
function propPistol(J, f) {
  const h = limbWorld(f, J, 'fh'), e = limbWorld(f, J, 'fe'), a = Math.atan2(h[1] - e[1], h[0] - e[0]);
  ctx.save(); ctx.translate(h[0], h[1]); ctx.rotate(a); rrect(0, -9, 46, 14, 3, '#2a2a30', 3); rrect(2, 2, 12, 20, 3, '#3a2a1e', 3); ctx.restore();
}
function waterLayer(level, t, cx) {
  if (level >= 0) return;
  ctx.save(); ctx.globalAlpha = .55; ctx.fillStyle = '#1a6aa8'; ctx.beginPath(); ctx.moveTo(cx - 2600, 10);
  for (let x = -2600; x <= 2600; x += 40) ctx.lineTo(cx + x, level + Math.sin(x * .02 + t * .12) * 8);
  ctx.lineTo(cx + 2600, 10); ctx.closePath(); ctx.fill();
  ctx.globalAlpha = .8; ctx.strokeStyle = '#bfe8ff'; ctx.lineWidth = 4; ctx.beginPath();
  for (let x = -2600; x <= 2600; x += 40) ctx.lineTo(cx + x, level + Math.sin(x * .02 + t * .12) * 8); ctx.stroke(); ctx.restore();
}
function sandMound(x, h, w) { if (h <= 0) return; ctx.save(); ctx.fillStyle = '#c8a060'; ctx.strokeStyle = '#7a5a30'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(x, 4, w, h, 0, Math.PI, 0); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#e0bc7a'; ctx.beginPath(); ctx.ellipse(x - w * .25, -h * .45, w * .35, h * .3, 0, 0, 7); ctx.fill(); ctx.restore(); }
function scorch(x, r, glow) { ctx.save(); ctx.translate(x, 3); ctx.scale(1, .24); ctx.fillStyle = '#1a120c'; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); if (glow) { ctx.strokeStyle = glow; ctx.lineWidth = 8; ctx.shadowColor = glow; ctx.shadowBlur = 20; ctx.stroke(); } ctx.restore(); }
function shoesLeft(v) { inLocal(v, () => { for (const x of [-12, 14]) rrect(x - 8, -14, 24, 14, 5, '#2a2a2e', 3); ctx.fillStyle = 'rgba(120,120,120,.5)'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(rnd(-14, 18), -26 - i * 14, 6 + i * 3, 0, 7); ctx.fill(); } }); }
function bonesAt(v, dy) { ctx.save(); ctx.translate(0, dy || 0); drawBonePile(v, 1); ctx.restore(); }
// poses used by several finishers
const PD1 = PC({ lean: .8, head: .35, fua: .95, ffa: .55, bua: -.5, bfa: .7, wa: .8 }), PD2 = PC({ lean: .75, head: .3, fua: -.3, ffa: 1.1, bua: .85, bfa: .45, wa: .2 });
const PRAISE2 = PC({ lean: -.15, head: -.3, fua: 3.0, ffa: 3.3, bua: 2.9, bfa: 3.2, wa: 3.2 }), PSLAM = PC({ lean: 1.0, head: .4, fua: .8, ffa: .6, bua: .8, bfa: .6, wa: .6 });
const GRABHI = P({ lean: .15, fua: 2.0, ffa: 2.4, bua: 1.9, bfa: 2.3, wa: 2.2 });
const CHOKE = t => P({ lean: .3 + Math.sin(t * .8) * .06, head: -.3 + Math.sin(t * 1.1) * .15, fua: 2.1, ffa: 3.7, bua: 2.0, bfa: 3.6, dx: Math.sin(t * 1.7) * 2 });
const BROKEN = P({ plant: false, hy: -20, rot: -1.57, lean: 0, head: 1.2, fth: 1.3, fsh: -2.5, bth: -.9, bsh: 1.6, fua: 3.8, ffa: 1.0, bua: -1.4, bfa: 2.6 });
const UPSIDE = t => P({ plant: false, hy: -60, rot: Math.PI, head: .2, fua: 2.9 + Math.sin(t * .5) * .2, ffa: 3.0, bua: 2.7, bfa: 3.1, fth: .2 + Math.sin(t * .9) * .25, fsh: -.3, bth: -.2 + Math.cos(t * .8) * .25, bsh: -.3 });
const DOWNB = POSE.down;
// ---------------------------------------------------------------- v3.8 finishers (part 1)
Object.assign(EX, {
  groundpound: { gap: 70, len: 250, key: 172,
    w(t, f) {
      if (t < 46) return kf(t, [[24, GD(f)], [32, MOVES.cross.wind], [38, MOVES.cross.strike], [46, PD1]]);
      if (t < 160) { const ph = (t - 46) % 16; return ph < 8 ? mix(PD2, PD1, eOut(ph / 8)) : mix(PD1, PD2, eOut((ph - 8) / 8)); }
      return kf(t, [[160, PD1], [168, PRAISE2], [172, PSLAM], [205, PSLAM], [235, GD(f)]]);
    },
    v(t) { return t < 32 ? VP.dizzy(t) : kf(t, [[32, VP.dizzy(32)], [46, DOWNB]]); },
    upd(E, w, v) {
      const t = E.t;
      if (t > 40 && t <= 56) w.x = lerp(v.x - w.facing * 70, v.x + w.facing * 40, eIO((t - 40) / 16));
      if (t === 38) { sfx('heavy'); emit({ e: 'shake', a: 10 }); emit({ e: 'dust', x: v.x, n: 6 }); }
      const J = Jof(DOWNB), hd = lw(v, J.head[0], J.head[1]);
      if (t >= 62 && t < 160 && (t - 62) % 8 === 0) { sfx('hit'); emit({ e: 'shake', a: 5 }); bleed(hd[0], hd[1], 4, rnd(-1, 1), 4, 6); }
      if (t === 172) { sfx('crush'); sfx('gore'); emit({ e: 'shake', a: 26 }); emit({ e: 'flash', n: 4 }); bleed(hd[0], hd[1], 40, 0, 9, 12); emit({ e: 'gib', x: hd[0], y: hd[1], n: 8 }); emit({ e: 'dust', x: hd[0], n: 10, s: 1.4 }); }
    },
    draw(E, v) { const t = E.t, J = Jof(this.v(t)); vdraw(v, J, t < 172 ? { face: t > 40 ? 'ko' : 'hurt' } : { noHead: 1, stump: 1 }); }
  },
  guillotine: { gap: 260, len: 260, key: 96,
    KN: PC({ lean: 1.05, head: .05, fua: -.45, ffa: -.2, bua: -.55, bfa: -.3, fth: 1.5, fsh: -1.5, bth: .15, bsh: -2.6 }),
    w(t, f) { return kf(t, [[24, GD(f)], [36, XP.raise], [88, XP.raise], [96, XP.pointDown], [150, XP.pointDown], [190, GD(f)]]); },
    v(t) { if (t < 40) return VP.dizzy(t); if (t < 130) return kf(t, [[40, VP.dizzy(40)], [56, this.KN]]); return kf(t, [[130, this.KN], [148, VP.fallF]]); },
    upd(E, w, v) {
      const t = E.t, J0 = Jof(this.v(96));
      if (t === 40) sfx('whoosh2'); if (t === 56) { sfx('heavy'); emit({ e: 'shake', a: 10 }); emit({ e: 'dust', x: v.x, n: 8 }); }
      if (t === 90) sfx('chain');
      if (t === 96) { sfx('slash2'); sfx('gore'); emit({ e: 'shake', a: 16 }); const n = lw(v, J0.neck[0], J0.neck[1]); bleed(n[0], n[1], 26, v.facing, 6, 8); }
      if (t > 96 && t < 150 && t % 3 === 0) { const n = lw(v, J0.neck[0], J0.neck[1]); bleed(n[0], n[1], 2, v.facing, 3, 4); }
      if (t === 148) sfx('down');
    },
    draw(E, v) {
      const t = E.t, J = Jof(this.v(t)), J0 = Jof(this.v(96)), k = eOut(fallK(t, 40, 16));
      if (k > 0) propGuillotine(v, k, t, 'back', J0);
      if (t < 96) vdraw(v, J);
      else {
        vdraw(v, J, { noHead: 1, stump: 1 });
        const s = sim({ vx: 2.4, vy: -3, vr: .22, py: J0.head[1], floor: -24, g: .7 }, t - 96);
        drawFighter(vvOf(v), J0, { onlyHead: 1, face: 'ko', xf: { px: J0.head[0], py: J0.head[1], dx: s.dx, dy: s.dy, r: s.r } });
      }
    },
    front(E, v) { const t = E.t, k = eOut(fallK(t, 40, 16)); if (k > 0) propGuillotine(v, k, t, 'front', Jof(this.v(96))); }
  },
  cauldron: { gap: 170, len: 260, key: 78,
    w(t, f) { return kf(t, [[24, GD(f)], [34, XP.raise], [60, XP.raise], [70, XP.pointDown], [130, XP.pointDown], [160, GD(f)], [200, POSE.win]]); },
    v(t) { return t < 50 ? VP.dizzy(t) : VP.reach(t); },
    dy(t) { if (t < 50) return 0; if (t < 68) return -270 * eOut(fallK(t, 50, 18)); if (t < 78) return lerp(-270, 20, eIn(fallK(t, 68, 10))); return lerp(20, 200, eIn(fallK(t, 78, 50))); },
    upd(E, w, v) {
      const t = E.t;
      if (t === 32) { sfx('heavy'); emit({ e: 'dust', x: v.x, n: 10 }); }
      if (t >= 36 && t % 3 === 0) emit({ e: 'flame', x: v.x + rnd(-100, 100), y: -8, c: t % 2 ? '#ff8a2a' : '#ffd34a' });
      if (t >= 60 && t % 8 === 0) emit({ e: 'smoke2', x: v.x + rnd(-80, 80), c: '#e8e4dc' });
      if (t === 78) { sfx('sizzle'); sfx('scream'); for (let i = 0; i < 4; i++) emit({ e: 'small', x: v.x + rnd(-60, 60), y: -230, c: '#d0702a' }); emit({ e: 'shake', a: 8 }); }
      if (t > 80 && t < 200 && t % 14 === 0) sfx('sizzle');
    },
    rise(t) { return eOut(fallK(t, 30, 18)); },
    draw(E, v) {
      const t = E.t, rim = -170 * this.rise(t) * .55 / S;
      if (t < 130) drawFighter(vvOf(v), Jof(this.v(t)), { noWeapon: 1, face: 'hurt', clip: t >= 72 ? (x => x.rect(-300, -900, 600, 900 + rim)) : null, xf: { px: 0, py: 0, dy: this.dy(t) } });
    },
    front(E, v) {
      const t = E.t, r = this.rise(t); if (r <= 0) return;
      propCauldron(v.x, r, t); cauldronSoup(v.x, r, t);
      if (t > 150) { const b = Math.sin(t * .09) * 4, y = -170 * r * .55 - 8; drawSkull(v.x + 20, y + b, .9, .3 + Math.sin(t * .05) * .2, fallK(t, 150, 20)); ctx.save(); ctx.translate(v.x - 50, y - b); ctx.rotate(.5); boneShape(40); ctx.restore(); }
    }
  },
  arrows: { gap: 280, len: 250, key: 116,
    PTS: [[.35, 4], [.6, -5], [.8, 6], [.45, 12], [.2, -3], [.7, -1], [.55, 8]],
    w(t, f) { if (t < 34) return kf(t, [[24, GD(f)], [34, MOVES.draw.wind]]); if (t < 122) return (t - 34) % 12 < 6 ? MOVES.draw.strike : MOVES.draw.wind; return kf(t, [[122, MOVES.draw.strike], [160, GD(f)]]); },
    shot(i) { return 40 + i * 12; },
    v(t) { if (t < 46) return VP.dizzy(t); const n = clamp(Math.floor((t - 46) / 12) + 1, 0, 7); const s = P({ lean: -.12 - .06 * n, head: -.15, fua: .7, ffa: 1.0, bua: .2, bfa: .7, dx: -2 * n }); return t < 116 ? s : kf(t, [[116, s], [124, P({ lean: -.5, head: -.9, fua: 2.4, ffa: 2.6, bua: 2.0, bfa: 2.4, dx: -16 })], [140, DOWNB]]); },
    upd(E, w, v) {
      const t = E.t;
      for (let i = 0; i < 8; i++) { if (t === this.shot(i)) sfx('bow'); if (t === this.shot(i) + 6) { sfx(i === 7 ? 'gore' : 'cut'); const J = Jof(this.v(t)), p = i === 7 ? [J.head[0], J.head[1]] : torsoPt(J, this.PTS[i][0], this.PTS[i][1]), q = lw(v, p[0], p[1]); bleed(q[0], q[1], i === 7 ? 14 : 5, -v.facing, 3, 5); emit({ e: 'shake', a: i === 7 ? 10 : 3 }); } }
      if (t === 140) { sfx('down'); emit({ e: 'dust', x: v.x - v.facing * 60, n: 8 }); }
    },
    draw(E, v) {
      const t = E.t, J = Jof(this.v(t)), n = clamp(Math.floor((t - 46) / 12) + 1, 0, 8);
      vdraw(v, J, { face: t >= 122 ? 'ko' : 'hurt' });
      inLocal(v, () => { for (let i = 0; i < Math.min(n, 7); i++) { const p = torsoPt(J, this.PTS[i][0], this.PTS[i][1]); drawArrowAt(p[0], p[1], J.lean + (i % 3 - 1) * .2, 30, 1); } if (n >= 8) drawArrowAt(J.head[0] + 6, J.head[1], J.headA - .2, 30, 1); });
    },
    front(E, v, w) {
      const t = E.t;
      for (let i = 0; i < 8; i++) { const s0 = this.shot(i); if (t < s0 || t >= s0 + 6) continue;
        const Jw = fkFor(w), a = limbWorld(w, Jw, 'fh'), Jv = Jof(this.v(s0 + 6)), p = i === 7 ? Jv.head : torsoPt(Jv, this.PTS[i][0], this.PTS[i][1]), b = lw(v, p[0], p[1]), k = (t - s0) / 6;
        ctx.save(); ctx.translate(lerp(a[0], b[0], k), lerp(a[1], b[1], k)); ctx.scale(S, S); drawArrowAt(0, 0, Math.atan2(b[1] - a[1], b[0] - a[0]), 34); ctx.restore(); }
    }
  },
  stabfrenzy: { gap: 105, len: 240, key: 124,
    wx(E, w, v) { if (E.t > 140) return v.x - w.facing * (105 + 90 * eIO(fallK(E.t, 140, 20))); },
    w(t, f) { if (t < 40) return kf(t, [[24, GD(f)], [40, MOVES.k1.wind]]); if (t < 132) return (t - 40) % 6 < 3 ? MOVES.k1.strike : MOVES.k2.wind; return kf(t, [[132, MOVES.k1.wind], [150, GD(f)], [170, XP.raise], [190, GD(f)]]); },
    v(t) { if (t < 40) return VP.dizzy(t); if (t < 132) return VP.stiff(t); return kf(t, [[132, VP.stiff(132)], [150, VP.kneel], [168, VP.fallF]]); },
    pts(E) { const C = exCache(E); if (!C.st) { const r = srand(E.seed + 3); C.st = []; for (let i = 0; i < 16; i++) C.st.push([.15 + r() * .75, (r() - .3) * 14]); } return C.st; },
    upd(E, w, v) {
      const t = E.t;
      if (t >= 40 && t < 132 && (t - 40) % 6 === 2) { sfx('cut'); const J = Jof(this.v(t)), p = this.pts(E)[((t - 40) / 6) | 0], q = lw(v, p[0] ? torsoPt(J, p[0], p[1])[0] : 0, torsoPt(J, p[0], p[1])[1]); bleed(q[0], q[1], 4, v.facing, 3, 4); }
      if (t === 124) { sfx('gore'); emit({ e: 'shake', a: 10 }); }
      if (t === 168) sfx('down');
      if (t === 172) { sfx('coin'); emit({ e: 'coins', x: w.x, y: w.y - 200 }); }
    },
    draw(E, v) { const t = E.t, J = Jof(this.v(t)); vdraw(v, J, { face: t > 120 ? 'ko' : 'hurt' }); wounds(v, J, this.pts(E), 3.4, clamp(((t - 40) / 6 | 0) + 1, 0, 16)); }
  },
  headshot: { gap: 230, len: 240, key: 90,
    w(t, f) { return kf(t, [[24, GD(f)], [44, GD(f)], [54, MOVES.shoot.strike], [88, MOVES.shoot.strike], [92, P({ lean: -.08, fua: 1.9, ffa: 2.0, wa: 2.0, bua: 1.6, bfa: 1.8 })], [104, MOVES.shoot.strike], [140, GD(f)], [160, XP.fist], [200, GD(f)]]); },
    STIFF: P({ lean: -.05, head: .9, fua: .3, ffa: .5, bua: .1, bfa: .4, fth: .3, fsh: -.4, bth: -.25, bsh: -.3 }),
    v(t) { if (t < 90) return VP.dizzy(Math.min(t, 88)); if (t < 118) return this.STIFF; return kf(t, [[118, this.STIFF], [134, Object.assign({}, VP.kneel, { head: 1.0 })], [150, VP.fallF]]); },
    upd(E, w, v) {
      const t = E.t;
      if (t === 30) { emit({ e: 'smoke', x: w.x }); sfx('smoke'); }
      if (t === 40) { w.x = clamp(v.x - v.facing * 110, -STAGE + 60, STAGE - 60); w.facing = v.facing; emit({ e: 'smoke', x: w.x }); }
      if (t === 90) { sfx('gun'); sfx('gore'); emit({ e: 'shake', a: 8 }); const J = Jof(this.v(90)), h = lw(v, J.head[0] + 18, J.head[1]); bleed(h[0], h[1], 22, v.facing, 7, 5); emit({ e: 'flash', n: 3 }); }
      if (t === 150) { sfx('down'); emit({ e: 'dust', x: v.x + v.facing * 70, n: 7 }); }
    },
    draw(E, v) { const t = E.t, J = Jof(this.v(t)); vdraw(v, J, { face: t >= 90 ? 'ko' : 'hurt' }); if (t >= 90) wounds(v, J, [['head', -16, -4], ['head', 18, 2]], 4); },
    front(E, v, w) { const t = E.t; if (t >= 44 && t < 150) { propPistol(fkFor(w), w); if (t >= 90 && t < 94) { const h = limbWorld(w, fkFor(w), 'fh'); ctx.save(); ctx.fillStyle = '#fff3a0'; ctx.beginPath(); ctx.arc(h[0] + w.facing * 70, h[1] - 4, 18, 0, 7); ctx.fill(); ctx.restore(); } } }
  },
  xcut: { gap: 150, len: 240, key: 50,
    w(t, f) { return kf(t, [[24, GD(f)], [38, MOVES.b1.wind], [44, MOVES.b1.strike], [50, MOVES.b2.strike], [64, MOVES.b2.strike], [100, GD(f)]]); },
    v(t) { return VP.dizzy(Math.min(t, 50)); },
    polys(J) {
      const c = torsoPt(J, .45, 0), A = [c[0] - 220, c[1] - 260], B = [c[0] + 220, c[1] - 260], C2 = [c[0] + 220, c[1] + 260], D = [c[0] - 220, c[1] + 260];
      return { c, top: [c[0], c[1], ...A, ...B], front: [c[0], c[1], ...B, ...C2], bottom: [c[0], c[1], ...C2, ...D], back: [c[0], c[1], ...D, ...A] };
    },
    upd(E, w, v) {
      const t = E.t, J = Jof(this.v(50)), c = torsoPt(J, .45, 0), q = lw(v, c[0], c[1]);
      if (t === 40 || t === 46) sfx('slash2');
      if (t === 44) emit({ e: 'slashes', x: q[0], y: q[1], c: '#e8f4ff' });
      if (t === 50) { sfx('gore'); emit({ e: 'shake', a: 14 }); bleed(q[0], q[1], 24, 0, 6, 9); }
      if (t > 62 && t < 120 && t % 3 === 0) bleed(q[0], q[1] + rnd(-20, 20), 2, rnd(-1, 1), 3, 6);
      if (t === 96 || t === 120) { sfx('down'); emit({ e: 'dust', x: v.x + rnd(-60, 60), n: 6 }); }
    },
    draw(E, v) {
      const t = E.t; if (t < 50) return vdraw(v, Jof(this.v(t)));
      const J = Jof(this.v(50)), P2 = this.polys(J), c = P2.c;
      const snap = snapOnce(E, 'x', v, J, '', x2 => { fleshCut(c[0] - 200, c[1] - 240, c[0] + 200, c[1] + 240, 6)(x2); fleshCut(c[0] + 200, c[1] - 240, c[0] - 200, c[1] + 240, 6)(x2); });
      const tt = t - 66, sep = clamp((t - 50) / 14, 0, 1) * 4;
      for (const [k, vx, vy, vr] of [['top', -1.6, -3, -.1], ['front', 2.6, -1, .09], ['back', -2.6, -1, -.09], ['bottom', 0, 0, 0]]) {
        const poly = P2[k], cc = polyCentroid(poly), s = k === 'bottom' ? { dx: 0, dy: 0, r: -1.3 * eIn(fallK(t, 104, 18)) } : tt > 0 ? sim({ vx, vy, vr, py: cc[1], floor: -18, g: .75 }, tt) : { dx: 0, dy: 0, r: 0 };
        const ox = (k === 'front' ? sep : k === 'back' ? -sep : 0), oy = k === 'top' ? -sep : 0;
        if (k === 'bottom') drawPoly(v, snap, poly, 0, 0, 0, 0, s.r); else drawPoly(v, snap, poly, cc[0], cc[1], s.dx + ox, s.dy + oy, s.r);
      }
    }
  },
  necksnap: { gap: 200, len: 230, key: 70,
    w(t, f) { const tw = P({ lean: -.12, fua: 2.4, ffa: 2.0, bua: 1.5, bfa: 2.7, wa: 2.2 }); return kf(t, [[24, GD(f)], [44, GD(f)], [52, GRABHI], [66, GRABHI], [70, tw], [100, tw], [116, GD(f)], [150, GD(f)]]); },
    v(t) { if (t < 50) return VP.dizzy(t); if (t < 70) return VP.stiff(t); const tw = o => Object.assign({}, o, { head: 2.55 }); return kf(t, [[70, tw(VP.stiff(70))], [100, tw(VP.stiff(70))], [114, tw(VP.kneel)], [132, tw(VP.fallF)]]); },
    upd(E, w, v) {
      const t = E.t;
      if (t === 34) { emit({ e: 'smoke', x: w.x }); sfx('smoke'); }
      if (t === 40) { w.x = clamp(v.x - v.facing * 62, -STAGE + 60, STAGE - 60); w.facing = v.facing; emit({ e: 'smoke', x: w.x }); }
      if (t === 70) { sfx('bones'); sfx('crush'); emit({ e: 'shake', a: 9 }); emit({ e: 'flash', n: 2 }); }
      if (t === 132) { sfx('down'); emit({ e: 'dust', x: v.x + v.facing * 60, n: 7 }); }
    },
    draw(E, v) { const t = E.t; vdraw(v, Jof(this.v(t)), { face: t >= 70 ? 'ko' : 'hurt' }); }
  },
  headpop: { gap: 95, len: 240, key: 100,
    w(t, f) { if (t < 100) { const g = Object.assign({}, GRABHI); if (t > 50) { g.fua += Math.sin(t * 1.6) * .05; g.bua -= Math.sin(t * 1.6) * .05; } return t < 34 ? kf(t, [[24, GD(f)], [34, GRABHI]]) : g; } return kf(t, [[100, GRABHI], [108, P({ lean: -.1, fua: 2.6, ffa: 2.9, bua: 2.5, bfa: 2.8 })], [140, GD(f)], [180, POSE.win]]); },
    v(t) { if (t < 34) return VP.dizzy(t); if (t < 128) return VP.stiff(t); return kf(t, [[128, VP.stiff(128)], [140, VP.kneel], [156, VP.fallF]]); },
    swell(t) { return 1 + .7 * eIn(fallK(t, 46, 54)); },
    upd(E, w, v) {
      const t = E.t;
      if (t > 46 && t < 100 && t % 12 === 0) sfx('bones');
      if (t === 100) { sfx('boom'); sfx('gore'); emit({ e: 'shake', a: 18 }); emit({ e: 'flash', n: 4 }); const J = Jof(this.v(100)), h = lw(v, J.head[0], J.head[1]); bleed(h[0], h[1], 50, 0, 10, 14); emit({ e: 'gib', x: h[0], y: h[1], n: 14 }); }
      if (t > 100 && t < 140 && t % 2 === 0) { const J = Jof(this.v(t)), n = lw(v, J.neck[0], J.neck[1]); bleed(n[0], n[1], 2, rnd(-.5, .5), 2, 10); }
      if (t === 156) sfx('down');
    },
    draw(E, v) {
      const t = E.t, J = Jof(this.v(t));
      if (t >= 100) return vdraw(v, J, { noHead: 1, stump: 1 });
      vdraw(v, J, { noHead: 1 });
    },
    front(E, v) {
      const t = E.t; if (t >= 100) return;
      const J = Jof(this.v(t)), s = this.swell(t), k = fallK(t, 46, 54), sh = k * 2;
      drawFighter(vvOf(v), J, { onlyHead: 1, face: 'hurt', filter: k ? `saturate(${1 + k * 1.5}) brightness(${1 - .15 * k}) hue-rotate(${-10 * k}deg)` : '', xf: { px: J.head[0], py: J.head[1], dx: Math.sin(t * 2.7) * sh, dy: Math.cos(t * 3.3) * sh, sx: s, sy: s } });
    }
  },
  piledriver: { gap: 70, len: 250, key: 78,
    wx(E, w, v) { if (E.t > 84) return v.x - w.facing * (12 + 110 * eIO(fallK(E.t, 84, 20))); },
    w(t, f) { return kf(t, [[24, GD(f)], [32, GRABHI], [40, GRABHI], [52, XP.raise], [62, XP.raise], [70, POSE.jump], [78, POSE.land], [110, POSE.land], [130, GD(f)], [170, POSE.win]]); },
    v(t) { if (t < 34) return VP.dizzy(t); if (t < 212) return UPSIDE(t); return kf(t, [[212, UPSIDE(212)], [228, DOWNB]]); },
    wy(t) { if (t < 60 || t >= 78) return 0; return t < 70 ? -260 * eOut((t - 60) / 10) : lerp(-260, 0, eIn((t - 70) / 8)); },
    upd(E, w, v) {
      const t = E.t;
      w.y = this.wy(t);
      if (t >= 34 && t < 78) { const lift = eOut(fallK(t, 34, 16)); v.x = lerp(v.x, w.x + w.facing * 12, .4); v.y = w.y - 205 * lift; }
      if (t === 78) { v.y = 0; sfx('crush'); sfx('bones'); sfx('gore'); emit({ e: 'shake', a: 28 }); emit({ e: 'flash', n: 4 }); emit({ e: 'dust', x: v.x, n: 16, s: 1.6 }); bleed(v.x, -6, 30, 0, 7, 6); }
      if (t === 60) sfx('jump');
      if (t === 228) sfx('down');
    },
    draw(E, v) { const t = E.t; vdraw(v, Jof(this.v(t)), { face: t >= 78 ? 'ko' : 'hurt', clip: t >= 78 ? (x => x.rect(-300, -900, 600, 900)) : null }); if (t >= 78) drawCrack(v.x - 90, v.x + 90, 1); }
  },
  javelin: { gap: 270, len: 240, key: 52,
    w(t, f) { return kf(t, [[24, GD(f)], [36, MOVES.throw.wind], [44, MOVES.throw.strike], [80, MOVES.throw.strike], [110, GD(f)], [150, POSE.win]]); },
    PIN: P({ plant: false, hy: -58, lean: -.75, head: -.7, fua: -.6, ffa: .3, bua: -.9, bfa: .1, fth: .4, fsh: -.3, bth: -.1, bsh: -.2 }),
    SLUMP: PC({ lean: -.85, head: .9, fua: -.4, ffa: 0, bua: -.6, bfa: -.1, fth: 1.4, fsh: -1.6, bth: .3, bsh: -2.4 }),
    v(t) { if (t < 52) return VP.dizzy(t); return kf(t, [[52, this.PIN], [80, this.PIN], [100, this.SLUMP]]); },
    upd(E, w, v) {
      const t = E.t;
      if (t === 44) sfx('whoosh2');
      if (t >= 52 && t < 80) { const sp = 17 * (1 - (t - 52) / 28); v.x = clamp(v.x - v.facing * sp, -STAGE + 60, STAGE - 60); if (t % 2 === 0) bleed(v.x, -140, 2, -v.facing, 3, 3); }
      if (t === 52) { sfx('impale'); emit({ e: 'shake', a: 14 }); bleed(v.x, -150, 20, -v.facing, 6, 6); }
      if (t === 80) { sfx('heavy'); emit({ e: 'dust', x: v.x - v.facing * 120, n: 8 }); emit({ e: 'shake', a: 10 }); }
    },
    draw(E, v) { const t = E.t; vdraw(v, Jof(this.v(t)), { face: t >= 52 ? 'ko' : 'hurt' }); },
    spear(L) { ctx.strokeStyle = OL; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(-L, 0); ctx.lineTo(L * .55, 0); ctx.stroke(); ctx.strokeStyle = '#8a6a3e'; ctx.lineWidth = 5; ctx.stroke(); shapeFill([L * .55, -9, L * .55 + 34, 0, L * .55, 9], '#c8ccd4', 3); },
    front(E, v, w) {
      const t = E.t;
      if (t >= 44 && t < 52) { const a = limbWorld(w, fkFor(w), 'fh'), J = Jof(this.v(52)), c = torsoPt(J, .55, 0), b = lw(v, c[0], c[1]), k = (t - 44) / 8; ctx.save(); ctx.translate(lerp(a[0], b[0], k), lerp(a[1], b[1], k)); ctx.rotate(Math.atan2(b[1] - a[1], b[0] - a[0])); this.spear(120); ctx.restore(); }
      if (t >= 52) { const J = Jof(this.v(t)), c = torsoPt(J, .55, 0); inLocal(v, () => { ctx.translate(c[0], c[1]); ctx.rotate(Math.PI + (t >= 80 ? .55 : .12)); ctx.translate(40, 0); this.spear(120); }); }
    }
  },
  sixshooter: { gap: 290, len: 250, key: 110,
    SH: [46, 54, 62, 70, 78],
    PTS: [[.6, 2], [.35, -4], [.8, 5], [.5, 9], [.25, 4]],
    w(t, f) { return kf(t, [[24, GD(f)], [36, MOVES.shoot.strike], [98, MOVES.shoot.strike], [104, P({ lean: -.1, fua: 2.8, ffa: 3.0, wa: 3.1 })], [108, MOVES.shoot.strike], [150, MOVES.shoot.strike], [168, XP.fist], [205, GD(f)]]); },
    v(t) {
      if (t < 46) return VP.dizzy(t);
      let j = 0; for (const s0 of this.SH.concat([110])) if (t >= s0) j = Math.max(j, 1 - (t - s0) / 6);
      const b = P({ lean: -.15 - .2 * j, head: -.2 - .3 * j, fua: .6 - .4 * j, ffa: 1.0, bua: .2, bfa: .7, dx: -8 * j });
      return t < 110 ? b : kf(t, [[110, b], [116, P({ lean: -.6, head: -1.0, fua: 2.4, ffa: 2.6, bua: 2.0, bfa: 2.4, dx: -14 })], [132, DOWNB]]);
    },
    upd(E, w, v) {
      const t = E.t;
      this.SH.concat([110]).forEach((s0, i) => { if (t === s0) { sfx('gun'); const J = Jof(this.v(t)), p = i < 5 ? torsoPt(J, this.PTS[i][0], this.PTS[i][1]) : J.head, q = lw(v, p[0], p[1]); bleed(q[0], q[1], i < 5 ? 6 : 18, -v.facing, 4, 5); emit({ e: 'shake', a: i < 5 ? 4 : 10 }); if (i === 5) sfx('gore'); } });
      if (t === 132) { sfx('down'); emit({ e: 'dust', x: v.x - v.facing * 60, n: 8 }); }
    },
    draw(E, v) { const t = E.t, J = Jof(this.v(t)); vdraw(v, J, { face: t >= 110 ? 'ko' : 'hurt' }); const n = this.SH.filter(s0 => t >= s0).length; wounds(v, J, this.PTS, 3.6, n); if (t >= 110) wounds(v, J, [['head', 14, -2]], 4.5); },
    front(E, v, w) {
      const t = E.t; if (t < 36 || t >= 150) return;
      propPistol(fkFor(w), w);
      this.SH.concat([110]).forEach((s0, i) => { if (t < s0 || t >= s0 + 3) return; const a = limbWorld(w, fkFor(w), 'fh'), J = Jof(this.v(s0)), p = i < 5 ? torsoPt(J, this.PTS[i][0], this.PTS[i][1]) : J.head, b = lw(v, p[0], p[1]);
        ctx.save(); ctx.strokeStyle = '#fff2a0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(a[0] + w.facing * 60, a[1] - 4); ctx.lineTo(b[0], b[1]); ctx.stroke(); ctx.fillStyle = '#fff3a0'; ctx.beginPath(); ctx.arc(a[0] + w.facing * 66, a[1] - 4, 16, 0, 7); ctx.fill(); ctx.restore(); });
    }
  },
  palms: { gap: 100, len: 260, key: 100,
    w(t, f) { if (t < 40) return kf(t, [[24, GD(f)], [40, MOVES.jab.wind]]); if (t < 100) return t % 6 < 3 ? MOVES.jab.strike : MOVES.cross.strike; return kf(t, [[100, MOVES.cross.strike], [108, XP.hold], [118, P({ lean: -.05, head: -.1, fua: .5, ffa: 2.3, bua: .4, bfa: 2.4 })], [240, P({ lean: -.05, head: -.1, fua: .5, ffa: 2.3, bua: .4, bfa: 2.4 })]]); },
    v(t) { return t < 40 ? VP.dizzy(t) : VP.stiff(Math.min(t, 100)); },
    upd(E, w, v) {
      const t = E.t;
      if (t >= 40 && t < 100 && t % 3 === 0) { if (t % 6 === 0) sfx('hit'); emit({ e: 'small', x: v.x + rnd(-40, 40), y: v.y - rnd(40, 230), c: '#fff6c0' }); emit({ e: 'shake', a: 3 }); }
      if (t === 108) w.facing = -w.facing;
      if (t === 160) { sfx('magic'); sfx('boom'); emit({ e: 'flash', n: 6 }); }
      if (t >= 160 && t < 215 && t % 2 === 0) emit({ e: 'flame', x: v.x + rnd(-40, 40), y: v.y - rnd(0, 240 * (1 - (t - 160) / 55)), c: t % 4 ? '#fff6c0' : '#ffd84a' });
    },
    draw(E, v) {
      const t = E.t, J = Jof(this.v(t)), k = fallK(t, 110, 50), kk = fallK(t, 160, 50);
      if (kk < 1) vdraw(v, J, { face: t > 100 ? 'ko' : 'hurt', clip: kk > 0 ? (x => x.rect(-300, lerp(-280, 20, kk), 600, 600)) : null, glowCol: k > .3 ? '#ffd84a' : null });
      if (k > 0 && kk < 1) inLocal(v, () => { ctx.save(); ctx.globalAlpha *= k; ctx.shadowColor = '#ffd84a'; ctx.shadowBlur = 14; ctx.strokeStyle = '#fff6c0'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
        for (const [a, b] of [['neck', 'hip'], ['fs', 'fh'], ['bs', 'bh'], ['fhip', 'ff'], ['bhip', 'bf']]) { ctx.beginPath(); ctx.moveTo(J[a][0], J[a][1]); for (let i = 1; i <= 4; i++) { const q = i / 4; ctx.lineTo(lerp(J[a][0], J[b][0], q) + (i % 2 ? 5 : -5), lerp(J[a][1], J[b][1], q)); } ctx.stroke(); }
        ctx.restore(); });
    }
  },
  anchor: { gap: 230, len: 250, key: 58,
    w(t, f) { return kf(t, [[24, GD(f)], [36, XP.raise], [54, XP.raise], [60, XP.pointDown], [170, XP.pointDown], [200, GD(f)], [230, POSE.win]]); },
    v(t) { return t < 58 ? VP.dizzy(t) : DOWNB; },
    upd(E, w, v) {
      const t = E.t;
      if (t === 40) sfx('whoosh2'); if (t === 58) { sfx('crush'); sfx('gore'); emit({ e: 'shake', a: 22 }); emit({ e: 'dust', x: v.x, n: 14, s: 1.5 }); bleed(v.x, -20, 26, 0, 7, 8); }
      if (t >= 84 && t < 150) { const sp = 3 + (t - 84) * .25; v.x = v.x - v.facing * sp; if (t % 3 === 0) bleed(v.x + v.facing * 60, -4, 2, 0, 1, 1); if (t % 10 === 0) sfx('chain'); }
      if (t >= 150 && t < 195) v.y = -1500 * eIn(fallK(t, 150, 45));
      if (t === 150) sfx('whoosh2');
    },
    ax(v, t) { return v.x - v.facing * 20; },
    draw(E, v) { const t = E.t; if (t < 196) vdraw(v, Jof(this.v(t)), { face: t >= 58 ? 'ko' : 'hurt' }); },
    front(E, v) {
      const t = E.t; if (t < 40 || t > 200) return;
      const ay = t < 58 ? lerp(-1400, 0, eIn(fallK(t, 40, 18))) : v.y + 0, ax = this.ax(v, t);
      propChain(ax, ay - 260, t >= 84 ? ax - v.facing * 1600 : ax, t >= 84 ? ay - 900 : -2400);
      propAnchor(ax, ay, t >= 84 ? -v.facing * .25 : 0);
    }
  },
  gas: { gap: 240, len: 250, key: 56,
    w(t, f) { return kf(t, [[24, GD(f)], [34, MOVES.lob.wind], [44, MOVES.lob.strike], [80, MOVES.lob.strike], [110, GD(f)], [150, XP.fist], [200, GD(f)]]); },
    v(t) { if (t < 56) return VP.dizzy(t); if (t < 140) return CHOKE(t); return kf(t, [[140, CHOKE(140)], [154, VP.kneel], [168, VP.fallF]]); },
    upd(E, w, v) {
      const t = E.t;
      if (t === 44) sfx('whoosh'); if (t === 56) { sfx('sizzle'); emit({ e: 'boom', x: v.x, y: -40, r: 70, c: '#8aff4a' }); }
      if (t >= 56 && t < 200 && t % 3 === 0) emit({ e: 'smoke2', x: v.x + rnd(-150, 150), c: t % 2 ? '#6aa82a' : '#9ad04a' });
      if (t === 72 || t === 100) sfx('scream'); if (t === 168) sfx('down');
    },
    draw(E, v) {
      const t = E.t, J = Jof(this.v(t)), k = fallK(t, 60, 80), kk = fallK(t, 175, 45);
      if (kk > 0) drawSkeleton(v, J, kk);
      if (kk < 1) vdraw(v, J, { alpha: 1 - kk, face: t > 140 ? 'ko' : 'hurt', filter: k ? `sepia(${k}) hue-rotate(${60 * k}deg) saturate(${1 + k}) brightness(${1 - .3 * k})` : '', xf: { px: 0, py: -90, sx: 1 + .12 * k, sy: 1 + .06 * k } });
    },
    front(E, v, w) {
      const t = E.t;
      if (t >= 44 && t < 56) { const a = limbWorld(w, fkFor(w), 'fh'), k = (t - 44) / 12; ctx.save(); ctx.translate(lerp(a[0], v.x, k), lerp(a[1], -20, k) - Math.sin(k * Math.PI) * 120); ctx.rotate(t * .5); rrect(-10, -18, 20, 36, 6, '#5a6a4a', 3); ctx.restore(); }
      const a2 = t < 56 ? 0 : t < 200 ? Math.min(1, (t - 56) / 20) : 1 - (t - 200) / 50; if (a2 <= 0) return;
      ctx.save(); ctx.globalAlpha = .35 * a2; ctx.fillStyle = '#7ac83a';
      for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(v.x + Math.sin(i * 2.3 + t * .03) * 130, -60 - (i % 3) * 90 + Math.cos(i + t * .04) * 20, 90 + (i % 3) * 20, 0, 7); ctx.fill(); }
      ctx.restore();
    }
  },
  iaido: { gap: 220, len: 250, key: 110,
    END: P({ lean: .4, head: .1, fua: 1.25, ffa: 1.3, wa: 1.57, bua: .9, bfa: 1.4, fth: .9, fsh: -1.0, bth: -.6, bsh: -.6 }),
    SHEATHE: P({ lean: .05, head: -.05, fua: .35, ffa: 1.7, wa: .2, bua: .3, bfa: 1.75, wb: .2 }),
    w(t, f) { return kf(t, [[24, GD(f)], [34, MOVES.bf.wind], [38, POSE.dash], [46, this.END], [104, this.END], [110, this.SHEATHE], [200, this.SHEATHE], [230, GD(f)]]); },
    v(t) { return t < 41 ? VP.dizzy(t) : VP.stiff(41); },
    line(J) { const c = torsoPt(J, .5, 0); return { c, m: -.55 }; },
    upd(E, w, v) {
      const t = E.t;
      if (t >= 36 && t <= 46) w.x = lerp(v.x - w.facing * 220, v.x + w.facing * 210, eIO((t - 36) / 10));
      if (t === 41) { sfx('slash2'); const J = Jof(this.v(41)), c = torsoPt(J, .5, 0), q = lw(v, c[0], c[1]); emit({ e: 'slashes', x: q[0], y: q[1], c: '#ffffff' }); emit({ e: 'flash', n: 2 }); }
      if (t === 110) { sfx('clang'); sfx('gore'); emit({ e: 'shake', a: 14 }); }
      if (t > 110 && t < 170 && t % 2 === 0) { const J = Jof(this.v(41)), c = torsoPt(J, .5, 0), q = lw(v, c[0], c[1]); bleed(q[0], q[1], 3, rnd(-1, 1), 3, 12 * (1 - (t - 110) / 60) + 3); }
      if (t === 150 || t === 180) { sfx('down'); emit({ e: 'dust', x: v.x + rnd(-60, 60), n: 6 }); }
    },
    draw(E, v) {
      const t = E.t, J = Jof(this.v(t)); if (t < 110) return vdraw(v, J);
      const { c, m } = this.line(J), yL = x => c[1] + m * (x - c[0]);
      const top = [-140, -270, 140, -270, 140, yL(140), -140, yL(-140)], bot = [-140, yL(-140), 140, yL(140), 140, 30, -140, 30];
      const snap = snapOnce(E, 'i', v, J, '', fleshCut(-140, yL(-140), 140, yL(140), 6));
      const k = eIO(fallK(t, 112, 26)), cc = polyCentroid(top), s = t > 138 ? sim({ vx: -1.5, vy: -1, vr: -.08, py: cc[1] + 36, floor: -16, g: .8 }, t - 138) : { dx: 0, dy: 0, r: 0 };
      drawPoly(v, snap, bot, -16, 0, 0, 0, -1.4 * eIn(fallK(t, 165, 20)));
      drawPoly(v, snap, top, cc[0], cc[1], -60 * k + s.dx, 33 * k + s.dy, s.r);
    }
  }
});
// ---------------------------------------------------------------- v3.8 finishers (part 2)
const iceF = q => q > 0 ? `grayscale(${.6 * q}) brightness(${1 + .3 * q}) sepia(${.4 * q}) hue-rotate(${160 * q}deg) saturate(${1 + 1.2 * q})` : '';
const RECT_ALL = [-140, -270, 140, -270, 140, 30, -140, 30];
const ABOVE = x => x.rect(-300, -900, 600, 900);
function clipAbove(fn) { ctx.save(); ctx.beginPath(); ctx.rect(-6000, -6000, 12000, 6004); ctx.clip(); try { fn(); } finally { ctx.restore(); } }
const reachOf = f => f.wp >= 0 ? WG[f.wp].reach : 30;
Object.assign(EX, {
  frostbite: { gap: 150, len: 240, key: 96,
    BR: P(Object.assign({ lean: .3, head: .2, fua: .3, ffa: 1.0, bua: -.4, bfa: .5 }, STEP_L)),
    FZ: VP.scream(60),
    w(t, f) { return kf(t, [[24, GD(f)], [34, this.BR], [84, this.BR], [90, MOVES.cross.wind], [96, MOVES.cross.strike], [128, MOVES.cross.strike], [160, GD(f)], [200, POSE.win]]); },
    v(t) { if (t < 34) return VP.dizzy(t); if (t < 96) return kf(t, [[34, VP.dizzy(34)], [50, this.FZ]]); return kf(t, [[96, this.FZ], [110, VP.kneel], [128, VP.fallF]]); },
    upd(E, w, v) {
      const t = E.t;
      if (t === 36 || t === 62) sfx('freeze'); if (t === 44) sfx('scream');
      if (t >= 40 && t < 88 && t % 3 === 0) { const J = Jof(this.v(t)), h = lw(v, J.head[0], J.head[1]); emit({ e: 'small', x: h[0], y: h[1], c: '#dff6ff' }); }
      if (t === 96) { sfx('shatter'); sfx('hit'); emit({ e: 'shake', a: 16 }); const J = Jof(this.FZ), h = lw(v, J.head[0], J.head[1]); for (let i = 0; i < 5; i++) emit({ e: 'small', x: h[0], y: h[1], c: i % 2 ? '#bfefff' : '#ffffff' }); emit({ e: 'ring', x: h[0], y: h[1], r: 90, c: '#bfefff' }); bleed(h[0], h[1] + 24, 8, -v.facing, 3, 4); }
      if (t === 128) { sfx('down'); emit({ e: 'dust', x: v.x + v.facing * 60, n: 6 }); }
    },
    draw(E, v) {
      const t = E.t, J = Jof(this.v(t)), k = fallK(t, 40, 44);
      if (t < 96) { vdraw(v, J, { noHead: 1, filter: iceF(k * .5) }); drawFighter(vvOf(v), J, { onlyHead: 1, face: 'hurt', filter: iceF(k) }); return; }
      vdraw(v, J, { noHead: 1, stump: 1, face: 'ko', filter: iceF(.5 * (1 - fallK(t, 96, 60))) });
      const J0 = Jof(this.FZ), snap = snapOnce(E, 'f', v, J0, ICEF);
      drawChunks(v, snap, gridChunks(E, 'fh', 3, 3, J0.head[0] - 32, J0.head[1] - 36, 64, 68, (r, i, j) => ({ vx: -(2 + r() * 7), vy: -(2 + r() * 7) + j, vr: (r() - .5) * .6, g: .7, floor: -8 })), t - 96);
    },
    front(E, v, w) {
      const t = E.t; if (t < 36 || t > 88) return;
      const m = limbWorld(w, fkFor(w), 'head'), J = Jof(this.v(t)), h = lw(v, J.head[0], J.head[1]), a = Math.min(1, (t - 36) / 6, (88 - t) / 6);
      const mx = m[0] + w.facing * 24, my = m[1] + 8, ang = Math.atan2(h[1] - my, h[0] - mx), L = Math.hypot(h[0] - mx, h[1] - my);
      ctx.save(); ctx.globalAlpha = .55 * a; ctx.translate(mx, my); ctx.rotate(ang);
      const g = ctx.createLinearGradient(0, 0, L, 0); g.addColorStop(0, '#ffffff'); g.addColorStop(1, 'rgba(160,220,255,.25)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(L + 30, -50 - Math.sin(t * .7) * 8); ctx.lineTo(L + 30, 50 + Math.sin(t * .9) * 8); ctx.lineTo(0, 6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffffff'; for (let i = 0; i < 10; i++) { const q = (t * .06 + i * .1) % 1; ctx.globalAlpha = .7 * a * (1 - q); ctx.beginPath(); ctx.arc(L * q + 20, Math.sin(i * 7 + t * .3) * 40 * q, 3 + 5 * q, 0, 7); ctx.fill(); }
      ctx.restore();
    }
  },
  quicksand: { gap: 250, len: 250, key: 150,
    w(t, f) { return kf(t, [[24, GD(f)], [36, XP.raise], [60, XP.point], [180, XP.point], [205, GD(f)], [235, POSE.win]]); },
    v(t) { return t < 46 ? VP.dizzy(t) : VP.reach(t); },
    sink(t) { return 330 * Math.pow(fallK(t, 50, 160), 1.6); },
    upd(E, w, v) {
      const t = E.t;
      if (t === 40) { sfx('drone'); emit({ e: 'dust', x: v.x, n: 12, c: '#d8b070', s: 1.4 }); emit({ e: 'shake', a: 6 }); }
      if (t >= 46 && t < 210 && t % 3 === 0) emit({ e: 'dust', x: v.x + rnd(-130, 130), n: 1, c: t % 2 ? '#d8b070' : '#b89058', s: .8 });
      if (t === 60 || t === 112) sfx('scream'); if (t % 24 === 0 && t > 50 && t < 200) sfx('smoke');
      if (t === 150) { emit({ e: 'dust', x: v.x, n: 10, c: '#d8b070', s: 1.3 }); }
      if (t === 205) sfx('down');
    },
    draw(E, v) {
      const t = E.t, J = Jof(this.v(t)), s = this.sink(t), k = fallK(t, 40, 20);
      if (k > 0) { ctx.save(); ctx.translate(v.x, 3); ctx.scale(1, .22); ctx.rotate(t * .04); ctx.fillStyle = '#b08848'; ctx.beginPath(); ctx.arc(0, 0, 200 * k, 0, 7); ctx.fill();
        ctx.strokeStyle = '#7a5a30'; ctx.lineWidth = 7; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(0, 0, (40 + i * 42) * k, i * 1.7, i * 1.7 + 3.6); ctx.stroke(); } ctx.restore(); }
      if (s < 330) vdraw(v, J, { face: 'hurt', clip: ABOVE, xf: { px: 0, py: 0, dx: Math.sin(t * .3) * 3, dy: s } });
    },
    front(E, v) { const t = E.t, k = fallK(t, 46, 30); if (k > 0) sandMound(v.x, (22 + Math.sin(t * .2) * 3) * k + 18 * fallK(t, 150, 40), 200 * k); }
  },
  magicbox: { gap: 240, len: 260, key: 120,
    SW: [[-.35, -60], [.25, -110], [-.1, -160], [.4, -200], [-.45, -130], [.1, -40], [-.25, -215], [.32, -85]],
    T(i) { return 64 + i * 8; },
    w(t, f) { if (t < 60) return kf(t, [[24, GD(f)], [34, XP.raise], [56, XP.raise], [60, XP.point]]); if (t < 124) return (t - 60) % 8 < 4 ? XP.point : XP.fist; return kf(t, [[124, XP.fist], [150, XP.raise], [176, XP.raise], [184, XP.pointDown], [210, GD(f)], [240, POSE.win]]); },
    v(t) { return t < 40 ? VP.dizzy(t) : VP.stiff(t); },
    drop(t) { return lerp(-1500, 0, eIn(fallK(t, 40, 12))); },
    open(t) { return eIn(fallK(t, 182, 14)); },
    upd(E, w, v) {
      const t = E.t;
      if (t === 40) sfx('whoosh2'); if (t === 52) { sfx('heavy'); emit({ e: 'shake', a: 12 }); emit({ e: 'dust', x: v.x, n: 10 }); }
      for (let i = 0; i < 8; i++) if (t === this.T(i)) { sfx(i === 7 ? 'gore' : 'impale'); const [, y] = this.SW[i], d = i % 2 ? 1 : -1, q = lw(v, -d * 90, y); bleed(q[0], q[1], i === 7 ? 18 : 6, -d * v.facing, 4, 4); emit({ e: 'shake', a: i === 7 ? 12 : 4 }); }
      if (t === 66) sfx('scream'); if (t === 150) sfx('magic');
      if (t === 182) { sfx('down'); emit({ e: 'smoke', x: v.x }); }
    },
    draw(E, v) {
      const t = E.t;
      if (t < 182) return vdraw(v, Jof(this.v(t)), { face: t > 64 ? 'ko' : 'hurt' });
      inLocal(v, () => { rrect(-66, -248, 136, 250, 8, '#2a1240', 5); ctx.fillStyle = '#5a0610'; ctx.beginPath(); ctx.ellipse(0, -2, 90, 10, 0, 0, 7); ctx.fill(); });
      drawBonePile(v, 1);
    },
    sword(L) { rrect(-30, -6, 30, 12, 4, '#3a2a1e', 3); rrect(-4, -14, 8, 28, 3, '#d8a93a', 3); ctx.strokeStyle = OL; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(4, 0); ctx.lineTo(L, 0); ctx.stroke(); ctx.strokeStyle = '#d8dce4'; ctx.lineWidth = 5; ctx.stroke(); ctx.strokeStyle = '#a3101e'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(L * .7, 0); ctx.lineTo(L, 0); ctx.stroke(); shapeFill([L, -6, L + 16, 0, L, 6], '#d8dce4', 2.5); },
    front(E, v) {
      const t = E.t; if (t < 40) return;
      const y = this.drop(t), o = this.open(t), sh = t >= 150 && t < 182 ? Math.sin(t * 2) * 4 : 0;
      if (o < 1) { ctx.save(); ctx.translate(v.x + sh, y); ctx.scale(1, 1.65 * (1 - o)); ctx.translate(-v.x, 0); propBox(v, 1); ctx.restore(); }
      else inLocal(v, () => rrect(-80, -10, 166, 12, 4, '#5a2a8a', 3));
      inLocal(v, () => { ctx.translate(sh / S, 0);
        for (let i = 0; i < 8; i++) { const t0 = this.T(i) - 4; if (t < t0) continue; const [a, yy] = this.SW[i], d = i % 2 ? 1 : -1, k = eOut(fallK(t, t0, 4));
          const fall = t > 186 ? sim({ vx: 0, vy: 0, vr: d * .05, py: yy, floor: -6, g: .8 }, t - 186) : { dx: 0, dy: 0, r: 0 };
          ctx.save(); ctx.translate(d * (95 + 80 * (1 - k)), yy + fall.dy); ctx.rotate((d > 0 ? Math.PI : 0) + a * .35 + fall.r); this.sword(190); ctx.restore(); } });
    }
  },
  maul: { gap: 170, len: 250, key: 76,
    PJ2: PC({ lean: .5, head: -.2, fua: 2.2, ffa: 2.8, bua: 2.0, bfa: 2.6 }),
    w(t, f) {
      if (t < 62) return kf(t, [[24, GD(f)], [38, this.PJ2], [46, POSE.jump], [62, PD1]]);
      if (t < 170) { const ph = (t - 62) % 12; return ph < 6 ? mix(PD1, PD2, eOut(ph / 6)) : mix(PD2, PD1, eOut((ph - 6) / 6)); }
      return kf(t, [[170, PD1], [190, GD(f)], [205, XP.fist], [235, POSE.win]]);
    },
    v(t) { return t < 50 ? VP.scream(t) : kf(t, [[50, VP.scream(50)], [62, DOWNB]]); },
    upd(E, w, v) {
      const t = E.t;
      if (t >= 46 && t <= 62) { const q = fallK(t, 46, 16); w.y = -200 * Math.sin(Math.PI * q); w.x = lerp(v.x - w.facing * 170, v.x + w.facing * 30, eIO(q)); }
      if (t === 40) sfx('roar'); if (t === 46) sfx('jump');
      if (t === 62) { w.y = 0; sfx('heavy'); emit({ e: 'shake', a: 12 }); emit({ e: 'dust', x: v.x, n: 10 }); }
      const J = Jof(DOWNB);
      if (t > 62 && t < 170 && (t - 62) % 6 === 3) { sfx(t % 12 < 6 ? 'gore' : 'slash'); const p = torsoPt(J, rnd(.2, 1), 0), q = lw(v, p[0], p[1]); bleed(q[0], q[1], 5, rnd(-1, 1), 4, 8); emit({ e: 'shake', a: 4 }); }
      if (t === 76) { sfx('roar'); sfx('gore'); const q = lw(v, J.neck[0], J.neck[1]); bleed(q[0], q[1], 30, 0, 7, 11); emit({ e: 'gib', x: q[0], y: q[1], n: 5 }); }
      if (t === 205) sfx('roar');
    },
    draw(E, v) {
      const t = E.t, J = Jof(this.v(t)), k = fallK(t, 80, 80);
      vdraw(v, J, { face: t >= 62 ? 'ko' : 'hurt', filter: k ? `sepia(${.5 * k}) saturate(${1 + 1.2 * k}) hue-rotate(${-25 * k}deg) brightness(${1 - .25 * k})` : '' });
      if (k > 0) { drawSkeleton(v, J, .75 * k); wounds(v, J, [[.3, 4], [.6, -3], [.8, 5], [.45, 9], ['head', -8, 6]], 6, Math.ceil(k * 5)); }
    }
  },
  overload: { gap: 230, len: 250, key: 104,
    w(t, f) { return kf(t, [[24, GD(f)], [34, XP.point], [100, XP.point], [106, XP.fist], [140, XP.fist], [170, GD(f)], [210, POSE.win]]); },
    v(t) { return t < 36 ? VP.dizzy(t) : VP.agony(Math.min(t, 104) * 2.2); },
    PCS: [[-270, -172, -3.2, -5, -.06], [-172, -90, -1.6, -3, -.03], [-90, 30, -.4, -1, 0]],
    upd(E, w, v) {
      const t = E.t;
      if (t >= 36 && t < 104 && t % 10 === 6) sfx('plasma'); if (t === 44) sfx('scream');
      if (t >= 36 && t < 104 && t % 4 === 0) emit({ e: 'small', x: v.x + rnd(-50, 50), y: -rnd(40, 260), c: '#9fe8ff' });
      if (t === 104) { sfx('boom'); sfx('thunder'); emit({ e: 'flash', n: 5 }); emit({ e: 'shake', a: 18 }); emit({ e: 'ring', x: v.x, y: -150, r: 160, c: '#9fe8ff' }); }
      if (t > 104 && t < 200 && t % 3 === 0) emit({ e: 'smoke2', x: v.x + rnd(-50, 50) - (t > 140 ? v.facing * 120 : 0), c: '#3a3a3e' });
      if (t === 152) { sfx('crush'); sfx('shatter'); emit({ e: 'shake', a: 14 }); emit({ e: 'dust', x: v.x - v.facing * 130, n: 12, c: '#5a5a5a' }); }
    },
    draw(E, v) {
      const t = E.t;
      if (t < 104) { const k = fallK(t, 40, 64), fl = t % 4 < 2 ? .7 : 0; return vdraw(v, Jof(this.v(t)), { filter: `brightness(${1 - .6 * k + fl}) contrast(${1 + .4 * k}) sepia(${.5 * k})`, xf: { px: 0, py: 0, dx: Math.sin(t * 2.3) * 2 } }); }
      const J0 = Jof(this.v(104)), snap = snapOnce(E, 'o', v, J0, 'brightness(.22) contrast(1.6) sepia(.6)'), r = -1.45 * eIn(fallK(t, 128, 24));
      if (t < 152) return drawPoly(v, snap, RECT_ALL, 0, 0, Math.sin(t * 3) * (t < 128 ? 1 : 0), 0, r);
      for (const [a, b, vx, vy, vr] of this.PCS) { const s = sim({ vx, vy, vr, py: 0, floor: 0, g: .8 }, t - 152); drawPoly(v, snap, [-140, a, 140, a, 140, b, -140, b], 0, 0, s.dx, s.dy, r + s.r); }
    },
    front(E, v, w) {
      const t = E.t; if (t < 36 || t >= 104) return;
      const h = limbWorld(w, fkFor(w), 'fh'), J = Jof(this.v(t)), c = lw(v, ...torsoPt(J, .5, 0));
      drawZap(h[0] + w.facing * 10, h[1], c[0], c[1], '#62d8ff', 7);
      if (t % 3 === 0) { const hd = lw(v, J.head[0], J.head[1]); drawZap(c[0], c[1], hd[0], hd[1], '#62d8ff', 3); }
      if (t % 3 === 1) { const ft = lw(v, J.ff[0], J.ff[1]); drawZap(c[0], c[1], ft[0], ft[1], '#62d8ff', 3); }
    }
  },
  sunbeam: { gap: 240, len: 250, key: 120,
    SPREAD: P({ plant: false, hy: -62, lean: -.15, head: -.5, fua: 1.57, ffa: 1.4, bua: -1.57, bfa: -1.4, fth: .15, fsh: -.3, bth: -.15, bsh: -.3 }),
    w(t, f) { return kf(t, [[24, GD(f)], [36, XP.raise], [200, XP.raise], [225, POSE.win]]); },
    v(t) { return t < 50 ? VP.dizzy(t) : kf(t, [[50, VP.dizzy(50)], [70, this.SPREAD]]); },
    lift(t) { return -170 * eIO(fallK(t, 56, 64)); },
    sk(v) { return { x: v.x, y: (this.lift(120) - 210) * S }; },
    upd(E, w, v) {
      const t = E.t;
      if (t === 44) sfx('magic'); if (t === 56) sfx('drone'); if (t === 72) sfx('scream');
      if (t >= 56 && t < 120 && t % 3 === 0) emit({ e: 'flame', x: v.x + rnd(-60, 60), y: this.lift(t) * S - rnd(0, 260), c: t % 2 ? '#fff6c0' : '#ffd84a' });
      if (t === 120) { sfx('boom'); sfx('burn'); const y = (this.lift(120) - 120) * S; emit({ e: 'boom', x: v.x, y, r: 170, c: '#ffe070' }); emit({ e: 'ring', x: v.x, y, r: 240, c: '#fff6c0' }); }
      if (t > 120 && t < 170 && t % 2 === 0) emit({ e: 'ash', x: v.x + rnd(-90, 90), y: -rnd(100, 420), c: t % 4 ? '#ffd84a' : '#2e2a28' });
      if (t === 150) sfx('bones');
    },
    draw(E, v) {
      const t = E.t, k = fallK(t, 56, 64);
      scorch(v.x, 160 * fallK(t, 50, 30), t < 190 ? '#ffb030' : null);
      if (t < 120) return vdraw(v, Jof(this.v(t)), { face: 'hurt', glowCol: k > .2 ? '#ffe070' : null, filter: `brightness(${1 + 2.2 * k}) sepia(${.6 * k}) saturate(${1 + k})`, xf: { px: 0, py: 0, dy: this.lift(t) } });
      const p = this.sk(v), s = sim({ vx: -v.facing * 1.6, vy: -3, vr: .14 * -v.facing, py: p.y, floor: -26, g: .7 }, t - 120);
      ctx.save(); ctx.filter = 'brightness(.45) sepia(1)'; drawSkull(p.x + s.dx, p.y + s.dy, 1.1, s.r); ctx.restore();
    },
    front(E, v) { const t = E.t, a = Math.min(fallK(t, 44, 12), 1 - fallK(t, 140, 20)); drawBeam(v.x, 130, 'rgba(255,214,90,.8)', a * (t < 120 ? .65 : .9)); }
  },
  skydrop: { gap: 80, len: 250, key: 110, zoom: .85,
    FLAIL: t => P({ plant: false, hy: -62, lean: -.3 + Math.sin(t * .5) * .2, head: -.8, fua: 2.8 + Math.sin(t * .9) * .6, ffa: 3.0, bua: -1.0 + Math.cos(t * .8) * .6, bfa: -.5, fth: .7 + Math.sin(t * .7) * .4, fsh: -.6, bth: -.5, bsh: -.8 }),
    w(t, f) { return kf(t, [[24, GD(f)], [34, GRABHI], [118, GRABHI], [126, POSE.air], [160, POSE.jump], [172, POSE.land], [190, GD(f)], [225, POSE.win]]); },
    v(t) { if (t < 34) return VP.dizzy(t); if (t < 90) return VP.agony(t); if (t < 110) return this.FLAIL(t); return BROKEN; },
    wy(t) { if (t < 40) return 0; if (t < 80) return -1700 * eIn(fallK(t, 40, 40)); if (t < 120) return -1700; return lerp(-1700, 0, eOut(fallK(t, 120, 52))); },
    upd(E, w, v) {
      const t = E.t;
      w.y = this.wy(t);
      if (t >= 34 && t < 80) { v.x = w.x + w.facing * 40; v.y = w.y; }
      if (t === 80) { v.x = clamp(w.x + w.facing * 170, -STAGE + 60, STAGE - 60); v.y = -1700; }
      if (t > 90 && t <= 110) v.y = lerp(-1700, 0, eIn(fallK(t, 90, 20)));
      if (t === 34) sfx('block'); if (t === 40) { sfx('jet'); sfx('whoosh2'); emit({ e: 'dust', x: w.x, n: 14, s: 1.4 }); }
      if (t === 92) sfx('scream'); if (t === 100) sfx('whoosh2');
      if (t === 110) { v.y = 0; sfx('crush'); sfx('bones'); sfx('gore'); emit({ e: 'shake', a: 28 }); emit({ e: 'flash', n: 4 }); bleed(v.x, -20, 34, 0, 8, 9); emit({ e: 'dust', x: v.x, n: 16, s: 1.6 }); }
      if (t === 172) { sfx('land'); emit({ e: 'dust', x: w.x, n: 8 }); }
      if (t >= 172) w.y = 0;
    },
    draw(E, v) { const t = E.t; vdraw(v, Jof(this.v(t)), { face: t >= 110 ? 'ko' : 'hurt' }); if (t >= 110) drawCrack(v.x - 120, v.x + 120, fallK(t, 110, 6)); }
  },
  abduct: { gap: 260, len: 250, key: 122, zoom: .74,
    w(t, f) { return kf(t, [[24, GD(f)], [34, XP.point], [120, XP.point], [140, GD(f)], [150, XP.raise], [210, XP.raise], [235, POSE.win]]); },
    v(t) { return t < 56 ? VP.dizzy(t) : VP.agony(t); },
    uy(t) { if (t < 30) return -2200; if (t < 56) return lerp(-2200, -430, eOut(fallK(t, 30, 26))); if (t < 190) return -430; return lerp(-430, -2600, eIn(fallK(t, 190, 24))); },
    upd(E, w, v) {
      const t = E.t;
      if (t < 122 && t >= 60) v.y = -190 * eIO(fallK(t, 60, 56));
      if (t === 30) sfx('drone'); if (t === 56) sfx('laser'); if (t === 66) sfx('scream');
      if (t === 122) { v.y = 0; sfx('magic'); emit({ e: 'flash', n: 4 }); emit({ e: 'ring', x: v.x, y: -430, r: 160, c: '#62ffd8' }); }
      if (t === 150) sfx('laser'); if (t === 164) { sfx('bones'); emit({ e: 'dust', x: v.x, n: 10 }); }
      if (t === 190) sfx('jet');
    },
    draw(E, v) {
      const t = E.t;
      if (t < 122) { const s = 1 - .9 * fallK(t, 112, 10), r = t > 60 ? (t - 60) * .06 : 0; return vdraw(v, Jof(this.v(t)), { face: 'hurt', xf: { px: 0, py: -110, r, sx: s, sy: s } }); }
      if (t >= 150) bonesAt(v, lerp(-430, 0, eIn(fallK(t, 150, 14))));
    },
    front(E, v) {
      const t = E.t, uy = this.uy(t); if (uy < -2150) return;
      const a = t >= 56 && t < 128 ? Math.min(1, (t - 56) / 6) : t >= 146 && t < 170 ? .7 : 0;
      drawBeam(v.x, 100, 'rgba(120,255,210,.7)', a * .38, uy + 20);
      propUFO(v.x, uy, t);
    }
  },
  lasergrid: { gap: 260, len: 240, key: 72,
    YS: [-210, -172, -130, -85, -40],
    w(t, f) { return kf(t, [[24, GD(f)], [36, XP.point], [100, XP.point], [120, GD(f)], [150, XP.fist], [190, GD(f)]]); },
    v(t) { return t < 56 ? VP.dizzy(t) : VP.stiff(Math.min(t, 72)); },
    upd(E, w, v) {
      const t = E.t;
      if (t === 44) { sfx('jet'); emit({ e: 'dust', x: v.x - 190, n: 4 }); emit({ e: 'dust', x: v.x + 190, n: 4 }); }
      if (t === 56) sfx('laser');
      if (t === 72) { sfx('plasma'); sfx('gore'); emit({ e: 'shake', a: 10 }); for (const y of this.YS) { const q = lw(v, 0, y); bleed(q[0], q[1], 4, 0, 4, 3); } }
      if (t === 84) sfx('slash'); if (t === 104) { sfx('gore'); for (const y of this.YS) { const q = lw(v, 0, y); bleed(q[0], q[1], 6, rnd(-1, 1), 4, 6); } }
      if (t === 118) { sfx('down'); emit({ e: 'dust', x: v.x, n: 10 }); }
    },
    draw(E, v) {
      const t = E.t, J = Jof(this.v(t)); if (t < 72) return vdraw(v, J);
      const snap = snapOnce(E, 'l', v, J, '', x2 => { for (const y of this.YS) fleshCut(-140, y, 140, y, 5)(x2); });
      const ed = [-280, ...this.YS, 30], sl = eIO(fallK(t, 84, 18)), n = ed.length - 1;
      for (let i = n - 1; i >= 0; i--) {
        const a = ed[i], b = ed[i + 1], sg = i % 2 ? 1 : -1, poly = [-140, a, 140, a, 140, b, -140, b];
        if (i === n - 1) { drawPoly(v, snap, poly, 0, 0, 0, 0, 0); continue; }
        const s = t > 104 ? sim({ vx: sg * .7, vy: 0, vr: sg * .012, py: (a + b) / 2, floor: -(b - a) / 2 - (n - 1 - i) * 11, g: .8 }, t - 104) : { dx: 0, dy: 0, r: 0 };
        drawPoly(v, snap, poly, 0, (a + b) / 2, sg * 16 * sl + s.dx, s.dy, s.r);
      }
    },
    front(E, v) {
      const t = E.t; if (t < 44 || t > 150) return;
      const up = eOut(fallK(t, 44, 10)) * (1 - fallK(t, 136, 14)), xa = v.x + v.facing * 190, xb = v.x - v.facing * 190;
      clipAbove(() => { for (const x of [xa, xb]) { rrect(x - 12, -340 * up, 24, 344, 5, '#3a3e48'); ctx.fillStyle = '#ff2a3a'; for (const y of this.YS) { ctx.beginPath(); ctx.arc(x, y * S + 340 * (1 - up), 5, 0, 7); ctx.fill(); } } });
      if (t < 56 || t > 84) return;
      const k = eIn(fallK(t, 56, 16)), a = 1 - fallK(t, 74, 10);
      ctx.save(); ctx.globalAlpha = a; ctx.shadowColor = '#ff2a3a'; ctx.shadowBlur = 16; ctx.lineCap = 'round';
      for (const y of this.YS) for (const [c, lw2] of [['#ff2a3a', 6], ['#fff', 2]]) { ctx.strokeStyle = c; ctx.lineWidth = lw2; ctx.beginPath(); ctx.moveTo(xa, y * S); ctx.lineTo(lerp(xa, xb, k), y * S); ctx.stroke(); }
      ctx.restore();
    }
  },
  trophy: { gap: 160, len: 250, key: 50,
    CATCH: P({ lean: .1, head: -.2, fua: 2.4, ffa: 2.6, wa: 3.1, bua: .3, bfa: 1.5 }),
    w(t, f) { return kf(t, [[24, GD(f)], [38, XP.hwind], [50, XP.hstrike], [66, XP.hstrike], [84, this.CATCH], [100, XP.raise], [200, XP.raise], [230, GD(f)]]); },
    v(t) { return t < 50 ? VP.dizzy(t) : kf(t, [[50, VP.dizzy(50)], [64, VP.kneel], [96, VP.kneel], [112, VP.fallF]]); },
    head(w, v, t) {
      const J0 = Jof(this.v(50)), st = lw(v, J0.head[0], J0.head[1]), tip = limbWorld(w, fkFor(w), 'wt');
      if (t >= 84) return [tip[0], tip[1] - 18, .3 * w.facing];
      const k = fallK(t, 50, 34); return [lerp(st[0], tip[0], k), lerp(st[1], tip[1] - 18, k) - Math.sin(k * Math.PI) * 260, (t - 50) * .35 * -v.facing];
    },
    upd(E, w, v) {
      const t = E.t, J0 = Jof(this.v(50));
      if (t === 38) sfx('whoosh2');
      if (t === 50) { sfx('slash2'); sfx('gore'); emit({ e: 'shake', a: 14 }); const n = lw(v, J0.neck[0], J0.neck[1]); bleed(n[0], n[1], 26, v.facing, 6, 9); }
      if (t > 50 && t < 112 && t % 3 === 0) { const J = Jof(this.v(t)), n = lw(v, J.neck[0], J.neck[1]); bleed(n[0], n[1], 2, rnd(-.4, .4), 2, 9); }
      if (t === 84) { sfx('impale'); emit({ e: 'shake', a: 6 }); }
      if (t > 84 && t < 200 && t % 6 === 0) { const h = this.head(w, v, t); bleed(h[0], h[1] + 18, 1, 0, 1, 1); }
      if (t === 100) sfx('roar'); if (t === 112) sfx('down');
    },
    draw(E, v) { const t = E.t; vdraw(v, Jof(this.v(t)), t < 50 ? {} : { noHead: 1, stump: 1 }); },
    front(E, v, w) {
      const t = E.t; if (t < 50) return;
      const J0 = Jof(this.v(50)), [X, Y, r] = this.head(w, v, t);
      if (w.wp < 0 && t >= 80) { const J = fkFor(w), a = limbWorld(w, J, 'fh'), b = limbWorld(w, J, 'wt'); ctx.save(); ctx.strokeStyle = OL; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); ctx.strokeStyle = '#8a8e98'; ctx.lineWidth = 4; ctx.stroke(); ctx.restore(); }
      const lx = (X - v.x) / (v.facing * S), ly = (Y - v.y) / S;
      drawFighter(vvOf(v), J0, { onlyHead: 1, face: 'ko', xf: { px: J0.head[0], py: J0.head[1], dx: lx - J0.head[0], dy: ly - J0.head[1], r: r * v.facing } });
    }
  },
  pumpkin: { gap: 200, len: 250, key: 130,
    w(t, f) { return kf(t, [[24, GD(f)], [36, XP.raise], [56, XP.raise], [62, XP.pointDown], [100, XP.point], [126, XP.point], [132, XP.fist], [160, XP.fist], [190, GD(f)], [225, POSE.win]]); },
    v(t) { if (t < 60) return VP.dizzy(t); if (t < 130) return VP.agony(t); return kf(t, [[130, VP.agony(130)], [144, VP.kneel], [162, VP.fallF]]); },
    hp(v, t) { const J = Jof(this.v(t)), h = lw(v, J.head[0], J.head[1]); return t < 60 ? [h[0], lerp(-1500, h[1] - 6, eIn(fallK(t, 44, 16)))] : [h[0], h[1] - 6]; },
    upd(E, w, v) {
      const t = E.t;
      if (t === 44) sfx('whoosh2');
      if (t === 60) { sfx('heavy'); sfx('crush'); emit({ e: 'shake', a: 10 }); const h = this.hp(v, t); for (let i = 0; i < 3; i++) emit({ e: 'small', x: h[0], y: h[1], c: '#e8782a' }); }
      if (t === 64) sfx('scream'); if (t === 100) sfx('burn'); if (t === 124) sfx('sizzle');
      if (t >= 80 && t < 130 && t % 3 === 0) { const h = this.hp(v, t); emit({ e: 'flame', x: h[0] + rnd(-40, 40), y: h[1] - rnd(0, 50), c: t % 2 ? '#ff8a2a' : '#ffd34a' }); }
      if (t === 130) { const h = this.hp(v, t); sfx('boom'); sfx('gore'); emit({ e: 'boom', x: h[0], y: h[1], r: 90, c: '#ff8a2a' }); emit({ e: 'gib', x: h[0], y: h[1], n: 10 }); for (let i = 0; i < 6; i++) emit({ e: 'small', x: h[0], y: h[1], c: i % 2 ? '#e8782a' : '#ffd34a' }); bleed(h[0], h[1], 30, 0, 9, 12); }
      if (t > 130 && t < 160 && t % 3 === 0) { const J = Jof(this.v(t)), n = lw(v, J.neck[0], J.neck[1]); bleed(n[0], n[1], 2, 0, 2, 8); emit({ e: 'smoke2', x: n[0], c: '#3a3a3e' }); }
      if (t === 162) sfx('down');
    },
    draw(E, v) { const t = E.t; vdraw(v, Jof(this.v(t)), t < 60 ? {} : t < 130 ? { noHead: 1 } : { noHead: 1, stump: 1, face: 'ko' }); },
    front(E, v) { const t = E.t; if (t < 44 || t >= 130) return; const h = this.hp(v, t); propPumpkin(h[0], h[1], 1.55, fallK(t, 70, 40)); }
  },
  icicle: { gap: 220, len: 250, key: 92,
    SP: [['mid', .15, 110], ['mid', 3.0, 105], ['neck', -2.0, 70], ['hip', -.5, 80], ['fs', -.8, 90], ['bs', -2.5, 85], ['fk', .6, 60], ['bk', 2.6, 60], ['fe', -1.1, 55], ['be', -2.1, 55], ['head', -1.5, 55]],
    w(t, f) { return kf(t, [[24, GD(f)], [34, XP.point], [84, XP.point], [88, XP.hold], [92, XP.squeeze], [130, XP.squeeze], [160, GD(f)], [210, POSE.win]]); },
    v(t) { return t < 40 ? VP.dizzy(t) : kf(t, [[40, VP.dizzy(40)], [56, VP.scream(56)]]); },
    rot(t) { return -1.5 * eIn(fallK(t, 150, 22)); },
    upd(E, w, v) {
      const t = E.t;
      if (t === 44 || t === 62) sfx('freeze'); if (t === 48) sfx('scream');
      if (t >= 44 && t < 80 && t % 4 === 0) emit({ e: 'smoke2', x: v.x + rnd(-60, 60), c: '#dff6ff' });
      if (t === 92) { sfx('impale'); sfx('shatter'); sfx('gore'); emit({ e: 'shake', a: 18 }); const J = Jof(this.v(t)), c = lw(v, ...torsoPt(J, .5, 0)); bleed(c[0], c[1], 20, 0, 6, 6); emit({ e: 'ring', x: c[0], y: c[1], r: 140, c: '#dff6ff' }); }
      if (t > 92 && t < 150 && t % 5 === 0) { const J = Jof(this.v(t)), c = lw(v, ...torsoPt(J, rnd(.2, .9), 0)); emit({ e: 'drip', x: c[0], y: c[1], c: '#a3101e' }); }
      if (t === 172) { sfx('crush'); sfx('shatter'); emit({ e: 'shake', a: 14 }); for (let i = 0; i < 4; i++) emit({ e: 'small', x: v.x - v.facing * rnd(40, 260), y: -20, c: '#dff6ff' }); emit({ e: 'dust', x: v.x - v.facing * 140, n: 10, c: '#dff6ff' }); }
    },
    draw(E, v) {
      const t = E.t, J = Jof(this.v(t)), k = fallK(t, 44, 30), r = this.rot(t);
      vdraw(v, J, { face: 'hurt', filter: iceF(k), xf: { px: 0, py: 0, r } });
      if (t < 92) return;
      inLocal(v, () => { ctx.rotate(r);
        this.SP.forEach(([j, a, L], i) => { const g = eOut(fallK(t, 92 + i * 1.5, 7)); if (g <= 0) return; const p = j === 'mid' ? torsoPt(J, .5, 0) : J[j];
          ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(a); shapeFill([0, -8, L * g, 0, 0, 8], '#dff6ff', 2.5); shapeFill([0, -5, L * g * .35, 0, 0, 5], '#a3101e', 0); ctx.restore(); }); });
    }
  },
  devour: { gap: 330, len: 250, key: 96,
    w(t, f) { return kf(t, [[24, GD(f)], [36, XP.raise], [60, XP.raise], [66, XP.pointDown], [180, XP.pointDown], [205, GD(f)], [235, POSE.win]]); },
    v(t) { return t < 40 ? VP.dizzy(t) : VP.scream(t); },
    rise(t) { return eOut(fallK(t, 56, 14)) - eIn(fallK(t, 140, 24)); },
    gp(t) { return t < 70 ? 60 : t < 88 ? lerp(60, 160, eOut(fallK(t, 70, 18))) : lerp(160, 6, eIn(fallK(t, 88, 8))); },
    upd(E, w, v) {
      const t = E.t;
      if (t === 40) { sfx('drone'); emit({ e: 'shake', a: 6 }); }
      if (t === 56) { sfx('roar'); emit({ e: 'dust', x: v.x, n: 16, s: 1.5 }); emit({ e: 'shake', a: 14 }); }
      if (t === 60) sfx('scream'); if (t === 88) sfx('whoosh2');
      if (t === 96) { sfx('crush'); sfx('gore'); sfx('bones'); emit({ e: 'shake', a: 22 }); bleed(v.x, -200, 36, 0, 9, 12); emit({ e: 'gib', x: v.x, y: -180, n: 8 }); }
      if (t > 96 && t < 140 && t % 3 === 0) emit({ e: 'drip', x: v.x + rnd(-30, 30), y: -rnd(60, 360), c: '#a3101e' });
      if (t === 110) sfx('bones'); if (t === 140) sfx('drone');
    },
    draw(E, v) {
      const t = E.t;
      drawCrack(v.x - 220, v.x + 220, fallK(t, 40, 20));
      if (t >= 40 && t < 160) { ctx.save(); ctx.globalAlpha = .5 * Math.min(1, (t - 40) / 10, (160 - t) / 20); ctx.translate(v.x, 3); ctx.scale(1, .22); const g = ctx.createRadialGradient(0, 0, 10, 0, 0, 260); g.addColorStop(0, '#ff7a2a'); g.addColorStop(1, 'rgba(255,60,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 260, 0, 7); ctx.fill(); ctx.restore(); }
      if (t < 96) vdraw(v, Jof(this.v(t)));
      else { ctx.save(); ctx.globalAlpha = fallK(t, 96, 20); ctx.fillStyle = '#5a0610'; ctx.beginPath(); ctx.ellipse(v.x, 3, 130, 22, 0, 0, 7); ctx.fill(); ctx.restore(); }
    },
    jaw(x, oy, side, op) {
      ctx.save(); ctx.translate(x, oy); ctx.scale(side, 1); ctx.rotate(.3 * op - .14);
      shapeFill([0, 20, -14, -160, 0, -330, 34, -430, 90, -390, 120, -210, 110, 20], '#6a1a1a', 6);
      ctx.strokeStyle = '#4a0e0e'; ctx.lineWidth = 5; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(70, -60 - i * 70, 30, 2.4, 3.9); ctx.stroke(); }
      ctx.fillStyle = '#f4ecd8'; ctx.strokeStyle = OL; ctx.lineWidth = 2.5;
      for (let y = -40; y > -390; y -= 40) { const x0 = y > -160 ? -10 : y > -330 ? -8 + (y + 160) * .05 : 10; ctx.beginPath(); ctx.moveTo(x0, y - 13); ctx.lineTo(x0 - 36, y); ctx.lineTo(x0, y + 13); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      ctx.save(); ctx.shadowColor = '#ffd84a'; ctx.shadowBlur = 16; ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.ellipse(70, -350, 14, 8, -.5, 0, 7); ctx.fill(); ctx.restore();
      ctx.restore();
    },
    front(E, v) { const t = E.t, r = this.rise(t); if (r <= 0) return; const oy = 460 * (1 - r), g = this.gp(t); const op = (g - 6) / 154; clipAbove(() => { this.jaw(v.x - g - 10, oy, -1, op); this.jaw(v.x + g + 10, oy, 1, op); }); }
  },
  clones: { gap: 230, len: 240, key: 92,
    CL: [[1, 0, 82, 160], [1, 0, 140, 250], [-1, 0, 82, 120], [1, -230, 55, 150], [-1, -230, 55, 110]],
    w(t, f) { return kf(t, [[24, GD(f)], [34, XP.hold], [86, XP.hold], [92, XP.point], [130, XP.point], [160, GD(f)], [200, POSE.win]]); },
    v(t) { if (t < 40) return VP.dizzy(t); if (t < 92) return VP.scream(t); return kf(t, [[92, VP.stiff(92)], [130, VP.stiff(92)], [144, VP.kneel], [160, VP.fallF]]); },
    PTS: [[.4, 6], [.6, -5], [.75, 8], [.3, -6], [.55, 2], [.85, -2]],
    upd(E, w, v) {
      const t = E.t;
      this.CL.forEach(([sd, oy, dd, st], i) => { const cx = v.x - v.facing * sd * st; if (t === 40 + i * 4) { emit({ e: 'smoke', x: cx }); if (i % 2 === 0) sfx('smoke'); } if (t === 118) emit({ e: 'smoke', x: v.x - v.facing * sd * dd }); });
      if (t === 50) sfx('scream'); if (t === 86) sfx('whoosh2');
      if (t === 92) { sfx('impale'); sfx('gore'); sfx('slash2'); emit({ e: 'shake', a: 14 }); const J = Jof(this.v(92)); for (const [k, o] of this.PTS) { const q = lw(v, ...torsoPt(J, k, o)); bleed(q[0], q[1], 6, rnd(-1, 1), 5, 6); } }
      if (t === 118) sfx('smoke'); if (t === 160) { sfx('down'); emit({ e: 'dust', x: v.x + v.facing * 60, n: 7 }); }
    },
    draw(E, v) { const t = E.t, J = Jof(this.v(t)); vdraw(v, J, { face: t >= 92 ? 'ko' : 'hurt' }); if (t >= 92) wounds(v, J, this.PTS, 4.5); },
    front(E, v, w) {
      const t = E.t; if (t < 40 || t >= 126) return;
      const r = reachOf(w);
      this.CL.forEach(([sd, oy, dd, st], i) => {
        const t0 = 40 + i * 4; if (t < t0) return;
        const a = Math.min(1, (t - t0) / 6) * (1 - fallK(t, 118, 8)) * (t >= 92 ? .65 : .85), cx = v.x - v.facing * sd * st, fc = Math.sign(v.x - cx) || 1, k = eIn(fallK(t, 86, 6));
        const x = lerp(cx, v.x - fc * dd, k), y = oy ? lerp(oy, -110, k) : 0, pose = t < 86 ? MOVES.k1.wind : MOVES.k1.strike;
        const J = fk(oy ? Object.assign({}, pose, { plant: false, hy: -60 }) : pose, r, r);
        drawFighter(Object.assign({}, w, { x, y, facing: fc, state: 'exec', hp: 1 }), J, { filter: 'brightness(0)', alpha: a, glowCol: '#7a3aff' });
      });
    }
  },
  drain: { gap: 210, len: 250, key: 140,
    w(t, f) { return kf(t, [[24, GD(f)], [34, XP.point], [150, XP.point], [160, XP.fist], [190, XP.fist], [215, GD(f)], [240, POSE.win]]); },
    v(t) { return t < 40 ? VP.dizzy(t) : kf(t, [[40, VP.dizzy(40)], [56, VP.scream(56)], [140, VP.scream(90)]]); },
    upd(E, w, v) {
      const t = E.t;
      if (t === 44) sfx('drone'); if (t >= 50 && t < 140 && (t - 50) % 18 === 0) sfx('heartbeat'); if (t === 60) sfx('scream');
      if (t === 140) sfx('sizzle'); if (t === 150) { sfx('crush'); sfx('bones'); emit({ e: 'shake', a: 8 }); }
      if (t >= 150 && t < 200 && t % 3 === 0) emit({ e: 'dust', x: v.x + rnd(-60, 60), n: 1, c: '#7a6a58' });
    },
    draw(E, v) {
      const t = E.t, k = fallK(t, 50, 90), sx = 1 - .22 * k, sy = 1 - .08 * k;
      drawDustPile(v.x, .9 * fallK(t, 150, 40));
      if (t < 150) return vdraw(v, Jof(this.v(t)), { face: 'hurt', filter: `sepia(${k}) saturate(${1 - .6 * k}) brightness(${1 - .45 * k}) contrast(${1 + .3 * k})`, xf: { px: 0, py: 0, sx, sy } });
      const J0 = Jof(this.v(140)), snap = snapOnce(E, 'd', v, J0, 'sepia(1) saturate(.4) brightness(.55) contrast(1.3)');
      ctx.save(); ctx.translate(v.x, v.y); ctx.scale(.78, .92); ctx.translate(-v.x, -v.y);
      drawChunks(v, snap, gridChunks(E, 'dc', 5, 9, -70, -250, 140, 262, (r, i, j) => ({ vx: (r() - .5) * 1.2, vy: -r() * .5, vr: (r() - .5) * .08, g: .5, delay: (8 - j) * 2 + r() * 8, hide: 46 + r() * 20, floor: -6 - r() * 6 })), t - 150);
      ctx.restore();
    },
    front(E, v, w) {
      const t = E.t; if (t < 50 || t > 170) return;
      const a = Math.min(1, (t - 50) / 10, (150 - t) / 10);
      if (a > 0) { const J = Jof(this.v(t)), c = lw(v, ...torsoPt(J, .65, 0)), h = limbWorld(w, fkFor(w), 'fh'), mx = (c[0] + h[0]) / 2, my = Math.min(c[1], h[1]) - 90;
        ctx.save(); ctx.globalAlpha = a; ctx.lineCap = 'round'; ctx.shadowColor = '#ff2a3a'; ctx.shadowBlur = 14;
        for (const [col, lw2, dash] of [['#5a0610', 12, null], ['#c0101e', 7, [16, 10]]]) { ctx.strokeStyle = col; ctx.lineWidth = lw2; ctx.setLineDash(dash || []); ctx.lineDashOffset = -t * 4; ctx.beginPath(); ctx.moveTo(c[0], c[1]); ctx.quadraticCurveTo(mx, my, h[0], h[1]); ctx.stroke(); }
        ctx.restore(); }
      const ag = Math.min(1, (t - 60) / 20, (170 - t) / 20); if (ag <= 0) return;
      const Jw = fkFor(w), tc = limbWorld(w, Jw, 'hip'); ctx.save(); ctx.globalAlpha = .45 * ag; const g = ctx.createRadialGradient(tc[0], tc[1] - 60, 10, tc[0], tc[1] - 60, 180); g.addColorStop(0, 'rgba(255,40,60,.7)'); g.addColorStop(1, 'rgba(255,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(tc[0] - 200, tc[1] - 260, 400, 400); ctx.restore();
    }
  },
  rockclap: { gap: 330, len: 250, key: 80,
    SLAM: PC({ lean: .7, head: .2, fua: .2, ffa: .3, bua: .1, bfa: .3 }),
    WIDE: P({ lean: -.1, head: -.2, fua: 1.4, ffa: .9, bua: -1.4, bfa: -.9 }),
    CLAP: P(Object.assign({ lean: .2, fua: 1.57, ffa: 1.57, bua: 1.5, bfa: 1.6 }, STEP_L)),
    w(t, f) { return kf(t, [[24, GD(f)], [36, this.SLAM], [46, this.SLAM], [62, this.WIDE], [74, this.WIDE], [80, this.CLAP], [130, this.CLAP], [160, GD(f)], [220, POSE.win]]); },
    v(t) { return t < 44 ? VP.dizzy(t) : VP.scream(Math.min(t, 80)); },
    RW: 160,
    rk(t) { const h = 380 * eOut(fallK(t, 44, 16)) * (1 - eIn(fallK(t, 150, 26))); const g = t < 72 ? 80 : t < 80 ? lerp(80, 4, eIn(fallK(t, 72, 8))) : t < 150 ? 4 : lerp(4, 40, fallK(t, 150, 26)); return { h, g }; },
    upd(E, w, v) {
      const t = E.t;
      if (t === 36) { sfx('heavy'); emit({ e: 'shake', a: 10 }); emit({ e: 'dust', x: w.x + w.facing * 60, n: 8 }); }
      if (t === 44) { sfx('crush'); emit({ e: 'dust', x: v.x - 160, n: 10, s: 1.4 }); emit({ e: 'dust', x: v.x + 160, n: 10, s: 1.4 }); emit({ e: 'shake', a: 12 }); }
      if (t === 50) sfx('scream'); if (t === 72) sfx('whoosh2');
      if (t === 80) { sfx('crush'); sfx('gore'); sfx('bones'); emit({ e: 'shake', a: 26 }); bleed(v.x, -390, 30, 0, 5, 14); bleed(v.x, -10, 16, 0, 9, 3); emit({ e: 'dust', x: v.x, n: 14, s: 1.4, c: '#8a7a6a' }); }
      if (t > 80 && t < 130 && t % 4 === 0) bleed(v.x + rnd(-6, 6), -rnd(20, 380), 1, rnd(-.3, .3), 1, 1);
      if (t === 150) { sfx('heavy'); emit({ e: 'dust', x: v.x, n: 12, c: '#8a7a6a' }); }
      if (t === 196) sfx('down');
    },
    draw(E, v) { const t = E.t, J = Jof(this.v(t)); if (t < 80) return vdraw(v, J); vdraw(v, J, { face: 'ko', filter: 'brightness(.8) saturate(1.3)', xf: { px: 0, py: 0, sx: .09, r: -1.5 * eIn(fallK(t, 180, 16)) } }); },
    front(E, v) { const t = E.t, { h, g } = this.rk(t); if (h <= 2) return; const W = this.RW; clipAbove(() => { propRock(v.x - g - W / 2, h, W, 1); propRock(v.x + g + W / 2, h, W, -1); }); }
  },
  bigfoot: { gap: 260, len: 250, key: 82,
    LOOK: t => P({ lean: -.35, head: -.8, fua: 2.3 + Math.sin(t * 1.4) * .08, ffa: 2.9, bua: 2.1 + Math.cos(t * 1.3) * .08, bfa: 2.8, dx: Math.sin(t * 2) * 1.5 }),
    w(t, f) { return kf(t, [[24, GD(f)], [36, XP.raise], [200, XP.raise], [225, POSE.win]]); },
    v(t) { return t < 40 ? VP.dizzy(t) : t < 82 ? kf(t, [[40, VP.dizzy(40)], [52, this.LOOK(t)]]) : DOWNB; },
    fy(t) { if (t < 56) return -2600; if (t < 74) return lerp(-2600, -900, eOut(fallK(t, 56, 18))); if (t < 82) return lerp(-900, 0, eIn(fallK(t, 74, 8))); if (t < 140) return 0; return lerp(0, -2600, eIn(fallK(t, 140, 30))); },
    upd(E, w, v) {
      const t = E.t;
      if (t === 40) sfx('drone'); if (t === 56) sfx('roar'); if (t === 60) sfx('scream'); if (t === 74) sfx('whoosh2');
      if (t === 82) { sfx('crush'); sfx('freeze'); sfx('bones'); emit({ e: 'shake', a: 30 }); emit({ e: 'quake', x: v.x, c: '#bfefff' }); for (let i = 0; i < 6; i++) emit({ e: 'small', x: v.x + rnd(-150, 150), y: -10, c: '#dff6ff' }); bleed(v.x + 150, -10, 10, 1, 7, 3); bleed(v.x - 150, -10, 10, -1, 7, 3); }
      if (t === 140) sfx('heavy'); if (t >= 140 && t < 190 && t % 4 === 0) emit({ e: 'smoke2', x: v.x + rnd(-120, 120), c: '#dff6ff' });
    },
    draw(E, v) {
      const t = E.t, sk = fallK(t, 40, 42);
      if (sk > 0 && t < 160) { ctx.save(); ctx.globalAlpha = .55 * sk * (1 - fallK(t, 140, 20)); ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(v.x, 2, 60 + 140 * sk, (60 + 140 * sk) * .22, 0, 0, 7); ctx.fill(); ctx.restore(); }
      if (t < 82) return vdraw(v, Jof(this.v(t)));
      vdraw(v, Jof(DOWNB), { face: 'ko', filter: ICEF, xf: { px: 0, py: 0, sy: .22, sx: 1.25 } });
      ctx.save(); ctx.globalAlpha = .6; ctx.fillStyle = '#5a0610'; ctx.beginPath(); ctx.ellipse(v.x, 3, 170, 18, 0, 0, 7); ctx.fill(); ctx.restore();
    },
    front(E, v) { const t = E.t, y = this.fy(t); if (y > -2500) propFoot(v.x, y, 1); }
  },
  doll: { gap: 240, len: 250, key: 172,
    PINS: [56, 76, 96, 116],
    w(t, f) { return kf(t, [[24, GD(f)], [34, XP.hold], [140, XP.hold], [146, XP.squeeze], [170, XP.squeeze], [176, XP.fist], [205, XP.fist], [230, GD(f)]]); },
    v(t) {
      if (t < 40) return VP.dizzy(t);
      const p = Object.assign({}, VP.stiff(t * .5)), j = i => t >= this.PINS[i] ? Math.max(0, 1 - (t - this.PINS[i]) / 16) : 0, on = i => t >= this.PINS[i] ? 1 : 0;
      p.lean -= .4 * j(0); p.head -= .5 * j(0) - .3 * on(3) - 1.0 * j(3);
      if (on(1)) { p.bua = -.2 - 1.2 * j(1); p.bfa = .1; }
      p.fth += .9 * j(2) + .3 * on(2); p.fsh -= 1.4 * j(2) + .6 * on(2);
      return t < 172 ? p : VP.agony(t);
    },
    upd(E, w, v) {
      const t = E.t;
      this.PINS.forEach((t0, i) => { if (t !== t0) return; sfx(i === 3 ? 'gore' : 'cut'); const J = Jof(this.v(t)), p = [torsoPt(J, .6, 0), J.be, J.fk, J.head][i], q = lw(v, p[0], p[1]); bleed(q[0], q[1], 8, -v.facing, 4, 5); emit({ e: 'shake', a: 5 }); });
      if (t === 58) sfx('scream'); if (t === 140) { sfx('magic'); sfx('bones'); } if (t === 152 || t === 164) sfx('bones');
      if (t === 172) { sfx('crush'); sfx('gore'); sfx('bones'); emit({ e: 'shake', a: 22 }); const J = Jof(this.v(171)), q = lw(v, ...torsoPt(J, .5, 0)); bleed(q[0], q[1], 36, 0, 9, 11); emit({ e: 'gib', x: q[0], y: q[1], n: 8 }); }
      if (t === 190) sfx('down');
    },
    draw(E, v) {
      const t = E.t, J = Jof(this.v(t));
      if (t < 172) { const sp = t >= 140 ? Math.cos((t - 140) * .55) : null; return vdraw(v, J, { face: t > 56 ? 'ko' : 'hurt', spinX: sp == null ? null : (sp < 0 ? -1 : 1) * Math.max(.15, Math.abs(sp)) }); }
      const k = eIn(fallK(t, 172, 8)), s = 1 - .72 * k, J0 = Jof(this.v(171)), c = torsoPt(J0, .5, 0), dy = (-40 - c[1]) * eIn(fallK(t, 178, 10));
      inLocal(v, () => { ctx.globalAlpha *= k; ctx.fillStyle = '#6a0a12'; ctx.beginPath(); ctx.arc(c[0], c[1] + dy, 44 * k, 0, 7); ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = OL; ctx.stroke(); });
      vdraw(v, J0, { face: 'ko', filter: 'brightness(.75) saturate(1.4)', xf: { px: c[0], py: c[1], dy, sx: s, sy: s, r: k * 2.4 } });
    },
    front(E, v, w) {
      const t = E.t; if (t < 30 || t > 215) return;
      const h = limbWorld(w, fkFor(w), 'fh'), n = this.PINS.filter(p => t >= p - 4).length, k = eIn(fallK(t, 168, 6));
      ctx.save(); ctx.translate(h[0] + w.facing * 6, h[1] - 26); ctx.scale(1.8 * w.facing, 1.8 * (1 - .65 * k)); if (t >= 140 && t < 170) ctx.rotate(Math.sin((t - 140) * .55) * .7); propDoll(0, 0, n); ctx.restore();
    }
  },
  shadow: { gap: 260, len: 250, key: 140,
    w(t, f) { return kf(t, [[24, GD(f)], [34, XP.point], [150, XP.point], [175, GD(f)], [215, POSE.win]]); },
    v(t) { if (t < 44) return VP.dizzy(t); if (t < 72) return VP.scream(t); return VP.agony(t); },
    sink(t) { return 330 * eIn(fallK(t, 100, 60)); },
    upd(E, w, v) {
      const t = E.t;
      if (t === 40) sfx('drone'); if (t === 48) sfx('smoke'); if (t === 60) sfx('scream'); if (t === 72) sfx('heartbeat');
      if (t >= 44 && t < 170 && t % 3 === 0) emit({ e: 'smoke2', x: v.x + rnd(-150, 150), c: t % 2 ? '#1a1022' : '#2a1a3a' });
      if (t === 100) sfx('drone'); if (t === 110) sfx('scream'); if (t === 140) { sfx('swarm'); emit({ e: 'flash', n: 2 }); } if (t === 170) sfx('smoke');
    },
    pool(v, t) { const r = 170 * eOut(fallK(t, 40, 20)) * (1 - eIn(fallK(t, 165, 22))); if (r <= 1) return; ctx.save(); ctx.translate(v.x, 3); ctx.scale(1, .22); const g = ctx.createRadialGradient(0, 0, 5, 0, 0, r); g.addColorStop(0, '#000'); g.addColorStop(.8, '#0a0410'); g.addColorStop(1, 'rgba(106,42,255,.6)'); ctx.fillStyle = g; ctx.shadowColor = '#6a2aff'; ctx.shadowBlur = 24; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); ctx.restore(); },
    draw(E, v) {
      const t = E.t, J = Jof(this.v(t)), sk = this.sink(t);
      this.pool(v, t);
      if (t >= 44 && sk < 330) { const rise = 320 * (1 - eOut(fallK(t, 48, 26))), sp = t < 72 ? VP.reach(t) : GRABHI;
        drawFighter(Object.assign(vvOf(v), { x: v.x - v.facing * 34 * S }), Jof(sp), { face: 'ko', filter: 'brightness(0)', glowCol: '#6a2aff', alpha: .92, clip: ABOVE, xf: { px: 0, py: 0, dy: rise + sk } }); }
      if (sk < 330) vdraw(v, J, { face: 'hurt', clip: ABOVE, filter: `brightness(${1 - .5 * fallK(t, 72, 60)})`, xf: { px: 0, py: 0, dy: sk } });
    },
    front(E, v) {
      const t = E.t, a = fallK(t, 70, 8), sk = this.sink(t); if (a <= 0 || sk >= 330) return;
      const J = Jof(this.v(t));
      inLocal(v, () => { ctx.beginPath(); ctx.rect(-300, -900, 600, 900 - sk); ctx.clip(); ctx.translate(0, sk); ctx.globalAlpha *= a * .95; ctx.lineCap = 'round'; ctx.shadowColor = '#6a2aff'; ctx.shadowBlur = 12; ctx.strokeStyle = '#000';
        for (const [k, o] of [[.78, 0], [.45, 6]]) { const p = torsoPt(J, k, 0); ctx.lineWidth = 15; ctx.beginPath(); ctx.moveTo(p[0] - 42, p[1] - 6); ctx.quadraticCurveTo(p[0] + 10, p[1] + 14 + o, p[0] + 34, p[1] - 4); ctx.stroke(); } });
    }
  },
  press: { gap: 260, len: 250, key: 150,
    w(t, f) { return kf(t, [[24, GD(f)], [36, XP.point], [150, XP.point], [160, XP.fist], [200, XP.fist], [230, POSE.win]]); },
    v(t) { return t < 44 ? VP.dizzy(t) : t < 90 ? VP.scream(t) : VP.reach(t * .3); },
    yb(t) { if (t < 40) return -2400; if (t < 96) return lerp(-2400, -330, eOut(fallK(t, 40, 56))); if (t < 150) return lerp(-330, -16, eIn(fallK(t, 96, 54))); if (t < 185) return -16; return lerp(-16, -2400, eIn(fallK(t, 185, 40))); },
    upd(E, w, v) {
      const t = E.t;
      if (t === 40) sfx('drone'); if (t === 96) { sfx('block'); sfx('smoke'); } if (t === 102) sfx('scream');
      if (t > 96 && t < 150 && t % 10 === 0) sfx('bones');
      if (t >= 128 && t < 156 && t % 2 === 0) { bleed(v.x + 100, -10, 2, 1, 8, 2); bleed(v.x - 100, -10, 2, -1, 8, 2); }
      if (t === 150) { sfx('crush'); sfx('gore'); emit({ e: 'shake', a: 24 }); emit({ e: 'dust', x: v.x, n: 12 }); }
      if (t === 185) { sfx('smoke'); emit({ e: 'smoke2', x: v.x - 110, c: '#e8e4dc' }); emit({ e: 'smoke2', x: v.x + 110, c: '#e8e4dc' }); }
    },
    draw(E, v) {
      const t = E.t, sy = t < 96 ? 1 : clamp(-this.yb(Math.min(t, 150)) / 330, .05, 1), sx = 1 + (1 - sy) * .6;
      if (t >= 150) { ctx.save(); ctx.fillStyle = '#5a0610'; ctx.globalAlpha = .9; ctx.beginPath(); ctx.ellipse(v.x, 3, 160, 16, 0, 0, 7); ctx.fill(); ctx.restore(); }
      vdraw(v, Jof(this.v(t)), { face: t > 120 ? 'ko' : 'hurt', xf: { px: 0, py: 0, sx, sy } });
    },
    front(E, v) { const t = E.t, y = this.yb(t); if (y > -2390) propPress(v.x, y); }
  },
  petrify: { gap: 240, len: 250, key: 110,
    w(t, f) { return kf(t, [[24, GD(f)], [34, XP.point], [104, XP.point], [112, XP.raise], [126, XP.raise], [132, XP.fist], [170, XP.fist], [200, GD(f)], [230, POSE.win]]); },
    v(t) { return t < 40 ? VP.dizzy(t) : kf(t, [[40, VP.dizzy(40)], [56, VP.scream(56)]]); },
    line(t) { return lerp(30, -290, eIO(fallK(t, 50, 60))); },
    upd(E, w, v) {
      const t = E.t;
      if (t === 34) sfx('magic'); if (t === 44) sfx('scream');
      if (t > 50 && t < 110 && t % 10 === 0) { sfx('bones'); emit({ e: 'small', x: v.x + rnd(-40, 40), y: this.line(t) * S, c: '#9a9a9a' }); }
      if (t === 110) { sfx('crush'); emit({ e: 'flash', n: 3 }); emit({ e: 'ring', x: v.x, y: -150, r: 150, c: '#bdbdbd' }); }
      if (t === 130) { sfx('crush'); sfx('heavy'); emit({ e: 'shake', a: 14 }); }
      if (t >= 130 && t < 175 && t % 3 === 0) emit({ e: 'dust', x: v.x + rnd(-70, 70), n: 1, c: '#8a8a88' });
      if (t === 156) sfx('down');
    },
    draw(E, v) {
      const t = E.t, J = Jof(this.v(t));
      drawDustPile(v.x, .8 * fallK(t, 132, 36));
      if (t < 130) { const L = this.line(t); if (L > -290) vdraw(v, J, { face: 'hurt', clip: x => x.rect(-300, -900, 600, 900 + L) }); vdraw(v, J, { face: 'hurt', filter: STONEF, clip: x => x.rect(-300, L, 600, 900) }); return; }
      const snap = snapOnce(E, 'p', v, J, STONEF);
      drawChunks(v, snap, gridChunks(E, 'pc', 5, 8, -80, -280, 160, 300, (r, i, j) => ({ vx: (r() - .5) * 2, vy: -r() * 1.5, vr: (r() - .5) * .3, g: .8, delay: (7 - j) * 3 + r() * 4, floor: -18 - r() * 14 })), t - 130);
    },
    front(E, v, w) {
      const t = E.t; if (t < 34 || t > 70) return;
      const m = limbWorld(w, fkFor(w), 'head'), J = Jof(this.v(t)), h = lw(v, ...torsoPt(J, .5, 0)), a = Math.min(1, (t - 34) / 4, (70 - t) / 6);
      ctx.save(); ctx.globalAlpha = a; ctx.shadowColor = '#7aff6a'; ctx.shadowBlur = 16; ctx.lineCap = 'round';
      for (const oy of [-6, 4]) for (const [c, lw2] of [['#7aff6a', 5], ['#fff', 1.8]]) { ctx.strokeStyle = c; ctx.lineWidth = lw2; ctx.beginPath(); ctx.moveTo(m[0] + w.facing * 14, m[1] + oy - 4); ctx.lineTo(h[0], h[1] + oy * 6); ctx.stroke(); }
      ctx.restore();
    }
  },
  boneout: { gap: 250, len: 250, key: 100,
    PULL: P(Object.assign({ lean: -.35, head: -.2, fua: .9, ffa: 1.3, bua: -.4, bfa: .6 }, STEP_L)),
    w(t, f) { return kf(t, [[24, GD(f)], [34, XP.point], [64, XP.point], [72, XP.fist], [100, XP.fist], [106, this.PULL], [160, this.PULL], [168, XP.point], [200, GD(f)], [230, POSE.win]]); },
    v(t) { return t < 40 ? VP.dizzy(t) : VP.agony(Math.min(t, 100)); },
    off(t) { return t < 100 ? 0 : 120 * eOut(fallK(t, 100, 14)); },
    upd(E, w, v) {
      const t = E.t;
      if (t === 40) sfx('magic'); if (t === 60) sfx('scream'); if (t > 60 && t < 100 && t % 8 === 0) sfx('bones');
      if (t === 100) { sfx('gore'); sfx('bones'); sfx('crush'); emit({ e: 'shake', a: 16 }); const J = Jof(this.v(100)), q = lw(v, ...torsoPt(J, .5, 0)); bleed(q[0], q[1], 30, v.facing, 7, 8); }
      if (t > 100 && t < 140 && t % 4 === 0) bleed(v.x + rnd(-30, 30), -rnd(5, 40), 1, 0, 1, 2);
      if (t === 168) sfx('magic'); if (t === 170) { sfx('bones'); sfx('heavy'); emit({ e: 'dust', x: v.x + v.facing * 120 * S, n: 8 }); }
    },
    draw(E, v) {
      const t = E.t, J = Jof(this.v(t));
      if (t < 100) { vdraw(v, J, { face: 'hurt', xf: { px: 0, py: 0, dx: Math.sin(t * 1.3) * 2 * fallK(t, 60, 30) } }); if (t % 6 < 3) drawSkeleton(v, J, .35 * fallK(t, 70, 30), true); return; }
      const k = eIO(fallK(t, 100, 30)), J0 = Jof(this.v(100));
      vdraw(v, J0, { face: 'ko', filter: `brightness(${1 - .35 * k}) saturate(${1 - .4 * k})`, xf: { px: 0, py: 0, sx: 1 + .5 * k, sy: 1 - .82 * k } });
      const sv = { x: v.x + v.facing * this.off(t) * S, y: v.y, facing: v.facing };
      if (t < 170) drawSkeleton(sv, J0, 1); else drawBonePile(sv, fallK(t, 170, 14));
    }
  },
  gore: { gap: 200, len: 250, key: 62,
    PAW: PC({ lean: .6, head: .4, fua: .3, ffa: 1.2, bua: -.3, bfa: .9 }),
    CH: P({ lean: .95, head: .5, fua: -.2, ffa: .8, bua: -.6, bfa: .5, fth: 1.1, fsh: -1.2, bth: -.7, bsh: -.6 }),
    TOSS: P({ lean: -.4, head: -.8, fua: 2.6, ffa: 3.0, bua: 2.4, bfa: 2.9 }),
    DRAPE: P({ plant: false, hy: -60, rot: -1.2, lean: -.3, head: 1.0, fua: 2.8, ffa: 3.0, bua: 2.5, bfa: 2.8, fth: .5, fsh: -.6, bth: -.1, bsh: -.5 }),
    w(t, f) { return kf(t, [[24, GD(f)], [34, this.PAW], [44, this.PAW], [50, this.CH], [90, this.CH], [96, this.TOSS], [130, this.TOSS], [160, GD(f)], [200, POSE.win]]); },
    v(t) {
      if (t < 44) return VP.dizzy(t); if (t < 62) return VP.scream(t); if (t < 90) return this.DRAPE;
      if (t < 120) return Object.assign({}, this.DRAPE, { rot: lerp(-1.2, -1.57 - 2 * Math.PI, eIO(fallK(t, 90, 30))) });
      return Object.assign({}, BROKEN, { rot: -1.57 - 2 * Math.PI });
    },
    upd(E, w, v) {
      const t = E.t, f = w.facing;
      if (t > 24 && t <= 44) w.x = lerp(v.x - f * 200, v.x - f * 380, eIO(fallK(t, 24, 20)));
      if (t > 44 && t <= 62) w.x = lerp(v.x - f * 380, v.x - f * 60, eIn(fallK(t, 44, 18)));
      if (t === 62) E.x62 = w.x;
      if (t > 62 && t <= 90) { w.x = clamp(E.x62 + f * 320 * eOut(fallK(t, 62, 28)), -STAGE + 60, STAGE - 60); v.x = w.x + f * 55; v.y = -70 * eOut(fallK(t, 62, 8)); }
      if (t === 90) E.xv = v.x;
      if (t > 90 && t <= 120) { const k = fallK(t, 90, 30); v.x = clamp(lerp(E.xv, w.x - f * 230, k), -STAGE + 60, STAGE - 60); v.y = lerp(-70, 0, k) - Math.sin(k * Math.PI) * 380; }
      if (t === 30) sfx('roar'); if (t === 34 || t === 40) emit({ e: 'dust', x: w.x, d: -f, n: 4 }); if (t === 44) sfx('dash');
      if (t > 44 && t < 62 && t % 3 === 0) emit({ e: 'dust', x: w.x, d: -f, n: 2 });
      if (t === 62) { sfx('impale'); sfx('gore'); emit({ e: 'shake', a: 16 }); bleed(v.x, -150, 24, f, 6, 7); }
      if (t > 62 && t < 90 && t % 3 === 0) bleed(v.x, -100, 2, 0, 2, 2);
      if (t === 90) sfx('whoosh2');
      if (t === 120) { v.y = 0; sfx('crush'); sfx('bones'); emit({ e: 'shake', a: 20 }); emit({ e: 'dust', x: v.x, n: 14, s: 1.4 }); bleed(v.x, -20, 14, 0, 6, 5); }
      if (t === 200) sfx('roar');
    },
    draw(E, v) { const t = E.t, J = Jof(this.v(t)); vdraw(v, J, { face: t >= 62 ? 'ko' : 'hurt' }); if (t >= 62) wounds(v, J, [[.45, 8], [.7, -6]], 6); }
  },
  holysword: { gap: 250, len: 250, key: 100, zoom: .8,
    KP: Object.assign({}, VP.kneel, { head: 1.0, lean: .3 }),
    w(t, f) { return kf(t, [[24, GD(f)], [36, XP.raise], [96, XP.raise], [100, XP.pointDown], [180, XP.pointDown], [210, GD(f)], [235, POSE.win]]); },
    v(t) { return t < 40 ? VP.dizzy(t) : t < 100 ? kf(t, [[40, VP.dizzy(40)], [60, VP.kneel]]) : kf(t, [[100, VP.kneel], [108, this.KP]]); },
    ty(t) { if (t < 40) return -3000; if (t < 92) return lerp(-2000, -300, eOut(fallK(t, 40, 52))) + Math.sin(t * .1) * 8; if (t < 100) return lerp(-300, 34, eIn(fallK(t, 92, 8))); return 34; },
    upd(E, w, v) {
      const t = E.t;
      if (t === 36) sfx('magic'); if (t === 50) sfx('drone'); if (t === 92) sfx('whoosh2');
      if (t === 100) { sfx('impale'); sfx('gore'); sfx('thunder'); emit({ e: 'shake', a: 24 }); emit({ e: 'flash', n: 5 }); const J = Jof(VP.kneel), q = lw(v, ...torsoPt(J, .5, 0)); bleed(q[0], q[1], 30, 0, 8, 8); emit({ e: 'ring', x: v.x, y: -10, r: 220, c: '#fff2b0' }); emit({ e: 'dust', x: v.x, n: 14, s: 1.4 }); }
      if (t > 100 && t < 160 && t % 4 === 0) emit({ e: 'drip', x: v.x + rnd(-14, 14), y: -rnd(60, 160), c: '#a3101e' });
      if (t === 140) sfx('magic');
    },
    draw(E, v) { const t = E.t; vdraw(v, Jof(this.v(t)), { face: t >= 100 ? 'ko' : 'hurt', glowCol: t >= 100 && t < 170 ? '#fff2b0' : null }); },
    front(E, v) {
      const t = E.t, a = Math.min(fallK(t, 36, 14), 1 - fallK(t, 140, 30));
      drawBeam(v.x, 170, 'rgba(255,240,180,.6)', a * .45);
      if (t < 40) return; const J = Jof(VP.kneel), x = lw(v, torsoPt(J, .5, 0)[0], 0)[0];
      clipAbove(() => { ctx.save(); ctx.translate(x, this.ty(t)); ctx.scale(.6, .6); propSword(0, 0, 1); ctx.restore(); });
    }
  },
  dice: { gap: 150, len: 250, key: 112,
    w(t, f) { if (t < 40) return kf(t, [[24, GD(f)], [40, MOVES.b1.wind]]); if (t < 92) return (t - 40) % 8 < 4 ? MOVES.b1.strike : MOVES.b2.strike; return kf(t, [[92, MOVES.b2.strike], [104, EX.iaido.SHEATHE], [200, EX.iaido.SHEATHE], [225, GD(f)]]); },
    v(t) { return t < 40 ? VP.dizzy(t) : VP.stiff(Math.min(t, 92)); },
    CUTX: [-45, -15, 15, 45], CUTY: [-244, -211, -178, -145, -112, -79, -46, -13],
    upd(E, w, v) {
      const t = E.t;
      if (t >= 40 && t < 92 && t % 4 === 0) { sfx(t % 8 ? 'slash' : 'slash2'); emit({ e: 'slashes', x: v.x + rnd(-50, 50), y: -rnd(40, 300), c: '#ffd0e0' }); }
      if (t === 96) { w.facing = -w.facing; sfx('whoosh'); } if (t === 104) sfx('clang');
      if (t === 112) { sfx('gore'); sfx('crush'); emit({ e: 'shake', a: 14 }); bleed(v.x, -150, 30, 0, 7, 8); }
      if (t > 112 && t < 180 && t % 2 === 0) emit({ e: 'ash', x: v.x + rnd(-110, 110), y: -rnd(40, 360), c: t % 4 ? '#ff5a7a' : '#ffb0c0' });
      if (t === 130) { sfx('down'); emit({ e: 'dust', x: v.x, n: 8 }); }
    },
    draw(E, v) {
      const t = E.t, J = Jof(this.v(t));
      if (t < 112) { vdraw(v, J); if (t >= 40) { const n = Math.min(12, (t - 40) / 4 | 0); inLocal(v, () => { ctx.strokeStyle = '#c8303a'; ctx.lineWidth = 2; for (let i = 0; i < n; i++) { ctx.beginPath(); if (i % 3 === 2) { const x = this.CUTX[i % 4]; ctx.moveTo(x, -270); ctx.lineTo(x, 0); } else { const y = this.CUTY[i % 8]; ctx.moveTo(-80, y); ctx.lineTo(80, y); } ctx.stroke(); } }); } return; }
      const snap = snapOnce(E, 'dc', v, J, '', x2 => { for (const x of this.CUTX) fleshCut(x, -280, x, 30, 4)(x2); for (const y of this.CUTY) fleshCut(-140, y, 140, y, 4)(x2); });
      drawChunks(v, snap, gridChunks(E, 'dg', 5, 9, -75, -277, 150, 297, (r, i, j) => ({ vx: (r() - .5) * 3, vy: -r() * 2, vr: (r() - .5) * .4, g: .8, delay: r() * 10, floor: -16 - r() * 4 })), t - 112);
    }
  },
  drown: { gap: 260, len: 250, key: 124,
    w(t, f) { return kf(t, [[24, GD(f)], [36, XP.raise], [190, XP.raise], [215, GD(f)], [240, POSE.win]]); },
    v(t) { return t < 40 ? VP.dizzy(t) : t < 100 ? VP.agony(t * .7) : VP.reach(t); },
    lvl(t) { if (t < 40) return 1; if (t < 86) return lerp(0, -440, eIO(fallK(t, 40, 46))); if (t < 170) return -440; if (t < 210) return lerp(-440, 0, eIO(fallK(t, 170, 40))); return 1; },
    dy(t) { if (t < 70) return 0; if (t < 100) return -40 * Math.sin(Math.PI * .5 * fallK(t, 70, 30)); return lerp(-40, 360, eIn(fallK(t, 100, 40))); },
    upd(E, w, v) {
      const t = E.t;
      if (t === 40) { sfx('drone'); sfx('whoosh2'); } if (t === 60) sfx('scream'); if (t === 92) sfx('whoosh'); if (t === 100) sfx('crush'); if (t === 124) { sfx('drone'); emit({ e: 'flash', n: 2 }); }
      if (t === 170) sfx('whoosh2'); if (t === 200) sfx('bones');
    },
    draw(E, v) {
      const t = E.t;
      if (t >= 196) { ctx.save(); ctx.globalAlpha = .5; ctx.fillStyle = '#1a6aa8'; ctx.beginPath(); ctx.ellipse(v.x, 3, 220, 20, 0, 0, 7); ctx.fill(); ctx.restore(); drawBonePile(v, fallK(t, 196, 16)); }
      const d = this.dy(t); if (d < 360) vdraw(v, Jof(this.v(t)), { face: 'hurt', clip: ABOVE, filter: t > 60 ? `brightness(.85) hue-rotate(-10deg) saturate(.8)` : '', xf: { px: 0, py: 0, dy: d } });
    },
    front(E, v) {
      const t = E.t, L = this.lvl(t), d = this.dy(t);
      if (t >= 92 && t < 145) { const J = Jof(this.v(t)), hp = (torsoPt(J, .25, 0)[1] + d) * S, g = eOut(fallK(t, 92, 8)), bx = v.x - v.facing * 120, top = lerp(0, hp, g);
        clipAbove(() => { ctx.save(); ctx.lineCap = 'round'; for (const [c, lw2] of [[OL, 34], ['#4a2a6a', 26]]) { ctx.strokeStyle = c; ctx.lineWidth = lw2; ctx.beginPath(); ctx.moveTo(bx, 20); ctx.bezierCurveTo(bx - 60, top * .5, v.x - 90, top, v.x, top + 10); if (g >= 1) ctx.ellipse(v.x, top, 70, 22, 0, Math.PI / 2, Math.PI * 2.4); ctx.stroke(); }
          ctx.fillStyle = '#c89ad8'; for (let i = 1; i < 6; i++) { const q = i / 6; ctx.beginPath(); ctx.arc(lerp(bx, v.x, q) - 30 * Math.sin(q * 3), lerp(20, top, q), 4, 0, 7); ctx.fill(); } ctx.restore(); }); }
      if (L < 0) {
        ctx.save(); ctx.strokeStyle = 'rgba(220,245,255,.8)'; ctx.lineWidth = 2;
        for (let i = 0; i < 12; i++) { const ph = (t * .025 + i * .083) % 1, y = lerp(-60 - (i % 3) * 60, L, ph), x = v.x + Math.sin(i * 2.7 + t * .1) * 50; if (t > 140 && i % 2) continue; ctx.beginPath(); ctx.arc(x, y, 3 + (i % 4) * 2, 0, 7); ctx.stroke(); }
        ctx.restore();
      }
      waterLayer(L < 0 ? L : 1, t, v.x);
    }
  },
  erase: { gap: 250, len: 240, key: 120,
    w(t, f) { return kf(t, [[24, GD(f)], [34, XP.point], [130, XP.point], [150, GD(f)], [190, XP.fist], [220, GD(f)]]); },
    v(t) { return t < 40 ? VP.dizzy(t) : VP.stiff(Math.min(t, 60)); },
    upd(E, w, v) {
      const t = E.t;
      if (t === 40) sfx('laser'); if (t > 44 && t < 120 && t % 9 === 0) sfx(t % 18 ? 'laser' : 'plasma'); if (t === 80) sfx('magic');
      if (t === 120) { sfx('magic'); sfx('ko'); emit({ e: 'flash', n: 4 }); }
    },
    draw(E, v) {
      const t = E.t, J = Jof(this.v(t)); if (t < 44) return vdraw(v, J);
      const J0 = Jof(this.v(60)), snap = snapOnce(E, 'e', v, J0, ''), red = snapOnce(E, 'er', v, J0, 'sepia(1) saturate(6) hue-rotate(-50deg)'), cyn = snapOnce(E, 'ec', v, J0, 'sepia(1) saturate(6) hue-rotate(150deg)');
      const g = fallK(t, 44, 30), rr = srand(E.seed + ((t / 3) | 0) * 7919), sp = 4 + 8 * g + (rr() < .2 ? 14 : 0);
      if (t < 120) { drawPoly(v, red, RECT_ALL, 0, 0, -sp, 0, 0, .45 * (1 - fallK(t, 100, 20))); drawPoly(v, cyn, RECT_ALL, 0, 0, sp, 0, 0, .45 * (1 - fallK(t, 100, 20))); }
      if (t < 80) { for (let i = 0; i < 12; i++) { const a = -270 + i * 25, off = rr() < .3 ? (rr() - .5) * 70 * g : 0; drawPoly(v, snap, [-140, a, 140, a, 140, a + 25, -140, a + 25], 0, 0, off, 0, 0); } return; }
      drawChunks(v, snap, gridChunks(E, 'eg', 8, 12, -90, -280, 180, 310, r => ({ vx: 0, vy: 0, vr: 0, g: 0, floor: 999, hide: 40 * r() })), t - 80);
      if (t < 160) { const r2 = srand(E.seed + 3); inLocal(v, () => { for (let i = 0; i < 26; i++) { const x = (r2() - .5) * 220, y = -r2() * 300, born = 80 + r2() * 40, life = 20 + r2() * 30; if (t < born || t > born + life) continue; ctx.fillStyle = i % 3 ? '#62ffd8' : i % 2 ? '#ff3aa8' : '#fff'; ctx.globalAlpha = 1 - (t - born) / life; ctx.fillRect(x, y - (t - born) * .6, 9, 9); } }); }
    },
    front(E, v) {
      const t = E.t; if (t < 44 || t > 124) return;
      const rr = srand(E.seed + ((t / 2) | 0) * 131); ctx.save();
      for (let i = 0; i < 5; i++) { if (rr() < .5) continue; ctx.globalAlpha = .35 + rr() * .3; ctx.fillStyle = rr() < .5 ? '#62ffd8' : '#ff3aa8'; ctx.fillRect(v.x - 260 + rr() * 300, -rr() * 420, 60 + rr() * 260, 3 + rr() * 10); }
      ctx.restore();
    }
  },
  coil: { gap: 260, len: 250, key: 130, zoom: .85,
    SQ: P({ lean: -.05, head: -.6, fua: .15, ffa: .1, bua: -.1, bfa: .1 }),
    w(t, f) { return kf(t, [[24, GD(f)], [36, XP.raise], [130, XP.raise], [134, XP.fist], [170, XP.fist], [200, GD(f)], [235, POSE.win]]); },
    v(t) { if (t < 44) return VP.dizzy(t); if (t < 90) return VP.scream(t); if (t < 130) return kf(t, [[90, VP.scream(90)], [100, this.SQ]]); return kf(t, [[130, this.SQ], [140, Object.assign({}, VP.kneel, { head: 1.1 })], [158, VP.fallF]]); },
    path(v, t) {
      const N = 46, out = [], R = t < 90 ? 125 : lerp(125, 52, eIO(fallK(t, 90, 40))), d = 1400 * (1 - eOut(fallK(t, 40, 40)));
      for (let i = 0; i < N; i++) {
        const s = i / (N - 1); let th = s * 4.4 * Math.PI + t * .04, x, y;
        if (s <= .85) { x = v.x + R * Math.cos(th); y = -20 - s * 250; }
        else { const q = (s - .85) / .15, th0 = .85 * 4.4 * Math.PI + t * .04; x = v.x + R * Math.cos(th0) * (1 - q) + v.facing * 100 * q; y = -232 - q * 80; th = Math.PI / 2; }
        y -= d * (1 + s * .3); y -= 1800 * eIn(fallK(t, 160 + (1 - s) * 14, 40));
        out.push([x, y, Math.sin(th) > 0, 16 + 26 * Math.sqrt(s)]);
      }
      return out;
    },
    segs(pts, front) {
      ctx.save(); ctx.lineCap = 'round'; ctx.shadowColor = '#ffd84a'; ctx.shadowBlur = front ? 14 : 0;
      for (const [c, add] of [[OL, 8], ['#e8b02a', 0], ['#fff6c8', -1]]) for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; if (b[2] !== front) continue; ctx.strokeStyle = c; ctx.lineWidth = add < 0 ? b[3] * .3 : b[3] + add; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
      ctx.restore();
    },
    upd(E, w, v) {
      const t = E.t;
      if (t === 40) { sfx('thunder'); sfx('roar'); } if (t > 50 && t < 90 && t % 14 === 0) sfx('whoosh');
      if (t > 90 && t < 130 && t % 10 === 0) sfx('bones'); if (t === 100) sfx('scream');
      if (t === 130) { sfx('crush'); sfx('bones'); sfx('gore'); emit({ e: 'shake', a: 22 }); const J = Jof(this.SQ), q = lw(v, ...torsoPt(J, .5, 0)); bleed(q[0], q[1], 30, 0, 8, 10); }
      if (t === 158) sfx('down'); if (t === 160) { sfx('roar'); sfx('whoosh2'); }
    },
    draw(E, v) {
      const t = E.t, J = Jof(this.v(t)), sq = fallK(t, 90, 40);
      if (t >= 40 && t < 210) this.segs(this.path(v, t), false);
      vdraw(v, J, { face: t >= 130 ? 'ko' : 'hurt', filter: t >= 130 ? 'brightness(.8) saturate(1.3)' : '', xf: { px: 0, py: 0, sx: 1 - .3 * sq } });
    },
    front(E, v) { const t = E.t; if (t < 40 || t >= 210) return; const p = this.path(v, t); this.segs(p, true); propSerpent(p.slice(-3).map(q => [q[0], q[1]]), 40, '#e8b02a'); }
  },
  orbital: { gap: 280, len: 250, key: 100,
    w(t, f) { return kf(t, [[24, GD(f)], [34, XP.point], [96, XP.point], [102, XP.hold], [140, XP.hold], [170, GD(f)], [205, XP.fist], [230, GD(f)]]); },
    v(t) { return t < 40 ? VP.dizzy(t) : VP.scream(t); },
    upd(E, w, v) {
      const t = E.t;
      if (t >= 30 && t < 100 && t % (t < 70 ? 10 : 5) === 0) sfx('ui'); if (t === 44) sfx('scream'); if (t === 88) sfx('laser');
      if (t === 100) { sfx('boom'); sfx('plasma'); sfx('thunder'); emit({ e: 'shake', a: 32 }); emit({ e: 'flash', n: 6 }); emit({ e: 'boom', x: v.x, y: -80, r: 220, c: '#9fe8ff' }); emit({ e: 'quake', x: v.x, c: '#62d8ff' }); }
      if (t > 100 && t < 140 && t % 2 === 0) emit({ e: 'flame', x: v.x + rnd(-120, 120), y: -rnd(0, 300), c: t % 4 ? '#9fe8ff' : '#ffffff' });
      if (t >= 140 && t < 220 && t % 3 === 0) emit({ e: 'smoke2', x: v.x + rnd(-40, 40), c: '#3a3a3e' });
    },
    draw(E, v) {
      const t = E.t;
      if (t >= 100) { scorch(v.x, 175, t < 200 ? `rgba(255,${(120 + 100 * (1 - fallK(t, 100, 100))) | 0},40,${1 - fallK(t, 140, 60)})` : null); if (t >= 106) shoesLeft(v); }
      if (t < 100) vdraw(v, Jof(this.v(t)), { face: 'hurt' });
      else if (t < 105) vdraw(v, Jof(this.v(100)), { filter: 'brightness(0) invert(1)' });
    },
    front(E, v) {
      const t = E.t;
      if (t >= 30 && t < 100) { const J = Jof(this.v(t)), c = lw(v, ...torsoPt(J, .5, 0)), R = lerp(150, 60, eIO(fallK(t, 30, 60)));
        ctx.save(); ctx.translate(c[0], c[1]); ctx.rotate(t * .05); ctx.strokeStyle = '#ff2a3a'; ctx.lineWidth = 4; ctx.shadowColor = '#ff2a3a'; ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.stroke(); for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2); ctx.beginPath(); ctx.moveTo(R * .5, 0); ctx.lineTo(R * 1.25, 0); ctx.stroke(); }
        if (t % 10 < 5) { ctx.fillStyle = '#ff2a3a'; ctx.beginPath(); ctx.arc(0, 0, 6, 0, 7); ctx.fill(); } ctx.restore(); }
      if (t >= 88 && t < 100 && t % 2 === 0) { ctx.save(); ctx.strokeStyle = '#ff5a6a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(v.x, -2400); ctx.lineTo(v.x, 0); ctx.stroke(); ctx.restore(); }
      if (t >= 100 && t < 140) drawBeam(v.x, 160 * (1 - fallK(t, 124, 16)) + 10, 'rgba(120,220,255,.95)', 1);
    }
  }
});

// ---------------------------------------------------------------- v6.4 hero finishers
const SHADESP = P({ lean: -.05, head: -.15, fua: 2.6, ffa: 3.1, wa: 2.2, bua: .1, bfa: .6 });
const ROARP = P({ lean: -.35, head: -.7, fua: 2.3, ffa: 2.0, wa: 2.4, bua: 2.2, bfa: 1.8 });
const CHESTP = P({ lean: -.32, head: -.25, fua: -.6, ffa: .3, wa: .2, bua: -.8, bfa: .2 });
const heroPt = (f, k) => { const J = fkFor(f), c = torsoPt(J, k, 0); return [f.x + f.facing * c[0] * S, f.y + c[1] * S]; };
const headPt = f => { const J = fkFor(f); return [f.x + f.facing * (J.head[0] + 8) * S, f.y + (J.head[1] - 4) * S]; };
function drawTigerSpirit(x, y, s, a) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.globalAlpha = a; ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(0, 0, 10, 0, 0, 120); g.addColorStop(0, 'rgba(255,190,90,.9)'); g.addColorStop(1, 'rgba(255,120,30,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 120, 0, 7); ctx.fill(); ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#ff9a2a'; ctx.strokeStyle = '#3a1a06'; ctx.lineWidth = 5;
  for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx * 30, -52); ctx.lineTo(sx * 58, -84); ctx.lineTo(sx * 66, -40); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  ctx.beginPath(); ctx.ellipse(0, 0, 72, 64, 0, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff2dc'; ctx.beginPath(); ctx.ellipse(0, 24, 40, 30, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#2a1206'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx * 70, -6); ctx.lineTo(sx * 46, 0); ctx.moveTo(sx * 68, 16); ctx.lineTo(sx * 48, 16); ctx.moveTo(sx * 12, -60); ctx.lineTo(sx * 8, -38); ctx.stroke(); }
  ctx.fillStyle = '#ffe94a'; for (const sx of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sx * 26, -16, 12, 7, sx * .3, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#111'; for (const sx of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sx * 26, -16, 3, 7, 0, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#3a0a0a'; ctx.beginPath(); ctx.ellipse(0, 36, 26, 18, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff'; for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx * 16, 22); ctx.lineTo(sx * 10, 44); ctx.lineTo(sx * 4, 22); ctx.fill(); }
  ctx.restore();
}
function drawStar4(x, y, r, a) { ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#fff'; ctx.shadowColor = '#fff'; ctx.shadowBlur = 20; ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r * .22, y - r * .22); ctx.lineTo(x + r, y); ctx.lineTo(x + r * .22, y + r * .22); ctx.lineTo(x, y + r); ctx.lineTo(x - r * .22, y + r * .22); ctx.lineTo(x - r, y); ctx.lineTo(x - r * .22, y - r * .22); ctx.closePath(); ctx.fill(); ctx.restore(); }
Object.assign(EX, {
  speedforce: { gap: 150, len: 230, key: 150, zoom: .9,   // Vajra
    w(t, f) { if (t >= 40 && t < 140) return walkPose(t * 1.7); return kf(t, [[24, GD(f)], [38, MOVES.sp_sprint.wind], [140, MOVES.sp_sprint.wind], [148, MOVES.upper.wind], [152, MOVES.upper.strike], [176, MOVES.upper.strike], [200, GD(f)], [215, POSE.win]]); },
    v(t) { if (t < 40) return VP.dizzy(t); if (t < 150) return VP.agony(t * 2); if (t < 205) return EX.skydrop.FLAIL(t); return BROKEN; },
    wx(E, w, v) { const t = E.t; if (t < 40 || t >= 140) return null; const k = t - 40, ph = k * (.16 + k * .0035) + (E.side0 > 0 ? 0 : Math.PI); return v.x + Math.cos(ph) * 170; },
    upd(E, w, v) {
      const t = E.t;
      if (t === 24) E.side0 = Math.sign(w.x - v.x) || 1;
      if (t === 32) { sfx('thunder'); emit({ e: 'ring', x: w.x, y: w.y - 120, r: 160, c: '#ffe94a' }); }
      if (t >= 40 && t < 140) { w.facing = Math.sign(v.x - w.x) || w.facing; if (t % 2 === 0) w.ghosts.push({ sk: w.sk, x: w.x, y: w.y, facing: w.facing, ch: w.ch, wp: w.wp, hp: 1, state: 'x', t: 0, cd: 0, J: fkFor(w), a: .55 });
        if (t % 6 === 0) { emit({ e: 'spark', x: v.x + rnd(-30, 30), y: v.y - rnd(80, 210), c: '#ffe94a', d: rnd(-1, 1) }); sfx(t % 12 === 0 ? 'hit' : 'whoosh'); emit({ e: 'shake', a: 3 }); if (t % 18 === 0) bleed(v.x, v.y - 150, 3, 0, 3, 4); } if (t === 70) sfx('scream'); }
      if (t >= 140 && t < 150) { w.x = lerp(w.x, v.x + E.side0 * 120, .5); w.facing = Math.sign(v.x - w.x) || w.facing; }
      if (t === 150) { sfx('heavy'); sfx('thunder'); emit({ e: 'flash', n: 4 }); emit({ e: 'shake', a: 18 }); emit({ e: 'spark', x: v.x, y: v.y - 150, c: '#ffe94a', d: 0, big: 1 }); }
      if (t > 150 && t <= 175) v.y = -1300 * eOut(fallK(t, 150, 25));
      if (t === 175) { emit({ e: 'bolt', x: v.x, c: '#fff6a0' }); sfx('thunder'); emit({ e: 'flash', n: 5 }); sfx('scream'); }
      if (t > 178 && t <= 205) v.y = lerp(-1300, 0, eIn(fallK(t, 178, 27)));
      if (t === 205) { v.y = 0; sfx('crush'); sfx('bones'); emit({ e: 'shake', a: 24 }); emit({ e: 'dust', x: v.x, n: 16, s: 1.6 }); bleed(v.x, -20, 20, 0, 6, 6); }
      if (t > 205) v.y = 0;
    },
    draw(E, v) { const t = E.t; vdraw(v, Jof(this.v(t)), { face: t >= 205 ? 'ko' : 'hurt' }); if (t >= 205) drawCrack(v.x - 120, v.x + 120, fallK(t, 205, 6)); },
    front(E, v, w) {
      const t = E.t; if (t < 34 || t >= 150) return;
      const r = srand(E.seed + t); ctx.save(); ctx.strokeStyle = '#fff6a0'; ctx.shadowColor = '#ffe94a'; ctx.shadowBlur = 14; ctx.lineWidth = 3;
      for (let n = 0; n < 3; n++) { let x = w.x + (r() - .5) * 90, y = w.y - 20 - r() * 60; ctx.beginPath(); ctx.moveTo(x, y); for (let i = 0; i < 5; i++) { x += (r() - .5) * 50; y -= 30 + r() * 20; ctx.lineTo(x, y); } ctx.stroke(); }
      ctx.restore();
    }
  },
  cocoon: { gap: 300, len: 240, key: 120,   // Silk Viper
    w(t, f) { return kf(t, [[24, GD(f)], [30, XP.point], [36, XP.fist], [42, XP.point], [56, XP.fist], [62, XP.point], [76, XP.fist], [82, XP.point], [96, XP.fist], [102, XP.point], [118, XP.point], [126, XP.raise], [160, XP.raise], [184, XP.point], [200, GD(f)], [220, POSE.win]]); },
    v(t) { return t < 30 ? VP.dizzy(t) : VP.stiff(Math.min(t, 120)); },
    upd(E, w, v) {
      const t = E.t;
      if (t >= 30 && t <= 110 && (t - 30) % 10 === 0) sfx('whoosh2');
      if (t >= 38 && t <= 118 && (t - 38) % 10 === 0) { sfx('block'); if (t === 58) sfx('scream'); }
      if (t === 120) { sfx('heavy'); emit({ e: 'shake', a: 8 }); }
      if (t > 124 && t <= 160) v.y = -110 * eIO(fallK(t, 124, 36));
      if (t === 184) sfx('cut');
      if (t > 186 && t <= 198) v.y = lerp(-110, 0, eIn(fallK(t, 186, 12)));
      if (t === 198) { v.y = 0; sfx('crush'); sfx('bones'); emit({ e: 'shake', a: 22 }); emit({ e: 'dust', x: v.x, n: 14, s: 1.4 }); }
      if (t > 198) v.y = 0;
    },
    cocoon(x, y, rot, lying) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
      const g = ctx.createLinearGradient(-50, 0, 50, 0); g.addColorStop(0, '#c8ccd4'); g.addColorStop(.45, '#ffffff'); g.addColorStop(1, '#a8acb6');
      ctx.fillStyle = g; ctx.strokeStyle = OL; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(0, 0, 58, 150, 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(120,124,134,.7)'; ctx.lineWidth = 3; for (let i = -5; i <= 5; i++) { ctx.beginPath(); ctx.ellipse(0, i * 26, 56 - Math.abs(i) * 6, 10, i % 2 ? .2 : -.2, 0, Math.PI); ctx.stroke(); }
      if (lying) { ctx.strokeStyle = '#3a3a44'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-20, -60); ctx.lineTo(4, -20); ctx.lineTo(-10, 20); ctx.stroke(); }
      ctx.restore();
    },
    draw(E, v, w) {
      const t = E.t;
      if (t < 120) {
        vdraw(v, Jof(this.v(t)), { face: 'hurt' }); drawWebWrap(v.x, v.y, clamp((t - 36) / 84, 0, 1), 1.05);
        for (let j = 0; j < 9; j++) { const s0 = 30 + j * 10; if (t < s0 || t >= s0 + 8) continue; const h = limbWorld(w, fkFor(w), 'fh'), q = (t - s0) / 8, x = lerp(h[0], v.x, q), y = lerp(h[1], v.y - 60 - j * 14, q);
          drawWebLine(x, y, w, false); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, 11, 0, 7); ctx.fill(); }
        return;
      }
      if (t < 198) {
        const swing = t >= 160 ? Math.sin((t - 160) * .32) * .3 * (1 - (t - 160) / 40) : Math.sin(t * .2) * .08, y = v.y - 150;
        if (t < 186) { ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(v.x, y - 140); ctx.lineTo(v.x - swing * 300, -2200); ctx.stroke(); ctx.restore(); }
        this.cocoon(v.x, y, swing, false); return;
      }
      this.cocoon(v.x, -40, Math.PI / 2, true);
    }
  },
  solarjudge: { gap: 80, len: 250, key: 135, zoom: .85,   // Aethon
    wy(t) { if (t < 36) return 0; if (t < 76) return -900 * eIO(fallK(t, 36, 40)); if (t < 160) return lerp(-900, -700, eIO(fallK(t, 76, 20))); if (t < 190) return lerp(-700, 0, eOut(fallK(t, 160, 30))); return 0; },
    w(t, f) { return kf(t, [[24, GD(f)], [34, GRABHI], [78, GRABHI], [84, XP.pointDown], [96, CHESTP], [100, P({ lean: .45, head: .7, fua: .4, ffa: .3, wa: .3, bua: -.5, bfa: .2 })], [156, P({ lean: .45, head: .7, fua: .4, ffa: .3, wa: .3, bua: -.5, bfa: .2 })], [166, POSE.air], [190, POSE.land], [215, POSE.win]]); },
    v(t) { if (t < 34) return VP.dizzy(t); if (t < 80) return VP.agony(t); if (t < 96) return EX.skydrop.FLAIL(t); return BROKEN; },
    upd(E, w, v) {
      const t = E.t; w.y = this.wy(t);
      if (t === 36) { sfx('jet'); sfx('whoosh2'); emit({ e: 'dust', x: w.x, n: 14, s: 1.4 }); }
      if (t >= 34 && t < 80) { v.x = w.x + w.facing * 40; v.y = w.y; }
      if (t === 80) { v.x = clamp(w.x + w.facing * 170, -STAGE + 60, STAGE - 60); sfx('whoosh2'); sfx('scream'); }
      if (t > 80 && t <= 96) v.y = lerp(-900, 0, eIn(fallK(t, 80, 16)));
      if (t === 96) { v.y = 0; sfx('crush'); sfx('bones'); emit({ e: 'shake', a: 26 }); emit({ e: 'dust', x: v.x, n: 16, s: 1.6 }); bleed(v.x, -20, 20, 0, 6, 6); }
      if (t > 96) v.y = 0;
      if (t >= 100 && t < 152 && (t - 100) % 8 === 0) { sfx('laser'); emit({ e: 'ash', x: v.x + rnd(-50, 50), y: -rnd(10, 60) }); }
      if (t === 135) { sfx('boom'); emit({ e: 'boom', x: v.x, y: -60, r: 130, c: '#ffb84a' }); emit({ e: 'flash', n: 3 }); }
      if (t === 152) { sfx('burn'); for (let i = 0; i < 20; i++) emit({ e: 'ash', x: v.x + rnd(-60, 60), y: -rnd(10, 90) }); }
      if (t === 190) { sfx('land'); emit({ e: 'dust', x: w.x, n: 8 }); }
    },
    draw(E, v) { const t = E.t; if (t < 152) { const k = clamp((t - 100) / 52, 0, 1); vdraw(v, Jof(this.v(t)), { face: t >= 96 ? 'ko' : 'hurt', filter: k ? `brightness(${1 - .8 * k}) sepia(${.7 * k})` : '' }); if (t >= 96) drawCrack(v.x - 120, v.x + 120, fallK(t, 96, 6)); return; } drawBonePile(v, clamp((t - 153) / 14, 0, 1)); },
    front(E, v, w) {
      const t = E.t; if (t < 100 || t >= 154) return;
      const h = headPt(w), tx = v.x + (v.facing > 0 ? 30 : -30), ty = -50, pulse = 1 + Math.sin(t * .9) * .25;
      ctx.save(); ctx.lineCap = 'round'; ctx.globalCompositeOperation = 'lighter';
      for (const o of [-5, 5]) for (const [lw2, c] of [[22 * pulse, 'rgba(255,90,40,.3)'], [10, 'rgba(255,150,60,.85)'], [3.5, '#fff8e8']]) { ctx.strokeStyle = c; ctx.lineWidth = lw2; ctx.beginPath(); ctx.moveTo(h[0] + o, h[1]); ctx.lineTo(tx + o * 3, ty); ctx.stroke(); }
      const g = ctx.createRadialGradient(tx, ty, 4, tx, ty, 90); g.addColorStop(0, 'rgba(255,240,200,.95)'); g.addColorStop(1, 'rgba(255,120,40,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(tx, ty, 90, 0, 7); ctx.fill();
      ctx.restore();
    }
  },
  reactor: { gap: 270, len: 240, key: 140,   // Volt Knight
    w(t, f) { return kf(t, [[24, GD(f)], [32, MOVES.sp_missiles.wind], [40, MOVES.sp_missiles.strike], [104, MOVES.sp_missiles.strike], [116, CHESTP], [176, CHESTP], [196, GD(f)], [216, POSE.win]]); },
    v(t) { if (t < 70) return VP.dizzy(t); if (t < 140) return VP.agony(t * 1.5); return VP.stiff(t); },
    MS: [0, 1, 2, 3, 4, 5],
    upd(E, w, v) {
      const t = E.t;
      if (t === 40) { sfx('jet'); emit({ e: 'smoke', x: w.x }); }
      for (const i of this.MS) if (t === 74 + i * 6) { emit({ e: 'boom', x: v.x + (i - 2.5) * 22, y: v.y - 60 - (i * 37 % 120), r: 70, c: '#ff9a3d' }); if (i % 2 === 0) sfx('boom'); emit({ e: 'shake', a: 7 }); bleed(v.x, v.y - 120, 3, 0, 3, 4); }
      if (t === 80) sfx('scream');
      if (t === 112) sfx('drone');
      if (t === 140) { sfx('laser'); sfx('boom'); emit({ e: 'flash', n: 4 }); emit({ e: 'shake', a: 20 }); }
      if (t === 176) { sfx('bones'); for (let i = 0; i < 18; i++) emit({ e: 'ash', x: v.x + rnd(-50, 50), y: v.y - rnd(20, 220) }); }
    },
    draw(E, v) {
      const t = E.t, f = vvOf(v), J = Jof(this.v(Math.min(t, 176)));
      if (t < 140) return vdraw(v, J, { face: 'hurt', filter: t > 80 ? 'brightness(.75)' : '' });
      if (t < 176) { drawFighter(f, J, { noWeapon: 1, face: 'hurt', filter: 'grayscale(1) brightness(2.2)', alpha: .35 }); drawSkeleton(v, J, 1, true); return; }
      drawBonePile(v, clamp((t - 177) / 14, 0, 1));
    },
    front(E, v, w) {
      const t = E.t;
      for (const i of this.MS) {   // missiles: up from the back, then down onto the enemy
        const l = 40 + i * 4, a = 74 + i * 6;
        if (t >= l && t < l + 18) { const q = (t - l) / 18; drawMissile(w.x - w.facing * 20 + (i - 2.5) * 6, lerp(w.y - 230, -1500, eIn(q)), -Math.PI / 2, false); }
        if (t >= a - 14 && t < a) { const q = (t - a + 14) / 14; drawMissile(v.x + (i - 2.5) * 22, lerp(-1500, v.y - 80, eIn(q)), Math.PI / 2, false); }
      }
      if (t >= 112 && t < 176) {
        const c = heroPt(w, .7), charge = clamp((t - 112) / 28, 0, 1), on = t >= 140;
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(c[0], c[1], 2, c[0], c[1], 20 + charge * 40); g.addColorStop(0, '#ffffff'); g.addColorStop(.4, 'rgba(80,255,230,.9)'); g.addColorStop(1, 'rgba(40,200,255,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c[0], c[1], 20 + charge * 40, 0, 7); ctx.fill();
        if (on) { const hh = 46 + Math.sin(t * 1.3) * 10, L = 1600 * w.facing;
          for (const [k2, col] of [[1, 'rgba(40,200,255,.35)'], [.55, 'rgba(120,255,240,.8)'], [.2, '#ffffff']]) { ctx.fillStyle = col; ctx.fillRect(Math.min(c[0], c[0] + L), c[1] - hh * k2, Math.abs(L), hh * 2 * k2); } }
        ctx.restore();
      }
    }
  },
  tigerspear: { gap: 320, len: 240, key: 120,   // Velan
    w(t, f) { return kf(t, [[24, GD(f)], [30, XP.hwind], [56, XP.hwind], [62, MOVES.throw ? MOVES.throw.strike : XP.hstrike], [92, GD(f)], [100, ROARP], [130, ROARP], [150, GD(f)], [190, POSE.win]]); },
    v(t) { if (t < 66) return VP.dizzy(t); if (t < 84) return EX.javelin.PIN; if (t < 120) return VP.kneel; return kf(t, [[120, VP.kneel], [134, BROKEN]]); },
    upd(E, w, v) {
      const t = E.t;
      if (t === 58) sfx('whoosh2');
      if (t === 66) { sfx('impale'); sfx('gore'); emit({ e: 'shake', a: 14 }); bleed(v.x, -150, 18, -v.facing, 6, 6); }
      if (t > 66 && t < 84) v.x = clamp(v.x - v.facing * 8, -STAGE + 60, STAGE - 60);
      if (t === 96) { sfx('roar'); emit({ e: 'shake', a: 8 }); }
      if (t === 120) { for (const dy of [-170, -130, -90]) emit({ e: 'slashes', x: v.x, y: v.y + dy, c: '#ff9a2a' }); sfx('slash2'); sfx('gore'); bleed(v.x, -140, 30, 0, 8, 9); emit({ e: 'flash', n: 3 }); emit({ e: 'shake', a: 22 }); }
      if (t === 134) { sfx('down'); emit({ e: 'dust', x: v.x, n: 10 }); }
    },
    draw(E, v) {
      const t = E.t; vdraw(v, Jof(this.v(t)), { face: t >= 120 ? 'ko' : 'hurt' });
      if (t >= 66) { const J = Jof(this.v(t)), c = torsoPt(J, .55, 0); inLocal(v, () => { ctx.translate(c[0], c[1]); ctx.rotate(Math.PI + (t >= 120 ? .6 : .1)); ctx.translate(40, 0); EX.javelin.spear(120); }); }
    },
    front(E, v, w) {
      const t = E.t;
      if (t >= 58 && t < 66) { const a = limbWorld(w, fkFor(w), 'fh'), b = [v.x, v.y - 150], k = (t - 58) / 8; ctx.save(); ctx.translate(lerp(a[0], b[0], k), lerp(a[1], b[1], k)); ctx.rotate(Math.atan2(b[1] - a[1], b[0] - a[0])); EX.javelin.spear(120); ctx.restore(); }
      if (t >= 96 && t < 128) { const q = (t - 96) / 24, x = lerp(w.x, v.x, eIO(Math.min(1, q))), y = lerp(w.y - 220, v.y - 150, Math.min(1, q)) - Math.sin(Math.min(1, q) * Math.PI) * 160;
        drawTigerSpirit(x, y, .7 + Math.min(1, q) * .8, t < 120 ? Math.min(1, (t - 96) / 6) * .85 : .85 * (1 - (t - 120) / 8)); }
    }
  },
  homerun: { gap: 150, len: 230, key: 100,   // Shades
    w(t, f) { return kf(t, [[24, GD(f)], [34, SHADESP], [58, SHADESP], [70, GD(f)], [76, XP.hwind], [97, XP.hwind], [101, XP.hstrike], [150, XP.hstrike], [176, POSE.win]]); },
    v(t) { return t < 100 ? VP.dizzy(t * 1.8) : EX.skydrop.FLAIL(t); },
    upd(E, w, v) {
      const t = E.t;
      if (t === 52) sfx('magic');
      if (t === 94) sfx('whoosh2');
      if (t === 100) { E.vx0 = v.x; E.side = Math.sign(v.x - w.x) || 1; sfx('heavy'); sfx('bell'); emit({ e: 'shake', a: 22 }); emit({ e: 'flash', n: 3 }); emit({ e: 'spark', x: v.x, y: v.y - 150, c: '#ffffff', d: E.side, big: 1 }); sfx('scream'); }
      if (t > 100 && t <= 160) { const q = fallK(t, 100, 60); v.x = E.vx0 + E.side * 1150 * q; v.y = -1500 * Math.pow(q, 1.7); }
      if (t === 166) sfx('bell');
    },
    draw(E, v) { const t = E.t; if (t < 160) { if (t >= 100) { ctx.save(); ctx.translate(v.x, v.y - 120); ctx.rotate((t - 100) * .35 * E.side); ctx.translate(-v.x, -(v.y - 120)); } vdraw(v, Jof(this.v(t)), { face: t >= 100 ? 'ko' : 'hurt' }); if (t >= 100) ctx.restore(); } },
    front(E, v, w) {
      const t = E.t;
      if (t >= 50 && t < 60) { const h = headPt(w); drawStar4(h[0] + w.facing * 10, h[1] - 8, 26 * Math.sin((t - 50) / 10 * Math.PI), 1); }
      if (t >= 160 && t < 190 && E.vx0 != null) { const x = E.vx0 + E.side * 520, y = -760; drawStar4(x, y, 40 * Math.sin((t - 160) / 30 * Math.PI), 1); }
    }
  }
});
// one unique finisher per fighter
const EXMAP = {
  brawler: ['groundpound', 'Ground and Pound'], warrior: ['guillotine', 'Royal Guillotine'], chef: ['cauldron', "Chef's Special"], woodsman: ['arrows', 'Pin Cushion'],
  boxer: ['heart', 'Heart Stopper'], bandit: ['stabfrenzy', 'Shakedown'], agent: ['headshot', 'Silent Exit'], soldier: ['explode', 'Grenade Hug'], wizard: ['shatter', 'Ice Statue', 'ice'],
  ronin: ['xcut', 'Wind Cross'], shade: ['necksnap', 'Neck Snap'], brute: ['headpop', 'Skull Crusher'], trueno: ['piledriver', 'Piledriver'], bjorn: ['impale', 'Ragnarok Spikes'],
  centurion: ['javelin', 'Spear of Rome'], dusty: ['sixshooter', 'High Noon'], monk: ['palms', 'Hundred Palms'], redbeard: ['anchor', 'Anchor Drop'], morbus: ['melt', 'Black Death'],
  shogun: ['iaido', 'Iaido'], yeti: ['frostbite', 'Frostbite'], ankhra: ['quicksand', 'Sand Tomb'], grinner: ['magicbox', 'Funhouse Box'], fenrir: ['maul', 'Feeding Time'],
  unit7: ['overload', 'Overload'], sunking: ['sunbeam', 'Wrath of Ra'], toxin: ['gas', 'Gas Chamber'], brynja: ['skydrop', 'Valhalla Fall'], oni: ['crush', "Oni's Fist"],
  xeno: ['abduct', 'Abduction'], grim: ['soul', 'Reaped'], valor: ['bisect', 'Judgement'], cyra: ['lasergrid', 'Laser Grid'], warlord: ['trophy', 'Trophy Kill'],
  hexa: ['swarm', 'Bat Feast', 'bat'], jack: ['pumpkin', 'Pumpkin Head'], frostine: ['icicle', 'Icicle Bloom'], drakon: ['devour', 'Devoured'], kage: ['clones', 'Shadow Army'],
  malphas: ['abyss', 'Gates of Hell', 'hands'], thunra: ['lightning', 'Thunder God'], vlad: ['drain', 'Blood Thirst'], granite: ['rockclap', 'Mountain Clap'], neonronin: ['halve', 'Neon Slice'],
  ymir: ['bigfoot', "Giant's Stomp"], voodoo: ['doll', 'Voodoo Doll'], headsman: ['behead', 'Off With the Head'], wraith: ['shadow', 'Eternal Night'], titan: ['press', 'Hydraulic Press'],
  gorgona: ['petrify', 'Petrified'], mortis: ['boneout', 'Phylactery'], taurus: ['gore', 'Gored'], seraph: ['holysword', 'Judgement Blade'], yami: ['dice', 'Death Blossom'],
  leviathan: ['drown', 'The Deep'], ifrit: ['incinerate', 'Ashes', 'fire'], nihil: ['erase', 'Erased'], ryujin: ['coil', "Heaven's Wrath"], omega: ['orbital', 'Deletion']
};
for (const C of CHARS) if (EXMAP[C.id]) C.ex = EXMAP[C.id];
let RALPHA = 1;
// Cinematic camera, a pure function of the execution clock (identical on host and guest).
// yaw = how far the camera has orbited round the fighters, z = zoom, roll = dutch tilt, m = focus between winner (0) and victim (1), h = focus height
// Each finisher has its own shot plan. A key is [time, yaw, zoom, roll, focus (0 winner .. 1 victim), focus height, cut?]:
// with cut set the camera holds the previous framing and jumps to this one at that frame (a hard cut, like a film edit).
const SHOTS = {
  orbit: (k, L) => [[0, 0, 1.05, 0, .5, 105], [24, .32, 1.22, -.028, .42, 120], [k - 10, .5, 1.34, -.04, .6, 132], [k - 1, -.2, 1.66, .04, .86, 150],
    [k + 16, -.28, 1.52, .03, .82, 140], [Math.max(k + 46, L - 66), -.06, 1.12, .008, .6, 115], [L, 0, 1.0, 0, .5, 100]],
  crash: (k, L) => [[0, 0, 1.0, 0, .5, 105], [k - 12, .18, 1.16, -.02, .5, 115], [k - 2, .22, 1.22, -.025, .55, 118], [k - 1, -.15, 2.1, .06, .93, 158, 1],
    [k + 12, -.2, 1.92, .045, .9, 152], [k + 34, -.1, 1.36, .02, .75, 130], [Math.max(k + 64, L - 50), .05, 1.15, 0, .6, 115], [L, 0, 1.02, 0, .5, 100]],
  hero: (k, L) => [[0, .12, 1.5, .03, .1, 165], [k - 14, .28, 1.62, .05, .2, 170], [k - 1, -.25, 1.8, -.05, .88, 150, 1], [k + 20, -.3, 1.62, -.04, .85, 145],
    [Math.max(k + 52, L - 62), .18, 1.55, .04, .08, 168, 1], [L, .12, 1.42, .025, .1, 160]],
  dolly: (k, L) => [[0, -.1, .92, 0, .4, 100], [k - 6, .12, 1.45, -.015, .7, 125], [k, .14, 1.62, -.02, .78, 132], [k + 26, .16, 1.66, -.02, .8, 132], [L, .22, 1.8, -.03, .76, 130]],
  whip: (k, L) => [[0, .55, 1.3, -.03, .18, 125], [k - 16, .62, 1.42, -.035, .22, 128], [k - 15, -.55, 1.42, .035, .8, 130, 1], [k - 2, -.6, 1.52, .04, .82, 132],
    [k - 1, -.08, 1.9, .07, .92, 148, 1], [k + 20, -.14, 1.72, .05, .88, 140], [Math.max(k + 52, L - 55), 0, 1.1, 0, .55, 110], [L, 0, 1.0, 0, .5, 100]],
  dutch: (k, L) => [[0, 0, 1.05, .08, .5, 110], [k - 20, .1, 1.25, -.09, .55, 120], [k - 1, .05, 1.45, .1, .75, 130], [k + 6, -.05, 1.8, -.12, .86, 142],
    [k + 30, 0, 1.5, .06, .75, 130], [L, 0, 1.1, -.03, .5, 105]],
  sky: (k, L) => [[0, 0, .95, 0, .5, 110], [k - 20, .15, .86, -.03, .62, 115], [k - 1, .2, .95, -.04, .86, 120], [k, -.1, 1.55, .06, .9, 140, 1],
    [k + 30, -.15, 1.32, .04, .8, 125], [L, 0, 1.0, 0, .5, 100]],
  reveal: (k, L) => [[0, 0, 2.05, 0, 0, 178], [22, .05, 1.98, -.01, .02, 174], [k - 20, .1, 1.0, 0, .5, 110], [k - 1, .12, .95, 0, .55, 108],
    [k, -.08, 1.62, .05, .9, 140, 1], [k + 28, -.1, 1.42, .03, .85, 132], [L, 0, 1.05, 0, .5, 105]],
  spin: (k, L) => [[0, -.65, 1.2, 0, .4, 115], [k - 10, 0, 1.42, -.03, .62, 126], [k + 10, .62, 1.62, .03, .8, 136], [k + 40, .9, 1.42, .02, .7, 125], [L, .4, 1.1, 0, .5, 105]],
  stutter: (k, L) => {
    const A = [[.42, 1.5, -.04, .28, 130], [-.45, 1.72, .05, .86, 142], [0, 2.05, 0, .95, 160], [.25, 1.32, .03, .6, 122]], K = [[0, 0, 1.05, 0, .5, 108], [k - 40, .1, 1.15, 0, .5, 112]];
    for (let i = 0, t = k - 36; t < k + 20; t += 9, i++) { const a = A[i % 4]; K.push([t, a[0], a[1], a[2], a[3], a[4], 1], [t + 8, a[0] * 1.1, a[1] + .1, a[2] * 1.3, a[3], a[4]]); }
    K.push([k + 20, -.1, 1.9, .05, .9, 150, 1], [Math.max(k + 56, L - 50), 0, 1.15, 0, .6, 112], [L, 0, 1.0, 0, .5, 100]); return K;
  }
};
// [shot, impact frame (invert | red | mono | gold | cyan | none), colour grade, track airborne fighters]
const CAMPLAN = {
  behead: ['crash', 'red'], bisect: ['whip', 'invert', 'gold'], halve: ['whip', 'invert', 'cyan'], shatter: ['spin', 'mono', 'cold'], incinerate: ['dolly', 'red', 'hell'],
  explode: ['crash', 'invert', 'hell'], impale: ['hero', 'red'], crush: ['dutch', 'red'], soul: ['spin', 'invert', 'noir'], lightning: ['hero', 'invert', 'cold'],
  abyss: ['dolly', 'red', 'hell'], melt: ['dolly', 'mono', 'toxic'], heart: ['crash', 'red'], swarm: ['spin', 'mono', 'noir'], groundpound: ['dutch', 'red'],
  guillotine: ['whip', 'invert', 'gold'], cauldron: ['reveal', 'red', 'warm'], arrows: ['stutter', 'none'], stabfrenzy: ['stutter', 'red'], headshot: ['crash', 'mono', 'noir'],
  xcut: ['whip', 'invert', 'cyan'], necksnap: ['crash', 'mono', 'noir'], headpop: ['crash', 'red'], piledriver: ['sky', 'invert', '', 1], javelin: ['whip', 'red', 'gold'],
  sixshooter: ['stutter', 'mono', 'warm'], palms: ['stutter', 'gold', 'gold'], anchor: ['sky', 'red', 'cold', 1], gas: ['dolly', 'mono', 'toxic'], iaido: ['reveal', 'invert', 'noir'],
  frostbite: ['spin', 'mono', 'cold'], quicksand: ['dolly', 'red', 'warm'], magicbox: ['reveal', 'invert'], maul: ['dutch', 'red', 'hell'], overload: ['spin', 'invert', 'cyan'],
  sunbeam: ['hero', 'gold', 'gold'], skydrop: ['sky', 'invert', '', 1], abduct: ['sky', 'cyan', 'toxic', 1], lasergrid: ['stutter', 'red', 'cyan'], trophy: ['hero', 'red', 'hell'],
  pumpkin: ['dutch', 'red', 'warm'], icicle: ['spin', 'mono', 'cold'], devour: ['crash', 'red', 'hell'], clones: ['stutter', 'invert', 'noir'], drain: ['dolly', 'red', 'hell'],
  rockclap: ['dutch', 'invert', 'warm'], bigfoot: ['hero', 'red'], doll: ['reveal', 'mono', 'noir'], shadow: ['dolly', 'invert', 'noir'], press: ['dutch', 'red'],
  petrify: ['spin', 'mono', 'noir'], boneout: ['crash', 'invert', 'toxic'], gore: ['sky', 'red', '', 1], holysword: ['hero', 'gold', 'gold'], dice: ['stutter', 'red'],
  drown: ['dolly', 'mono', 'cold'], erase: ['reveal', 'invert', 'noir'], coil: ['spin', 'gold', 'cyan'], orbital: ['reveal', 'invert', 'cyan'],
  speedforce: ['spin', 'invert', 'cold'], cocoon: ['dolly', 'mono', 'noir'], solarjudge: ['sky', 'gold', 'gold', 1], reactor: ['crash', 'cyan', 'cyan'], tigerspear: ['hero', 'red', 'warm'], homerun: ['hero', 'gold', 'warm']
};
const SHOTCACHE = {};
function shotKeys(name, k, L) {
  const id = name + k + '|' + L; if (SHOTCACHE[id]) return SHOTCACHE[id];
  const K = (SHOTS[name] || SHOTS.orbit)(k, L).map(a => a.slice());
  for (let i = 1; i < K.length; i++) K[i][0] = Math.max(K[i][0], K[i - 1][0] + 1);   // keep times increasing whatever k is
  K[K.length - 1][0] = Math.max(K[K.length - 1][0], L); return (SHOTCACHE[id] = K);
}
// Cinematic camera, a pure function of the execution clock (identical on host and guest).
// yaw = how far the camera has orbited round the fighters, z = zoom, roll = dutch tilt, m = focus between winner (0) and victim (1), h = focus height
function execCam() {
  const E = G.exec; if (!E || !['exec', 'roundEnd', 'over'].includes(G.phase)) return null;
  const X = EX[E.k], L = X.len, k = X.key || 60, plan = CAMPLAN[E.k] || ['orbit', 'red'];
  const t = G.phase === 'exec' ? clamp(E.t - 1 + RALPHA, 0, L) : L;
  const keys = shotKeys(plan[0], k, L);
  let i = 1; while (i < keys.length - 1 && t >= keys[i][0]) i++;
  const a = keys[i - 1], b = keys[i], q = b[6] ? (t >= b[0] ? 1 : 0) : eIO(clamp((t - a[0]) / Math.max(1, b[0] - a[0]), 0, 1)), L2 = j => lerp(a[j], b[j], q);
  const w = G.f[E.w], v = G.f[1 - E.w], yaw = L2(1), side = Math.sign(v.x - w.x) || 1, m = L2(4);
  let h = L2(5);
  if (plan[3]) h += clamp(-(m < .5 ? w.y : v.y) * .85, 0, 1500) / .55;   // follow the fighter in focus up into the air
  return { yaw: yaw * side, z: L2(2) * (X.zoom || 1), roll: L2(3) * side, fx: lerp(w.x, v.x, m), h, t, L, k, plan };
}
// screen effects on top of the finisher: colour grade, speed lines, zoom blur and a 3-frame "impact frame" on the killing blow
const GRADES = { hell: ['overlay', '#ff2a10', .34], cold: ['overlay', '#3a8cff', .32], gold: ['overlay', '#ffc23a', .3], toxic: ['overlay', '#5aff3a', .26],
  warm: ['overlay', '#ff9a3a', .28], cyan: ['overlay', '#20e8ff', .26], noir: ['saturation', '#808080', .72] };
const IMPC = { red: '#ff1020', gold: '#ffc020', cyan: '#00e0ff' };
function drawCineFx(C) {
  const E = G.exec; if (!E || G.phase !== 'exec') return;
  const t = C.t, k = C.k, L = C.L, [shot, imp, grade] = C.plan, tk = t - k;
  ctx.save();
  const gr = GRADES[grade];
  if (gr) { ctx.globalCompositeOperation = gr[0]; ctx.globalAlpha = gr[2] * clamp(t / 20, 0, 1) * clamp((L - t) / 20, 0, 1); ctx.fillStyle = gr[1]; ctx.fillRect(0, 0, VW, VH); }
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  // zoom blur: the frame smeared outward from the centre for a moment as the blow lands
  if (tk >= -2 && tk < 10) {
    const s = 1 - clamp((tk + 2) / 12, 0, 1), cw = cv.width, ch = cv.height;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'lighter';
    for (let j = 1; j <= 3; j++) { const sc = 1 + .025 * j * s; ctx.globalAlpha = .1 * s; ctx.drawImage(cv, cw / 2 * (1 - sc), ch / 2 * (1 - sc), cw * sc, ch * sc); }
    ctx.setTransform(DPR * SC, 0, 0, DPR * SC, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  }
  // speed lines rushing into the focus point
  if (tk >= -8 && tk < 14) {
    const r = srand(E.seed + (t | 0)), a = tk < 0 ? (tk + 8) / 8 : 1 - tk / 14, cx = VW / 2, cy = VH * .48, R0 = Math.max(VW, VH) * .75;
    ctx.strokeStyle = imp === 'invert' || imp === 'mono' ? '#fff' : (IMPC[imp] || '#fff'); ctx.lineCap = 'round';
    for (let j = 0; j < 46; j++) {
      const ang = r() * 6.283, inner = R0 * (.3 + r() * .25); ctx.globalAlpha = a * (.35 + r() * .5); ctx.lineWidth = 1.5 + r() * 4.5;
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(ang) * R0, cy + Math.sin(ang) * R0); ctx.lineTo(cx + Math.cos(ang) * inner, cy + Math.sin(ang) * inner); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  // impact frame: the picture goes negative / single-colour for three frames
  if (imp !== 'none' && tk >= 0 && tk < 3) {
    if (imp === 'invert') { ctx.globalCompositeOperation = 'difference'; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, VW, VH); }
    else { ctx.globalCompositeOperation = 'saturation'; ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, VW, VH);
      if (imp !== 'mono') { ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = IMPC[imp]; ctx.fillRect(0, 0, VW, VH); }
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = imp === 'mono' ? .2 : .08; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, VW, VH); }
  }
  // film cut flash: one bright frame whenever the shot plan hard-cuts
  const K = shotKeys(shot, k, L);
  for (const key of K) if (key[6] && t >= key[0] && t < key[0] + 1.2 && Math.abs(key[0] - k) > 1) { ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = .18; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, VW, VH); }
  ctx.restore();
}
const SBLUR = { src: null, c: null };
function stageBlurred(im) {
  if (SBLUR.src === im.src && SBLUR.c) return SBLUR.c;
  const c = document.createElement('canvas'); c.width = 900; c.height = Math.round(900 * im.naturalHeight / im.naturalWidth);
  const x = c.getContext('2d'); x.filter = 'blur(2.5px) brightness(.8) saturate(.9)'; x.drawImage(im, 0, 0, c.width, c.height);
  SBLUR.src = im.src; SBLUR.c = c; return c;
}
// depth: as the camera orbits, the fighter nearer the lens grows and the far one shrinks (scaled about their feet)
function depthScale(f, C) { if (!C) return 1; return 1 + Math.sin(C.yaw) * .13 * (f.idx === G.exec.w ? 1 : -1) * Math.sign(G.f[1 - G.exec.w].x - G.f[G.exec.w].x || 1); }
function withDepth(f, C, fn) {
  const s2 = depthScale(f, C); if (s2 === 1) return fn();
  ctx.save(); ctx.translate(f.x, 0); ctx.scale(s2, s2); ctx.translate(-f.x, 0); try { fn(); } finally { ctx.restore(); }
}
function drawLetterbox(C) {
  const k = C.t < 20 ? eOut(C.t / 20) : G.phase === 'exec' ? 1 : clamp(1 - G.phaseT / 30, 0, 1), hgt = VH * .11 * k;
  if (hgt <= 0) return;
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, VW, hgt); ctx.fillRect(0, VH - hgt, VW, hgt);
}
function bloodTitle(name, tt) {
  const k = clamp(tt / 10, 0, 1);
  ctx.save(); ctx.globalAlpha = k; ctx.translate(VW / 2, VH * .3); const sc = 1.4 - .4 * eOut(k); ctx.scale(sc, sc);
  txt('EXECUTION', 0, 0, 100, '#c4101c', 'center', 14);
  ctx.fillStyle = '#9a0a14';
  for (let i = 0; i < 9; i++) { const x = -250 + i * 62 + (i * 37 % 20), L = Math.min(60, tt * (1.5 + (i % 3) * .6)) * ((i * 13 % 7) / 7 + .3); ctx.fillRect(x, 38, 7, L); ctx.beginPath(); ctx.arc(x + 3.5, 38 + L, 5, 0, 7); ctx.fill(); }
  txt(String(name || '').toUpperCase(), 0, 100, 34, '#fff', 'center', 7);
  ctx.restore();
}
function drawPowerFx(f) {
  if (f.state !== 'attack' || !f.C.pw) return;
  const m = MOVES[f.move], fd = frameData(f), col = PEL[pwOf(f).el].c, t = f.t;
  if (!m || t < fd.su || t >= fd.su + m.ac) return;
  ctx.save();
  if (m.spin) {
    ctx.globalAlpha = .75; ctx.strokeStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 16;
    for (let i = 0; i < 3; i++) { ctx.lineWidth = 9 - i * 2; ctx.beginPath(); ctx.ellipse(f.x, f.y - 130, 160 - i * 26, 42 - i * 7, 0, t * .5 + i * 2, t * .5 + i * 2 + 2.4); ctx.stroke(); }
  }
  if (m.beam) {
    const tip = limbWorld(f, fkFor(f), armed(f) ? 'wt' : 'fh'), L = 2600, h = 26 + Math.sin(t * .8) * 6;
    ctx.shadowColor = col; ctx.shadowBlur = 30; ctx.fillStyle = col; ctx.globalAlpha = .85;
    ctx.fillRect(f.facing > 0 ? tip[0] : tip[0] - L, tip[1] - h / 2, L, h);
    ctx.fillStyle = '#fff'; ctx.fillRect(f.facing > 0 ? tip[0] : tip[0] - L, tip[1] - h / 5, L, h * .4);
    ctx.beginPath(); ctx.arc(tip[0], tip[1], h * .9, 0, 7); ctx.fill();
  }
  if (m.counter && !f.aux) {
    ctx.globalAlpha = .5 + Math.sin(t * .4) * .3; ctx.strokeStyle = col; ctx.lineWidth = 5; ctx.shadowColor = col; ctx.shadowBlur = 20;
    ctx.beginPath(); ctx.ellipse(f.x, f.y - 120, 80, 140, 0, 0, 7); ctx.stroke();
  }
  ctx.restore();
}
function drawClone(p, ink) {
  const f = { x: p.x, y: 0, facing: p.fc, ch: p.ch, wp: p.wp, hp: 1, state: 'x', t: 0, move: null, cd: 0, clk: G.frame, vx: p.vx };
  const r = p.wp >= 0 ? WG[p.wp].reach : 30;
  drawFighter(f, fk(p.spent ? MOVES.bf.strike : POSE.dash, r, r), { ink: true, glowCol: PEL[p.el].c, alpha: (p.spent ? clamp(p.life / 25, 0, 1) : 1) * .9 });
}
function drawChain(x, y, o, ink) {
  if (!o) return;
  const h = limbWorld(o, fkFor(o), 'fh');
  ctx.save(); ctx.strokeStyle = ink ? INKC : '#2a2a30'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(h[0], h[1]); ctx.lineTo(x, y); ctx.stroke();
  ctx.strokeStyle = ink ? INKC : '#a8a8b4'; ctx.lineWidth = 4; ctx.setLineDash([8, 6]); ctx.stroke(); ctx.restore();
}
const cleanName = s => String(s || '').toUpperCase().replace(/[^A-Z0-9 .\-!?_]/g, '').trim().slice(0, 12) || 'PLAYER';
const fmt = n => Number(n).toLocaleString('en-US');
// coin amounts: the full number (580,000) until 1 million, then 1M, 1.25M ...
const cfmt = n => { n = Math.floor(+n || 0); const a = Math.abs(n), sg = n < 0 ? '-' : '';
  if (a < 1000000) return sg + fmt(a); return sg + Math.floor(a / 10000) / 100 + 'M'; };

// ---------------------------------------------------------------- world rendering
const NAMES = { cpu: ['YOU', 'CPU'], local: ['P1', 'P2'], host: ['YOU', 'RIVAL'], guest: ['RIVAL', 'YOU'], demo: ['', ''] };
function drawBackground(ink) {
  const L = -STAGE - 600, R = STAGE + 600;
  if (ink) { ctx.fillStyle = '#f7f3dc'; ctx.fillRect(L, -1200, R - L, 1800); return; }
  const wall = ctx.createLinearGradient(0, -900, 0, 0);
  wall.addColorStop(0, '#5d5d61'); wall.addColorStop(1, '#78787c');
  ctx.fillStyle = wall; ctx.fillRect(L, -1200, R - L, 1200);
  ctx.strokeStyle = 'rgba(40,40,44,.55)'; ctx.lineWidth = 3;
  for (let x = -STAGE - 400; x <= STAGE + 400; x += 330) { ctx.beginPath(); ctx.moveTo(x, -1200); ctx.lineTo(x, 0); ctx.stroke(); }
  ctx.fillStyle = 'rgba(255,255,255,.04)';
  for (let x = -STAGE - 400; x <= STAGE + 400; x += 330) ctx.fillRect(x + 3, -1200, 40, 1200);
  const fl = ctx.createLinearGradient(0, 0, 0, 260);
  fl.addColorStop(0, '#525256'); fl.addColorStop(1, '#3a3a3d');
  ctx.fillStyle = fl; ctx.fillRect(L, 0, R - L, 600);
}
function camUpdate(k) {
  const [a, b] = G.f, mid = (a.x + b.x) / 2, dist = Math.abs(a.x - b.x);
  const ex = !!G.exec; G.cam.z = lerp(G.cam.z, clamp((VW * .78) / (dist + (ex ? 430 : 560)), .72, ex ? 1.12 : 1.08), .06 * k);
  const half = VW / 2 / G.cam.z;
  G.cam.x = lerp(G.cam.x, clamp(mid, -STAGE + half, STAGE - half), .12 * k);
  if (half > STAGE) G.cam.x = 0;
}
function trackVisuals(k) {
  for (const f of G.f) {
    f.hpDelay = Math.max(0, (f.hpDelay || 0) - k);
    if (f.hpShow === undefined || f.hpShow < f.hp) f.hpShow = f.hp;
    else if (f.hpDelay <= 0) f.hpShow = Math.max(f.hp, f.hpShow - .6 * k);
    const m = f.state === 'attack' ? MOVES[f.move] : null;
    const fd = m ? frameData(f) : null;
    if (m && m.trail && f.t >= fd.su - 3 && f.t < fd.su + m.ac + 5) {
      const J = fkFor(f); f.trail.push(limbWorld(f, J, m.wl ? (armed(f) ? 'wt' : 'fh') : m.limb)); if (f.trail.length > 9) f.trail.shift();
      f.trailCol = m.wep && f.wp >= 0 ? ELEM[WEAPONS[f.wp].el] : '#fff';
    } else if (f.trail.length) { f.trail.shift(); f.trail.shift(); }
    const ghost = f.state === 'dash' || (m && m.special && m.dash && f.t >= fd.su - 4 && f.t < fd.su + m.ac) || (m && f.move === 'sp_phantom' && f.t >= fd.su && f.t < fd.su + 12) || (m && m.ghost && f.t >= fd.su && f.t < fd.su + m.ac);
    f.gTick = (f.gTick || 0) + k; f._bt = (f._bt || 0) + k;
    if (ghost && f.gTick >= 2) { f.gTick = 0; f.ghosts.push({ sk: f.sk, x: f.x, y: f.y, facing: f.facing, ch: f.ch, wp: f.wp, hp: 1, state: 'x', t: 0, cd: 0, J: fkFor(f), a: .5 }); }
    for (const g of f.ghosts) g.a -= .045 * k;
    f.ghosts = f.ghosts.filter(g => g.a > 0);
    if (f.webT > 0) f.webT = Math.max(0, f.webT - k);
    if (f.buff > 0 && Math.random() < .3 * k) PARTS.push({ k: 'bit', x: f.x + rnd(-40, 40), y: -rnd(20, 220), vx: 0, vy: -2, t: 0, life: 20, s: 4, col: f.C.pw ? PEL[f.C.pw.el].c : '#ffcf6a' });
    if (f.state === 'attack' && f.move === 'sp_soldier' && !f.onGround && Math.random() < .8 * k)
      PARTS.push({ k: 'dust', x: f.x - f.facing * 40, y: f.y - 90, vx: rnd(-1, 1), vy: rnd(1, 3), r: rnd(8, 16), t: 0, life: 20, col: '#ffb04a' });
  }
}
function drawTrail(f, ink) {
  if (f.trail.length < 3) return;
  const tr = f.trail;
  ctx.fillStyle = ink ? INKC : (f.trailCol || '#fff'); ctx.globalAlpha = .9;
  const top = [], bot = [];
  for (let i = 0; i < tr.length; i++) {
    const a = tr[Math.max(0, i - 1)], b = tr[Math.min(tr.length - 1, i + 1)], w = 16 * (i / (tr.length - 1));
    let dx = b[0] - a[0], dy = b[1] - a[1]; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
    top.push([tr[i][0] - dy * w, tr[i][1] + dx * w]); bot.push([tr[i][0] + dy * w * .3, tr[i][1] - dx * w * .3]);
  }
  ctx.beginPath(); ctx.moveTo(top[0][0], top[0][1]);
  for (let i = 1; i < top.length; i++) ctx.lineTo(top[i][0], top[i][1]);
  for (let i = bot.length - 1; i >= 0; i--) ctx.lineTo(bot[i][0], bot[i][1]);
  ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
}
function drawWebLine(x, y, a, ink) {
  const h = limbWorld(a, fkFor(a), 'fh'); ctx.save(); ctx.lineCap = 'round';
  ctx.strokeStyle = ink ? INKC : 'rgba(255,255,255,.95)'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(h[0], h[1]); ctx.quadraticCurveTo((h[0] + x) / 2, (h[1] + y) / 2 + 12, x, y); ctx.stroke();
  ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(h[0], h[1] + 4); ctx.quadraticCurveTo((h[0] + x) / 2, (h[1] + y) / 2 + 20, x, y + 6); ctx.stroke(); ctx.restore();
}
function drawWebWrap(x, y, k, s2) {   // silk bands wrapped round a body
  ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.92)'; ctx.lineCap = 'round'; s2 = s2 || 1;
  for (let i = 0; i < 6 * k; i++) { const yy = y - 20 - i * 26 * s2, w = (56 - Math.abs(i - 3) * 5) * s2; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(x, yy, w, 9 * s2, (i % 2 ? .25 : -.25), 0, Math.PI * 2); ctx.stroke(); }
  ctx.lineWidth = 2; for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(x + i * 30 * s2, y); ctx.lineTo(x - i * 26 * s2, y - 160 * s2 * k); ctx.stroke(); }
  ctx.restore();
}
function drawMissile(x, y, a, ink) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a);
  if (!ink) { ctx.fillStyle = 'rgba(255,170,60,.85)'; ctx.beginPath(); ctx.moveTo(-14, -5); ctx.lineTo(-34 - Math.random() * 10, 0); ctx.lineTo(-14, 5); ctx.fill(); }
  ctx.fillStyle = ink ? INKC : '#d8dce4'; ctx.strokeStyle = OL; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.roundRect(-16, -6, 30, 12, 5); ctx.fill(); ctx.stroke();
  ctx.fillStyle = ink ? INKC : '#e8323a'; ctx.beginPath(); ctx.moveTo(14, -6); ctx.lineTo(24, 0); ctx.lineTo(14, 6); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
}
// hero extras drawn with the fighter: eye-lasers, web wrap, fear marks
function drawHeroFx(f, ink) {
  if (f.webT > 0 && !ink) drawWebWrap(f.x, f.y, clamp(f.webT / 40, 0, 1), 1);
  if (f.state === 'attack' && f.move === 'sp_flight' && f.laser && G.frame - f.laser.f < 3 && !ink) {
    const J = fkFor(f), hx = f.x + f.facing * (J.head[0] + 8) * S, hy = f.y + (J.head[1] - 4) * S;
    ctx.save(); ctx.lineCap = 'round'; ctx.globalCompositeOperation = 'lighter';
    for (const [w, c] of [[16, 'rgba(255,80,40,.35)'], [8, 'rgba(255,140,60,.8)'], [3, '#fff6e0']]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(f.laser.x, -4); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,170,80,.6)'; ctx.beginPath(); ctx.ellipse(f.laser.x, -2, 46, 10, 0, 0, 7); ctx.fill(); ctx.restore();
  }
}
function drawProj(p, ink) {
  if (p.k === 'clone') return drawClone(p, ink);
  if (p.k === 'missile') return drawMissile(p.x, p.y, p.a || 0, ink);
  if (p.k === 'web') { drawWebLine(p.x, p.y, G.f[p.o], ink); ctx.save(); ctx.fillStyle = ink ? INKC : '#ffffff'; ctx.beginPath(); ctx.arc(p.x, p.y, 13, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2; for (let i = 0; i < 6; i++) { const a = i * 1.05; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + Math.cos(a) * 26, p.y + Math.sin(a) * 26); ctx.stroke(); } ctx.restore(); return; }
  if (p.k === 'hook') drawChain(p.x, p.y, G.f[p.o], ink);
  ctx.save(); ctx.translate(p.x, p.y);
  const col = k => ink ? INKC : k;
  switch (p.k) {
    case 'giant': case 'wrain': case 'hook': {
      const pc = PEL[p.el] ? PEL[p.el].c : '#fff', g = p.w >= 0 ? WG[p.w] : null, m = p.w >= 0 ? SPRITES.weapons[p.w] : null;
      const big = p.k === 'giant' ? 2.3 : p.k === 'wrain' ? 1.3 : 1;
      if (!ink) { ctx.shadowColor = pc; ctx.shadowBlur = 22; }
      if (g && g.img.complete && g.img.naturalWidth) {
        const ax = Math.atan2(m.ty - m.gy, m.tx - m.gx);
        if (p.k === 'giant') ctx.rotate(p.a || 0); else if (p.k === 'wrain') ctx.rotate(Math.PI / 2 - ax); else ctx.rotate((p.vx > 0 ? 0 : Math.PI) - ax);
        const s = 50 * big / Math.max(g.w, g.h);
        if (ink) ctx.filter = 'brightness(0)';
        ctx.drawImage(g.img, -g.w * s / 2, -g.h * s / 2, g.w * s, g.h * s);
      } else {
        const R = p.k === 'giant' ? 40 : p.k === 'wrain' ? 16 : 14;
        ctx.fillStyle = col(pc); ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.fill(); ctx.fillStyle = col('#fff'); ctx.beginPath(); ctx.arc(0, 0, R * .45, 0, 7); ctx.fill();
        if (p.k === 'hook') { ctx.strokeStyle = col('#c8c8d0'); ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(6 * Math.sign(p.vx || 1), 6, 14, -1.6, 2); ctx.stroke(); }
      }
      if (!ink && p.k === 'giant' && Math.random() < .6) PARTS.push({ k: 'bit', x: p.x, y: p.y + rnd(-30, 30), vx: -Math.sign(p.vx || 1) * 2, vy: rnd(-1, 1), t: 0, life: 14, s: rnd(3, 7), col: pc });
      break;
    }
    case 'wave': ctx.globalAlpha = .5; ctx.fillStyle = col(PEL[p.el].c); ctx.beginPath(); ctx.ellipse(0, 0, 60, 12, 0, 0, 7); ctx.fill(); break;
    case 'zap': {
      const pc = PEL[p.el].c, pul = .6 + Math.sin(G.frame * .5) * .4;
      ctx.globalAlpha = .6 * pul; ctx.strokeStyle = col(pc); ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(0, 0, 75, 16, 0, 0, 7); ctx.stroke();
      ctx.globalAlpha = .18 * pul; ctx.fillStyle = col(pc); ctx.fillRect(-4, -1400, 8, 1400); break;
    }
    case 'vortex': {
      const pc = PEL[p.el].c; ctx.rotate(G.frame * .22);
      for (let i = 0; i < 4; i++) { ctx.strokeStyle = col(i % 2 ? pc : '#fff'); ctx.lineWidth = 9 - i * 2; ctx.beginPath(); ctx.arc(0, 0, 70 - i * 14, i, i + 3.6); ctx.stroke(); }
      ctx.fillStyle = col('#06020a'); ctx.beginPath(); ctx.arc(0, 0, 22, 0, 7); ctx.fill();
      if (!ink && Math.random() < .8) { const a = rnd(0, 6.28); PARTS.push({ k: 'bit', x: p.x + Math.cos(a) * 140, y: p.y + Math.sin(a) * 90, vx: -Math.cos(a) * 6, vy: -Math.sin(a) * 4, t: 0, life: 18, s: rnd(3, 6), col: pc, g: 0 }); }
      break;
    }
    case 'meteor': {
      if (!ink) { ctx.shadowColor = '#ff7a1a'; ctx.shadowBlur = 30; }
      ctx.fillStyle = col('#4a2e22'); ctx.strokeStyle = col(OL); ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, 32, 0, 7); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = col('#ffae3d'); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-14, -8); ctx.lineTo(0, 4); ctx.lineTo(12, -6); ctx.stroke();
      if (!ink) for (let i = 0; i < 2; i++) PARTS.push({ k: 'flame', x: p.x - p.vx * rnd(0, 2), y: p.y - p.vy * rnd(0, 2), vx: rnd(-1, 1), vy: rnd(-2, 0), t: 0, life: 18, s: rnd(14, 26), col: Math.random() < .5 ? '#ff8a2a' : '#ffd34a' });
      break;
    }
    case 'bullet': case 'pellet':
      ctx.rotate(p.a || 0); ctx.fillStyle = col('#fff2a0'); ctx.fillRect(-26, -2, 34, 4); ctx.fillStyle = col('#fff'); ctx.fillRect(2, -2.5, 8, 5); break;
    case 'laser':
      ctx.rotate(p.a || 0); if (!ink) { ctx.shadowColor = '#7fdcff'; ctx.shadowBlur = 16; } ctx.fillStyle = col('#7fdcff'); ctx.fillRect(-60, -4, 70, 8); ctx.fillStyle = col('#fff'); ctx.fillRect(-50, -1.5, 58, 3); break;
    case 'plasma': case 'fireball': case 'orb': {
      const c1 = p.k === 'plasma' ? '#86ffd2' : p.k === 'orb' ? '#9fe8ff' : '#ff9a3d', R = p.r || 18;
      if (!ink) { ctx.shadowColor = c1; ctx.shadowBlur = 26; }
      ctx.fillStyle = col(c1); ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.fill();
      ctx.fillStyle = col('#fff'); ctx.beginPath(); ctx.arc(-R * .2, -R * .2, R * .45, 0, 7); ctx.fill();
      if (!ink && Math.random() < .7) PARTS.push({ k: 'bit', x: p.x - Math.sign(p.vx || 1) * R, y: p.y + rnd(-R / 2, R / 2), vx: -Math.sign(p.vx || 1) * 2, vy: rnd(-1, 1), t: 0, life: 12, s: rnd(3, 7), col: c1 });
      break;
    }
    case 'arrow': case 'bolt': case 'rain': {
      ctx.rotate(p.a || 0); const L = p.k === 'bolt' ? 34 : 50;
      ctx.strokeStyle = col('#6b4a2e'); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-L, 0); ctx.lineTo(8, 0); ctx.stroke();
      ctx.fillStyle = col('#c8c8d0'); ctx.strokeStyle = col(OL); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(6, -6); ctx.lineTo(6, 6); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = col('#c0392b'); ctx.beginPath(); ctx.moveTo(-L, 0); ctx.lineTo(-L - 8, -7); ctx.lineTo(-L + 10, 0); ctx.lineTo(-L - 8, 7); ctx.closePath(); ctx.fill(); break;
    }
    case 'stone': ctx.fillStyle = col('#8a8a90'); ctx.strokeStyle = col(OL); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 9, 0, 7); ctx.fill(); ctx.stroke(); break;
    default: {
      const g = p.w >= 0 ? WG[p.w] : null;
      if (g && g.img.complete) { ctx.rotate(p.a || 0); const s = 46 / Math.max(g.w, g.h); if (ink) ctx.filter = 'brightness(0)'; ctx.drawImage(g.img, -g.w * s / 2, -g.h * s / 2, g.w * s, g.h * s); }
    }
  }
  ctx.restore();
}
function drawZones(ink) {
  for (const z of G.zones) {
    for (let i = 0; i < 7; i++) {
      const x = z.x - 80 + i * 27, h = 30 + Math.sin(G.frame * .3 + i * 1.7) * 14 + Math.min(1, z.t / 30) * 20;
      ctx.fillStyle = ink ? INKC : (i % 2 ? '#ff8a2a' : '#ffcf4a'); ctx.globalAlpha = Math.min(1, z.t / 30);
      ctx.beginPath(); ctx.moveTo(x - 12, 0); ctx.quadraticCurveTo(x - 6, -h * .6, x, -h); ctx.quadraticCurveTo(x + 6, -h * .6, x + 12, 0); ctx.closePath(); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}
function fighterAlpha(f) {
  if (f.state === 'attack' && f.move === 'sp_agent') { const su = frameData(f).su; if (f.t < su - 3) return Math.max(.06, 1 - f.t / 5); if (f.t < su) return .4; }
  if (f.state === 'attack' && f.move === 'sp_phantom') { const su = frameData(f).su; if (f.t >= su && f.t < su + 12) return .45; }
  return 1;
}
// ---------------------------------------------------------------- v5.8 scene lighting on the fighters
const LIT = { c: null, x: null, r: null, rx: null };
function litActors(ink, Js) {
  const S = stCur();
  if (ink || !S || !S.amb || !Q.lit) { drawWorldActors(ink, Js); return; }
  const W = cv.width, H = cv.height;
  if (!LIT.c) { LIT.c = document.createElement('canvas'); LIT.x = LIT.c.getContext('2d'); LIT.r = document.createElement('canvas'); LIT.rx = LIT.r.getContext('2d'); }
  if (LIT.c.width !== W || LIT.c.height !== H) { LIT.c.width = W; LIT.c.height = H; LIT.r.width = W >> 1; LIT.r.height = H >> 1; }
  const L = LIT.x, main = ctx, m = main.getTransform();
  // the box (in screen pixels) that holds both fighters: all the lighting work is done inside it only
  let bx = 0, by = 0, bw = W, bh = H;
  if (!G.exec) {
    const xs = G.f.map(f => f.x), y0 = Math.min(...G.f.map(f => f.y)) - 620, x0 = Math.min(...xs) - 340, x1 = Math.max(...xs) + 340, y1 = 70;
    let mnx = 1e9, mny = 1e9, mxx = -1e9, mxy = -1e9;
    for (const [px, py] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) { const sx2 = m.a * px + m.c * py + m.e, sy2 = m.b * px + m.d * py + m.f; mnx = Math.min(mnx, sx2); mny = Math.min(mny, sy2); mxx = Math.max(mxx, sx2); mxy = Math.max(mxy, sy2); }
    bx = clamp(Math.floor(mnx) & ~1, 0, W); by = clamp(Math.floor(mny) & ~1, 0, H); bw = clamp(Math.ceil(mxx) + 2, 0, W) - bx; bh = clamp(Math.ceil(mxy) + 2, 0, H) - by;
    if (bw <= 0 || bh <= 0) { drawWorldActors(ink, Js); return; }
  }
  L.setTransform(1, 0, 0, 1, 0, 0); L.globalCompositeOperation = 'source-over'; L.globalAlpha = 1; L.clearRect(bx, by, bw, bh);
  L.setTransform(m); ctx = L;
  try { drawWorldActors(ink, Js, 'actors'); } finally { ctx = main; }
  L.setTransform(1, 0, 0, 1, 0, 0);
  const ex = G.exec ? .55 : 1;                       // finishers already have their own dark grade: go lighter
  const fl = S.fire ? 1 + Math.sin(G.frame * .21) * .35 + Math.sin(G.frame * .53 + 1) * .2 : 1;
  // 1. scene darkness and ambient colour, only where a fighter is
  L.globalCompositeOperation = 'source-atop';
  if (S.dk > 0) { L.globalAlpha = S.dk * ex; L.fillStyle = '#05030a'; L.fillRect(bx, by, bw, bh); }
  L.globalAlpha = S.ta * ex * (S.fire ? .8 + .2 * fl : 1); L.fillStyle = S.amb; L.fillRect(bx, by, bw, bh);
  // 2. rim light: the edge of each body that faces the scene's main light, in the light's colour
  const R = LIT.r, RX = LIT.rx, rw = R.width, rh = R.height, dx = -(S.lx || 0) * 2.2, dy = 2.2;
  const hx = bx >> 1, hy = by >> 1, hw = Math.max(1, bw >> 1), hh = Math.max(1, bh >> 1);
  RX.globalCompositeOperation = 'source-over'; RX.globalAlpha = 1; RX.clearRect(hx, hy, hw + 2, hh + 2); RX.drawImage(LIT.c, bx, by, bw, bh, hx, hy, hw, hh);
  RX.globalCompositeOperation = 'source-in'; RX.fillStyle = S.key; RX.fillRect(hx, hy, hw, hh);
  RX.globalCompositeOperation = 'destination-out'; RX.drawImage(LIT.c, bx, by, bw, bh, hx + dx, hy + dy, hw, hh);
  L.globalCompositeOperation = 'source-atop'; L.globalAlpha = Math.min(1, (.5 + S.dk) * fl) * ex; L.drawImage(R, hx, hy, hw, hh, bx, by, bw, bh);
  L.globalCompositeOperation = 'source-over'; L.globalAlpha = 1;
  main.save(); main.setTransform(1, 0, 0, 1, 0, 0); main.globalAlpha = 1; main.drawImage(LIT.c, bx, by, bw, bh, bx, by, bw, bh); main.restore();
  // 3. ground mist in the scene's colour round the feet, so bodies sink into the floor instead of floating on it
  ctx.save();
  const g = ctx.createLinearGradient(0, -70, 0, 30); g.addColorStop(0, S.fog + '00'); g.addColorStop(.75, S.fog + '30'); g.addColorStop(1, S.fog + '00');
  ctx.fillStyle = g; ctx.fillRect(-STAGE - 900, -70, STAGE * 2 + 1800, 100); ctx.restore();
  drawWorldActors(ink, Js, 'fx');
}
function drawWorldActors(ink, Js, part) {
  const mirror = G.f[0].ch === G.f[1].ch;
  if (part !== 'fx') {
  for (const f of G.f) for (const g of f.ghosts) drawFighter(g, g.J, { ink, alpha: g.a * .6, tint: mirror && f.idx === 1 });
  let order = [0, 1];
  if (G.exec) order = [1 - G.exec.w, G.exec.w];
  else if (G.f[0].state === 'attack' && G.f[1].state !== 'attack') order.reverse();
  for (const i of order) {
    const f = G.f[i];
    if (G.exec && i !== G.exec.w) { const C0 = execCam(); withDepth(f, C0, () => EX[G.exec.k].draw(G.exec, f, G.f[G.exec.w])); continue; }
    const m = f.state === 'attack' ? MOVES[f.move] : null, fd = m ? frameData(f) : null;
    const glow = (m && m.special && f.t < fd.su + m.ac) || f.buff > 0;
    let spinX = null;
    if (m && m.spin && f.t >= fd.su && f.t < fd.su + m.ac) { const cs = Math.cos((f.t - fd.su) * .5); spinX = (cs < 0 ? -1 : 1) * Math.max(.3, Math.abs(cs)); }
    if (!ink) drawPowerFx(f);
    const C1 = G.exec ? execCam() : null;
    withDepth(f, C1, () => drawFighter(f, Js[i], { ink, glow, tint: mirror && i === 1, alpha: fighterAlpha(f), spinX }));
    drawHeroFx(f, ink);
    if (f.state === 'frozen' && !ink && f.frz) drawFighter(f, Js[i], { filter: STONEF });
    else if (f.state === 'frozen' && !ink) {
      ctx.save(); ctx.globalAlpha = .45; ctx.fillStyle = '#bfefff'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.roundRect(f.x - 70, f.y - 250, 140, 252, 16); ctx.fill(); ctx.globalAlpha = .8; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(f.x - 40, f.y - 230); ctx.lineTo(f.x - 20, f.y - 180); ctx.moveTo(f.x + 30, f.y - 120); ctx.lineTo(f.x + 50, f.y - 80); ctx.stroke(); ctx.restore();
    }
  }
  if (G.exec && EX[G.exec.k].front) EX[G.exec.k].front(G.exec, G.f[1 - G.exec.w], G.f[G.exec.w]);
  if (G.pull) { const a = G.f[G.pull.a], d = G.f[G.pull.d]; if (G.pull.web) drawWebLine(d.x, d.y - 130, a, ink); else drawChain(d.x, d.y - 130, a, ink); }
  }
  if (part === 'actors') return;
  for (const f of G.f) drawTrail(f, ink);
  for (const p of G.proj) drawProj(p, ink);
  drawParts(ink);
}
function fkDraw(f) {
  const p = poseFor(f), key = f.state + '|' + (f.move || '');
  if (f._bk !== key) { if (f._lp && f.state !== 'exec' && f._bk !== undefined) { f._bf = f._lp; f._bt = 0; } f._bk = key; }
  let q = p;
  if (f._bf) { const k = (f._bt || 0) / 7; if (k >= 1) f._bf = null; else q = mix(f._bf, p, eOut(k)); }
  f._lp = q;
  const r = f.wp >= 0 ? WG[f.wp].reach : 30; return fk(q, r, r);
}
function render() {
  if (!G) return renderScene();
  const al = G.mode === 'guest' ? clamp((performance.now() - GST.t) / GST.int, 0, 1) : G.paused ? 1 : clamp(acc / DT, 0, 1), saved = G.f.map(f => [f.x, f.y, f.t, f.clk]);
  for (const f of G.f) if (f.px != null) {
    f.x = lerp(f.px, f.x, al); f.y = lerp(f.py, f.y, al);
    if (f.pst === f.state + (f.move || '') && f.t > 0) { f.t = f.t - 1 + al; f.clk = f.clk - 1 + al; }
  }
  RALPHA = al;
  try { renderScene(); } finally { G.f.forEach((f, i) => { [f.x, f.y, f.t, f.clk] = saved[i]; }); }
}
function renderScene() {
  ctx.setTransform(DPR * SC, 0, 0, DPR * SC, 0, 0);
  if (!G) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, VW, VH); return; }
  const ink = INKF > 0;
  const sx = SHAKE > .5 ? SHAKE * (Math.sin(SHKT * 2.1) * .65 + Math.sin(SHKT * 3.7 + 1.3) * .35) : 0, sy = SHAKE > .5 ? SHAKE * .6 * (Math.sin(SHKT * 2.6 + .7) * .6 + Math.sin(SHKT * 4.3) * .4) : 0;
  const Js = G.f.map(f => fkDraw(f));
  const mirror = G.f[0].ch === G.f[1].ch;
  const CAM = execCam();
  const staged = !ink && drawStage(sx, sy, CAM);
  if (staged) drawWeather(false);
  const dark = G.phase === 'finish' ? clamp(G.phaseT / 40, 0, 1) * .42 : G.exec ? .6 : 0;
  if (dark && !ink) { ctx.fillStyle = `rgba(12,0,4,${dark})`; ctx.fillRect(0, 0, VW, VH); }
  ctx.save();
  if (CAM) { ctx.translate(VW / 2 + sx, FLOOR + sy + (CAM.h - 100) * CAM.z * .55); ctx.rotate(CAM.roll); ctx.scale(CAM.z * Math.cos(CAM.yaw * .8), CAM.z); ctx.translate(-CAM.fx, 0); }
  else { const zp = G.cam.z * (1 + .09 * IMPACT * IMPACT); ctx.translate(VW / 2 + sx, FLOOR + sy - 40 * IMPACT * IMPACT); ctx.scale(zp, zp); ctx.translate(-G.cam.x, 0); }
  if (!staged) { drawBackground(ink); if (dark && !ink) { ctx.save(); ctx.setTransform(DPR * SC, 0, 0, DPR * SC, 0, 0); ctx.fillStyle = `rgba(12,0,4,${dark})`; ctx.fillRect(0, 0, VW, VH); ctx.restore(); } }
  if (!ink) {
    const ra = (staged ? ((window.STAGES[G.stage] || {}).r || 0) * (1 - dark) : .2) * Q.refl;
    if (ra > 0) {
      ctx.save(); ctx.beginPath(); ctx.rect(-STAGE - 800, 0, STAGE * 2 + 1600, 700); ctx.clip();
      ctx.scale(1, -1); ctx.globalAlpha = ra;
      for (const f of G.f) if (!G.exec || f.idx === G.exec.w) drawFighter(f, Js[f.idx], { tint: mirror && f.idx === 1, alpha: fighterAlpha(f) });
      ctx.restore(); ctx.globalAlpha = 1;
    }
    if (!staged) {
      const fg = ctx.createLinearGradient(0, 0, 0, 220);
      fg.addColorStop(0, 'rgba(58,58,62,0)'); fg.addColorStop(1, 'rgba(50,50,54,.85)');
      ctx.fillStyle = fg; ctx.fillRect(-STAGE - 800, 0, STAGE * 2 + 1600, 700);
      ctx.fillStyle = '#7fb3ad'; ctx.fillRect(-STAGE - 800, -1, STAGE * 2 + 1600, 2.5);
    }
    drawPools();
    const S0 = stCur(), sh = S0 && S0.dk != null ? .34 + S0.dk * .6 : .3;
    for (const f of G.f) {
      const s = clamp(1 + f.y / 500, .3, 1), sz = f.sz || 1, lx = S0 && S0.lx ? -S0.lx * 14 : 0;
      ctx.fillStyle = `rgba(0,0,0,${sh * .55 * s})`; ctx.beginPath(); ctx.ellipse(f.x + lx, 4, 86 * s * sz, 15 * s, 0, 0, 7); ctx.fill();   // soft outer shadow
      ctx.fillStyle = `rgba(0,0,0,${sh * s})`; ctx.beginPath(); ctx.ellipse(f.x, 3, 52 * s * sz, 8 * s, 0, 0, 7); ctx.fill();               // contact shadow
    }
  }
  drawZones(ink);
  litActors(ink, Js);
  ctx.restore();
  if (staged) drawWeather(true);
  if (FLASH > 0) { const fa = clamp(FLASH / 12, 0, 1); ctx.fillStyle = `rgba(255,255,255,${.7 * fa * fa})`; ctx.fillRect(0, 0, VW, VH); }
  if (IMPACT > 0) { const vg2 = ctx.createRadialGradient(VW / 2, VH * .5, VH * .18, VW / 2, VH * .5, VW * .62); vg2.addColorStop(0, 'rgba(0,0,0,0)'); vg2.addColorStop(1, `rgba(10,0,4,${.7 * IMPACT})`); ctx.fillStyle = vg2; ctx.fillRect(0, 0, VW, VH); }
  if (!ink) {
    const vg = ctx.createRadialGradient(VW / 2, VH * .55, VH * .3, VW / 2, VH * .55, VW * .75);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.45)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, VW, VH);
  }
  if (CAM) { drawCineFx(CAM); drawLetterbox(CAM); }
  const cine = CAM && G.phase === 'exec';
  if (G.mode !== 'demo') { if (!cine) { drawHUD(); drawPads(); } drawBanners(); }
}
function txt(s, x, y, size, col, align, stroke) {
  ctx.font = `900 ${size}px "Arial Black", Impact, "Segoe UI", sans-serif`;
  ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  if (stroke !== 0) { ctx.strokeStyle = '#111'; ctx.lineWidth = stroke || size * .16; ctx.strokeText(s, x, y); }
  ctx.fillStyle = col || '#fff'; ctx.fillText(s, x, y);
}
function drawPortrait(ch, x, y, s, flip) {
  const C = CHARS[ch];
  ctx.save(); ctx.translate(x, y); if (flip) ctx.scale(-1, 1);
  ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(0, 0, s * .62, 0, 7); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(0, 0, s * .55, 0, 7); ctx.clip(); ctx.fillStyle = '#3a3a42'; ctx.fillRect(-s, -s, s * 2, s * 2);
  if (C.head) { const im = HEADS[C.id]; if (im.complete && im.naturalWidth) { const k = s * 1.15 / Math.max(im.naturalWidth, im.naturalHeight); ctx.drawImage(im, -im.naturalWidth * k / 2, -im.naturalHeight * k / 2 + s * .08, im.naturalWidth * k, im.naturalHeight * k); } }
  else if (C.look) { const k = s / 52; ctx.scale(k, k); ctx.translate(-2, 6); LOOKS.head(ctx, C, { clk: G ? G.frame : 0 }); }
  else { ctx.scale(s / 70, s / 70); drawBrawlerHead({ head: [0, 4], headA: 0 }, false, false, false); }
  ctx.restore(); ctx.restore();
}
const HUDAV = [null, null];
const avOf = i => (G.avs && G.avs[i]) || ['c:' + CHARS[G.f[i].ch].id, ''];
function drawAvatarHUD(i, x, y, s) {
  const [k, fr] = avOf(i), key = k + '|' + fr;
  let hv = HUDAV[i]; if (!hv) { hv = HUDAV[i] = { cv: document.createElement('canvas'), key: '' }; hv.cv.width = hv.cv.height = 128; }
  const anim = AV.animated(k, fr);
  if (hv.key !== key || (anim && G.frame % 4 === 0)) { const ok = AV.paint(hv.cv, k, fr, performance.now() / 1000); hv.key = ok || anim ? key : ''; }
  ctx.drawImage(hv.cv, x - s * .8, y - s * .8, s * 1.6, s * 1.6);
}
function drawHUD() {
  const bw = Math.min(440, VW * .34), bh = 26, y = 26, names = G.names || ['', ''];
  for (let i = 0; i < 2; i++) {
    const f = G.f[i], left = i === 0, mh = f.maxHp;
    const x0 = left ? 84 : VW - 84 - bw;
    drawAvatarHUD(i, left ? 44 : VW - 44, 48, 46);
    ctx.fillStyle = '#111'; ctx.beginPath(); ctx.roundRect(x0 - 4, y - 4, bw + 8, bh + 8, 8); ctx.fill();
    ctx.fillStyle = '#3a1414'; ctx.fillRect(x0, y, bw, bh);
    const ws = bw * f.hpShow / mh, w = bw * f.hp / mh;
    ctx.fillStyle = '#fff'; ctx.fillRect(left ? x0 : x0 + bw - ws, y, ws, bh);
    const lowHp = f.hp / mh <= .3;
    const gr = ctx.createLinearGradient(0, y, 0, y + bh);
    gr.addColorStop(0, lowHp ? '#ff6b4a' : '#ffd24a'); gr.addColorStop(1, lowHp ? '#c3261a' : '#e88a1a');
    ctx.fillStyle = gr; ctx.fillRect(left ? x0 : x0 + bw - w, y, w, bh);
    ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(left ? x0 : x0 + bw - w, y + 3, w, 5);
    const mw = bw * .62, mx = left ? x0 : x0 + bw - mw, my = y + bh + 10;
    ctx.fillStyle = '#111'; ctx.fillRect(mx - 3, my - 3, mw + 6, 14);
    ctx.fillStyle = '#2b2b33'; ctx.fillRect(mx, my, mw, 8);
    const full = f.meter >= 100;
    ctx.fillStyle = full ? (Math.floor(G.frame / 6) % 2 ? '#fff6a0' : '#ffd84a') : '#d4a52a';
    const mm = mw * f.meter / 100; ctx.fillRect(left ? mx : mx + mw - mm, my, mm, 8);
    const label = (names[i] ? names[i] + ' · ' : '') + f.C.name.toUpperCase();
    txt(label, left ? x0 + 2 : x0 + bw - 2, my + 26, 16, '#fff', left ? 'left' : 'right', 5);
    if (full) txt('POWER!', left ? mx + mw + 10 : mx - 10, my + 4, 14, '#ffd84a', left ? 'left' : 'right', 4);
    for (let w2 = 0; w2 < (G.need || 2); w2++) {
      const cx = left ? x0 + bw - 14 - w2 * 26 : x0 + 14 + w2 * 26, cy = my + 26;
      ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(cx, cy, 10, 0, 7); ctx.fill();
      ctx.fillStyle = G.wins[i] > w2 ? '#ffd84a' : '#444'; ctx.beginPath(); ctx.arc(cx, cy, 7, 0, 7); ctx.fill();
    }
    if (f.combo >= 2) txt(f.combo + ' HITS', left ? 30 : VW - 30, 185, 34, '#ffd84a', left ? 'left' : 'right', 7);
  }
  ctx.fillStyle = '#111'; ctx.beginPath(); ctx.roundRect(VW / 2 - 38, 12, 76, 56, 12); ctx.fill();
  txt(String(Math.max(0, Math.ceil(G.timer / 60))), VW / 2, 42, 36, G.timer < 600 ? '#ff6b4a' : '#fff', 'center', 0);
  if (G.mode !== 'guest' && G.mode !== 'host') {
    ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.beginPath(); ctx.roundRect(VW / 2 - 22, 82, 44, 38, 10); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(VW / 2 - 9, 91, 6, 20); ctx.fillRect(VW / 2 + 3, 91, 6, 20);
  } else txt(G.me < 0 ? 'WATCHING' : 'ONLINE', VW / 2, 90, 13, G.me < 0 ? '#ffd84a' : '#7fd8ff', 'center', 4);
  if (G.table != null) { const py = G.mode === 'cpu' ? 138 : 112; ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.beginPath(); ctx.roundRect(VW / 2 - 70, py - 13, 140, 26, 10); ctx.fill(); txt('REWARD ' + cfmt(TABLES[G.table][1]), VW / 2, py, 16, '#ffd84a', 'center', 4); }
}
function drawBanners() {
  const p = G.phase, t = G.phaseT;
  const pop = (s, tt, col, size) => {
    const k = clamp(tt / 8, 0, 1), sc = 1.6 - .6 * eOut(k);
    ctx.save(); ctx.translate(VW / 2, VH * .4); ctx.scale(sc, sc); ctx.globalAlpha = k;
    txt(s, 0, 0, size || 96, col || '#fff'); ctx.restore(); ctx.globalAlpha = 1;
  };
  if (p === 'intro') {
    if (t < 75) {
      pop('ROUND ' + G.round, t);
      const st = (window.STAGES || [])[G.stage];
      if (st && G.round === 1) { ctx.globalAlpha = clamp(t / 12, 0, 1) * clamp((75 - t) / 10, 0, 1); txt(st.n.toUpperCase(), VW / 2, VH * .4 + 74, 24, '#ffd84a', 'center', 5); ctx.globalAlpha = 1; }
    } else pop('FIGHT!', t - 75, '#ffd84a', 120);
  }
  else if (p === 'ko') pop('K.O.', t, '#ff4a3a', 140);
  else if (p === 'timeup') pop('TIME UP', t, '#ffd84a');
  else if (p === 'finish') {
    pop('EXECUTE!', t, '#ff2a2a', 120);
    if ((G.mode === 'local' || G.winner === G.me) && Math.floor(t / 18) % 2 === 0) txt('TAP  POWER  TO  FINISH', VW / 2, VH * .4 + 84, 28, '#fff', 'center', 6);
  }
  else if (p === 'exec' && G.exec) { const X = EX[G.exec.k]; if (G.exec.t > X.len - 70) bloodTitle(G.exec.n, G.exec.t - (X.len - 70)); }
  else if (p === 'roundEnd') {
    if (G.exec) bloodTitle(G.exec.n, 70 + t);
    else if (G.winner < 0) pop('DRAW', t);
    else { const nm = ['local', 'host', 'guest'].includes(G.mode) ? G.names[G.winner] : G.f[G.winner].C.name.toUpperCase(); pop(G.winner === G.me ? 'YOU WIN THE ROUND' : nm + ' WINS', t, '#fff', 62); }
  }
}
function drawPads() {
  if (G.phase === 'over') return;
  for (const pad of TOUCH.pads) {
    const g = pad.geo(), s = pad.stick, f = G.f[pad.fighter];
    ctx.globalAlpha = .9;
    const bx = s ? s.ox : g.home[0], by = s ? s.oy : g.home[1];
    ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(bx, by, g.sr, 0, 7); ctx.fill(); ctx.stroke();
    let kx = bx, ky = by;
    if (s) { const dx = s.x - s.ox, dy = s.y - s.oy, d = Math.hypot(dx, dy) || 1, m = Math.min(d, g.sr); kx = bx + dx / d * m; ky = by + dy / d * m; }
    ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.beginPath(); ctx.arc(kx, ky, g.sr * .42, 0, 7); ctx.fill();
    for (const k of ['p', 'k', 's', 'b']) {
      const [x, y0, r] = g.b[k], held = pad.held[k] !== null, y = y0 + (held ? 3 : 0);
      const fin = k === 's' && G.phase === 'finish' && pad.fighter === G.winner;
      const ready = k === 's' && f && (f.meter >= 100 || fin);
      ctx.fillStyle = fin ? (Math.floor(G.frame / 6) % 2 ? 'rgba(255,40,40,.92)' : 'rgba(150,0,0,.92)')
        : k === 's' ? (ready ? (Math.floor(G.frame / 8) % 2 ? 'rgba(255,216,74,.88)' : 'rgba(255,170,40,.88)') : 'rgba(80,80,80,.35)')
        : held ? 'rgba(255,255,255,.55)' : k === 'p' ? 'rgba(225,91,85,.55)' : k === 'k' ? 'rgba(45,85,168,.55)' : 'rgba(110,120,140,.5)';
      ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.stroke();
      if (k === 'p' && f && f.wp >= 0) {
        const gi = WG[f.wp];
        if (gi.img.complete) { const sc = r * 1.25 / Math.max(gi.w, gi.h); ctx.save(); ctx.translate(x, y - 4); ctx.rotate(.5); ctx.drawImage(gi.img, -gi.w * sc / 2, -gi.h * sc / 2, gi.w * sc, gi.h * sc); ctx.restore(); }
        if (f.cd > 0) {
          const tot = (WEAPONS[f.wp].pr && WEAPONS[f.wp].pr.cd) || 60;
          ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * f.cd / tot); ctx.closePath(); ctx.fill();
        }
      } else txt(k === 'p' ? 'PUNCH' : k === 'k' ? 'KICK' : k === 'b' ? 'BLOCK' : fin ? 'FINISH' : 'POWER', x, y, r * (k === 'b' ? .3 : .34), '#fff', 'center', 4);
    }
    if (pad.label) txt(pad.label, g.home[0], g.home[1] - g.sr - 20, 16, '#fff', 'center', 4);
    ctx.globalAlpha = 1;
  }
}

// ---------------------------------------------------------------- menus: fighter select & armory
function show(id) { OVL = id; for (const o of document.querySelectorAll('.ov')) o.classList.toggle('show', o.id === id); $('profBtn').style.display = id === 'menu' ? 'flex' : 'none'; $('frBtn').style.display = id === 'menu' ? 'flex' : 'none'; if (id === 'menu') placeFrBtn(); $('topRight').style.display = id === 'menu' || id === 'result' ? 'flex' : 'none'; $('topRight').querySelector('.shoprow').style.display = id === 'menu' ? '' : 'none'; $('bossBtn').style.display = id === 'menu' ? 'flex' : 'none'; }
function hideAll() { OVL = null; for (const o of document.querySelectorAll('.ov')) o.classList.remove('show'); $('profBtn').style.display = 'none'; $('frBtn').style.display = 'none'; $('topRight').style.display = 'none'; $('bossBtn').style.display = 'none'; }
function updCoins() { $('coinVal').textContent = cfmt(PROF.coins); for (const e of document.querySelectorAll('.cv')) e.textContent = cfmt(PROF.coins);
  $('diaVal').textContent = cfmt(PROF.dia); for (const e of document.querySelectorAll('.dv')) e.textContent = cfmt(PROF.dia); updProfBtn(); if (SPIN_OK) updSpinBtn(); }
let toastT = 0;
function toast(s) { const t = $('toast'); t.textContent = s; t.style.display = 'block'; clearTimeout(toastT); toastT = setTimeout(() => { t.style.display = 'none'; }, 1800); }
const SEL = { idx: 0, mode: 'cpu', cb: null, back: null, p2: false, tab: 'fighters', sk: 0 };
const PREV = { canvas: $('prev'), f: null };
const statBar = (label, v) => `<div class="stat"><b>${label}</b><div class="bar"><i style="width:${Math.round(clamp(v, .05, 1) * 100)}%"></i></div></div>`;
const headSrc = i => CHARS[i].head ? 'img/h/' + CHARS[i].id + '.png' : CHARS[i].look ? LOOKS.portrait(CHARS[i]) : 'img/brawler.png';
const ORDER = CHARS.map((c, i) => i).sort((a, b) => CHARS[a].price - CHARS[b].price);
const wSrc = i => i >= 0 ? 'img/w/' + String(i).padStart(2, '0') + '.png' : 'img/fist.png';
function openSelect(opts) {
  Object.assign(SEL, { mode: opts.mode, cb: opts.cb, back: opts.back, p2: !!opts.p2, idx: opts.idx != null ? opts.idx : PROF.sel, tab: opts.tab || 'fighters' });
  SEL.sk = skinOf(SEL.idx);
  $('selTitle').textContent = opts.title || 'CHOOSE YOUR FIGHTER'; TIERF.ch = '';
  renderSelect(); show('select');
}
const TIERF = { ch: '', w: '' };
const seasonOpen = n => !n || n <= 1 || BOSSES.filter(B => B.season === n - 1).every(B => (PROF.bossW[B.i] || 0) > 0);
// weapons are ranked by price into the same tier names as fighters
const WTIERS = [[300, 'ROOKIE', '#9aa0a8'], [600, 'SKILLED', '#5fd34a'], [850, 'VETERAN', '#3aa8ff'], [1100, 'ELITE', '#b06aff'], [1e9, 'LEGEND', '#ff3a4a']];
const wTierOf = i => i < 0 ? WTIERS[0] : WEAPONS[i].dia ? [0, 'EXCLUSIVE', '#3ae8ff'] : WTIERS.find(t => WEAPONS[i].price <= t[0]);
function tierBar(el, tiers, cur, count) {
  el.innerHTML = tiers.map(t => `<button data-tierf="${t[1]}" class="${cur === t[1] ? 'on' : ''}" style="--tc:${t[2]}">${t[1]}<small>${count(t[1])}</small></button>`).join('');
}
function renderSelect() {
  const i = SEL.idx, C = CHARS[i], own = owns(i);
  if (!TIERF.ch) TIERF.ch = tierOf(C)[1];
  tierBar($('chTiers'), TIERS, TIERF.ch, n => ORDER.filter(k => tierOf(CHARS[k])[1] === n).length);
  $('chGrid').innerHTML = ORDER.filter(k => tierOf(CHARS[k])[1] === TIERF.ch).sort((a, b) => (owns(b) - owns(a)) || (CHARS[a].price - CHARS[b].price)).map(k => {
    const c = CHARS[k], o = owns(k), tr = tierOf(c);
    return `<div class="card ${k === i ? 'sel' : ''} ${o ? '' : 'locked'}" data-ch="${k}" style="--tc:${tr[2]}">
      ${o ? (PROF.sel === k && !SEL.p2 ? '<div class="tag ok">EQUIPPED</div>' : '') : !seasonOpen(c.season) ? `<div class="tag stag">&#128274; SEASON ${c.season}</div>` : c.dia ? `<div class="tag dtag"><span class="dia"></span>${fmt(c.dia)}</div>` : `<div class="tag"><span class="coin"></span>${fmt(c.price)}</div>`}
      <img src="${headSrc(k)}" alt=""><div class="nm">${c.name.toUpperCase()}</div>${o && lvOf(k) ? `<div class="cst">${'★'.repeat(lvOf(k))}</div>` : ''}${lvReady(k) ? '<div class="cdot"></div>' : ''}</div>`;
  }).join('');
  const tr = tierOf(C);
  $('selName').innerHTML = `${C.name.toUpperCase()} <span class="tier" style="color:${tr[2]}">${tr[1]}</span>`;
  { const lv = lvOf(i), max = starMax(C), need = own ? cardNeed(C, lv) : cardNeed(C, 0), have = cardsOf(i), ready = lvReady(i);
    $('selLvl').innerHTML = `<div class="lvrow"><span class="lvst">${'★'.repeat(lv)}<i>${'★'.repeat(max - lv)}</i></span><span class="lvtx">${own ? (lv ? '+' + lv * 8 + '% HEALTH · +' + lv * 5 + '% POWER' : 'NO STARS YET') : 'COLLECT CARDS TO UNLOCK FREE'}</span></div>
      <div class="xbar"><i style="width:${own && lv >= max ? 100 : Math.min(100, have / need * 100)}%"></i><span>${own && lv >= max ? 'MAX STARS' : 'CARDS ' + have + ' / ' + need}</span></div>
      ${ready ? `<button class="btn small gold lvup" data-act="starup">UPGRADE TO ★${lv + 1}</button>` : ''}`; }
  $('selStats').innerHTML = statBar('HEALTH', (C.hp - 80) / 65) + statBar('POWER', (C.pow - .9) / .4) + statBar('SPEED', (C.spd - .75) / .5);
  const shop = SEL.mode === 'shop', tab = shop ? SEL.tab : 'fighters', up = upOf(i);
  const stars = n => `<span class="stars">${'★'.repeat(n)}<i>${'★'.repeat(3 - n)}</i></span>`;
  $('selPower').innerHTML = `<b>POWER: ${C.power.toUpperCase()}</b>${C.pw ? ` <span class="lv">LV ${C.pw.lvl}</span>` : ''} ${stars(up)}<br>${C.desc}` +
    (tab === 'power' ? `<br><b>UPGRADES:</b> each star makes this power 10% stronger and fills the power bar 10% faster. Now: +${up * 10}%.` : `<br><span class="fin">FINISHER: ${(C.ex ? C.ex[1] : '').toUpperCase()}</span>`);
  $('nameBox').style.display = 'none';
  $('storeTabs').style.display = shop ? '' : 'none';
  for (const b of document.querySelectorAll('#storeTabs [data-tab]')) b.classList.toggle('on', b.dataset.tab === tab);
  $('selStats').style.display = tab === 'fighters' ? '' : 'none';
  $('selWeapon').style.display = tab === 'fighters' ? '' : 'none';
  $('selStyle').style.display = tab === 'style' ? '' : 'none';
  $('selPower').style.display = tab === 'style' ? 'none' : '';
  if (tab !== 'style') SEL.sk = skinOf(i);
  $('selStyle').innerHTML = SKINS.map((k, n) => `<div class="${n === SEL.sk ? 'on' : ''} ${ownsSkin(i, n) ? '' : 'lock'}" data-sk="${n}" title="${k[0]}" style="background:${n ? SKIN_SWATCH[n] : `conic-gradient(${C.pal.torso} 0 50%, ${C.pal.legs} 0)`}"></div>`).join('') +
    `<div style="width:100%;height:auto;border:0;box-shadow:none;font-size:12px;cursor:default">${SKINS[SEL.sk][0]}${skinOf(i) === SEL.sk ? ' · EQUIPPED' : ownsSkin(i, SEL.sk) ? '' : ' · ' + SKIN_PRICE + ' COINS'}</div>`;
  if (document.activeElement !== $('nameIn')) $('nameIn').value = SEL.p2 ? PROF.name2 : PROF.name;
  const wp = equipOf(i), ws = $('selWeapon');
  ws.querySelector('img').src = wSrc(wp);
  ws.querySelector('span').innerHTML = wp >= 0 ? WEAPONS[wp].name.toUpperCase() + `<br><span class="cls">${CLS[WEAPONS[wp].cls].name}</span>` : 'FISTS<br><span class="cls">Unarmed</span>';
  ws.querySelector('button').style.display = own ? '' : 'none';
  const go = $('selGo'), price = (n) => `<span class="coin" style="vertical-align:-3px"></span> ${fmt(n)}`;
  let msg = '';
  if (!own && !seasonOpen(C.season)) { go.innerHTML = '&#128274; SEASON ' + C.season; go.disabled = true; go.className = 'btn small'; msg = `Unlocks in Season ${C.season}: beat all Season ${C.season - 1} bosses.`; }
  else if (!own && C.dia) { go.innerHTML = `UNLOCK <span class="dia" style="vertical-align:-3px"></span> ${fmt(C.dia)}`; go.disabled = PROF.dia < C.dia; go.className = 'btn small blue'; msg = PROF.dia < C.dia ? `Exclusive fighter: needs ${fmt(C.dia - PROF.dia)} more diamonds. Beat bosses to earn diamonds.` : 'Exclusive fighter, only for diamonds.'; if (tab !== 'fighters') msg = 'Unlock this fighter first.'; }
  else if (!own) { go.innerHTML = 'UNLOCK ' + price(C.price); go.disabled = PROF.coins < C.price; go.className = 'btn small gold'; msg = PROF.coins < C.price ? `Need ${fmt(C.price - PROF.coins)} more coins. Win matches to earn them.` : 'Unlocking also gives you their signature weapon.'; if (tab !== 'fighters') msg = 'Unlock this fighter first.'; }
  else if (tab === 'power') {
    if (up >= 3) { go.textContent = 'MAXED'; go.disabled = true; go.className = 'btn small'; msg = 'This power is fully upgraded.'; }
    else { const cst = upCost(i, up); go.innerHTML = `UPGRADE ★${up + 1} ` + price(cst); go.disabled = PROF.coins < cst; go.className = 'btn small gold'; msg = PROF.coins < cst ? `Need ${fmt(cst - PROF.coins)} more coins.` : ''; }
  } else if (tab === 'style') {
    if (skinOf(i) === SEL.sk) { go.textContent = 'EQUIPPED'; go.disabled = true; go.className = 'btn small'; }
    else if (ownsSkin(i, SEL.sk)) { go.textContent = 'WEAR'; go.disabled = false; go.className = 'btn small red'; }
    else { go.innerHTML = 'BUY ' + price(SKIN_PRICE); go.disabled = PROF.coins < SKIN_PRICE; go.className = 'btn small gold'; msg = PROF.coins < SKIN_PRICE ? `Need ${fmt(SKIN_PRICE - PROF.coins)} more coins.` : ''; }
  } else if (shop && PROF.sel === i) { go.textContent = 'EQUIPPED'; go.disabled = true; go.className = 'btn small'; }
  else { go.textContent = shop ? 'EQUIP' : 'FIGHT!'; go.disabled = false; go.className = 'btn small red'; }
  $('selMsg').textContent = msg;
  updCoins();
  PREV.f = new Fighter(0, i, wp, up, SEL.sk); PREV.f.x = 0;
}
function buyChar(i) {
  const C = CHARS[i];
  if (owns(i) || !seasonOpen(C.season)) return;
  if (C.dia) { if (PROF.dia < C.dia) return; PROF.dia -= C.dia; } else { if (PROF.coins < C.price) return; PROF.coins -= C.price; }
  PROF.chars.push(C.id);
  if (C.sig >= 0 && !PROF.weps.includes(C.sig)) PROF.weps.push(C.sig);
  PROF.equip[C.id] = C.sig;
  saveProf(); snd('buy'); toast(C.name.toUpperCase() + ' UNLOCKED!');
}
function previewTick() {
  const f = PREV.f; if (!f || OVL !== 'select') return;
  const pc = PREV.canvas, w = pc.clientWidth, h = pc.clientHeight;
  if (!w || !h) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (pc.width !== Math.round(w * dpr) || pc.height !== Math.round(h * dpr)) { pc.width = Math.round(w * dpr); pc.height = Math.round(h * dpr); }
  f.clk++; f.t++;
  // showcase loop, like in a fight: weapon combo -> kick combo -> special power -> again
  if (f.state === 'attack') {
    const fd = frameData(f), m = MOVES[f.move];
    if (f.t >= fd.su + fd.ac + fd.rc) {
      if (m.next && (m.chain === 'p' || m.chain === 'k') && MOVES[m.next]) { f.set('attack'); f.move = m.next; }
      else { f.set('idle'); f.move = null; }
    }
  } else if (f.t > 40) {
    PREV.step = ((PREV.step || 0) + 1) % 3;
    const sp = spOf(f.C), mv = PREV.step === 0 ? wcls(f).set.w : PREV.step === 1 ? 'k1' : (MOVES[sp] ? sp : wcls(f).set.w);
    f.set('attack'); f.move = mv;
  }
  const pctx = pc.getContext('2d'), save = ctx; ctx = pctx;
  pctx.setTransform(1, 0, 0, 1, 0, 0); pctx.clearRect(0, 0, pc.width, pc.height);
  const sc = Math.min(pc.height / 330, pc.width / 300);
  pctx.setTransform(sc, 0, 0, sc, pc.width / 2 - 30 * sc, pc.height - 22 * sc);
  pctx.fillStyle = 'rgba(0,0,0,.3)'; pctx.beginPath(); pctx.ellipse(0, 3, 70, 11, 0, 0, 7); pctx.fill();
  { const m = f.state === 'attack' ? MOVES[f.move] : null; drawFighter(f, fkFor(f), { glow: !!(m && m.special) }); }
  ctx = save;
}
const WSEL = { ch: 0, idx: -1 };
function openWeapons(ch) { WSEL.ch = ch; WSEL.idx = equipOf(ch); TIERF.w = ''; $('wTabs').style.display = SEL.mode === 'shop' ? '' : 'none'; $('wTitle').textContent = SEL.mode === 'shop' ? 'STORE' : 'WEAPONS · ' + CHARS[ch].name.toUpperCase(); renderWeapons(); show('weapons'); }
const CLS_DESC = {
  fists: 'Fast punches and kicks.', blade: 'Balanced sword: 3-hit slash combo, thrust and low slash.', great: 'Huge two-handed slashes. Slow but brutal.',
  dual: 'A blade in each hand: rapid 4-hit combos.', dagger: 'Very fast stabs, short reach.', heavy: 'Two-handed smashes that shake the ground and launch.',
  pole: 'Longest melee reach: thrusts and sweeps.', whip: 'Long chain swings that hit from far away.', staff: 'Casts fireballs. Forward + attack swings the staff.',
  fist: 'Worn on the fist: all punches hit harder.', shield: 'Bash attack. Reduces all damage taken and blocks without chip damage.',
  gun: 'Shoots from range. Needs a moment to reload.', bow: 'Fires arrows that fly far. Needs to reload.', xbow: 'Fast, powerful bolts.',
  thrown: 'Throw it at the enemy, then a new one appears.', bomb: 'Lob it in an arc: explodes on impact.'
};
function weaponStats(i) {
  if (i < 0) return { dmg: .45, spd: .85, rng: .2 };
  const w = WEAPONS[i], c = CLS[w.cls];
  const reach = c.ranged ? 1 : c.onFist || c.onArm ? .2 : clamp(WG[i].reach / 95, .2, 1);
  return { dmg: clamp((w.dmg * (c.twoHand ? 1.1 : 1)) / 1.6, .1, 1), spd: clamp(w.spd / 1.35, .1, 1), rng: reach };
}
function renderWeapons() {
  const ch = WSEL.ch, eq = equipOf(ch);
  const card = (i) => {
    const own = ownsW(i), w = i >= 0 ? WEAPONS[i] : null;
    const tag = i === eq ? '<div class="tag ok">EQUIPPED</div>' : own ? '' : w.season && !seasonOpen(w.season) ? `<div class="tag stag">&#128274; SEASON ${w.season}</div>` : w.dia ? `<div class="tag dtag"><span class="dia"></span>${fmt(w.dia)}</div>` : `<div class="tag"><span class="coin"></span>${w.price}</div>`;
    return `<div class="card ${i === WSEL.idx ? 'sel' : ''} ${own ? '' : 'locked'}" data-w="${i}" style="--tc:${wTierOf(i)[2]};border-bottom-color:${wTierOf(i)[2]}">${tag}<img src="${wSrc(i)}" alt=""><div class="nm">${i >= 0 ? w.name.toUpperCase() : 'FISTS'}</div><div class="cls">${i >= 0 ? CLS[w.cls].name : 'Unarmed'}</div></div>`;
  };
  const all = [-1].concat(WEAPONS.map(w => w.id));
  if (!TIERF.w) TIERF.w = wTierOf(WSEL.idx)[1];
  tierBar($('wTiers'), WTIERS.concat([[0, 'EXCLUSIVE', '#3ae8ff']]), TIERF.w, n => all.filter(j => wTierOf(j)[1] === n).length);
  const wPrice = j => j < 0 ? -1 : WEAPONS[j].dia ? 1e7 + WEAPONS[j].dia : WEAPONS[j].price;
  $('wGrid').innerHTML = all.filter(j => wTierOf(j)[1] === TIERF.w).sort((a, b) => ((a === eq) ? -1 : 0) - ((b === eq) ? -1 : 0) || (ownsW(b) - ownsW(a)) || (wPrice(a) - wPrice(b))).map(card).join('');
  const i = WSEL.idx, w = i >= 0 ? WEAPONS[i] : null, st = weaponStats(i), own = ownsW(i);
  $('wDetail').innerHTML = `<img src="${wSrc(i)}" alt="">
    <div class="info"><div style="font-size:17px">${i >= 0 ? w.name.toUpperCase() : 'FISTS'} <span class="cls">${i >= 0 ? CLS[w.cls].name : 'Unarmed'}</span></div>
    <div class="power" style="margin:2px 0">${CLS_DESC[i >= 0 ? w.cls : 'fists']}</div>
    <div class="stats">${statBar('DAMAGE', st.dmg)}${statBar('SPEED', st.spd)}${statBar('RANGE', st.rng)}</div></div>`;
  const go = $('wGo');
  if (!own && w.season && !seasonOpen(w.season)) { go.innerHTML = '&#128274; SEASON ' + w.season; go.disabled = true; go.className = 'btn small'; }
  else if (!own && w.dia) { go.innerHTML = `BUY <span class="dia" style="vertical-align:-3px"></span> ${fmt(w.dia)}`; go.disabled = PROF.dia < w.dia; go.className = 'btn small blue'; }
  else if (!own) { go.innerHTML = `BUY <span class="coin" style="vertical-align:-3px"></span> ${w.price}`; go.disabled = PROF.coins < w.price; go.className = 'btn small gold'; }
  else if (i === eq) { go.textContent = 'EQUIPPED'; go.disabled = true; go.className = 'btn small'; }
  else { go.textContent = 'EQUIP'; go.disabled = false; go.className = 'btn small red'; }
  $('wMsg').textContent = !own && w.season && !seasonOpen(w.season) ? `Unlocks in Season ${w.season}: beat all Season ${w.season - 1} bosses.` : !own && w.dia ? (PROF.dia < w.dia ? `Exclusive weapon: needs ${fmt(w.dia - PROF.dia)} more diamonds.` : 'Exclusive weapon, only for diamonds.') : !own && PROF.coins < w.price ? `Need ${w.price - PROF.coins} more coins.` : '';
  updCoins();
}

// ---------------------------------------------------------------- flow
function startDemo() {
  const a = Math.random() * CHARS.length | 0; let b = Math.random() * CHARS.length | 0; if (b === a) b = (b + 1) % CHARS.length;
  const rw = c => Math.random() < .55 && CHARS[c].sig >= 0 ? CHARS[c].sig : (Math.random() < .2 ? -1 : Math.random() * WEAPONS.length | 0);
  const rs = () => Math.random() < .5 ? 0 : 1 + (Math.random() * (SKINS.length - 1) | 0);
  newGame('demo', { p0: { ch: a, wp: rw(a), sk: rs() }, p1: { ch: b, wp: rw(b), sk: rs() } });
  SRC = [new CPU(1), new CPU(1)]; TOUCH.pads = [];
}
function cpuPick(lv, avoid, T) {
  const capC = [3500, 14000, 1e9, 1e9][lv], pool0 = CHARS.map((c, i) => i).filter(i => CHARS[i].base <= capC && i !== avoid && (lv < 3 || CHARS[i].base >= 22000));
  const pool1 = pool0.filter(i => !CHARS[i].dia && !CHARS[i].season), ch = pool1[Math.random() * pool1.length | 0];
  const cap = [500, 950, 99999, 99999][lv];
  let wp = CHARS[ch].sig;
  if (lv === 3) { const top = WEAPONS.filter(w => !w.dia).sort((a, b) => b.price - a.price).slice(0, 8); wp = Math.random() < .5 && wp >= 0 ? wp : top[Math.random() * top.length | 0].id; }
  else if (Math.random() < .45 || wp < 0) {
    const pool = WEAPONS.filter(w => w.price <= cap && !w.dia).map(w => w.id);
    wp = Math.random() < .15 ? -1 : pool[Math.random() * pool.length | 0];
  }
  return { ch, wp, lv: Math.min(starMax(CHARS[ch]), lv + (T >= 5 ? 1 : 0)), up: Math.min(3, lv + (T >= 4 ? 1 : 0)), sk: Math.random() < .5 ? 0 : 1 + (Math.random() * (SKINS.length - 1) | 0) };
}
let LAST = null;
function startMatch(mode, opts) {
  opts = opts || {};
  LAST = { mode, opts };
  newGame(mode, opts);
  TOUCH.pads = []; GUEST_IN = null;
  if (mode === 'cpu') {
    const pad = new Pad('full'); pad.fighter = 0; TOUCH.pads = [pad];
    SRC = [new LocalInput(pad, KMAP), new CPU(opts.lv)];
  } else if (mode === 'local') {
    const p1 = new Pad('p1', 'P1'), p2 = new Pad('p2', 'P2'); p1.fighter = 0; p2.fighter = 1; TOUCH.pads = [p1, p2];
    SRC = [new LocalInput(p1, [KMAP[0]]), new LocalInput(p2, [KMAP[1]])];
  } else if (mode === 'host') {   // the host may fight as either fighter, or just watch
    const hi = opts.hostIdx == null ? 0 : opts.hostIdx;
    if (hi >= 0) { const pad = new Pad('full'); pad.fighter = hi; TOUCH.pads = [pad]; SRC = [0, 1].map(i => i === hi ? new LocalInput(pad, KMAP) : new RemoteInput()); }
    else { TOUCH.pads = []; SRC = [new RemoteInput(), new RemoteInput()]; }
  } else if (mode === 'guest') {
    const me = opts.me == null ? 1 : opts.me;
    if (me >= 0) { const pad = new Pad('full'); pad.fighter = me; TOUCH.pads = [pad]; GUEST_IN = new LocalInput(pad, KMAP); } else { TOUCH.pads = []; GUEST_IN = null; }
    SRC = [null, null];
  }
  hideAll();
  MUSIC.duck = 1; playMusic('fight');
}
function toMenu() { startDemo(); show('menu'); rescue(); updCoins(); playMusic('menu'); }
const TSEL = { mode: 'cpu' };
function openTables(mode) {
  TSEL.mode = mode; rescue(); $('tTitle').textContent = mode === 'cpu' ? 'CHOOSE ARENA' : 'ONLINE ARENA'; renderTables(); show('arenas');
  const T = mode === 'online' ? PROF.table : (PROF.lastT || 0);
  requestAnimationFrame(() => { centerArena(T, false); arenaScale(); });
}
function renderTables() {
  const coin = '<span class="coin"></span>', LV = ['EASY', 'NORMAL', 'HARD', 'BOSS'];
  $('tGrid').innerHTML = TABLES.map(([n, pot, lv], i) => {
    const st = stakeOf(i), ok = PROF.coins >= st, [city, suf] = arenaParts(i), bo = TSEL.mode === 'online' ? PROF.rounds : 3;
    return `<div class="acard ${ok ? '' : 'locked'} ${TSEL.mode === 'online' && PROF.table === i ? 'sel' : ''} ${lv === 3 ? 'boss' : ''}" data-table="${i}" style="--ac:${ACOL[i]}">
      <img class="abg" src="${arenaImg(i)}" alt=""><div class="ashade"></div>
      <div class="anum">ARENA ${i + 1}</div>
      ${TSEL.mode === 'cpu' ? `<div class="acpu">${LV[lv]} CPU</div>` : ''}
      <div class="aname"><span>${city}</span><small>${suf}</small></div>
      <div class="amid">
        <div class="ablk"><div class="arh">ENTRY FEE</div><div class="arv sm">${coin}<b>${cfmt(st)}</b></div></div>
        <div class="ablk big"><div class="arh">REWARD</div><div class="arv">${coin}<b>${cfmt(pot)}</b></div></div>
        <div class="ablk"><div class="arh">MATCH</div><div class="arv sm"><b>BEST OF ${bo}</b></div></div>
      </div>
      <div class="aplay">${ok ? '&#9654; PLAY' : '&#128274; NEED ' + cfmt(st)}</div></div>`;
  }).join('');
  $('arDots').innerHTML = TABLES.map((t, i) => `<i data-dot="${i}"></i>`).join('');
  updCoins();
}
function centerArena(T, smooth) {
  const g = $('tGrid'), c = g.children[T]; if (!c) return;
  g.scrollTo({ left: c.offsetLeft - (g.clientWidth - c.offsetWidth) / 2, behavior: smooth ? 'smooth' : 'auto' });
}
function arenaScale() {
  const g = $('tGrid'), gr = g.getBoundingClientRect(), cx = gr.left + gr.width / 2; let best = 0, bd = 1e9;
  [...g.children].forEach((c, i) => {
    const r = c.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - cx) / Math.max(1, r.width);
    c.style.transform = `scale(${1 - Math.min(.16, d * .16)})`; c.style.opacity = 1 - Math.min(.55, d * .5);
    if (d < bd) { bd = d; best = i; }
  });
  [...$('arDots').children].forEach((d, i) => d.classList.toggle('on', i === best));
}
$('tGrid').addEventListener('scroll', () => requestAnimationFrame(arenaScale), { passive: true });
window.addEventListener('resize', () => { if ($('arenas').classList.contains('show')) arenaScale(); });
function randomAv() {
  const leg = Math.random() < .12, A = AV.AVATARS.filter(a => !!a.legend === leg), F = AV.FRAMES.filter(f => !!f.legend === (leg && Math.random() < .5));
  const k = Math.random() < .2 ? 'c:' + CHARS[Math.random() * CHARS.length | 0].id : 'a:' + A[Math.random() * A.length | 0].id;
  return [k, Math.random() < .35 ? '' : F[Math.random() * F.length | 0].id];
}
function startCpuTable(T) {
  if (PROF.coins < stakeOf(T)) { toast('YOU NEED ' + cfmt(stakeOf(T)) + ' COINS FOR THIS ARENA'); return; }
  payStake(T); VSPAID = T; PROF.lastT = T; saveProf();
  const lv = TABLES[T][2], me = PROF.sel, opp = cpuPick(lv, me, T), oname = CPU_NAMES[Math.random() * CPU_NAMES.length | 0];
  const ocoins = Math.round(stakeOf(T) * (T >= 6 ? 1 + Math.random() * 3 : 1.5 + Math.random() * 9) / 50) * 50;
  const oav = randomAv(), stg = pickStage(); { const im = stageImg(stg); if (im && im.decode) im.decode().catch(() => {}); }
  openVS({ T, mode: 'cpu', me: { name: PROF.name, ch: me, coins: PROF.coins, av: [PROF.avatar, PROF.frame] }, opp: { name: oname, ch: opp.ch, coins: ocoins, av: oav },
    start: () => startMatch('cpu', { lv, table: T, p0: pickOf(me), p1: opp, n1: oname, av1: oav, stage: stg }) });
}
// ---- versus screen: both players, stakes fly into the pot, then START FIGHTING
const VS = { cfg: null, tm: [] };
function tweenNum(el, from, to, dur, delay) {
  const t0 = performance.now() + (delay || 0);
  const tick = now => { const k = clamp((now - t0) / dur, 0, 1), e = 1 - Math.pow(1 - k, 3); el.textContent = cfmt(Math.round(from + (to - from) * e)); if (k < 1) requestAnimationFrame(tick); };
  el.textContent = cfmt(from); requestAnimationFrame(tick);
}
// coin stream: a chain of coins pours out of the source, curves through the air (each one following the same arc, so they read
// as one flowing ribbon), swells mid-flight and lands one after another on the target, which bounces with a little sparkle.
function flyCoins(fromEl, toEl, n, step, onLand, kind) {
  const a = fromEl.getBoundingClientRect(), b = toEl.getBoundingClientRect();
  const x0 = a.left + a.width / 2, y0 = a.top + a.height / 2, x1 = b.left + b.width / 2, y1 = b.top + b.height / 2;
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, side = dx >= 0 ? -1 : 1;
  const cx = x0 + dx * .45 + (-dy / L) * L * .32 * side, cy = y0 + dy * .45 + (dx / L) * L * .32 * side - L * .12;   // bend of the arc
  const dur = Math.max(520, Math.min(900, L * 1.1)), N = Math.max(8, n), gap = Math.max(26, Math.min(step, 48));
  let landed = 0;
  for (let i = 0; i < N; i++) {
    const c = document.createElement('div'); c.className = (kind || 'coin') + ' flycoin'; document.body.appendChild(c);
    const jx = (Math.random() - .5) * 14, jy = (Math.random() - .5) * 10, spin = (Math.random() < .5 ? -1 : 1) * (200 + Math.random() * 260);
    const t0 = performance.now() + i * gap;
    const tick = now => {
      const k = (now - t0) / dur;
      if (k < 0) { c.style.opacity = 0; requestAnimationFrame(tick); return; }
      if (k >= 1) {
        c.remove(); landed++;
        toEl.classList.remove('cbump'); void toEl.offsetWidth; toEl.classList.add('cbump');
        if (landed % 3 === 1) { const sp = document.createElement('div'); sp.className = 'csprk'; sp.style.left = x1 + 'px'; sp.style.top = y1 + 'px'; document.body.appendChild(sp); setTimeout(() => sp.remove(), 380); }
        if (onLand) onLand(i); return;
      }
      const e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2, u = 1 - e;
      const x = u * u * (x0 + jx) + 2 * u * e * cx + e * e * x1, y = u * u * (y0 + jy) + 2 * u * e * cy + e * e * y1;
      const sc = k < .15 ? .4 + k / .15 * .8 : k < .6 ? 1.2 + Math.sin((k - .15) / .45 * Math.PI) * .15 : 1.2 - (k - .6) / .4 * .55;
      c.style.opacity = k < .06 ? k / .06 : 1;
      c.style.transform = `translate(${x - 15}px,${y - 15}px) rotate(${spin * k}deg) scale(${sc})`;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
}
const avSan = d => AV.valid(d.av) ? [d.av, AV.validF(d.fr) ? d.fr : ''] : null;
function fillVsSide(id, p) {
  const el = $(id), av = p.av || ['c:' + CHARS[p.ch].id, ''], cv = el.querySelector('.vsav');
  cv.dataset.av = av[0]; cv.dataset.fr = av[1]; el.querySelector('.pn').textContent = p.name;
}
function openVS(cfg) {
  for (const t of VS.tm) clearTimeout(t); VS.tm = [];
  if (G && G.mode !== 'demo') startDemo();
  VS.cfg = cfg; const T = cfg.T, pot = TABLES[T][1], st = stakeOf(T), [city, suf] = arenaParts(T);
  $('vsBg').src = arenaImg(T); $('vsArena').innerHTML = `<span>${city}</span><small>${suf}</small>`;
  fillVsSide('vsMe', cfg.me); fillVsSide('vsOpp', cfg.opp);
  const meB = $('vsMe').querySelector('.bal b'), opB = $('vsOpp').querySelector('.bal b');
  meB.textContent = cfmt(st); opB.textContent = cfmt(st); $('vsPot').textContent = '0';   // only the entry fee shows, never the wallet
  $('vsGo').classList.remove('pop'); $('vsGo').style.visibility = 'hidden'; $('vsPotBox').classList.remove('pulse'); $('vsMsg').textContent = '';
  $('vsBack').style.visibility = 'visible'; $('vsBack').textContent = cfg.mode === 'guest' ? 'LEAVE' : 'BACK';
  // opponent roulette: random avatars flick past, slowing down, then lock on the real opponent
  const opp = $('vsOpp'), ocv = opp.querySelector('.vsav'), onm = opp.querySelector('.pn'), obal = opp.querySelector('.bal');
  const pool = AV.AVATARS.map(a => 'a:' + a.id).concat(CHARS.map(C => 'c:' + C.id)), frs = AV.FRAMES.map(f => f.id);
  const flick = () => { ocv.dataset.av = pool[Math.random() * pool.length | 0]; ocv.dataset.fr = Math.random() < .45 ? '' : frs[Math.random() * frs.length | 0]; onm.textContent = CPU_NAMES[Math.random() * CPU_NAMES.length | 0]; };
  opp.classList.remove('lock'); opp.classList.add('spin'); obal.style.visibility = 'hidden'; flick(); $('vsFr').style.display = 'none';
  const wrap = $('vs').querySelector('.vswrap'); wrap.classList.remove('in'); void wrap.offsetWidth; wrap.classList.add('in');
  show('vs'); audioInit(); snd('whoosh');
  let at = 420; for (let i = 0; i < 22; i++) { at += 42 + i * i * .42; VS.tm.push(setTimeout(() => { flick(); snd('ui'); }, at)); }
  const land = at + 280;
  VS.tm.push(setTimeout(() => { fillVsSide('vsOpp', cfg.opp); opp.classList.remove('spin'); void opp.offsetWidth; opp.classList.add('lock'); obal.style.visibility = 'visible'; snd('heavy'); snd('bell'); frUpdButtons(); }, land));
  VS.tm.push(setTimeout(() => {
    let landed = 0; const per = pot / 24;
    for (const side of ['vsMe', 'vsOpp']) flyCoins($(side).querySelector('.bal'), $('vsPotBox'), 14, 38, () => { landed++; $('vsPot').textContent = cfmt(Math.min(pot, Math.round(landed * pot / 28))); if (landed % 3 === 0) snd('coin'); });
    tweenNum(meB, st, 0, 900); tweenNum(opB, st, 0, 900);
  }, land + 650));
  VS.tm.push(setTimeout(() => {
    $('vsPot').textContent = cfmt(pot); $('vsPotBox').classList.add('pulse'); snd('buy');
    if (cfg.mode === 'guest') $('vsMsg').textContent = 'WAITING FOR THE HOST TO START...';
    else { $('vsGo').style.visibility = 'visible'; $('vsGo').classList.add('pop'); }
  }, land + 1900));
}
function togglePause() {
  if (!G || ['demo', 'guest', 'host'].includes(G.mode) || G.phase === 'over') return;
  G.paused = !G.paused; MUSIC.duck = G.paused ? .4 : 1; if (G.paused) show('pause'); else hideAll();
}
const mainOk = () => { if (!owns(PROF.sel)) { PROF.sel = 0; saveProf(); } };
function flowCPU() { mainOk(); openTables('cpu'); }
function flowLocal() {
  openSelect({ mode: 'local', title: 'PLAYER 1 · CHOOSE', cb: (i) => {
    PROF.sel = i; saveProf();
    openSelect({ mode: 'local', p2: true, title: 'PLAYER 2 · CHOOSE', idx: i, cb: (j) => startMatch('local', { p0: { ch: i, wp: equipOf(i) }, p1: { ch: j, wp: equipOf(j) } }), back: flowLocal });
  }, back: () => show('menu') });
}
function flowOnline() { mainOk(); resetOnlineUI(); show('online'); }
function resetOnlineUI() { $('onChoose').style.display = 'block'; $('onWait').style.display = 'none'; netMsg(''); for (const b of document.querySelectorAll('[data-rounds]')) b.classList.toggle('on', +b.dataset.rounds === PROF.rounds);
  const T = PROF.table; $('onTable').innerHTML = `ARENA ${T + 1}: <b>${TABLES[T][0].toUpperCase()}</b> · REWARD <span class="coin" style="width:13px;height:13px;vertical-align:-2px"></span> ${cfmt(TABLES[T][1])} · ENTRY ${cfmt(stakeOf(T))}`; }
document.addEventListener('click', e => {
  const gb = e.target.closest('[data-gfx]');
  if (gb) { audioInit(); snd('ui'); PROF.gfx = gb.dataset.gfx; saveProf(); applyQ(); renderSettings(); return; }
  const tf = e.target.closest('[data-tierf]');
  if (tf) { audioInit(); snd('ui'); if (tf.parentElement.id === 'wTiers') { TIERF.w = tf.dataset.tierf; renderWeapons(); $('wGrid').scrollTop = 0; } else { TIERF.ch = tf.dataset.tierf; renderSelect(); $('chGrid').scrollTop = 0; } return; }
  const tb = e.target.closest('[data-tab]');
  if (tb) { audioInit(); snd('ui'); if (tb.dataset.tab === 'weapons') { if (OVL === 'weapons') return; if (owns(SEL.idx)) openWeapons(SEL.idx); else toast('UNLOCK THIS FIGHTER FIRST'); } else { SEL.tab = tb.dataset.tab; renderSelect(); if (OVL !== 'select') show('select'); } return; }
  const skb = e.target.closest('[data-sk]');
  if (skb) { audioInit(); snd('ui'); SEL.sk = +skb.dataset.sk; renderSelect(); return; }
  const bcard = e.target.closest('[data-boss]');
  if (bcard) {
    audioInit(); snd('ui'); const i = +bcard.dataset.boss, g = $('bGrid').getBoundingClientRect(), r = bcard.getBoundingClientRect();
    if (Math.abs(r.left + r.width / 2 - (g.left + g.width / 2)) > r.width * .25) { centerCard($('bGrid'), i % 7, true); return; }
    if (!bossOpen(i)) { toast('BEAT ' + BOSSES[i - 1].name + ' FIRST'); return; }
    mainOk(); startBoss(i, PROF.sel);
    return;
  }
  const bs = e.target.closest('[data-bseason]');
  if (bs) { audioInit(); snd('ui'); const n = +bs.dataset.bseason; if (!seasonOpen(n)) { toast('BEAT ALL SEASON ' + (n - 1) + ' BOSSES FIRST'); return; } BSEL.season = n; openBosses(); return; }
  const bdot = e.target.closest('[data-bdot]');
  if (bdot) { centerCard($('bGrid'), +bdot.dataset.bdot, true); return; }
  const tdot = e.target.closest('[data-dot]');
  if (tdot) { centerArena(+tdot.dataset.dot, true); return; }
  const tcard = e.target.closest('[data-table]');
  if (tcard) {
    audioInit(); snd('ui'); const T = +tcard.dataset.table;
    const gr = $('tGrid').getBoundingClientRect(), r = tcard.getBoundingClientRect();
    if (Math.abs(r.left + r.width / 2 - (gr.left + gr.width / 2)) > r.width * .25) { centerArena(T, true); return; }
    if (PROF.coins < stakeOf(T)) { toast('YOU NEED ' + cfmt(stakeOf(T)) + ' COINS FOR THIS TABLE'); return; }
    if (TSEL.mode === 'cpu') startCpuTable(T); else { PROF.table = T; saveProf(); resetOnlineUI(); show('online'); }
    return;
  }
  const rr = e.target.closest('[data-rmr]');
  if (rr) { audioInit(); snd('ui'); if (isHost()) { ROOM.rounds = +rr.dataset.rmr; PROF.rounds = ROOM.rounds; saveProf(); roomSync(); } return; }
  const iv = e.target.closest('[data-inv]');
  if (iv) { audioInit(); snd('ui'); sendInvite(iv.dataset.inv); iv.disabled = true; iv.textContent = 'SENT'; return; }
  const rb = e.target.closest('[data-rounds]');
  if (rb) { audioInit(); snd('ui'); PROF.rounds = +rb.dataset.rounds; saveProf(); resetOnlineUI(); return; }
  const card = e.target.closest('[data-ch]');
  if (card) { audioInit(); snd('ui'); SEL.idx = +card.dataset.ch; SEL.sk = skinOf(SEL.idx); renderSelect(); return; }
  const wcard = e.target.closest('[data-w]');
  if (wcard) { audioInit(); snd('ui'); WSEL.idx = +wcard.dataset.w; renderWeapons(); return; }
  const b = e.target.closest('[data-act]'); if (!b) return;
  audioInit(); snd('ui');
  const a = b.dataset.act;
  if (a === 'cpu') flowCPU();
  else if (a.startsWith('lv')) { const lv = +a[2], me = PROF.sel; startMatch('cpu', { lv, p0: pickOf(me), p1: cpuPick(lv, me) }); }
  else if (a === 'local') flowLocal();
  else if (a === 'online') flowOnline();
  else if (a === 'armory' || a === 'store') openSelect({ mode: 'shop', title: 'STORE', cb: (i) => { PROF.sel = i; saveProf(); toast(CHARS[i].name.toUpperCase() + ' EQUIPPED'); snd('buy'); renderSelect(); }, back: () => show('menu') });
  else if (a === 'help') show('help');
  else if (a === 'cardsok') { $('cardsPop').style.display = 'none'; }
  else if (a === 'starup') { const i = SEL.idx, C = CHARS[i]; if (lvReady(i)) { const lv = lvOf(i); PROF.cards[C.id] -= cardNeed(C, lv); PROF.lv[C.id] = lv + 1; saveProf(); snd('buy'); snd('bell'); toast(C.name.toUpperCase() + ' IS NOW ★' + (lv + 1)); renderSelect(); } }
  else if (a === 'bosses') openBosses();
  else if (a === 'bossback') show('menu');
  else if (a === 'bL' || a === 'bR') { const g = $('bGrid'), w = g.children[0] ? g.children[0].offsetWidth : 300; g.scrollBy({ left: (a === 'bL' ? -1 : 1) * w, behavior: 'smooth' }); }
  else if (a === 'spin') openSpin();
  else if (a === 'dospin') doSpin();
  else if (a === 'spinback') { if (!SPIN.busy) show('menu'); }
  else if (a === 'settings') { SETBACK = $('pause').classList.contains('show') ? 'pause' : 'menu'; renderSettings(); show('settings'); }
  else if (a === 'setback') show(SETBACK);
  else if (a === 'pickTable') openTables('online');
  else if (a === 'arL' || a === 'arR') { const g = $('tGrid'), w = g.children[0] ? g.children[0].offsetWidth : 300; g.scrollBy({ left: (a === 'arL' ? -1 : 1) * w, behavior: 'smooth' }); }
  else if (a === 'vsgo') { if (VS.cfg && VS.cfg.start) { VSPAID = null; for (const t of VS.tm) clearTimeout(t); VS.cfg.start(); } }
  else if (a === 'vsback') {
    for (const t of VS.tm) clearTimeout(t);
    if (VSPAID != null) { PROF.coins += stakeOf(VSPAID); VSPAID = null; saveProf(); }
    if (VS.cfg && (VS.cfg.mode === 'host' || VS.cfg.mode === 'guest') && ROOM.code) { roomCancel('Match cancelled by the host.'); }
    else if (VS.cfg && (VS.cfg.mode === 'host' || VS.cfg.mode === 'guest')) { netCleanup(); resetOnlineUI(); show('online'); netMsg('You left the room. Your stake was returned.'); }
    else openTables('cpu');
  }
  else if (a === 'tback') { if (TSEL.mode === 'cpu') show('menu'); else { resetOnlineUI(); show('online'); } }
  else if (a === 'back') show('menu');
  else if (a === 'selback') { if (SEL.back) SEL.back(); else show('menu'); }
  else if (a === 'selgo') {
    const i = SEL.idx, C = CHARS[i], tab = SEL.mode === 'shop' ? SEL.tab : 'fighters';
    if (!owns(i)) { buyChar(i); renderSelect(); }
    else if (tab === 'power') { const up = upOf(i), cst = upCost(i, up); if (up < 3 && PROF.coins >= cst) { PROF.coins -= cst; PROF.up[C.id] = up + 1; saveProf(); snd('buy'); toast(C.power.toUpperCase() + ' ★' + (up + 1)); } renderSelect(); }
    else if (tab === 'style') {
      const k = SEL.sk;
      if (!ownsSkin(i, k)) { if (PROF.coins < SKIN_PRICE) return; PROF.coins -= SKIN_PRICE; (PROF.skins[C.id] = PROF.skins[C.id] || []).push(k); snd('buy'); toast(SKINS[k][0] + ' OUTFIT BOUGHT'); }
      PROF.skin[C.id] = k; saveProf(); renderSelect();
    } else SEL.cb(i);
  }
  else if (a === 'pickweapon') { if (owns(SEL.idx)) openWeapons(SEL.idx); }
  else if (a === 'wback') { renderSelect(); show('select'); }
  else if (a === 'wgo') {
    const i = WSEL.idx, C = CHARS[WSEL.ch];
    if (!ownsW(i)) { const w = WEAPONS[i]; if (w.season && !seasonOpen(w.season)) return; if (w.dia ? PROF.dia >= w.dia : PROF.coins >= w.price) { if (w.dia) PROF.dia -= w.dia; else PROF.coins -= w.price; PROF.weps.push(i); PROF.equip[C.id] = i; saveProf(); snd('buy'); toast(w.name.toUpperCase() + ' BOUGHT & EQUIPPED'); } }
    else { PROF.equip[C.id] = i; saveProf(); toast('EQUIPPED ON ' + C.name.toUpperCase()); }
    renderWeapons();
  }
  else if (a === 'host') hostRoom();
  else if (a === 'rmgo') { if (ROOM.tour && !ROOM.tour.done) roomNext(); else roomStart(); }
  else if (a === 'rmleave') roomLeave();
  else if (a === 'toroom') openRoom();
  else if (a === 'cupok') { $('cupPop').style.display = 'none'; if (ROOM.code) openRoom(); }
  else if (a === 'rmarL' || a === 'rmarR') { if (isHost() && !ROOM.fight) { ROOM.table = (ROOM.table + (a === 'rmarL' ? TABLES.length - 1 : 1)) % TABLES.length; PROF.table = ROOM.table; saveProf(); roomSync(); } }
  else if (a === 'rminvite') openInvites();
  else if (a === 'oninvite') { if (ROOM.code) openInvites(); else hostRoom(openInvites); }
  else if (a === 'invclose') $('invPop').style.display = 'none';
  else if (a === 'join') joinRoom($('joinCode').value);
  else if (a === 'netback') { netCleanup(); show('menu'); }
  else if (a === 'resume') { G.paused = false; MUSIC.duck = 1; hideAll(); }
  else if (a === 'quit') { netCleanup(); toMenu(); }
  else if (a === 'resback' && G.opts && G.opts.boss != null) { netCleanup(); startDemo(); openBosses(); }
  else if (a === 'resback') { const m = G.mode; netCleanup(); startDemo(); if (m === 'host' || m === 'guest') { resetOnlineUI(); show('online'); } else openTables('cpu'); }
  else if (a === 'change') { const m = G.mode; netCleanup(); startDemo(); if (m === 'local') flowLocal(); else if (m === 'host' || m === 'guest') flowOnline(); else flowCPU(); }
  else if (a === 'rematch') {
    const T = G.table;
    if (G.opts && G.opts.boss != null && G.mode === 'cpu') { startBoss(G.opts.boss, G.f[0].ch); return; }
    if (T != null && PROF.coins < stakeOf(T)) { toast('NOT ENOUGH COINS FOR THIS TABLE'); return; }
    if (G.mode === 'cpu') startCpuTable(T != null ? T : 0);
    else if (G.mode === 'local') startMatch('local', LAST.opts);
    else if (G.mode === 'host') { if (T != null) payStake(T); const src = SRC, pads = TOUCH.pads; newGame('host', LAST.opts); SRC = src; TOUCH.pads = pads; hideAll(); }
  }
});
// ---------------------------------------------------------------- v5.7 boss fights: 7 giant bosses, free to fight, pay out diamonds
// [boss name, title, fighter it is built on, health, power x, size, diamonds for the first win (half on later wins), weapon, stage, colour]
// [boss name, title, fighter it is built on, health, power x, size, diamonds for the first win (half on later wins), weapon, stage, colour]
// Season 1 needs a strong Master / Legend fighter; seasons 2 and 3 need Legends or Exclusives with power upgrades.
const BOSSES = [
  ['GHATAK', 'The Butcher', 'headsman', 280, 1.3, 1.1, 150, 13, 23, '#b8322a'], ['KALLAN', 'Living Mountain', 'granite', 320, 1.35, 1.16, 250, 14, 14, '#8a7a5a'],
  ['RAKTHA', 'The Blood Lord', 'vlad', 350, 1.4, 1.12, 400, 2, 13, '#8e1f2a'], ['AGNI', 'Dragon King', 'drakon', 390, 1.46, 1.16, 600, 51, 3, '#e8742a'],
  ['SAMUDRA', 'Terror of the Deep', 'leviathan', 430, 1.52, 1.18, 850, 52, 33, '#1f8a9a'], ['PRALAYA', 'The Burning End', 'ifrit', 470, 1.58, 1.18, 1100, 54, 18, '#ff5a1a'],
  ['OMEGA PRIME', 'Season 1 Final Boss', 'omega', 520, 1.66, 1.22, 1600, 53, 30, '#ffd84a'],
  ['VIPER QUEEN', 'Stone Gaze', 'gorgona', 560, 1.7, 1.14, 1800, 53, 10, '#c03aff'], ['NULL', 'The Void Walker', 'nihil', 600, 1.74, 1.16, 2200, 58, 20, '#7a3ad8'],
  ['MECHA RAJA', 'Steel Emperor', 'titan', 650, 1.78, 1.2, 2600, 56, 2, '#3ae8ff'], ['SHADOW RONIN', 'Thousand Cuts', 'yami', 690, 1.83, 1.14, 3000, 50, 16, '#ff3a8a'],
  ['PHANTOM', 'The Unseen', 'wraith', 730, 1.88, 1.16, 3500, 55, 21, '#6a8aff'], ['BONE KING', 'Lord of the Dead', 'mortis', 780, 1.93, 1.18, 4000, 58, 22, '#b06aff'],
  ['EMPEROR X', 'Season 2 Final Boss', 'zenith', 840, 2.0, 1.24, 5000, 56, 10, '#3ae8ff'],
  ['STORM TITAN', 'Sky Breaker', 'thunra', 880, 2.04, 1.2, 5500, 55, 29, '#ffe94a'], ['FROST GIANT', 'The Long Winter', 'ymir', 930, 2.08, 1.26, 6000, 57, 8, '#8fe6ff'],
  ['HELL GATE', 'Lord of Fire', 'malphas', 980, 2.12, 1.2, 7000, 58, 18, '#ff4a1a'], ['GOLDEN BULL', 'Unstoppable', 'taurus', 1030, 2.17, 1.26, 8000, 51, 11, '#d8a93a'],
  ['FALLEN ANGEL', 'Broken Halo', 'seraph', 1090, 2.22, 1.2, 9000, 57, 31, '#fff2b0'], ['DRAGON EMPEROR', 'Heaven\'s Wrath', 'ryujin', 1150, 2.3, 1.28, 11000, 54, 3, '#ff8a2a'],
  ['THE ETERNAL', 'Final Boss of All', 'omega', 1250, 2.4, 1.3, 15000, 58, 30, '#ffd84a']
].map((b, i) => ({ i, name: b[0], title: b[1], ch: Math.max(0, CHARS.findIndex(C => C.id === b[2])), hp: b[3], pow: b[4], sz: b[5], dia: b[6], wp: b[7], stage: b[8], col: b[9], season: 1 + (i / 7 | 0) }));
const SEASONS = [['SEASON 1', 'KERALA UNDERWORLD', '#d8323a'], ['SEASON 2', 'NEON EMPIRE', '#9a4aff'], ['SEASON 3', 'CELESTIAL WAR', '#e8b52a']];
const BSEL = { season: 1 };
const bossOpen = i => i === 0 || (PROF.bossW[i - 1] || 0) > 0;
window.__BOSSES = BOSSES;
function applyBoss(f, bi) {
  const B = BOSSES[bi], C = CHARS[f.ch];
  f.boss = Object.assign(Object.create(C), { hp: B.hp, pow: C.pow * B.pow, spd: C.spd * (B.season === 1 ? 1.05 : 1.1) }); f.sz = B.sz; f.hp = f.maxHp; f.hpShow = f.hp;
}
function startBoss(bi, me) {
  const B = BOSSES[bi]; PROF.lastBoss = bi; BSEL.season = B.season; saveProf();
  startMatch('cpu', { lv: 3, p0: pickOf(me), p1: { ch: B.ch, wp: B.wp, up: 3, sk: 0 }, n1: B.name, av1: ['c:' + CHARS[B.ch].id, ''], stage: B.stage, boss: bi });
}
function centerCard(g, i, smooth) { const c = g.children[i]; if (c) g.scrollTo({ left: c.offsetLeft - (g.clientWidth - c.offsetWidth) / 2, behavior: smooth ? 'smooth' : 'auto' }); }
function cardScale(g, dots) {
  const gr = g.getBoundingClientRect(), cx = gr.left + gr.width / 2; let best = 0, bd = 1e9;
  [...g.children].forEach((c, i) => { const r = c.getBoundingClientRect(), dd = Math.abs(r.left + r.width / 2 - cx) / Math.max(1, r.width);
    c.style.transform = `scale(${1 - Math.min(.16, dd * .16)})`; c.style.opacity = 1 - Math.min(.55, dd * .5); if (dd < bd) { bd = dd; best = i; } });
  [...dots.children].forEach((d, i) => d.classList.toggle('on', i === best));
}
function openBosses() {
  const st = i => { const L = window.STAGES || []; return L.length ? 'img/bg/' + L[i % L.length].f : ''; }, dia = '<span class="dia"></span>';
  if (!seasonOpen(BSEL.season)) BSEL.season = 1;
  const SB = BOSSES.filter(B => B.season === BSEL.season), won = SB.filter(B => PROF.bossW[B.i]).length, SN = SEASONS[BSEL.season - 1];
  $('bTitle').innerHTML = `${SN[0]} <span>${SN[1]}</span> <small>${won}/7</small>`;
  $('bosses').style.setProperty('--sc', SN[2]); $('bosses').dataset.season = BSEL.season;
  $('bSeasons').innerHTML = SEASONS.map((x, k) => `<button data-bseason="${k + 1}" class="${BSEL.season === k + 1 ? 'on' : ''} ${seasonOpen(k + 1) ? '' : 'lock'}" style="--tc:${x[2]}">${seasonOpen(k + 1) ? '' : '&#128274; '}${x[0]}</button>`).join('');
  $('bGrid').innerHTML = SB.map(B => {
    const open = bossOpen(B.i), beat = (PROF.bossW[B.i] || 0) > 0, C = CHARS[B.ch];
    return `<div class="acard bcard ${open ? '' : 'locked'} ${beat ? 'beat' : ''} ${B.i % 7 === 6 ? 'boss' : ''}" data-boss="${B.i}" style="--ac:${B.col}">
      <img class="abg" src="${st(B.stage)}" alt=""><div class="ashade"></div>
      <div class="anum">BOSS ${B.i % 7 + 1}</div><div class="acpu">${beat ? '&#10004; BEATEN x' + PROF.bossW[B.i] : open ? 'READY' : '&#128274; LOCKED'}</div>
      <div class="aname"><span>${B.name}</span><small>${B.title.toUpperCase()}</small></div>
      <div class="amid">
        <div class="ablk bport"><img src="${headSrc(B.ch)}" alt=""></div>
        <div class="ablk big"><div class="arh">${beat ? 'REWARD AGAIN' : 'FIRST WIN'}</div><div class="arv">${dia}<b>${cfmt(beat ? Math.round(B.dia / 2) : B.dia)}</b></div></div>
        <div class="ablk bstats"><div class="arh">BOSS STATS</div>
          <div class="bsts"><div class="bst"><i style="color:#ff5a5a">&#10084;</i><b>${B.hp}</b><span>HEALTH</span></div>
          <div class="bst"><i style="color:#ffd84a">&#9889;</i><b>+${Math.round((B.pow - 1) * 100)}%</b><span>POWER</span></div></div></div>
      </div>
      <div class="aplay">${open ? '&#9876; FIGHT' : '&#128274; BEAT ' + BOSSES[B.i - 1].name}</div></div>`;
  }).join('');
  $('bDots').innerHTML = SB.map((B, k) => `<i data-bdot="${k}"></i>`).join('');
  updCoins(); show('bosses');
  const first = SB.findIndex(B => bossOpen(B.i) && !PROF.bossW[B.i]), lastK = SB.findIndex(B => B.i === PROF.lastBoss);
  requestAnimationFrame(() => { centerCard($('bGrid'), first >= 0 ? first : Math.max(0, lastK), false); cardScale($('bGrid'), $('bDots')); });
}
$('bGrid').addEventListener('scroll', () => requestAnimationFrame(() => cardScale($('bGrid'), $('bDots'))), { passive: true });

// ---------------------------------------------------------------- lucky spin: 5 free spins every 2 hours, then 250 coins a spin
const SPIN_FREE_MS = 2 * 3600 * 1000, SPIN_COST = 250, SPIN_FREE_N = 5;
// [label, kind, amount, weight, colour]
const WHEEL = [['50', 'c', 50, 20, '#2d5ad8'], ['2', 'd', 2, 10, '#17a59a'], ['100', 'c', 100, 20, '#d8323a'], ['FIGHTER', 'f', 0, 2, '#7a3ad8'], ['200', 'c', 200, 15, '#e8742a'],
  ['5', 'd', 5, 6, '#1f8a9a'], ['300', 'c', 300, 12, '#2a9a4a'], ['12', 'd', 12, 3, '#3ae8ff'], ['500', 'c', 500, 8, '#c89a1e'], ['1000', 'c', 1000, 4, '#b8222a']];
const SPIN = { busy: false, ang: 0 };
// PROF.spinAt = when the free spins refill, PROF.spinLeft = free spins left until then
const spinLeftNow = () => Date.now() >= PROF.spinAt ? SPIN_FREE_N : Math.max(0, PROF.spinLeft | 0);
const spinFree = () => spinLeftNow() > 0;
function updSpinBtn() {
  const b = $('spinBtn'); if (!b || !PROF) return; b.classList.toggle('free', spinFree());
  const go = $('spinGo'); if (!go || SPIN.busy || !$('spin').classList.contains('show')) return;
  const left = spinLeftNow(), tm = Math.ceil((PROF.spinAt - Date.now()) / 60000), hh = Math.floor(tm / 60), mm = tm % 60, wait = Date.now() < PROF.spinAt ? ` · ${SPIN_FREE_N} new free spins in ${hh ? hh + 'h ' : ''}${mm}m` : '';
  if (left > 0) { go.innerHTML = 'SPIN &middot; FREE'; go.disabled = false; $('spinMsg').textContent = `Free spins left: ${left} of ${SPIN_FREE_N}` + wait; }
  else { go.innerHTML = `SPIN &middot; <span class="coin" style="vertical-align:-3px"></span> ${SPIN_COST}`; go.disabled = PROF.coins < SPIN_COST;
    $('spinMsg').textContent = 'No free spins left' + wait; }
}
setInterval(updSpinBtn, 20000);
function drawWheel() {
  const c = $('wheel'), x = c.getContext('2d'), R = c.width / 2, n = WHEEL.length, seg = Math.PI * 2 / n;
  x.clearRect(0, 0, c.width, c.height); x.save(); x.translate(R, R);
  for (let i = 0; i < n; i++) {
    const [lab, kind, , , col] = WHEEL[i], a0 = -Math.PI / 2 - seg / 2 + i * seg;
    x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, R - 10, a0, a0 + seg); x.closePath();
    const g = x.createRadialGradient(0, 0, R * .15, 0, 0, R); g.addColorStop(0, '#fff3'); g.addColorStop(.25, col); g.addColorStop(1, col); x.fillStyle = g; x.fill();
    x.strokeStyle = '#111'; x.lineWidth = 4; x.stroke();
    x.save(); x.rotate(a0 + seg / 2); x.translate(R * .64, 0); x.rotate(Math.PI / 2);
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
    x.font = `900 ${kind === 'f' ? 24 : 34}px "Arial Black", Arial, sans-serif`; x.lineWidth = 7; x.strokeStyle = '#111'; x.strokeText(lab, 0, -16); x.fillStyle = '#fff'; x.fillText(lab, 0, -16);
    const icon = kind === 'c' ? COINIMG : kind === 'd' ? DIAIMG : null;
    if (icon && icon.complete) x.drawImage(icon, -20, 6, 40, 40);
    else if (kind === 'f') { x.font = '900 32px Arial'; x.fillText('★', 0, 26); }
    x.restore();
  }
  x.beginPath(); x.arc(0, 0, R - 6, 0, 7); x.lineWidth = 12; x.strokeStyle = '#ffd84a'; x.stroke(); x.lineWidth = 3; x.strokeStyle = '#111'; x.stroke();
  for (let i = 0; i < n; i++) { const a = -Math.PI / 2 - seg / 2 + i * seg; x.beginPath(); x.arc(Math.cos(a) * (R - 6), Math.sin(a) * (R - 6), 7, 0, 7); x.fillStyle = '#fff6c0'; x.fill(); x.strokeStyle = '#111'; x.lineWidth = 2; x.stroke(); }
  x.restore();
}
function openSpin() { if (!DIAIMG.complete) DIAIMG.onload = drawWheel; drawWheel(); $('spinRes').textContent = ''; $('spinRes').className = 'spinres'; updCoins(); show('spin'); updSpinBtn(); }
function doSpin() {
  if (SPIN.busy) return;
  if (Date.now() >= PROF.spinAt) { PROF.spinAt = Date.now() + SPIN_FREE_MS; PROF.spinLeft = SPIN_FREE_N; }   // refill starts its 2-hour clock now
  if (PROF.spinLeft > 0) PROF.spinLeft--;
  else { if (PROF.coins < SPIN_COST) { toast('NOT ENOUGH COINS'); return; } PROF.coins -= SPIN_COST; }
  saveProf(); updCoins();
  const tot = WHEEL.reduce((a, w) => a + w[3], 0); let r = Math.random() * tot, k = 0;
  while (r >= WHEEL[k][3]) { r -= WHEEL[k][3]; k++; }
  const seg = 360 / WHEEL.length, jitter = (Math.random() - .5) * seg * .7;
  const target = SPIN.ang - (SPIN.ang % 360) + 360 * 6 + (360 - k * seg) + jitter;   // land segment k under the pointer at the top
  SPIN.busy = true; $('spinGo').disabled = true; $('spinRes').textContent = ''; $('spinRes').className = 'spinres';
  const w = $('wheel'), a0 = SPIN.ang, dur = 4600, t0 = performance.now(); let lastSeg = -1;
  const tick = now => {
    const q = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - q, 4), a = a0 + (target - a0) * e;
    w.style.transform = `rotate(${a}deg)`;
    const sNow = Math.floor((a + seg / 2) / seg); if (sNow !== lastSeg) { lastSeg = sNow; snd('ui'); const p = $('spinPtr'); p.classList.remove('tick'); void p.offsetWidth; p.classList.add('tick'); }
    if (q < 1) { requestAnimationFrame(tick); return; }
    SPIN.ang = target % 360; w.style.transform = `rotate(${SPIN.ang}deg)`; SPIN.busy = false; spinPrize(k);
  };
  requestAnimationFrame(tick);
}
function spinPrize(k) {
  const [, kind, amt] = WHEEL[k], res = $('spinRes');
  if (kind === 'f') {
    const pool = ORDER.filter(i => !owns(i) && !CHARS[i].dia && ['ROOKIE', 'SKILLED'].includes(tierOf(CHARS[i])[1]));
    if (pool.length) { const i = pool[Math.random() * pool.length | 0], C = CHARS[i]; PROF.chars.push(C.id); if (C.sig >= 0 && !PROF.weps.includes(C.sig)) PROF.weps.push(C.sig); PROF.equip[C.id] = C.sig;
      res.innerHTML = `RARE WIN! <b>${C.name.toUpperCase()}</b> UNLOCKED`; saveProf(); snd('bell'); snd('buy'); }
    else { PROF.coins += 1000; res.innerHTML = 'You own every common fighter: <b>+1,000 COINS</b>'; saveProf(); snd('buy'); }
  } else if (kind === 'c') {
    const cv = $('spinCoins'); PROF.coins += amt; saveProf(); res.innerHTML = `<span class="coin"></span> +${fmt(amt)} COINS`;
    flyCoins(res, cv, Math.min(20, 6 + amt / 60 | 0), 36, i => { if (i % 3 === 0) snd('coin'); });
  } else {
    PROF.dia += amt; saveProf(); res.innerHTML = `<span class="dia"></span> +${amt} DIAMONDS`; flyCoins(res, $('spinDias'), 8 + amt, 40, i => { if (i % 3 === 0) snd('coin'); }, 'dia');
  }
  res.classList.add('pop'); setTimeout(updCoins, 900); updSpinBtn();
}
var SPIN_OK = true;
let SETBACK = 'menu';
const GFXMSG = { auto: 'AUTO: smooth 60 fps and keeps your phone cool. Switches to Battery Saver by itself when the battery is low.',
  high: 'HIGH: sharpest picture and all effects. Uses more battery and can warm up the phone.', saver: 'BATTERY SAVER: 30 fps, simpler lighting and effects. Coolest and longest battery.' };
function renderSettings() {
  for (const b of document.querySelectorAll('[data-gfx]')) b.classList.toggle('on', b.dataset.gfx === (PROF.gfx || 'auto'));
  $('gfxMsg').textContent = GFXMSG[PROF.gfx || 'auto'] + (QKEY !== (PROF.gfx || 'auto') ? ' (Battery low: saver is on now.)' : ''); $('volMusic').value = PROF.music; $('volSfx').value = PROF.sfx; $('volMusicV').textContent = PROF.music + '%'; $('volSfxV').textContent = PROF.sfx + '%'; }
$('volMusic').addEventListener('input', e => { PROF.music = +e.target.value; renderSettings(); saveProf(); tryPlay(); });
$('volSfx').addEventListener('input', e => { PROF.sfx = +e.target.value; renderSettings(); saveProf(); if (MASTER) MASTER.gain.value = sfxGain(); });
$('volSfx').addEventListener('change', () => { audioInit(); snd('hit'); });
for (const el of [$('volMusic'), $('volSfx')]) el.addEventListener('keydown', e => e.stopPropagation());
$('nameIn').addEventListener('input', e => { const v = cleanName(e.target.value); if (SEL.p2) PROF.name2 = v; else PROF.name = v; saveProf(); });
$('nameIn').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') e.target.blur(); });
// ---------------------------------------------------------------- v4.0 profile: avatars, frames, name
const RENAME_COST = 1000;
const PF = { tab: 'avatars', key: '', fr: '' };
const ownsAv = k => k[0] === 'c' ? PROF.chars.includes(k.slice(2)) : PROF.avs.includes(k.slice(2));
const ownsFr = id => !id || PROF.frs.includes(id);
// the Friends button sits right under the avatar (profile) button; both share the same width and height
function placeFrBtn() {
  const b = $('profBtn'), f = $('frBtn'); if (!b || !f || !b.offsetWidth) return;
  b.style.width = f.style.width = b.style.height = f.style.height = '';
  const w = Math.max(b.offsetWidth, f.offsetWidth), hh = Math.max(b.offsetHeight, f.offsetHeight);
  b.style.width = f.style.width = w + 'px'; b.style.height = f.style.height = hh + 'px';
  f.style.left = b.offsetLeft + 'px'; f.style.top = (b.offsetTop + hh + 10) + 'px';
}
window.addEventListener('resize', () => setTimeout(placeFrBtn, 60));
function updProfBtn() { const b = $('profBtn'); if (!b) return; setTimeout(placeFrBtn, 0); const cv = b.querySelector('canvas'); cv.dataset.av = PROF.avatar; cv.dataset.fr = PROF.frame; $('profNm').textContent = PROF.name; }
const PFCATS = { avatars: [['free', 'AVATAR'], ['common', 'COMMON'], ['pro', 'PRO'], ['legend', 'LEGENDARY']], frames: [['common', 'COMMON'], ['pro', 'PRO'], ['legend', 'LEGENDARY']] };
function pfCatOf(tab, k) {
  if (tab === 'avatars') { if (!k || k[0] === 'c') return 'free'; const A = AV.byId(AV.AVATARS, k.slice(2)); return !A ? 'free' : A.stat ? 'common' : A.legend ? 'legend' : 'pro'; }
  const F = k && AV.byId(AV.FRAMES, k); return !F || F.stat ? 'common' : F.legend ? 'legend' : 'pro';
}
function pfAll(tab) {
  if (tab === 'frames') return [{ k: '', name: 'Classic', price: 0 }].concat(AV.FRAMES.map(f => ({ k: f.id, name: f.name, price: f.price, legend: f.legend })));
  const ch = ORDER.map(i => ({ k: 'c:' + CHARS[i].id, name: CHARS[i].name, price: 0, ch: i }));
  return ch.filter(x => ownsAv(x.k)).concat(ch.filter(x => !ownsAv(x.k)), AV.AVATARS.map(a => ({ k: 'a:' + a.id, name: a.name, price: a.price, legend: a.legend })));
}
function pfItems() {   // equipped first, then everything you own, then the rest by price
  const av = PF.tab === 'avatars', eq = av ? PROF.avatar : PROF.frame, own = it => av ? ownsAv(it.k) : ownsFr(it.k);
  return pfAll(PF.tab).filter(it => pfCatOf(PF.tab, it.k) === PF.cat).map((it, i) => [it, i]).sort((A, B) => ((B[0].k === eq) - (A[0].k === eq)) || (own(B[0]) - own(A[0])) || ((A[0].price || 0) - (B[0].price || 0)) || (A[1] - B[1])).map(x => x[0]);
}
function pfSetCat(cat) {
  PF.cat = cat; const av = PF.tab === 'avatars', eq = av ? PROF.avatar : PROF.frame, items = pfItems();
  const pick = pfCatOf(PF.tab, eq) === cat ? eq : (items[0] || {}).k;
  if (av) PF.key = pick || PROF.avatar; else PF.fr = pick == null ? PROF.frame : pick;
}
function openProfile() { PF.tab = 'avatars'; PF.key = PROF.avatar; PF.fr = PROF.frame; PF.cat = pfCatOf('avatars', PROF.avatar); $('pfNameIn').value = PROF.name; renderProfile(); show('profile'); }
function renderProfile() {
  const av = PF.tab === 'avatars', cur = av ? PF.key : PF.fr, all = pfItems(), items = all.filter(x => !x.sec);
  for (const b of document.querySelectorAll('#pfTabs [data-pt]')) b.classList.toggle('on', b.dataset.pt === PF.tab);
  { const allT = pfAll(PF.tab); $('pfCats').innerHTML = PFCATS[PF.tab].map(([c, n]) => { const L = allT.filter(it => pfCatOf(PF.tab, it.k) === c), own = L.filter(it => av ? ownsAv(it.k) : ownsFr(it.k)).length;
    return `<button class="c-${c} ${PF.cat === c ? 'on' : ''}" data-pc="${c}">${n}<small>${own} / ${L.length}</small></button>`; }).join(''); }
  $('pfGrid').innerHTML = all.map(it => {
    if (it.sec) return `<div class="pfsec">${it.sec}<small>${it.sub}</small></div>`;
    const own = av ? ownsAv(it.k) : ownsFr(it.k), eq = av ? PROF.avatar === it.k : PROF.frame === it.k;
    const tag = eq ? '<div class="tag ok">IN USE</div>' : own ? '' : it.ch != null ? '<div class="tag">LOCKED</div>' : `<div class="tag"><span class="coin"></span>${fmt(it.price)}</div>`;
    return `<div class="card pfcard ${it.k === cur ? 'sel' : ''} ${own ? '' : 'locked'} ${it.legend ? 'legend' : ''}" data-pk="${it.k}">${tag}<canvas width="128" height="128" data-av="${av ? it.k : PF.key}" data-fr="${av ? '' : it.k}"></canvas><div class="nm">${it.name.toUpperCase()}</div></div>`;
  }).join('');
  const big = $('pfBig'); big.dataset.av = PF.key; big.dataset.fr = PF.fr;
  $('pfName').textContent = PROF.name;
  const cost = PROF.renames ? RENAME_COST : 0;
  $('pfRename').innerHTML = cost ? `SAVE <span class="coin" style="width:12px;height:12px;vertical-align:-2px"></span> ${fmt(cost)}` : 'SAVE (FREE)';
  $('pfNameMsg').textContent = cost ? 'Changing your name costs ' + fmt(RENAME_COST) + ' coins.' : 'Your first name change is free. After that it costs ' + fmt(RENAME_COST) + ' coins.';
  const nA = PROF.avs.length, nF = PROF.frs.length;
  $('pfInfo').innerHTML = `<b>WINS:</b> ${PROF.wins || 0} &nbsp; <b>MATCHES:</b> ${PROF.played || 0}<br><b>AVATARS:</b> ${PROF.chars.length + nA} &nbsp; <b>FRAMES:</b> ${nF + 1}<br>Unlock a fighter in the store and their face becomes a free avatar. Animated avatars and frames are bought with coins.`;
  const it = items.find(x => x.k === cur) || items[0], own = av ? ownsAv(it.k) : ownsFr(it.k), eq = av ? PROF.avatar === it.k : PROF.frame === it.k, go = $('pfGo');
  let msg = (it.legend ? '<span class="legendt">LEGENDARY · </span>' : '') + it.name.toUpperCase();
  if (eq) { go.textContent = 'IN USE'; go.disabled = true; go.className = 'btn small'; }
  else if (own) { go.textContent = 'EQUIP'; go.disabled = false; go.className = 'btn small red'; }
  else if (it.ch != null) { go.textContent = 'LOCKED'; go.disabled = true; go.className = 'btn small'; msg = 'Unlock ' + it.name.toUpperCase() + ' in the store to use this avatar.'; }
  else { go.innerHTML = 'BUY <span class="coin" style="vertical-align:-3px"></span> ' + fmt(it.price); go.disabled = PROF.coins < it.price; go.className = 'btn small gold'; if (PROF.coins < it.price) msg += ' · need ' + fmt(it.price - PROF.coins) + ' more coins'; }
  $('pfMsg').innerHTML = msg;
}
function pfGo() {
  const av = PF.tab === 'avatars', k = av ? PF.key : PF.fr;
  if (av ? ownsAv(k) : ownsFr(k)) { if (av) PROF.avatar = k; else PROF.frame = k; saveProf(); toast(av ? 'AVATAR EQUIPPED' : 'FRAME EQUIPPED'); renderProfile(); return; }
  if (av && k[0] === 'c') return;
  const item = av ? AV.byId(AV.AVATARS, k.slice(2)) : AV.byId(AV.FRAMES, k); if (!item || PROF.coins < item.price) return;
  PROF.coins -= item.price; if (av) { PROF.avs.push(k.slice(2)); PROF.avatar = k; } else { PROF.frs.push(k); PROF.frame = k; }
  saveProf(); snd('buy'); toast(item.name.toUpperCase() + ' BOUGHT & EQUIPPED'); renderProfile();
}
function pfRename() {
  const v = cleanName($('pfNameIn').value), cost = PROF.renames ? RENAME_COST : 0;
  if (v === PROF.name) { $('pfNameMsg').textContent = 'That is already your name.'; return; }
  if (PROF.coins < cost) { $('pfNameMsg').textContent = 'You need ' + fmt(cost - PROF.coins) + ' more coins to change your name.'; return; }
  PROF.coins -= cost; PROF.name = v; PROF.renames++; saveProf(); snd(cost ? 'buy' : 'coin'); toast('NAME CHANGED TO ' + v); $('pfNameIn').value = v; renderProfile();
}
$('pfNameIn').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') pfRename(); });
document.addEventListener('click', e => {
  const t = e.target.closest('[data-pt]'); if (t) { audioInit(); snd('ui'); PF.tab = t.dataset.pt; PF.key = PROF.avatar; PF.fr = PROF.frame; PF.cat = pfCatOf(PF.tab, PF.tab === 'avatars' ? PROF.avatar : PROF.frame); renderProfile(); return; }
  const pc = e.target.closest('[data-pc]'); if (pc) { audioInit(); snd('ui'); pfSetCat(pc.dataset.pc); renderProfile(); $('pfGrid').scrollTop = 0; return; }
  const c = e.target.closest('[data-pk]'); if (c) { audioInit(); snd('ui'); if (PF.tab === 'avatars') PF.key = c.dataset.pk; else PF.fr = c.dataset.pk; renderProfile(); return; }
  const b = e.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act;
  if (a === 'profile') openProfile(); else if (a === 'pfback') show('menu'); else if (a === 'pfgo') pfGo(); else if (a === 'pfrename') pfRename();
});
// animated avatars: one loop paints every visible avatar canvas (~30 fps); still pictures are painted once
let AVLAST = 0;
function avLoop(ts) {
  requestAnimationFrame(avLoop); if (ts - AVLAST < 33) return; AVLAST = ts;
  if (!document.querySelector('.ov.show') && $('profBtn').style.display === 'none') return;
  const t = ts / 1000;
  for (const cv of document.querySelectorAll('canvas[data-av]')) {
    if (!cv.offsetParent) continue; const k = cv.dataset.av, f = cv.dataset.fr || '', key = k + '|' + f;
    if (cv.dataset.done === key) continue;
    const ok = AV.paint(cv, k, f, t); if (!AV.animated(k, f) && ok) cv.dataset.done = key; else delete cv.dataset.done;
  }
}
requestAnimationFrame(avLoop);
updProfBtn();
// ---------------------------------------------------------------- v4.8 friends (presence + requests over PeerJS, no accounts)
const FPRE = 'idikkalam-fr-', FCODE = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
if (!/^[A-Z2-9]{8}$/.test(PROF.uid || '')) { PROF.uid = Array.from(crypto.getRandomValues(new Uint8Array(8)), b => FCODE[b % FCODE.length]).join(''); saveProf(); }
PROF.friends = Array.isArray(PROF.friends) ? PROF.friends : [];
const FR = { peer: null, ready: false, online: {}, checking: {}, pending: [], reqOut: {}, codeReq: null, cardFor: null, rmArm: false };
function myCard() { return { uid: PROF.uid, name: PROF.name, av: PROF.avatar, fr: PROF.frame, ch: CHARS[PROF.sel].id, wins: PROF.wins || 0, played: PROF.played || 0 }; }
function cardSan(c) {
  if (!c || !/^[A-Z2-9]{8}$/.test(c.uid || '')) return null;
  const ch = CHARS.some(C => C.id === c.ch) ? c.ch : 'brawler', played = clamp(c.played | 0, 0, 1e7);
  return { uid: c.uid, name: cleanName(c.name), av: AV.valid(c.av) ? c.av : 'c:' + ch, fr: AV.validF(c.fr) ? c.fr : '', ch, wins: clamp(c.wins | 0, 0, played), played };
}
const isFriend = uid => PROF.friends.some(f => f.uid === uid);
function frAdd(card) {
  card = cardSan(card); if (!card || card.uid === PROF.uid) return false;
  const f = PROF.friends.find(x => x.uid === card.uid), isNew = !f;
  if (f) Object.assign(f, card); else PROF.friends.push(Object.assign({ since: Date.now(), seen: Date.now() }, card));
  delete FR.reqOut[card.uid]; saveProf(); frRender(); frUpdButtons(); return isNew;
}
function frSend(c, msg) { try { c.send(msg); } catch (e) {} setTimeout(() => { try { if (c.open) c.send(msg); } catch (e) {} }, 400); }   // sent twice: match links can be lossy
// ---- presence: while the game is open we listen on our friend code; a friend "knocks" to see if we're online
function frStart() {
  if (FR.peer || typeof Peer === 'undefined') return;
  const p = new Peer(FPRE + PROF.uid, { debug: 0 }); FR.peer = p;
  p.on('open', () => { FR.ready = true; frCheckAll(); });
  p.on('connection', c => { c.on('data', d => frPresence(d, c)); setTimeout(() => { try { c.close(); } catch (e) {} }, 90000); });
  p.on('error', e => {
    const m = /idikkalam-fr-([A-Z2-9]{8})/.exec(String(e && e.message || ''));
    if (e.type === 'peer-unavailable' && m) { frMark(m[1], false); if (FR.codeReq && FR.codeReq.uid === m[1]) { frNote('That player is offline. They need to have Idikkalam open.'); FR.codeReq = null; } return; }
    FR.ready = false; frRetry(e.type === 'unavailable-id' ? 12000 : 5000);
  });
  p.on('disconnected', () => { FR.ready = false; frRetry(4000); });
}
function frStop() { clearTimeout(FR.rt); const p = FR.peer; FR.peer = null; FR.ready = false; try { if (p) p.destroy(); } catch (e) {} }
function frRetry(ms) { clearTimeout(FR.rt); FR.rt = setTimeout(() => { frStop(); frStart(); }, ms); }
function frCheck(uid) {
  if (!FR.ready || FR.checking[uid]) return;
  FR.checking[uid] = 1; frRender();
  const c = FR.peer.connect(FPRE + uid, { serialization: 'json', reliable: true });
  const to = setTimeout(() => { if (FR.checking[uid]) frMark(uid, false); try { c.close(); } catch (e) {} }, 9000);
  c.on('open', () => { try { c.send({ t: 'knock', card: myCard() }); } catch (e) {} });
  c.on('data', d => { if (d && d.t === 'here') { clearTimeout(to); frMark(uid, true, d.card); setTimeout(() => { try { c.close(); } catch (e) {} }, 300); } });
}
function frCheckAll() { for (const f of PROF.friends) frCheck(f.uid); }
function frMark(uid, on, card) {
  delete FR.checking[uid]; FR.online[uid] = on;
  const f = PROF.friends.find(x => x.uid === uid);
  if (f && on) { const c = cardSan(card); if (c && c.uid === uid) Object.assign(f, c); f.seen = Date.now(); saveProf(); }
  frRender(); frBadge();
}
function sendInvite(uid) {
  if (!ROOM.code) return;
  if (!FR.ready) { frStart(); toast('CONNECTING... TRY AGAIN'); return; }
  const c = FR.peer.connect(FPRE + uid, { serialization: 'json', reliable: true }), f = PROF.friends.find(x => x.uid === uid);
  c.on('open', () => frSend(c, { t: 'inv', code: ROOM.code, card: myCard() }));
  setTimeout(() => { try { c.close(); } catch (e) {} }, 6000);
  toast('INVITE SENT TO ' + ((f && f.name) || 'FRIEND'));
}
function inviteFriend(uid) { if (ROOM.code) sendInvite(uid); else hostRoom(() => sendInvite(uid)); }
function openInvites() {
  frStart(); frCheckAll();
  const L = PROF.friends.slice().sort((a, b) => (FR.online[b.uid] ? 1 : 0) - (FR.online[a.uid] ? 1 : 0) || a.name.localeCompare(b.name)), inRoom = new Set(ROOM.members.map(m => m.uid));
  $('invPop').innerHTML = `<div class="invbox"><h3>INVITE FRIENDS <small>ROOM ${ROOM.code}</small></h3><div class="invlist">${L.length ? L.map(f => `<div class="invrow"><canvas width="128" height="128" data-av="${f.av}" data-fr="${f.fr}"></canvas><div><b>${f.name}</b>${frStatus(f)}</div>
    ${inRoom.has(f.uid) ? '<button class="btn small" disabled>IN ROOM</button>' : `<button class="btn small ${FR.online[f.uid] ? 'red' : ''}" data-inv="${f.uid}" ${FR.online[f.uid] ? '' : 'disabled'}>INVITE</button>`}</div>`).join('')
    : '<div class="frempty">No friends yet. Share the room code <b>' + ROOM.code + '</b> or add friends in FRIENDS.</div>'}</div><button class="btn small" data-act="invclose">CLOSE</button></div>`;
  $('invPop').style.display = 'flex';
}
FR.invites = [];
function invPopNext() {
  const box = $('frPop'); if (box.style.display !== 'none' || !FR.invites.length || frBusy()) return;
  const { card, code } = FR.invites[0];
  box.innerHTML = `<canvas width="128" height="128" data-av="${card.av}" data-fr="${card.fr}"></canvas><div class="ft">${card.name}<small>invites you to room ${code}</small></div>` +
    `<button class="btn small red" data-act="invjoin">JOIN</button><button class="btn small" data-act="invno">NO</button>`;
  box.style.display = 'flex'; snd('bell');
}
setInterval(invPopNext, 1200);
function frPresence(d, c) {
  if (!d) return;
  if (d.t === 'inv') { const k = cardSan(d.card), code = String(d.code || '').toUpperCase(); if (k && isFriend(k.uid) && /^[A-Z2-9]{5}$/.test(code) && code !== ROOM.code && !FR.invites.some(x => x.code === code)) { FR.invites.push({ card: k, code }); invPopNext(); } return; }
  if (d.t === 'knock') { const k = cardSan(d.card); if (k && isFriend(k.uid)) { const f = PROF.friends.find(x => x.uid === k.uid); Object.assign(f, k); f.seen = Date.now(); FR.online[k.uid] = true; saveProf(); frRender(); frBadge(); }
    try { c.send({ t: 'here', card: myCard() }); } catch (e) {} return; }
  frMsg(d, c);
}
// ---- requests (same messages whether they come over a match link or a friend-code knock)
function frMsg(d, c) {
  if (d.t === 'freq') { const k = cardSan(d.card); if (!k || k.uid === PROF.uid) return;
    if (isFriend(k.uid)) { frAdd(k); frSend(c, { t: 'facc', card: myCard() }); return; }
    if (FR.pending.some(p => p.card.uid === k.uid)) return;
    FR.pending.push({ card: k, conn: c }); frPopNext(); return; }
  if (d.t === 'facc') { const k = cardSan(d.card); if (!k) return; FR.online[k.uid] = true; const isNew = frAdd(k); frBadge(); if (isNew) { toast(k.name + ' IS NOW YOUR FRIEND!'); snd('buy'); }
    if (FR.codeReq && FR.codeReq.uid === k.uid) { frNote(k.name + ' accepted your request!'); FR.codeReq = null; } return; }
  if (d.t === 'fdec') { const uid = (d.card && d.card.uid) || (FR.codeReq && FR.codeReq.uid); delete FR.reqOut[uid]; frUpdButtons();
    toast('FRIEND REQUEST DECLINED'); if (FR.codeReq) { frNote('Your request was declined.'); FR.codeReq = null; } }
}
const frBusy = () => G && G.mode !== 'demo' && !document.querySelector('.ov.show');   // mid-fight: wait for the round/match to end
function frPopNext() {
  const box = $('frPop'); if (box.style.display !== 'none' || !FR.pending.length || frBusy()) return;
  const { card } = FR.pending[0];
  box.innerHTML = `<canvas width="128" height="128" data-av="${card.av}" data-fr="${card.fr}"></canvas><div class="ft">${card.name}<small>wants to be your friend</small></div>` +
    `<button class="btn small" style="background:#2e9a4a;color:#fff" data-act="fracc">ACCEPT</button><button class="btn small" data-act="frdec">DECLINE</button>`;
  box.style.display = 'flex'; snd('bell');
}
function frAnswer(yes) {
  const p = FR.pending.shift(); $('frPop').style.display = 'none'; if (!p) return;
  if (yes) { FR.online[p.card.uid] = true; frAdd(p.card); frSend(p.conn, { t: 'facc', card: myCard() }); toast(p.card.name + ' IS NOW YOUR FRIEND!'); snd('buy'); frBadge(); }
  else frSend(p.conn, { t: 'fdec', card: { uid: PROF.uid } });
  setTimeout(frPopNext, 400);
}
setInterval(frPopNext, 1000);
function frRequestOpp() {
  const k = NET.oppCard, c = NET.oppConn; if (!k || !c || isFriend(k.uid)) return;
  frSend(c, { t: 'freq', card: myCard() }); FR.reqOut[k.uid] = 1; frUpdButtons(); toast('FRIEND REQUEST SENT');
}
function frUpdButtons() {
  const k = NET.oppCard, online = G && (G.mode === 'host' || G.mode === 'guest' || (VS.cfg && (VS.cfg.mode === 'host' || VS.cfg.mode === 'guest')));
  for (const id of ['vsFr', 'resFr']) { const b = $(id); if (!b) continue;
    if (!k || !online || !NET.oppConn || (id === 'vsFr' && $('vsOpp').classList.contains('spin'))) { b.style.display = 'none'; continue; }
    b.style.display = 'block'; const fr = isFriend(k.uid), sent = FR.reqOut[k.uid];
    b.disabled = !!(fr || sent); b.textContent = fr ? '✓ FRIENDS' : sent ? 'REQUEST SENT' : '+ ADD FRIEND'; }
}
function frByCode() {
  const code = $('frCodeIn').value.toUpperCase().replace(/[^A-Z2-9]/g, '');
  if (code.length !== 8) return frNote('A friend code has 8 letters and numbers.');
  if (code === PROF.uid) return frNote('That is your own code.');
  if (isFriend(code)) return frNote('You are already friends.');
  if (!FR.ready) { frStart(); return frNote('Connecting... try again in a moment.'); }
  FR.codeReq = { uid: code }; frNote('Sending request... they need to tap ACCEPT.');
  const c = FR.peer.connect(FPRE + code, { serialization: 'json', reliable: true });
  c.on('open', () => { try { c.send({ t: 'freq', card: myCard() }); } catch (e) {} });
  c.on('data', d => frPresence(d, c));
  setTimeout(() => { if (FR.codeReq && FR.codeReq.uid === code) { frNote('No answer yet. Ask your friend to open Idikkalam and accept.'); FR.codeReq = null; } try { c.close(); } catch (e) {} }, 45000);
}
function frNote(t) { $('frMsg').textContent = t; }
// ---- screens
function frBadge() { const n = PROF.friends.filter(f => FR.online[f.uid]).length, b = $('frBadge'); if (!b) return; b.textContent = n + ' ONLINE'; b.classList.toggle('on', n > 0); }
function ago(ms) { const m = Math.round((Date.now() - ms) / 60000); return m < 2 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + 'h ago' : Math.round(m / 1440) + 'd ago'; }
function frStatus(f) { return FR.online[f.uid] ? '<div class="frst on"><i></i>ONLINE</div>' : FR.checking[f.uid] && FR.online[f.uid] == null ? '<div class="frst chk"><i></i>CHECKING...</div>' : `<div class="frst"><i></i>OFFLINE${f.seen ? ' &middot; seen ' + ago(f.seen) : ''}</div>`; }
function frRender() {
  if (!$('friends').classList.contains('show')) return;
  $('frMyCode').textContent = PROF.uid;
  const L = PROF.friends.slice().sort((a, b) => (FR.online[b.uid] ? 1 : 0) - (FR.online[a.uid] ? 1 : 0) || a.name.localeCompare(b.name));
  $('frList').innerHTML = L.length ? L.map(f => `<div class="frrow" data-fid="${f.uid}"><canvas width="128" height="128" data-av="${f.av}" data-fr="${f.fr}"></canvas><div style="min-width:0"><div class="fn">${f.name}</div>${frStatus(f)}</div></div>`).join('')
    : '<div class="frempty">No friends yet.<br>Play a <b>MULTIPLAYER</b> match and tap <b>+ ADD FRIEND</b> on the versus screen or after the fight,<br>or send your friend code above to a friend and type theirs.</div>';
  if (FR.cardFor) frShowCard(FR.cardFor, true);
}
function frShowCard(uid, keep) {
  const f = PROF.friends.find(x => x.uid === uid); if (!f) { frCloseCard(); return; }
  FR.cardFor = uid; if (!keep) FR.rmArm = false;
  const i = Math.max(0, CHARS.findIndex(C => C.id === f.ch)), C = CHARS[i], tr = tierOf(C), losses = Math.max(0, f.played - f.wins), rate = f.played ? Math.round(f.wins / f.played * 100) + '%' : '-';
  $('frCard').innerHTML = `<canvas width="256" height="256" data-av="${f.av}" data-fr="${f.fr}"></canvas><div style="flex:1;min-width:0">
    <div class="fcn">${f.name}</div>${frStatus(f)}
    <div class="fch"><img src="${headSrc(i)}" alt=""><div>MAIN FIGHTER<br><b style="color:${tr[2]}">${C.name.toUpperCase()}</b> <span class="tier" style="color:${tr[2]}">${tr[1]}</span></div></div>
    <div class="fstats"><div><b>${fmt(f.wins)}</b>WINS</div><div><b>${fmt(losses)}</b>LOSSES</div><div><b>${fmt(f.played)}</b>MATCHES</div><div><b>${rate}</b>WIN RATE</div></div>
    <div class="fsince">Friends since ${new Date(f.since || Date.now()).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })} &middot; code ${f.uid}</div>
    <div class="fbtns"><button class="btn small" data-act="frclose">CLOSE</button>${FR.online[f.uid] ? '<button class="btn small red" data-act="frinvite">INVITE TO ROOM</button>' : ''}<button class="btn small" style="background:${FR.rmArm ? '#e15b55' : '#3a3a44'};color:#fff" data-act="frremove">${FR.rmArm ? 'TAP AGAIN TO REMOVE' : 'REMOVE FRIEND'}</button></div></div>`;
  $('frCardWrap').style.display = 'flex';
}
function frCloseCard() { FR.cardFor = null; FR.rmArm = false; $('frCardWrap').style.display = 'none'; }
function openFriends() { $('frCodeIn').value = ''; frNote(''); frCloseCard(); show('friends'); frRender(); frStart(); frCheckAll(); }
setInterval(() => { if (document.hidden) return; if ($('friends').classList.contains('show')) frCheckAll(); }, 15000);
setInterval(() => { if (!document.hidden && !frBusy()) frCheckAll(); }, 60000);
$('frCodeIn').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') frByCode(); });
document.addEventListener('click', e => {
  const r = e.target.closest('[data-fid]'); if (r) { audioInit(); snd('ui'); frShowCard(r.dataset.fid); frCheck(r.dataset.fid); return; }
  if (e.target.id === 'frCardWrap') { frCloseCard(); return; }
  const b = e.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act;
  if (a === 'friends') openFriends(); else if (a === 'frback') { frCloseCard(); show('menu'); } else if (a === 'frbycode') frByCode();
  else if (a === 'frclose') frCloseCard(); else if (a === 'fracc') frAnswer(true); else if (a === 'frdec') frAnswer(false); else if (a === 'fradd') frRequestOpp();
  else if (a === 'frinvite') { if (FR.cardFor) { const uid = FR.cardFor; frCloseCard(); show('online'); resetOnlineUI(); inviteFriend(uid); } }
  else if (a === 'invjoin' || a === 'invno') { const iv = FR.invites.shift(); $('frPop').style.display = 'none'; if (a === 'invjoin' && iv) { if (NET.role) roomLeave(); startDemo(); show('online'); resetOnlineUI(); joinRoom(iv.code); } setTimeout(invPopNext, 600); }
  else if (a === 'frremove') { if (!FR.rmArm) { FR.rmArm = true; frShowCard(FR.cardFor, true); } else { PROF.friends = PROF.friends.filter(f => f.uid !== FR.cardFor); delete FR.online[FR.cardFor]; saveProf(); frCloseCard(); frRender(); frBadge(); toast('FRIEND REMOVED'); } }
});
// go offline the moment the Android app is put away (WebView timers stop in the background); back online on return
{ const pz = window.onAppPause, rs = window.onAppResume, app = location.protocol === 'file:';
  window.onAppPause = () => { pz && pz(); if (app) frStop(); };
  window.onAppResume = () => { rs && rs(); if (app || !FR.peer) { frStart(); } }; }
frStart(); frBadge();
window.onBack = () => {
  if ($('frCardWrap') && $('frCardWrap').style.display !== 'none') { frCloseCard(); return true; }
  if ($('friends') && $('friends').classList.contains('show')) { show('menu'); return true; }
  const vis = document.querySelector('.ov.show');
  if (vis && vis.id === 'vs') { document.querySelector('[data-act=vsback]').click(); return true; }
  if (vis && vis.id === 'arenas') { document.querySelector('[data-act=tback]').click(); return true; }
  if (G && G.mode !== 'demo' && !vis) { if (G.mode === 'host' || G.mode === 'guest') { roomLeave(); } else togglePause(); return true; }
  if (vis && vis.id === 'room') { roomLeave(); return true; }
  if (vis && vis.id !== 'menu') {
    if (vis.id === 'pause') { G.paused = false; MUSIC.duck = 1; hideAll(); }
    else if (vis.id === 'settings') show(SETBACK);
    else if (vis.id === 'weapons') { renderSelect(); show('select'); }
    else if (vis.id === 'select') { if (SEL.back) SEL.back(); else show('menu'); }
    else { netCleanup(); toMenu(); }
    return true;
  }
  return false;
};
function awardCoins() {
  if (G.rewarded) return G.reward; G.rewarded = true;
  if ((G.mode === 'host' || G.mode === 'guest') && G.me < 0) return (G.reward = { r: 0, spec: true, net: 0, why: (G.names[G.winner] || '') + ' wins' });
  const me = G.mode === 'local' ? 0 : G.me, won = G.winner === me, T = G.table;
  const pot = T != null ? TABLES[T][1] : 0, feeBack = T != null ? stakeOf(T) : 0, r = won ? pot + feeBack : 0;   // winner gets the entry fee back plus the reward
  PROF.coins += r; PROF.played++; if (won) PROF.wins++;
  const cards = won && G.mode !== 'local' ? dropCards() : null;
  const bi = G.opts && G.opts.boss != null && G.mode === 'cpu' ? G.opts.boss : null;
  if (bi != null) {
    const first = !PROF.bossW[bi], dia = won ? (first ? BOSSES[bi].dia : Math.round(BOSSES[bi].dia / 2)) : 0;
    if (won) { PROF.bossW[bi] = (PROF.bossW[bi] || 0) + 1; PROF.dia += dia; }
    saveProf();
    const newSeason = won && first && bi % 7 === 6 && bi < 20 ? ' · SEASON ' + (BOSSES[bi].season + 1) + ' UNLOCKED: new bosses, Legends and weapons!' : '';
    return (G.reward = { r: 0, dia, net: 0, boss: bi, first, cards, why: BOSSES[bi].name + newSeason + (won ? (first ? ' DEFEATED · first win bonus' : ' defeated again · half reward') : ' wins this time · boss fights are free, try again!') });
  }
  saveProf();
  const fee = T != null ? stakeOf(T) : 0;
  if (NET.role === 'guest' && NET.conn && NET.conn.open) setTimeout(() => { try { NET.conn.send(Object.assign({ t: 'me' }, meInfo())); } catch (e) {} }, 300);
  G.reward = { r, pot, fee, cards, net: won ? pot : -fee, why: T != null ? TABLES[T][0] + (won ? ' · reward won' : ' · entry fee lost') : '' };
  return G.reward;
}
function checkOver() {
  const res = $('result');
  if (G.mode !== 'demo' && G.phase === 'over' && G.phaseT > 40) {
    if (!res.classList.contains('show')) {
      const won = G.winner === G.me;
      if (G.mode === 'host' && !G.roomDone) { G.roomDone = true; roomMatchOver(G.winner); }
      $('resText').textContent = (G.mode === 'host' || G.mode === 'guest') && G.me < 0 ? (G.names[G.winner] || 'PLAYER') + ' WINS!' : G.mode === 'local' ? (G.names[G.winner] || 'PLAYER ' + (G.winner + 1)) + ' WINS!' : won ? 'YOU WIN!' : 'YOU LOSE';
      $('resText').style.color = won || G.mode === 'local' ? '#ffd84a' : '#ff6b4a';
      const rw = awardCoins();
      if (rw.spec) $('resReward').innerHTML = '<span style="color:#b8bac2">YOU WATCHED THIS MATCH</span>';
      else if (rw.boss != null) $('resReward').innerHTML = rw.dia > 0 ? `<span class="dia"></span> +${cfmt(rw.dia)} DIAMONDS` : '<span style="color:#ff6b4a">NO DIAMONDS</span>';
      else $('resReward').innerHTML = rw.r > 0 ? `<span class="coin"></span> +${cfmt(rw.pot || rw.r)} COINS` : `<span class="coin"></span> <span style="color:#ff6b4a">-${cfmt(-rw.net)} COINS</span>`;
      $('resMsg').textContent = '';   // just YOU WIN / YOU LOSE and the coins: nothing else
      const canRe = G.table == null || PROF.coins >= stakeOf(G.table);
      if (rw.boss != null) $('btnRematch').textContent = won ? 'FIGHT AGAIN' : 'TRY AGAIN';
      else $('btnRematch').textContent = 'REMATCH';
      $('btnRematch').style.display = G.mode === 'guest' || G.mode === 'host' || !canRe ? 'none' : 'block';
      { const rm = ROOM.code && (G.mode === 'host' || G.mode === 'guest'); $('resRoom').style.display = rm ? 'block' : 'none'; $('resQuit').style.display = rm ? 'none' : 'block'; $('resBackBtn').style.display = rm ? 'none' : ''; }
      { const ra = $('resAv'), mv = G.me >= 0 ? avOf(G.me) : avOf(G.winner >= 0 ? G.winner : 0); ra.dataset.av = mv[0]; ra.dataset.fr = mv[1]; }
      show('result'); frUpdButtons();
      if (rw.cards && rw.cards.length) setTimeout(() => showCards(rw.cards), 1500);
      if (rw.dia > 0) {
        const dv = $('diaVal'); dv.textContent = cfmt(PROF.dia - rw.dia);
        setTimeout(() => { flyCoins($('resReward'), $('topDias'), 18, 40, i => { if (i % 3 === 0) snd('coin'); }, 'dia'); tweenNum(dv, PROF.dia - rw.dia, PROF.dia, 1300, 450); }, 450);
      }
      if (rw.r > 0) {
        const cv = $('coinVal'); cv.textContent = cfmt(PROF.coins - rw.r);
        setTimeout(() => { flyCoins($('resReward'), $('topCoins'), 22, 34, i => { if (i % 3 === 0) snd('coin'); }); tweenNum(cv, PROF.coins - rw.r, PROF.coins, 1300, 450); }, 450);
      }
    }
  } else if (res.classList.contains('show') && G.phase !== 'over') hideAll();
}

// ---------------------------------------------------------------- main loop
let last = performance.now(), acc = 0, lastDraw = 0, OVL = 'menu', DRAWN = 0;
const DT = 1000 / 60;
const PERF = { t: 0, n: 0, slow: 0, fast: 0 };
function perfTick(dt) {
  if (!G || G.mode === 'demo' || document.hidden) return; PERF.t += dt; PERF.n++;
  if (PERF.t < 2000) return; const avg = PERF.t / PERF.n; PERF.t = 0; PERF.n = 0;
  if (avg > (Q.fps === 30 ? 36 : 18.5)) { if (++PERF.slow >= 2 && DPRCAP > 1) { DPRCAP = Math.max(1, +(DPRCAP - .25).toFixed(2)); PERF.slow = 0; resize(); } } else PERF.slow = 0;
}
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(100, now - last); last = now; perfTick(dt);
  musicTick(dt);
  if (NET.role === 'guest' && NET.conn && NET.conn.open) {
    if (!NET.lastRx) NET.lastRx = now;
    if (now - (NET.lastTx || 0) > 2000) { NET.lastTx = now; try { NET.conn.send({ t: 'ping' }); } catch (e) {} }
    if (now - NET.lastRx > 10000) { NET.lastRx = now; netLost('Connection lost.'); }
  }
  if (!G) return;
  TS += ((G.slowT > 0 ? .3 : 1) - TS) * Math.min(1, dt / DT * .16); if (Math.abs(TS - 1) < .004) TS = 1;
  const ts = TS;
  if (G.mode === 'guest') { guestSend(); G.frame++; }
  else if (!G.paused) {
    acc += dt * (G.hitstop > 0 ? 1 : ts); let n = 0;
    while (acc >= DT && n < 5) { step(); acc -= DT; n++; }
    if (n >= 5) acc = 0;
  }
  const k = dt / DT * (G.paused ? 0 : ts);
  updParts(k);
  if (SHAKE > 0) { SHAKE *= Math.pow(.86, k); SHKT += k; if (SHAKE < .3) SHAKE = 0; }
  if (FLASH > 0) FLASH -= dt / DT;
  if (INKF > 0) INKF -= dt / DT * ts;
  if (IMPACT > 0) { IMPACT *= Math.pow(.955, k); if (IMPACT < .01) IMPACT = 0; }
  camUpdate(dt / DT);
  trackVisuals(k);
  checkOver();
  const fps = G.mode === 'demo' ? (OVL === 'menu' ? Q.menu : 12) : OVL && OVL !== 'pause' ? 30 : G.paused ? 10 : Q.fps;
  if (now - lastDraw >= 1000 / fps - 2) { lastDraw = now; DRAWN++; render(); }
  if (OVL === 'select' && now - (PREV.last || 0) >= 1000 / 60 - 2) { PREV.last = now; previewTick(); }
}
function applyQ() {
  const pick = PROF && PROF.gfx || 'auto'; QKEY = pick === 'auto' && LOWBAT ? 'saver' : pick; Q = QP[QKEY] || QP.auto;
  DPRCAP = Q.dpr; resize(); WXS.stage = -1; document.body.classList.toggle('hifx', QKEY === 'high');
}
try { navigator.getBattery && navigator.getBattery().then(b => { const u = () => { const lb = b.level <= .2 && !b.charging; if (lb !== LOWBAT) { LOWBAT = lb; applyQ(); } }; b.addEventListener('levelchange', u); b.addEventListener('chargingchange', u); u(); }).catch(() => {}); } catch (e) {}
{ const t = document.getElementById('verTag'); if (t) t.textContent = 'VERSION 6.6.3' + (location.protocol === 'file:' ? '' : ' · WEB'); }
window.__KK = { get G() { return G; }, get drawn() { return DRAWN; }, get q() { return QKEY; }, updParts, CPU, cpuPick, startMatch, startExec, EX, fk, POSE, ORDER, snd, step, render, KEYSDOWN, setSrc: (i, v) => { SRC[i] = v; }, guestSend, prof: () => PROF, saveProf, fkFor, drawFighter, setCtx: c => { ctx = c; } };
applyQ();
updCoins();
toMenu();
requestAnimationFrame(frame);
})();
