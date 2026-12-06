'use strict';
/* IDIKKALAM - procedural looks for the generated fighters: 36 head styles, body styles and gear
   (capes, wings, tails, scarves, pads). Everything is drawn in the same thick-outline cartoon style
   as the sprite fighters. Head coordinates: origin = head joint, facing +x, roughly 60 x 70 units. */
(() => {
const OL = '#141418';
let c = null;
const TAU = Math.PI * 2;
function hex2rgb(h) { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(x => x + x).join(''); const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function shade(h, k) {
  if (!h || h[0] !== '#') return h;
  const f = v => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k);
  return '#' + hex2rgb(h).map(v => Math.max(0, Math.min(255, f(v))).toString(16).padStart(2, '0')).join('');
}
function fs(fill, lw) { if (fill) { c.fillStyle = fill; c.fill(); } if (lw !== 0) { c.lineWidth = lw || 3.5; c.strokeStyle = OL; c.stroke(); } }
function rr(x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function el(x, y, rx, ry, rot) { c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, TAU); }
function poly(p) { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); }
function glow(col, b) { c.shadowColor = col; c.shadowBlur = b; }
function line(pts, col, w) { c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.strokeStyle = col; c.lineWidth = w; c.stroke(); }
function hilite(x, y, rx, ry) { c.fillStyle = 'rgba(255,255,255,.28)'; el(x, y, rx, ry, -.15); c.fill(); }
// tapered curved horn; dir 1 curves forward, -1 backward
function horn(x, y, len, dir, ang, col, w) {
  w = w || 7;
  c.save(); c.translate(x, y); c.rotate(ang); c.scale(dir, 1);
  c.beginPath(); c.moveTo(-w, 0); c.quadraticCurveTo(-w, -len * .65, len * .28, -len); c.quadraticCurveTo(w * .2, -len * .55, w, 0); c.closePath();
  fs(col, 3);
  c.strokeStyle = shade(col, -.3); c.lineWidth = 1.5;
  for (let i = 1; i < 4; i++) { const yy = -len * i * .2; c.beginPath(); c.moveTo(-w * (1 - i * .18), yy); c.lineTo(w * (1 - i * .2), yy + 2); c.stroke(); }
  c.restore();
}
function eyes(L, st, y) {
  y = y || 0;
  if (L.eye && !L.plainEyes) {
    c.save(); glow(L.eye, 12); c.fillStyle = L.eye;
    if (st.ko) { line([14, y - 5, 26, y + 5], L.eye, 3); line([26, y - 5, 14, y + 5], L.eye, 3); }
    else poly([8, y - 6, 30, y - 3, 29, y + 3, 9, y + 1]), c.fill();
    c.restore(); return;
  }
  c.fillStyle = L.brow || '#1a1a1a';
  if (st.hurt) poly([4, y - 17, 30, y - 12, 30, y - 5, 4, y - 9]); else poly([2, y - 17, 31, y - 11, 31, y - 2, 4, y - 8]);
  c.fill();
  if (st.ko) { line([16, y - 4, 24, y + 4], '#1a1a1a', 2.5); line([24, y - 4, 16, y + 4], '#1a1a1a', 2.5); }
  else if (st.hurt) line([15, y, 25, y - 1], '#1a1a1a', 2.5);
  else { c.fillStyle = L.pupil || '#1a1a1a'; c.beginPath(); c.arc(21, y, 3.2, 0, TAU); c.fill(); }
}
function mouth(L, st) {
  if (st.hurt || st.ko) { el(18, 16, 4.5, 3.5); fs('#3a1a1a', 2.5); return; }
  if (L.fangs) {
    line([10, 16, 27, 15], OL, 2.5);
    c.fillStyle = '#fff'; poly([14, 16, 17, 16, 15.5, 22]); fs('#fff', 1.5); poly([21, 15.5, 24, 15.5, 22.5, 21]); fs('#fff', 1.5);
    return;
  }
  line([12, 16, 25, 15], OL, 2.5);
}
// generic skin head used by most styles
function face(L, st, o) {
  o = o || {};
  const sk = L.skin || '#f0b48c', skD = shade(sk, -.2);
  if (o.pointEar) { poly([-10, -2, -30, -14, -14, 12]); fs(sk, 3); }
  else if (!o.noEar) { el(-14, 4, 7.5, 7.5); fs(sk, 3); }
  rr(-26, -34, 56, 66, 22); c.fillStyle = sk; c.fill();
  c.save(); rr(-26, -34, 56, 66, 22); c.clip();
  c.fillStyle = skD; c.fillRect(-26, -34, 9, 66);
  if (L.beard && !o.noBeard) {
    c.fillStyle = L.beard; poly([-27, 2, 10, 7, 32, 1, 32, 34, -27, 34]); c.fill();
    c.fillStyle = shade(L.beard, -.28); for (let i = 0; i < 10; i++) c.fillRect(-16 + (i * 37 % 44), 10 + (i * 13 % 18), 2.2, 2.2);
  }
  if (L.stubble) { c.fillStyle = 'rgba(30,20,20,.25)'; poly([-12, 6, 32, 4, 32, 34, -12, 34]); c.fill(); }
  if (L.paint) L.paint();
  hilite(-4, -24, 12, 5);
  c.restore();
  rr(-26, -34, 56, 66, 22); fs(null);
  if (!o.noNose) { c.fillStyle = sk; c.lineWidth = 3; c.strokeStyle = OL; c.beginPath(); c.arc(29, 2, 5, -1.6, 1.6); c.fill(); c.stroke(); }
  if (!o.noEyes) eyes(L, st, o.eyeY || 0);
  if (!o.noMouth) mouth(L, st);
}
function dome(x0, x1, top, base, col) { // helmet dome from x0..x1
  c.beginPath(); c.moveTo(x0, base); c.bezierCurveTo(x0, top, x1, top, x1, base); c.closePath(); fs(col);
  c.save(); c.clip(); c.fillStyle = shade(col, -.22); c.fillRect(x0 - 2, top - 10, 10, base - top + 20); hilite((x0 + x1) / 2 - 4, (top + base) / 2 - 6, 11, 4); c.restore();
}
function striped(pathFn, c1, c2, gap, ang) {
  pathFn(); c.fillStyle = c1; c.fill();
  c.save(); pathFn(); c.clip(); c.strokeStyle = c2; c.lineWidth = gap * .5;
  c.rotate(ang || 0);
  for (let x = -120; x < 120; x += gap) { c.beginPath(); c.moveTo(x, -120); c.lineTo(x, 120); c.stroke(); }
  c.restore(); pathFn(); fs(null);
}
function wing(x, y, s, col, kind, flap) {
  c.save(); c.translate(x, y); c.rotate(-.5 + flap * .15); c.scale(s, s);
  if (kind === 'bat') {
    c.beginPath(); c.moveTo(0, 0); c.lineTo(-20, -60); c.lineTo(-62, -70); c.quadraticCurveTo(-58, -44, -70, -26); c.quadraticCurveTo(-52, -30, -48, -10);
    c.quadraticCurveTo(-34, -16, -28, 6); c.quadraticCurveTo(-14, -2, 0, 10); c.closePath(); fs(col);
    line([0, 0, -20, -60, -62, -70], shade(col, -.4), 3); line([-20, -60, -70, -26], shade(col, -.4), 2); line([-20, -60, -48, -10], shade(col, -.4), 2); line([-20, -60, -28, 6], shade(col, -.4), 2);
  } else if (kind === 'energy') {
    c.save(); glow(col, 18); c.globalAlpha *= .75;
    for (let i = 0; i < 4; i++) { poly([0, 4, -30 - i * 14, -62 + i * 16, -14 - i * 10, -8 + i * 6]); c.fillStyle = i % 2 ? col : shade(col, .5); c.fill(); }
    c.restore();
  } else {
    for (let i = 0; i < 4; i++) {
      c.beginPath(); c.ellipse(-22 - i * 9, -30 + i * 9, 34 - i * 4, 11, -.95 + i * .2, 0, TAU); fs(i % 2 ? shade(col, -.08) : col, 2.5);
    }
    c.beginPath(); c.ellipse(-12, -16, 22, 14, -.6, 0, TAU); fs(col, 2.5);
  }
  c.restore();
}

// ---------------------------------------------------------------- 36 head styles
const H = {
  straw(L, st) {
    face(L, st);
    const hc = L.c1 || '#d8b46a';
    poly([-54, -14, 58, -20, 6, -56]); fs(hc);
    c.save(); poly([-54, -14, 58, -20, 6, -56]); c.clip();
    c.strokeStyle = shade(hc, -.3); c.lineWidth = 2;
    for (let i = -4; i <= 4; i++) { c.beginPath(); c.moveTo(6, -56); c.lineTo(6 + i * 15, -10); c.stroke(); }
    c.restore();
    line([-14, -16, 2, 26], OL, 2);
  },
  ninja(L, st) {
    const c1 = L.c1, t = Math.sin((st.clk || 0) * .16) * 4;
    poly([-26, -24, -52, -32 + t, -56, -22 + t, -27, -17]); fs(L.c2, 2.5);
    poly([-26, -21, -46, -12 - t, -50, -4 - t, -27, -15]); fs(L.c2, 2.5);
    el(-14, 4, 7.5, 7.5); fs(c1, 3);
    rr(-28, -36, 60, 70, 24); c.fillStyle = c1; c.fill();
    c.save(); rr(-28, -36, 60, 70, 24); c.clip();
    c.fillStyle = shade(c1, -.3); c.fillRect(-28, -36, 10, 70);
    rr(1, -13, 34, 19, 7); fs(L.skin, 2.5);
    c.fillStyle = L.c2; c.fillRect(-30, -28, 66, 9);
    hilite(-6, -22, 12, 4);
    c.restore();
    rr(-28, -36, 60, 70, 24); fs(null);
    eyes(L, st, -3);
  },
  punk(L, st) {
    poly([-24, -22, -22, -56, -12, -30, -4, -66, 6, -30, 14, -62, 20, -26]); fs(L.hair, 3);
    face(L, st);
    c.strokeStyle = '#e0b040'; c.lineWidth = 2.5; c.beginPath(); c.arc(-14, 13, 4, 0, TAU); c.stroke();
    line([12, -24, 22, -10], shade(L.skin, -.4), 2.5);
  },
  lucha(L, st) {
    el(-14, 4, 7.5, 7.5); fs(L.c1, 3);
    rr(-26, -34, 56, 66, 22); c.fillStyle = L.c1; c.fill();
    c.save(); rr(-26, -34, 56, 66, 22); c.clip();
    c.fillStyle = shade(L.c1, -.22); c.fillRect(-26, -34, 9, 66);
    c.fillStyle = L.c2; poly([-12, -34, -2, -12, 6, -30, 14, -10, 22, -28, 32, -34]); c.fill();
    el(20, -1, 12, 9, .1); c.fill();
    c.fillStyle = '#f6f6f6'; el(20, -1, 8.5, 6, .1); c.fill();
    c.fillStyle = L.skin; el(20, 20, 9, 6.5); c.fill();
    c.fillStyle = L.c2; poly([-26, 8, -8, 2, -26, 22]); c.fill();
    hilite(-4, -24, 12, 5);
    c.restore();
    rr(-26, -34, 56, 66, 22); fs(null);
    for (let i = 0; i < 3; i++) line([-26, -6 + i * 8, -34, -2 + i * 8], L.c2, 2.5);
    c.fillStyle = '#111';
    if (st.ko) { line([17, -4, 24, 3], '#111', 2.5); line([24, -4, 17, 3], '#111', 2.5); }
    else { c.beginPath(); c.arc(22, -1, 3, 0, TAU); c.fill(); }
    if (st.hurt || st.ko) { el(20, 20, 4, 3); fs('#3a1a1a', 2); } else line([14, 21, 26, 20], OL, 2.5);
  },
  viking(L, st) {
    if (L.braid) for (let i = 0; i < 4; i++) { el(-26 - i * 2, 14 + i * 11, 7, 7); fs(L.beard, 2.5); }
    face(L, st);
    const m = L.metal;
    horn(-18, -30, 40, -1, -.75, '#efe6cf', 8);
    horn(22, -32, 40, 1, .7, '#efe6cf', 8);
    dome(-30, 34, -56, -12, m);
    rr(-31, -17, 67, 9, 3); fs(shade(m, -.25), 3);
    c.fillStyle = shade(m, .45); for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(-23 + i * 13, -12.5, 1.8, 0, TAU); c.fill(); }
    rr(24, -14, 7, 22, 3); fs(shade(m, -.1), 3);
  },
  gladiator(L, st) {
    c.beginPath(); c.moveTo(-36, -18); c.bezierCurveTo(-40, -74, 32, -80, 36, -40); c.lineTo(24, -38); c.bezierCurveTo(18, -60, -22, -58, -24, -22); c.closePath(); fs(L.crest, 3);
    c.save(); c.clip(); c.strokeStyle = shade(L.crest, -.3); c.lineWidth = 2;
    for (let i = 0; i < 9; i++) { const a = Math.PI + i * .38; c.beginPath(); c.moveTo(0, -30); c.lineTo(Math.cos(a) * 60, -30 + Math.sin(a) * 60 * .9); c.stroke(); }
    c.restore();
    face(L, st);
    const m = L.metal;
    dome(-30, 34, -52, -10, m);
    poly([-31, -12, 36, -16, 38, -9, -31, -5]); fs(shade(m, -.2), 3);
    poly([9, -12, 25, -13, 22, 22, 8, 19]); fs(shade(m, -.1), 3);
    poly([-30, -8, -40, 14, -22, 10]); fs(m, 3);
  },
  cowboy(L, st) {
    face(L, st, { noMouth: true });
    poly([-8, 6, 33, 3, 31, 28, 12, 38, -6, 24]); fs(L.c2, 3);
    c.fillStyle = '#fff'; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(2 + (i * 11 % 26), 12 + (i * 7 % 16), 1.6, 0, TAU); c.fill(); }
    rr(-20, -64, 46, 38, 13); fs(L.c1);
    c.fillStyle = shade(L.c1, -.4); c.fillRect(-19, -38, 44, 7);
    c.beginPath(); c.moveTo(-48, -22); c.quadraticCurveTo(4, -40, 54, -28); c.quadraticCurveTo(58, -19, 47, -20); c.quadraticCurveTo(4, -30, -40, -14); c.quadraticCurveTo(-52, -12, -48, -22); c.closePath();
    fs(shade(L.c1, .1));
  },
  monk(L, st) {
    face(L, st);
    c.fillStyle = '#8a4a26'; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(-6 + (i % 3) * 9, -27 + (i / 3 | 0) * 7, 2, 0, TAU); c.fill(); }
  },
  pirate(L, st) {
    face(L, st);
    line([-24, -16, 32, -7], '#111', 2.5);
    el(21, 0, 7.5, 6.5); fs('#111', 2);
    const p = [-46, -20, 4, -66, 52, -22, 32, -30, 4, -38, -26, -28];
    poly(p); fs(L.c1);
    line([-42, -21, -26, -28, 4, -38, 32, -30, 49, -23], '#d8a93a', 3);
    c.fillStyle = '#f4f0e0'; c.beginPath(); c.arc(4, -50, 5, 0, TAU); c.fill();
    line([-2, -40, 10, -46], '#f4f0e0', 2); line([10, -40, -2, -46], '#f4f0e0', 2);
  },
  plague(L, st) {
    rr(-28, -30, 54, 64, 22); fs(L.c1);
    c.beginPath(); c.moveTo(-8, -26); c.quadraticCurveTo(26, -32, 31, -8); c.quadraticCurveTo(58, 6, 68, 32); c.quadraticCurveTo(42, 22, 24, 26); c.quadraticCurveTo(-2, 32, -8, 8); c.closePath(); fs(L.c2);
    c.setLineDash([3, 4]); line([28, -4, 62, 26], shade(L.c2, -.45), 1.5); c.setLineDash([]);
    el(16, -10, 9.5, 9.5); fs('#22261e');
    c.save(); glow(L.eye, 12); c.fillStyle = L.eye; c.globalAlpha *= .7; el(16, -10, 6, 6); c.fill(); c.restore();
    c.fillStyle = 'rgba(255,255,255,.6)'; el(13, -13, 2.5, 2); c.fill();
    rr(-26, -64, 48, 30, 6); fs(L.c1);
    c.fillStyle = '#6a5640'; c.fillRect(-25, -44, 46, 6);
    el(0, -34, 48, 8, -.05); fs(L.c1);
  },
  samurai(L, st) {
    for (let i = 0; i < 3; i++) { poly([-20, -16 + i * 10, -46 - i * 3, -2 + i * 12, -40 - i * 3, 8 + i * 12, -18, -6 + i * 10]); fs(shade(L.c1, i * .08), 3); }
    face(L, st, { noMouth: true, noBeard: true });
    if (L.menpo === 'skull') {
      poly([-4, 4, 34, 0, 32, 30, 10, 36, -4, 24]); fs('#e8e2d0');
      c.fillStyle = '#111'; for (let i = 0; i < 5; i++) c.fillRect(6 + i * 5, 18, 2, 10);
      el(30, 6, 3, 4); c.fill();
    } else {
      poly([-4, 6, 34, 2, 32, 30, 10, 36, -4, 26]); fs(L.menpo);
      c.fillStyle = '#f4f0e0'; for (let i = 0; i < 4; i++) c.fillRect(10 + i * 5, 19, 3, 5);
    }
    dome(-28, 36, -56, -10, L.c1);
    poly([-12, -15, 42, -20, 46, -12, -8, -7]); fs(shade(L.c1, -.25), 3);
    poly([14, -40, -4, -76, 7, -74, 19, -48, 31, -76, 42, -73, 23, -38]); fs(L.c2, 3);
    if (L.visor) { c.save(); glow(L.visor, 14); c.fillStyle = L.visor; rr(6, -9, 28, 7, 3); c.fill(); c.restore(); }
  },
  beast(L, st) {
    const c1 = L.c1, c2 = L.c2, k = L.kind;
    if (k === 'bull') { horn(-16, -22, 50, -1, -1.25, '#efe6cf', 8); }
    if (k === 'wolf') { poly([-22, -24, -16, -64, 2, -30]); fs(c1, 3); poly([-16, -30, -14, -52, -6, -32]); c.fillStyle = c2; c.fill(); }
    if (k === 'yeti') { for (let i = 0; i < 6; i++) { el(-22 + i * 9, -32 - (i % 2) * 4, 10, 9); fs(c1, 3); } }
    // skull
    c.beginPath(); c.moveTo(-30, 16); c.bezierCurveTo(-36, -42, 22, -48, 26, -14); c.lineTo(26, 26); c.quadraticCurveTo(-2, 40, -30, 16); c.closePath(); fs(c1);
    c.save(); c.clip(); c.fillStyle = shade(c1, -.2); c.fillRect(-34, -50, 12, 90); hilite(-4, -26, 12, 5); c.restore();
    // cheek fur
    poly([-30, 6, -42, 14, -30, 18, -38, 26, -24, 26]); fs(c1, 3);
    if (k === 'wolf') {
      c.beginPath(); c.moveTo(10, -12); c.lineTo(50, -2); c.quadraticCurveTo(58, 4, 52, 12); c.lineTo(42, 14); c.lineTo(46, 22); c.lineTo(12, 26); c.closePath(); fs(c1);
      el(52, 2, 5, 4.5); fs('#111', 2);
      line([20, 14, 44, 14], OL, 2.5);
      c.fillStyle = '#fff'; poly([24, 14, 28, 14, 26, 21]); fs('#fff', 1.5); poly([36, 14, 40, 14, 38, 20]); fs('#fff', 1.5);
      if (st.hurt) { el(34, 18, 6, 4); fs('#3a1a1a', 2); }
    } else if (k === 'bull') {
      c.beginPath(); c.moveTo(8, -8); c.lineTo(40, 0); c.quadraticCurveTo(50, 12, 40, 26); c.lineTo(10, 28); c.closePath(); fs(c2);
      c.fillStyle = '#111'; el(40, 8, 3, 4); c.fill(); el(32, 10, 2.5, 3.5); c.fill();
      c.strokeStyle = '#e0b040'; c.lineWidth = 3; c.beginPath(); c.arc(40, 18, 6, -1.2, 2.2); c.stroke();
      horn(16, -24, 50, 1, 1.25, '#efe6cf', 8);
    } else { // yeti: flat face
      rr(4, -16, 28, 40, 10); fs(c2, 3);
      c.fillStyle = '#111'; poly([8, -12, 28, -8, 28, -4, 8, -6]); c.fill();
      c.fillStyle = '#3a1a1a'; rr(10, 8, 18, 10, 4); fs('#3a1a1a', 2);
      c.fillStyle = '#fff'; poly([12, 8, 15, 8, 13.5, 14]); c.fill(); poly([23, 8, 26, 8, 24.5, 14]); c.fill();
    }
    c.save(); glow(L.eye, 10); c.fillStyle = L.eye; poly([10, -14, 22, -12, 21, -8, 11, -9]); c.fill(); c.restore();
    c.fillStyle = shade(c1, -.4); poly([6, -20, 26, -16, 24, -13, 6, -16]); c.fill();
  },
  mummy(L, st) {
    const t = Math.sin((st.clk || 0) * .12) * 3;
    poly([-24, 8, -46, 20 + t, -44, 26 + t, -24, 16]); fs(L.c1, 2.5);
    el(-14, 4, 7.5, 7.5); fs(L.c1, 3);
    rr(-26, -34, 56, 66, 22); c.fillStyle = L.c1; c.fill();
    c.save(); rr(-26, -34, 56, 66, 22); c.clip();
    c.fillStyle = shade(L.c1, -.2); c.fillRect(-26, -34, 9, 66);
    for (let i = 0; i < 9; i++) line([-30, -36 + i * 9, 34, -30 + i * 9 + (i % 2 ? 7 : -5)], shade(L.c1, -.28), 2);
    c.fillStyle = '#1a1410'; poly([6, -9, 34, -6, 32, 4, 8, 2]); c.fill();
    hilite(-4, -24, 12, 5);
    c.restore();
    rr(-26, -34, 56, 66, 22); fs(null);
    c.save(); glow(L.eye, 12); c.fillStyle = L.eye; c.beginPath(); c.arc(22, -2, st.hurt ? 2 : 3.5, 0, TAU); c.fill(); c.restore();
  },
  jester(L, st) {
    face(L, st, { noMouth: true, noEyes: true });
    c.fillStyle = '#111'; poly([20, 2, 25, 10, 20, 18, 15, 10]); c.fill();
    el(20, -3, 7, 7); fs('#111', 0);
    c.fillStyle = '#ff2a2a'; c.beginPath(); c.arc(22, -3, 2, 0, TAU); c.fill();
    c.beginPath(); c.moveTo(0, 12); c.quadraticCurveTo(18, 34, 34, 8); c.quadraticCurveTo(20, 22, 0, 12); c.closePath(); fs('#2a0a0a', 2.5);
    c.fillStyle = '#fff'; for (let i = 0; i < 5; i++) { poly([5 + i * 5.5, 15 + i * .6, 8 + i * 5.5, 15 + i * .2, 6.5 + i * 5.5, 20]); c.fill(); }
    const lobes = [[-12, -30, -54, -6, L.c1], [2, -34, -6, -78, L.c2], [16, -32, 48, -26, L.c1]];
    for (const [x, y, tx, ty, col] of lobes) {
      c.beginPath(); c.moveTo(x - 12, y + 4); c.quadraticCurveTo((x + tx) / 2 - 6, ty - 6, tx, ty); c.quadraticCurveTo((x + tx) / 2 + 8, (y + ty) / 2 + 8, x + 12, y + 2); c.closePath(); fs(col);
      el(tx, ty, 5.5, 5.5); fs('#ffd84a', 2.5);
    }
    rr(-28, -36, 60, 12, 5); fs(shade(L.c1, -.2), 3);
  },
  robot(L, st) {
    const k = L.kind;
    if (k !== 'heavy') { line([-6, -34, -10, -58], OL, 4); c.save(); glow(L.eye, 12); c.fillStyle = L.eye; c.beginPath(); c.arc(-10, -60, 5, 0, TAU); c.fill(); c.restore(); }
    if (k === 'heavy') { poly([-22, -32, -34, -56, -8, -36]); fs(L.c2, 3); poly([14, -34, 20, -60, 30, -30]); fs(L.c2, 3); }
    if (k === 'omega') { poly([-24, -30, -40, -62, -6, -36]); fs(L.c2, 3); poly([-4, -36, 4, -70, 14, -36]); fs(L.c2, 3); poly([16, -34, 32, -62, 30, -28]); fs(L.c2, 3); }
    const w = k === 'heavy' ? 66 : 60;
    rr(-28, -36, w, 66, k === 'omega' ? 20 : 10); c.fillStyle = L.c1; c.fill();
    c.save(); rr(-28, -36, w, 66, k === 'omega' ? 20 : 10); c.clip();
    c.fillStyle = shade(L.c1, -.25); c.fillRect(-28, -36, 10, 70);
    line([-18, -22, 30, -22], shade(L.c1, -.35), 2); line([-2, -36, -2, -22], shade(L.c1, -.35), 2);
    hilite(-2, -28, 14, 4);
    c.restore();
    rr(-28, -36, w, 66, k === 'omega' ? 20 : 10); fs(null);
    c.save(); glow(L.eye, 16); c.fillStyle = L.eye; rr(4, -12, w - 30, 12, 5); c.fill(); c.restore();
    rr(4, -12, w - 30, 12, 5); fs(null, 2.5);
    if (st.hurt) { c.fillStyle = '#111'; c.fillRect(12, -10, 12, 3); }
    for (let i = 0; i < 4; i++) line([8 + i * 6, 12, 8 + i * 6, 24], OL, 2.5);
    el(-10, 2, 7, 7); fs(L.c2, 3);
  },
  pharaoh(L, st) {
    const nem = () => { c.beginPath(); c.moveTo(-26, -24); c.lineTo(-48, 44); c.lineTo(-18, 46); c.lineTo(-8, 4); c.closePath(); };
    striped(nem, L.c1, L.c2, 9, .2);
    face(L, st, { noEar: true });
    const top = () => { c.beginPath(); c.moveTo(-30, 4); c.bezierCurveTo(-32, -50, 34, -50, 34, -14); c.lineTo(26, -14); c.bezierCurveTo(16, -26, -6, -24, -10, 6); c.closePath(); };
    striped(top, L.c1, L.c2, 9, 0);
    el(30, -30, 4, 7); fs(L.c1, 2.5);
    line([24, -1, 32, -3], '#111', 2.5);
    striped(() => { c.beginPath(); c.roundRect(16, 28, 9, 18, 3); }, L.c1, L.c2, 6, 1.57);
  },
  gasmask(L, st) {
    rr(-28, -34, 58, 66, 22); fs(L.c1);
    c.save(); rr(-28, -34, 58, 66, 22); c.clip(); c.fillStyle = shade(L.c1, -.25); c.fillRect(-28, -34, 10, 66); hilite(-6, -24, 12, 4); c.restore();
    c.beginPath(); c.moveTo(0, -26); c.quadraticCurveTo(34, -28, 37, 0); c.quadraticCurveTo(34, 26, 10, 30); c.quadraticCurveTo(-6, 0, 0, -26); c.closePath(); fs(L.c2);
    el(20, -8, 9.5, 10.5); fs('#1e2218');
    c.save(); glow(L.eye, 12); c.globalAlpha *= .55; c.fillStyle = L.eye; el(20, -8, 6.5, 7.5); c.fill(); c.restore();
    c.fillStyle = 'rgba(255,255,255,.55)'; el(17, -11, 2.5, 2); c.fill();
    rr(24, 8, 20, 22, 6); fs(shade(L.c2, -.2));
    for (let i = 0; i < 3; i++) line([28 + i * 5, 10, 28 + i * 5, 28], OL, 1.5);
    c.beginPath(); c.moveTo(26, 28); c.bezierCurveTo(10, 50, -20, 44, -26, 26); c.strokeStyle = OL; c.lineWidth = 10; c.stroke(); c.strokeStyle = L.c1; c.lineWidth = 6.5; c.stroke();
  },
  valk(L, st) {
    for (let i = 0; i < 5; i++) { el(-24 - i * 2.5, 10 + i * 10, 7.5, 7); fs(L.hair, 2.5); }
    face(L, st, { noBeard: true });
    line([30, -6, 33, -9], OL, 2);
    wing(-22, -26, .62, '#ffffff', 'feather', 0);
    dome(-30, 34, -56, -12, L.metal);
    rr(-31, -17, 67, 9, 3); fs(shade(L.metal, -.2), 3);
    c.save(); c.scale(-1, 1); wing(-26, -28, .5, '#ffffff', 'feather', 0); c.restore();
  },
  oni(L, st) {
    for (let i = 0; i < 7; i++) { poly([-20, -30 + i * 9, -50 + (i % 2) * 6, -36 + i * 12, -24, -18 + i * 9]); fs(L.hair, 2.5); }
    face(L, st, { noMouth: true });
    horn(-8, -30, 30, -1, -.25, '#efe6cf', 7);
    horn(16, -32, 30, 1, .3, '#efe6cf', 7);
    c.fillStyle = L.hair; poly([2, -20, 32, -16, 30, -9, 4, -12]); fs(L.hair, 2);
    poly([4, 10, 34, 8, 30, 24, 8, 26]); fs('#3a0a0a', 2.5);
    c.fillStyle = '#f4f0e0'; for (let i = 0; i < 5; i++) c.fillRect(7 + i * 5, 10, 3.5, 4);
    poly([6, 24, 9, 12, 12, 24]); fs('#f4f0e0', 2); poly([27, 22, 30, 10, 33, 22]); fs('#f4f0e0', 2);
  },
  alien(L, st) {
    c.beginPath(); c.moveTo(-6, 30); c.bezierCurveTo(-44, 26, -54, -62, 6, -60); c.bezierCurveTo(48, -58, 42, -6, 32, 10); c.quadraticCurveTo(22, 32, -6, 30); c.closePath(); fs(L.skin);
    c.save(); c.clip(); c.fillStyle = shade(L.skin, -.22); c.fillRect(-50, -70, 14, 110); hilite(-2, -42, 16, 6);
    for (let i = 0; i < 3; i++) line([-30 + i * 10, -40 + i * 4, -18 + i * 10, -30 + i * 5], shade(L.skin, -.25), 1.5);
    c.restore();
    c.save(); c.translate(19, -8); c.rotate(.45); el(0, 0, st.hurt ? 10 : 13, st.hurt ? 4 : 7.5); fs('#060608', 2); c.restore();
    c.fillStyle = 'rgba(255,255,255,.85)'; el(15, -12, 2.5, 1.6); c.fill();
    line([18, 18, 26, 17], OL, 2);
  },
  hood(L, st) {
    const c1 = L.c1;
    if (L.inner === 'exec') {
      face(L, st, { noEyes: true });
      c.beginPath(); c.moveTo(-28, 14); c.bezierCurveTo(-32, -46, 32, -48, 34, -12); c.lineTo(34, 10); c.quadraticCurveTo(6, 6, -28, 14); c.closePath(); fs(c1);
      c.save(); c.clip(); c.fillStyle = shade(c1, -.3); c.fillRect(-32, -50, 10, 70); hilite(-4, -28, 12, 4); c.restore();
      el(21, -6, 7, 5.5); fs('#050505', 2);
      c.fillStyle = st.ko ? '#555' : '#f4f0e0'; c.beginPath(); c.arc(22, -6, 2.5, 0, TAU); c.fill();
      c.setLineDash([3, 4]); line([-20, -8, 30, 4], shade(c1, .25), 1.5); c.setLineDash([]);
      return;
    }
    c.beginPath(); c.moveTo(-36, 42); c.bezierCurveTo(-44, -30, -12, -66, 10, -58); c.bezierCurveTo(38, -46, 42, -10, 40, 34); c.closePath(); fs(c1);
    c.save(); c.clip(); c.fillStyle = shade(c1, -.3); c.fillRect(-44, -70, 16, 120);
    for (let i = 0; i < 3; i++) line([-24 + i * 9, -40 + i * 6, -30 + i * 8, 30], shade(c1, -.25), 2);
    c.restore();
    c.fillStyle = '#040406'; el(19, -2, 17, 24, .12); c.fill();
    if (L.inner === 'skull') {
      el(21, -2, 12, 15); fs('#e8e2d0', 2.5);
      c.fillStyle = '#0a0a10'; el(24, -6, 4.5, 5); c.fill();
      c.save(); glow(L.eye, 12); c.fillStyle = L.eye; c.beginPath(); c.arc(24, -6, 2.2, 0, TAU); c.fill(); c.restore();
      for (let i = 0; i < 4; i++) line([16 + i * 4, 6, 16 + i * 4, 11], '#111', 1.5);
    } else {
      c.save(); glow(L.eye, 14); c.fillStyle = L.eye;
      poly([14, -8, 24, -6, 23, -3, 14, -5]); c.fill(); poly([26, -6, 33, -5, 32, -2, 26, -3]); c.fill();
      c.restore();
    }
  },
  knight(L, st) {
    c.beginPath(); c.moveTo(-4, -36); c.bezierCurveTo(-8, -76, -54, -66, -68, -30); c.bezierCurveTo(-48, -46, -28, -42, -18, -28); c.closePath(); fs(L.plume);
    line([-8, -40, -50, -46], shade(L.plume, -.3), 2);
    const m = L.metal;
    rr(-28, -40, 62, 74, 14); c.fillStyle = m; c.fill();
    c.save(); rr(-28, -40, 62, 74, 14); c.clip();
    c.fillStyle = shade(m, -.25); c.fillRect(-28, -40, 11, 80);
    c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(4, -40, 6, 80);
    c.fillStyle = '#08080a'; c.fillRect(4, -10, 34, 7); c.fillRect(20, -10, 5, 20);
    c.fillStyle = '#222'; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(8 + (i % 3) * 7, 14 + (i / 3 | 0) * 7, 1.8, 0, TAU); c.fill(); }
    c.restore();
    rr(-28, -40, 62, 74, 14); fs(null);
    if (L.eye) { c.save(); glow(L.eye, 12); c.fillStyle = L.eye; c.fillRect(10, -9, 18, 4); c.restore(); }
  },
  cyborg(L, st) {
    face(L, st, { noEyes: true });
    c.save(); rr(-26, -34, 56, 66, 22); c.clip();
    poly([4, -36, 34, -36, 34, 8, 14, 4, 2, -12]); fs(L.metal, 2.5);
    c.save(); glow(L.eye, 8); line([10, -28, 18, -20, 30, -20], L.eye, 1.5); line([8, -8, 14, 0], L.eye, 1.5); c.restore();
    c.restore();
    c.beginPath(); c.moveTo(-30, 6); c.bezierCurveTo(-36, -44, 10, -52, 14, -32); c.lineTo(4, -26); c.lineTo(-4, -34); c.lineTo(-14, -22); c.lineTo(-20, 6); c.closePath(); fs(L.hair);
    c.save(); glow(L.eye, 14); c.fillStyle = L.eye; c.beginPath(); c.arc(21, -6, st.hurt ? 2.5 : 4.5, 0, TAU); c.fill(); c.restore();
  },
  orc(L, st) {
    face(L, st, { noMouth: true });
    c.fillStyle = shade(L.skin, -.35); poly([0, -20, 34, -14, 32, -6, 2, -10]); c.fill();
    line([12, 18, 30, 16], OL, 2.5);
    poly([12, 22, 15, 6, 19, 21]); fs('#f4f0e0', 2); poly([25, 20, 29, 5, 31, 19]); fs('#f4f0e0', 2);
    dome(-28, 34, -54, -18, L.metal);
    for (const x of [-16, 2, 20]) { poly([x - 5, -38 + Math.abs(x) * .3, x, -60 + Math.abs(x) * .3, x + 5, -38 + Math.abs(x) * .3]); fs(shade(L.metal, .3), 2.5); }
    rr(-29, -22, 64, 7, 3); fs(shade(L.metal, -.25), 3);
  },
  witch(L, st) {
    for (let i = 0; i < 5; i++) line([-20 + i * 2, -20, -34 + i * 3, 46], L.hair, 5);
    face(L, st, { noNose: true, noBeard: true });
    c.beginPath(); c.moveTo(26, -8); c.lineTo(48, 12); c.lineTo(42, 16); c.lineTo(26, 12); c.closePath(); fs(L.skin, 3);
    c.fillStyle = shade(L.skin, -.3); c.beginPath(); c.arc(40, 8, 2.5, 0, TAU); c.fill();
    el(4, -30, 48, 9, -.08); fs(L.c1);
    c.beginPath(); c.moveTo(-24, -32); c.quadraticCurveTo(-8, -72, -40, -100); c.quadraticCurveTo(10, -76, 30, -34); c.closePath(); fs(L.c1);
    c.save(); c.clip(); c.fillStyle = L.c2; c.fillRect(-40, -46, 80, 9); c.restore();
    rr(-2, -46, 10, 9, 2); fs('#d8a93a', 2);
  },
  pumpkin(L, st) {
    rr(-3, -52, 8, 18, 3); fs('#5a6a2a', 3);
    const c1 = L.c1;
    el(-16, -2, 22, 32); fs(shade(c1, -.18));
    el(16, -2, 22, 32); fs(shade(c1, -.05));
    el(0, -2, 22, 34); fs(c1);
    c.save(); el(0, -2, 22, 34); c.clip(); hilite(-6, -22, 8, 5); c.restore();
    c.save(); glow(L.eye, 16); c.fillStyle = L.eye;
    const sq = st.hurt ? 3 : 0;
    poly([6, -6 + sq, 14, -18, 18, -6]); c.fill(); poly([22, -6 + sq, 30, -16, 33, -6]); c.fill();
    poly([2, 10, 8, 14, 12, 10, 16, 16, 20, 10, 24, 15, 28, 10, 34, 9, 30, 22, 6, 22]); c.fill();
    c.restore();
  },
  crown(L, st) {
    for (let i = 0; i < 6; i++) line([-18 + i * 2, -26, -32 + i * 2, 44 + (i % 2) * 6], L.hair, 6);
    face(L, st, { noBeard: true });
    if (L.kind === 'ice') {
      c.save(); glow('#bfefff', 12);
      poly([-24, -28, -20, -54, -12, -32, -4, -66, 4, -34, 12, -58, 18, -32, 26, -50, 30, -26]); fs('#d8f6ff', 3);
      c.restore();
    } else {
      poly([-24, -28, -22, -52, -12, -36, -2, -60, 8, -36, 18, -54, 30, -26]); fs('#2a1a3a', 3);
      c.save(); glow(L.eye, 14); c.fillStyle = L.eye; poly([-2, -48, 2, -42, -2, -36, -6, -42]); c.fill(); c.restore();
    }
  },
  dragon(L, st) {
    horn(-16, -26, 42, -1, -1.2, L.c2, 7);
    horn(-4, -32, 46, -1, -.85, L.c2, 7);
    c.beginPath(); c.moveTo(-30, 16); c.bezierCurveTo(-36, -36, 8, -46, 22, -22); c.lineTo(56, -8); c.quadraticCurveTo(64, 2, 56, 10); c.lineTo(22, 14); c.lineTo(32, 26); c.quadraticCurveTo(8, 36, -30, 16); c.closePath(); fs(L.skin);
    c.save(); c.clip(); c.fillStyle = shade(L.skin, -.22); c.fillRect(-40, -50, 14, 90);
    c.strokeStyle = shade(L.skin, -.3); c.lineWidth = 1.5;
    for (let i = 0; i < 8; i++) { c.beginPath(); c.arc(-18 + (i % 4) * 10, -18 + (i / 4 | 0) * 12, 4, 0, Math.PI); c.stroke(); }
    hilite(0, -26, 12, 4); c.restore();
    line([22, 12, 56, 9], OL, 2.5);
    c.fillStyle = '#fff'; for (let i = 0; i < 5; i++) { poly([26 + i * 6, 12, 29 + i * 6, 12, 27.5 + i * 6, 17]); c.fill(); }
    c.fillStyle = '#111'; c.beginPath(); c.arc(55, -2, 2, 0, TAU); c.fill();
    poly([4, -22, 26, -18, 22, -12, 6, -15]); fs(shade(L.skin, -.3), 2);
    c.save(); glow(L.eye, 12); c.fillStyle = L.eye; el(14, -11, 5, 3.5, .2); c.fill(); c.restore();
    c.fillStyle = '#111'; el(15, -11, 1.2, 3); c.fill();
  },
  demon(L, st) {
    horn(-12, -26, 48, -1, -.55, '#1e1618', 9);
    face(L, st, { noMouth: true, pointEar: true });
    horn(14, -28, 44, 1, .45, '#1e1618', 9);
    poly([6, 10, 34, 8, 30, 20, 10, 22]); fs('#2a0606', 2.5);
    poly([10, 10, 13, 10, 11.5, 17]); fs('#fff', 1.5); poly([26, 9, 29, 9, 27.5, 16]); fs('#fff', 1.5);
    poly([10, 26, 26, 26, 18, 44]); fs('#141414', 2.5);
  },
  elemental(L, st) {
    const t = (st.clk || 0), fire = L.kind === 'fire';
    const col = fire ? ['#ff4a1a', '#ffae2a', '#fff3a0'] : ['#2a5aff', '#8fd8ff', '#ffffff'];
    c.save(); glow(col[1], 22);
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI * .95 + i * (Math.PI * .95 / 8), w = Math.sin(t * .25 + i * 1.7) * 6, L2 = 26 + (i % 3) * 8 + w;
      const bx = Math.cos(a) * 22, by = Math.sin(a) * 28 - 4;
      c.beginPath(); c.moveTo(bx - 7, by); c.quadraticCurveTo(bx + Math.cos(a) * L2 * .6 - 4, by + Math.sin(a) * L2 * .6, bx + Math.cos(a) * L2 + w * .5, by + Math.sin(a) * L2 - 6);
      c.quadraticCurveTo(bx + Math.cos(a) * L2 * .5 + 5, by + Math.sin(a) * L2 * .5, bx + 7, by); c.closePath();
      c.fillStyle = col[i % 2]; c.fill();
    }
    if (!fire) for (let i = 0; i < 3; i++) { const a = t * .4 + i * 2.1; line([Math.cos(a) * 26, Math.sin(a) * 30, Math.cos(a) * 40 + 6, Math.sin(a) * 42 - 6, Math.cos(a) * 48, Math.sin(a) * 50 + 4], col[2], 2); }
    c.restore();
    rr(-24, -32, 52, 62, 22); fs(fire ? '#2a120c' : '#0e1838');
    c.save(); rr(-24, -32, 52, 62, 22); c.clip(); c.strokeStyle = col[1]; c.lineWidth = 3; c.globalAlpha *= .8;
    line([-6, -32, 0, -12, -8, 4, 2, 30], col[1], 2); c.restore();
    c.save(); glow(col[2], 14); c.fillStyle = col[2];
    poly([8, -8, 28, -5, 27, 0, 9, -2]); c.fill();
    if (!st.hurt) { poly([10, 14, 28, 12, 24, 17, 12, 18]); c.fill(); }
    c.restore();
  },
  vampire(L, st) {
    face(L, st, { noMouth: true, pointEar: true });
    c.beginPath(); c.moveTo(-30, 10); c.bezierCurveTo(-36, -46, 22, -50, 32, -26); c.lineTo(22, -22); c.lineTo(15, -30); c.lineTo(6, -21); c.bezierCurveTo(-8, -28, -18, -18, -20, 10); c.closePath(); fs(L.hair);
    c.save(); c.clip(); hilite(-8, -32, 14, 4); c.restore();
    line([12, 16, 27, 15], OL, 2.5);
    poly([14, 16, 17, 16, 15.5, 23]); fs('#fff', 1.5); poly([22, 15.5, 25, 15.5, 23.5, 22]); fs('#fff', 1.5);
  },
  golem(L, st) {
    const p = [-28, -24, -16, -38, 22, -36, 34, -18, 34, 18, 20, 32, -18, 32, -30, 14];
    poly(p); fs(L.skin);
    c.save(); poly(p); c.clip(); c.fillStyle = shade(L.skin, -.25); c.fillRect(-32, -40, 12, 80);
    c.fillStyle = '#5a7a3a'; el(-6, -34, 14, 6); c.fill(); el(-24, 20, 8, 10); c.fill();
    c.save(); glow(L.eye, 10); line([-12, -36, -4, -18, -14, -2, -6, 16], L.eye, 2); line([24, 18, 14, 28], L.eye, 2); c.restore();
    c.restore();
    poly(p); fs(null);
    rr(6, -12, 26, 9, 3); fs('#120a06', 2.5);
    c.save(); glow(L.eye, 14); c.fillStyle = L.eye; rr(10, -10, 18, 5, 2); c.fill(); c.restore();
    line([10, 18, 32, 17], OL, 3);
  },
  skullmask(L, st) {
    const cols = [L.c2, '#f2c24a', '#3a8ac8', '#e84a2a'];
    for (let i = 0; i < 8; i++) {
      const a = -Math.PI * .5 - .9 + i * .26;
      c.save(); c.translate(-6, -24); c.rotate(a + Math.PI / 2);
      el(0, -30, 7, 22); fs(cols[i % 4], 2.5); line([0, -10, 0, -50], shade(cols[i % 4], -.4), 1.5);
      c.restore();
    }
    face(L, st, { noMouth: true, noEyes: true });
    el(19, -4, 12, 11); fs(L.c1, 0);
    el(20, -4, 6.5, 6.5); fs('#050505', 0);
    c.save(); glow(L.c2, 10); c.fillStyle = L.c2; c.beginPath(); c.arc(21, -4, 2.3, 0, TAU); c.fill(); c.restore();
    c.fillStyle = L.c1; poly([26, 2, 31, 2, 29, 8]); c.fill();
    rr(6, 12, 26, 10, 4); fs(L.c1, 2);
    for (let i = 0; i < 5; i++) line([10 + i * 4.5, 12, 10 + i * 4.5, 22], '#111', 1.5);
    rr(-28, -24, 62, 7, 3); fs('#6a3a22', 2.5);
  },
  snakehair(L, st) {
    const t = (st.clk || 0) * .12;
    const snake = (x, y, a, len) => {
      const w = Math.sin(t + x * .3) * 8, ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len;
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo((x + ex) / 2 + w, (y + ey) / 2 - w, ex, ey);
      c.strokeStyle = OL; c.lineWidth = 10; c.stroke(); c.strokeStyle = L.hair; c.lineWidth = 6.5; c.stroke();
      el(ex, ey, 7, 5, a); fs(L.hair, 2.5);
      c.fillStyle = '#ffd84a'; c.beginPath(); c.arc(ex + Math.cos(a) * 2, ey + Math.sin(a) * 2 - 2, 1.5, 0, TAU); c.fill();
    };
    snake(-16, -20, -2.4, 36); snake(-20, -6, -2.9, 38); snake(-8, -28, -1.9, 34); snake(-18, 8, 2.8, 30);
    face(L, st, { noBeard: true });
    snake(2, -30, -1.3, 30); snake(14, -30, -.9, 26);
  },
  skull(L, st) {
    rr(-26, -38, 54, 50, 24); fs(L.c1);
    c.save(); rr(-26, -38, 54, 50, 24); c.clip(); c.fillStyle = shade(L.c1, -.22); c.fillRect(-26, -38, 9, 50); hilite(-4, -28, 12, 4); c.restore();
    rr(4, 4, 26, 24, 7); fs(L.c1);
    for (let i = 0; i < 5; i++) line([8 + i * 4.5, 8, 8 + i * 4.5, 20], '#111', 1.5);
    el(18, -10, 9, 10); fs('#08080c', 2);
    c.save(); glow(L.eye, 14); c.fillStyle = L.eye; c.beginPath(); c.arc(19, -10, 3.2, 0, TAU); c.fill(); c.restore();
    poly([27, -2, 32, 6, 25, 6]); fs('#08080c', 0);
    line([-10, -34, -4, -22, -10, -14], shade(L.c1, -.4), 1.5);
    poly([-24, -34, -22, -56, -12, -40, -2, -66, 8, -40, 18, -58, 28, -32]); fs(L.crown, 3);
    c.save(); glow(L.eye, 12); c.fillStyle = L.eye; c.beginPath(); c.arc(-2, -46, 3, 0, TAU); c.fill(); c.restore();
  },
  halo(L, st) {
    for (let i = 0; i < 6; i++) line([-16 + i * 2, -28, -30 - i * 2, 30 + (i % 2) * 8], L.hair, 6);
    face(L, st, { noBeard: true });
    c.beginPath(); c.moveTo(-28, 0); c.bezierCurveTo(-34, -44, 22, -50, 30, -26); c.lineTo(18, -26); c.bezierCurveTo(6, -34, -14, -26, -18, 0); c.closePath(); fs(L.hair);
    c.save(); glow('#fff2b0', 18); c.strokeStyle = '#ffd84a'; c.lineWidth = 5; el(0, -56, 28, 7); c.stroke(); c.restore();
  },
  squid(L, st) {
    const t = (st.clk || 0) * .1;
    el(-14, -22, 32, 30, -.35); fs(shade(L.skin, -.08));
    c.save(); el(-14, -22, 32, 30, -.35); c.clip(); c.fillStyle = shade(L.skin, .25); for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(-30 + (i * 13 % 34), -40 + (i * 9 % 30), 3, 0, TAU); c.fill(); } c.restore();
    rr(-8, -26, 42, 40, 16); fs(L.skin);
    for (let i = 0; i < 5; i++) {
      const x = 0 + i * 7, w = Math.sin(t * 3 + i) * 7;
      c.beginPath(); c.moveTo(x, 8); c.bezierCurveTo(x + w, 26, x - w, 34, x + 4 + w, 48 - (i % 2) * 6);
      c.strokeStyle = OL; c.lineWidth = 9; c.stroke(); c.strokeStyle = shade(L.skin, -.08); c.lineWidth = 6; c.stroke();
    }
    c.save(); glow(L.eye, 12); c.fillStyle = L.eye; el(22, -12, 6.5, 5); c.fill(); c.restore();
    c.fillStyle = '#111'; c.fillRect(20.5, -16, 3, 8);
  }
};

// ---------------------------------------------------------------- public API
const LOOKS = window.LOOKS = {
  SCALE: 1.2,
  shade,
  head(ctx, C, st) { c = ctx; const L = C.look, fn = H[L.head] || H.monk; c.lineCap = 'round'; c.lineJoin = 'round'; fn(L, st || {}); c.shadowBlur = 0; },
  // things drawn behind the whole body: capes, wings, tails, collars
  back(ctx, C, f, J, pal) {
    c = ctx; const acc = C.acc || [];
    const sway = Math.sin((f.clk || 0) * .08) * 5 - (f.vx || 0) * f.facing * 1.6;
    if (acc.includes('wings')) {
      const kind = C.look.wingKind || (C.look.head === 'demon' || C.look.head === 'dragon' ? 'bat' : pal.wing === 'energy' ? 'energy' : 'feather');
      const col = pal.wing === 'energy' ? pal.glow : (pal.wing || '#fff');
      const flap = Math.sin((f.clk || 0) * .1);
      c.save(); c.translate(J.hip[0], J.hip[1]); c.rotate(J.lean);
      wing(-14, -44, .95, col, kind, flap); wing(-4, -46, .8, shade(col, -.15), kind, flap * .8);
      c.restore();
    }
    if (acc.includes('cape')) {
      const n = J.neck, h = J.hip, col = pal.cape || pal.acc, inner = pal.capeIn || shade(col, -.3);
      const bx = h[0] - 26 - sway - Math.sin(J.lean) * 30, by = h[1] + 52;
      c.beginPath(); c.moveTo(n[0] - 12, n[1] + 2); c.quadraticCurveTo(bx - 14, (n[1] + by) / 2, bx - 10, by);
      c.quadraticCurveTo(bx + 14, by + 8 + Math.sin((f.clk || 0) * .13) * 4, bx + 30, by - 4); c.quadraticCurveTo(h[0] - 4, (n[1] + by) / 2, n[0] + 6, n[1] + 4); c.closePath();
      c.fillStyle = inner; c.fill(); c.lineWidth = 3.5; c.strokeStyle = OL; c.stroke();
      c.save(); c.clip(); c.fillStyle = col; c.beginPath(); c.moveTo(n[0] - 12, n[1]); c.quadraticCurveTo(bx - 14, (n[1] + by) / 2, bx - 10, by + 10); c.lineTo(bx + 4, by + 10); c.quadraticCurveTo(bx, (n[1] + by) / 2, n[0], n[1]); c.closePath(); c.fill(); c.restore();
    }
    if (acc.includes('tail')) {
      const h = J.hip, s = Math.sin((f.clk || 0) * .09) * 10, col = pal.tail || pal.hand || pal.torso;
      c.beginPath(); c.moveTo(h[0] - 14, h[1] - 2); c.bezierCurveTo(h[0] - 50, h[1] + 10 + s, h[0] - 60, h[1] + 50, h[0] - 86 - s, h[1] + 40 + s);
      c.strokeStyle = OL; c.lineWidth = 15; c.stroke(); c.strokeStyle = col; c.lineWidth = 10; c.stroke();
      if (C.look.head === 'dragon') { c.save(); c.translate(h[0] - 86 - s, h[1] + 40 + s); poly([0, -8, -16, 0, 0, 8, -4, 0]); fs(pal.acc, 2.5); c.restore(); }
      else { el(h[0] - 88 - s, h[1] + 40 + s, 10, 7, .4); fs(col, 3); }
    }
    if (acc.includes('collar')) {
      const n = J.neck;
      poly([n[0] - 6, n[1] + 6, n[0] - 34, n[1] - 44, n[0] - 6, n[1] - 26, n[0] + 4, n[1] - 4]); fs(pal.capeIn || '#8e1f2a', 3);
    }
  },
  // drawn after the torso (and before the head)
  front(ctx, C, f, J, pal) {
    c = ctx; const acc = C.acc || [];
    if (acc.includes('scarf')) {
      const n = J.neck, w = Math.sin((f.clk || 0) * .2) * 5 - (f.vx || 0) * f.facing * 1.2, col = pal.scarf || pal.acc;
      c.beginPath(); c.moveTo(n[0] - 6, n[1] + 2); c.quadraticCurveTo(n[0] - 30, n[1] + w, n[0] - 58, n[1] - 4 + w * 1.6); c.lineTo(n[0] - 54, n[1] + 8 + w * 1.4); c.quadraticCurveTo(n[0] - 30, n[1] + 10 + w, n[0] - 4, n[1] + 10); c.closePath(); fs(shade(col, -.15), 3);
      rr(n[0] - 16, n[1] - 4, 34, 15, 7); fs(col, 3);
    }
    if (acc.includes('beads')) {
      c.save(); c.translate(J.hip[0], J.hip[1]); c.rotate(J.lean);
      for (let i = 0; i < 9; i++) { const a = .35 + i * .28; el(-2 + Math.sin(a) * 18, -50 + (1 - Math.cos(a)) * 14 + i * 2.2, 3.4, 3.4); fs('#6a3a1e', 1.5); }
      c.restore();
    }
  },
  // big shoulder pads on the front shoulder, drawn over the front arm
  pads(ctx, C, J, pal) {
    c = ctx; if (!(C.acc || []).includes('pads')) return;
    const s = J.fs;
    c.save(); c.translate(s[0], s[1]); c.rotate(J.lean);
    poly([-16, -8, 18, -12, 22, 8, -14, 12]); fs(pal.acc, 3);
    poly([-12, -10, -6, -26, 0, -11]); fs('#d8d8dc', 2.5); poly([4, -12, 10, -28, 14, -12]); fs('#d8d8dc', 2.5);
    c.restore();
  },
  // extra torso styles: drawn inside the clipped torso (origin = hip, rotated by lean)
  torso(ctx, body, p, T) {
    c = ctx;
    switch (body) {
      case 'gi':
        c.fillStyle = shade(p.torso, -.12); poly([-8, -T - 7, 24, -T - 7, 24, 8, 4, 8]); c.fill();
        line([-6, -T - 6, 14, -T + 26, 22, 6], OL, 2.5);
        c.fillStyle = p.acc; c.fillRect(-22, -6, 46, 8); c.fillStyle = shade(p.acc, -.3); c.fillRect(8, -7, 8, 10);
        break;
      case 'tank':
        c.fillStyle = p.skin; poly([-6, -T - 8, 24, -T - 8, 24, -T + 6, 12, -T + 10, 2, -T + 4]); c.fill();
        line([2, -T + 4, 12, -T + 10, 24, -T + 6], OL, 2.5);
        c.fillStyle = p.acc; c.fillRect(-22, -2, 46, 6); c.fillStyle = '#c9a24a'; c.fillRect(8, -2, 7, 6);
        break;
      case 'fur':
        c.fillStyle = p.acc; poly([-24, -T - 8, 26, -T - 8, 26, -T + 6, 18, -T + 2, 12, -T + 10, 4, -T + 2, -4, -T + 10, -12, -T + 2, -18, -T + 10, -24, -T + 4]); c.fill();
        c.fillStyle = '#4a3020'; c.fillRect(-22, -4, 46, 8); c.fillStyle = '#c9a24a'; rr(6, -5, 10, 10, 2); c.fill();
        break;
      case 'cloak':
        c.fillStyle = p.acc; c.fillRect(8, -T - 4, 9, T + 14);
        line([8, -T - 4, 8, 10], OL, 2); c.fillStyle = shade(p.torso, -.3); c.fillRect(-22, -4, 46, 5);
        break;
      case 'royal':
        c.fillStyle = p.acc; c.fillRect(6, -T - 6, 8, T + 16); c.fillRect(-22, -6, 46, 6);
        c.fillStyle = shade(p.acc, .4); for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(10, -T + 8 + i * 13, 2.5, 0, TAU); c.fill(); }
        break;
      case 'plate':
        c.fillStyle = shade(p.torso, .2); poly([-4, -T, 22, -T, 22, -T + 30, 8, -T + 38, -4, -T + 30]); c.fill();
        line([9, -T, 9, -T + 36], shade(p.torso, -.35), 2);
        c.fillStyle = p.acc; c.fillRect(-22, -6, 46, 7);
        c.fillStyle = shade(p.torso, -.3); for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(-14 + i * 11, -T + 4, 1.8, 0, TAU); c.fill(); }
        break;
      case 'wraps':
        for (let i = 0; i < 8; i++) line([-26, -T - 6 + i * 9, 26, -T + 2 + i * 9 + (i % 2 ? 4 : -4)], shade(p.torso, -.28), 2);
        break;
      case 'robot':
        c.fillStyle = shade(p.torso, -.2); c.fillRect(-22, -T + 30, 46, 4); c.fillRect(-22, -10, 46, 4);
        c.save(); c.shadowColor = p.glow; c.shadowBlur = 14; c.fillStyle = p.acc; c.beginPath(); c.arc(6, -T + 16, 7, 0, TAU); c.fill(); c.restore();
        c.beginPath(); c.arc(6, -T + 16, 7, 0, TAU); c.strokeStyle = OL; c.lineWidth = 2.5; c.stroke();
        c.fillStyle = shade(p.torso, .4); for (const [x, y] of [[-14, -T + 2], [18, -T + 2], [-14, -16], [18, -16]]) { c.beginPath(); c.arc(x, y, 1.8, 0, TAU); c.fill(); }
        break;
      case 'cyber':
        c.save(); c.shadowColor = p.acc; c.shadowBlur = 10;
        line([-16, -T + 2, 4, -T + 18, 4, -16, 18, -6], p.acc, 2.5); line([20, -T + 4, 12, -T + 22], p.acc, 2);
        c.fillStyle = p.acc; c.fillRect(-22, -4, 46, 3);
        c.restore();
        break;
      case 'tribal':
        c.fillStyle = p.acc; for (let i = 0; i < 3; i++) poly([-8 + i * 9, -T + 8, -2 + i * 9, -T + 26, -10 + i * 9, -T + 26]), c.fill();
        for (let i = 0; i < 6; i++) { c.fillStyle = '#efe6cf'; el(-14 + i * 6.5, -T + 4 + Math.abs(i - 2.5) * 2, 2.5, 4); c.fill(); }
        c.fillStyle = '#6a3a22'; c.fillRect(-22, -4, 46, 14);
        break;
      case 'scales':
        c.fillStyle = p.acc; poly([0, -T + 4, 22, -T + 4, 22, 8, 4, 8]); c.fill();
        c.strokeStyle = shade(p.torso, -.32); c.lineWidth = 1.5;
        for (let i = 0; i < 12; i++) { c.beginPath(); c.arc(-16 + (i % 3) * 8, -T + 6 + (i / 3 | 0) * 12, 4, 0, Math.PI); c.stroke(); }
        c.strokeStyle = shade(p.acc, -.3); for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(2, -T + 12 + i * 10); c.lineTo(22, -T + 12 + i * 10); c.stroke(); }
        break;
      case 'stone':
        c.save(); c.shadowColor = p.acc; c.shadowBlur = 10;
        line([-12, -T, -2, -T + 18, -10, -T + 30, 2, -8], p.acc, 2.5); line([14, -T + 6, 8, -T + 24, 18, -10], p.acc, 2);
        c.restore();
        c.fillStyle = 'rgba(0,0,0,.18)'; el(-8, -T + 12, 8, 6); c.fill(); el(14, -14, 7, 5); c.fill();
        break;
    }
  },
  // long garments drawn behind the torso box (robes/cloaks reach the knees)
  skirt(ctx, body, p) {
    c = ctx;
    if (body !== 'cloak' && body !== 'royal') return false;
    c.fillStyle = p.torsoD; poly([-22, -6, 25, -6, 34, 56, -30, 58]); fs(p.torsoD);
    c.fillStyle = body === 'royal' ? p.acc : p.torso; poly([6, -6, 14, -6, 24, 56, 12, 56]); c.fill();
    return true;
  },
  portraits: {},
  portrait(C) {
    if (this.portraits[C.id]) return this.portraits[C.id];
    const cv = document.createElement('canvas'); cv.width = 150; cv.height = 150;
    const x = cv.getContext('2d'); x.translate(68, 88); x.scale(1.5, 1.5);
    this.head(x, C, { clk: 0 });
    return (this.portraits[C.id] = cv.toDataURL());
  }
};
})();
