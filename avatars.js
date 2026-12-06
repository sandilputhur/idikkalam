/* IDIKKALAM avatars: fighter portraits (free once the fighter is unlocked), animated avatars and animated frames (bought with coins).
   Everything is drawn procedurally in a 128x128 unit box: avatar circle radius 50, frame ring 50..64. */
const AV = (() => {
  const TAU = Math.PI * 2, OLc = '#141418';
  const H = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const sin = Math.sin, cos = Math.cos;
  function circ(c, x, y, r, f, s, w) { c.beginPath(); c.arc(x, y, r, 0, TAU); if (f) { c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = w || 2; c.stroke(); } }
  function ell(c, x, y, rx, ry, f, s, w, rot) { c.beginPath(); c.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), rot || 0, 0, TAU); if (f) { c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = w || 2; c.stroke(); } }
  function poly(c, p, f, s, w) { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); if (f) { c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = w || 2; c.lineJoin = 'round'; c.stroke(); } }
  function bg(c, a, b, y) { const g = c.createRadialGradient(0, y == null ? -12 : y, 4, 0, 0, 62); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(-64, -64, 128, 128); }
  function flame(c, x, y, w, h, col, ang) { c.save(); c.translate(x, y); if (ang) c.rotate(ang); c.beginPath(); c.moveTo(-w, 0); c.quadraticCurveTo(-w * .9, -h * .55, 0, -h); c.quadraticCurveTo(w * .9, -h * .55, w, 0); c.quadraticCurveTo(0, w * .7, -w, 0); c.fillStyle = col; c.fill(); c.restore(); }
  function glow(c, col, b) { c.shadowColor = col; c.shadowBlur = b; }
  function bolt(c, x0, y0, x1, y1, seed, col, w, jit) {
    const n = 7, pts = [[x0, y0]]; for (let i = 1; i < n; i++) { const k = i / n; pts.push([x0 + (x1 - x0) * k + (H(seed + i) - .5) * (jit || 14), y0 + (y1 - y0) * k + (H(seed + i + 50) - .5) * (jit || 14)]); } pts.push([x1, y1]);
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; glow(c, col, 10);
    for (const [cc, ww] of [[col, w], ['#fff', w * .4]]) { c.strokeStyle = cc; c.lineWidth = ww; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (const p of pts) c.lineTo(p[0], p[1]); c.stroke(); }
    c.restore();
  }
  function eyeBlink(t, per, off) { const p = (t + (off || 0)) % per; return p > per - .14 ? .12 : 1; }
  function embers(c, t, n, col, spd, seed) { for (let i = 0; i < n; i++) { const ph = (t * spd * (.6 + H(i + seed) * .8) + H(i + seed + 7)) % 1, x = -46 + H(i + seed + 3) * 92 + sin(t * 2 + i) * 3, y = 52 - ph * 108; c.globalAlpha = 1 - ph; circ(c, x, y, 1 + (1 - ph) * 2.2, typeof col === 'function' ? col(i) : col); } c.globalAlpha = 1; }

  // ------------------------------------------------------------ animated avatars
  const AVATARS = [
    { id: 'blazefist', name: 'Blazing Fist', price: 10000, draw(c, t) {
      bg(c, '#a3260c', '#1e0402', 20);
      for (let i = 0; i < 11; i++) { const ph = (t * 1.3 + H(i)) % 1; flame(c, -45 + i * 9 + sin(t * 3 + i) * 2, 52 - ph * 30, 7, 26 + 20 * (1 - ph), i % 2 ? '#ff8a2a' : '#ffd34a'); }
      embers(c, t, 14, '#ffd34a', .7, 1);
      const b = sin(t * 4) * 3; c.save(); c.translate(0, b);
      c.save(); glow(c, '#ff7a1a', 22); c.fillStyle = '#e8b083'; c.beginPath(); c.roundRect(-22, -12, 44, 40, 12); c.fill(); c.restore();
      c.lineWidth = 3.5; c.strokeStyle = OLc; c.beginPath(); c.roundRect(-22, -12, 44, 40, 12); c.stroke();
      for (let i = 0; i < 4; i++) { ell(c, -15 + i * 10, -12, 6, 7, '#f0c096', OLc, 3); }
      ell(c, -22, 8, 8, 12, '#e0a676', OLc, 3, -.3);
      c.strokeStyle = '#b87a52'; c.lineWidth = 2; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-10 + i * 10, -4); c.lineTo(-10 + i * 10, 6); c.stroke(); }
      rrectS(c, -20, 26, 40, 12, '#c03a2a'); c.restore();
    } },
    { id: 'frostwolf', name: 'Frost Wolf', price: 11000, draw(c, t) {
      bg(c, '#3a7ab0', '#08162a');
      for (let i = 0; i < 20; i++) { const x = ((H(i) * 110 + t * 6 * (.4 + H(i + 9)) + sin(t + i) * 4) % 110) - 55, y = ((H(i + 3) * 120 + t * 16 * (.6 + H(i))) % 120) - 60; circ(c, x, y, .8 + H(i + 2) * 1.8, '#ffffffcc'); }
      const b = sin(t * 1.5) * 1.5; c.save(); c.translate(0, 6 + b);
      poly(c, [-30, -6, -28, -40, -10, -22, 10, -22, 28, -40, 30, -6, 28, 14, 12, 32, 0, 36, -12, 32, -28, 14], '#c8d2e0', OLc, 3.5);
      poly(c, [-22, -12, -24, -32, -13, -22], '#8a96aa'); poly(c, [22, -12, 24, -32, 13, -22], '#8a96aa');
      poly(c, [-14, 10, 0, 4, 14, 10, 10, 30, 0, 34, -10, 30], '#eef2f8', OLc, 2.5);
      ell(c, 0, 24, 5, 3.5, '#1a1a22');
      const bl = eyeBlink(t, 3.4);
      c.save(); glow(c, '#7fe8ff', 12); for (const s of [-1, 1]) ell(c, s * 12, -2, 6, 4 * bl, '#7fe8ff', null, 0, s * .25); c.restore();
      for (const s of [-1, 1]) ell(c, s * 12, -2, 1.6, 3 * bl, '#0a2a3a');
      const ph = (t % 2.4) / 2.4; if (ph < .6) { c.globalAlpha = .6 * (1 - ph / .6); circ(c, 4 + ph * 20, 38 + ph * 4, 4 + ph * 14, '#ffffff'); c.globalAlpha = 1; }
      c.restore();
    } },
    { id: 'toxicskull', name: 'Toxic Skull', price: 12000, draw(c, t) {
      bg(c, '#3a8a1a', '#061404');
      for (let i = 0; i < 12; i++) { const ph = (t * .5 * (.6 + H(i)) + H(i + 4)) % 1; c.globalAlpha = 1 - ph; circ(c, -40 + H(i + 1) * 80 + sin(t * 2 + i) * 4, 50 - ph * 100, 2 + H(i + 2) * 4, null, '#b6ff6a', 1.5); } c.globalAlpha = 1;
      const b = sin(t * 2) * 3, jaw = Math.max(0, sin(t * 3)) * 4; c.save(); c.translate(0, b);
      circ(c, 0, -8, 27, '#ece4cf', OLc, 3.5);
      rrectS(c, -15, 10 + jaw, 30, 16, '#ddd4bd'); c.strokeStyle = '#1a140e'; c.lineWidth = 1.6; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(-10 + i * 5, 12 + jaw); c.lineTo(-10 + i * 5, 24 + jaw); c.stroke(); }
      const pg = .6 + .4 * sin(t * 4);
      c.save(); glow(c, '#8aff4a', 16 * pg); ell(c, -10, -6, 7, 8, '#0c1a08'); ell(c, 10, -6, 7, 8, '#0c1a08'); circ(c, -10, -5, 3 * pg + 1, '#8aff4a'); circ(c, 10, -5, 3 * pg + 1, '#8aff4a'); c.restore();
      poly(c, [0, 4, -4, 10, 4, 10], '#1a140e');
      for (const s of [-1, 1]) { const ph = (t * .8 + (s > 0 ? .5 : 0)) % 1; ell(c, s * 10, 2 + ph * 26, 1.8, 3, '#8aff4acc'); }
      c.restore();
    } },
    { id: 'cybereye', name: 'Cyber Eye', price: 13000, draw(c, t) {
      bg(c, '#123040', '#02060a');
      c.strokeStyle = 'rgba(60,220,255,.22)'; c.lineWidth = 1; const o = (t * 14) % 10;
      for (let i = -6; i <= 6; i++) { c.beginPath(); c.moveTo(i * 10, -60); c.lineTo(i * 10, 60); c.stroke(); c.beginPath(); c.moveTo(-60, i * 10 + o); c.lineTo(60, i * 10 + o); c.stroke(); }
      circ(c, 0, 0, 34, '#4a525e', OLc, 3.5); circ(c, 0, 0, 28, '#2a3038');
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; circ(c, cos(a) * 31, sin(a) * 31, 1.8, '#9aa4b2'); }
      const bl = eyeBlink(t, 4.2, 1.3); c.save(); c.beginPath(); c.ellipse(0, 0, 25, 17 * bl, 0, 0, TAU); c.clip();
      c.fillStyle = '#e8f6ff'; c.fillRect(-26, -18, 52, 36);
      const ix = sin(t * 1.3) * 9, iy = cos(t * .9) * 3;
      c.save(); glow(c, '#2ad8ff', 14); circ(c, ix, iy, 12, '#1aa8e0'); c.restore(); circ(c, ix, iy, 12, null, '#0a4a6a', 2);
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + t; c.strokeStyle = '#7fe8ff'; c.lineWidth = 1; c.beginPath(); c.moveTo(ix + cos(a) * 6, iy + sin(a) * 6); c.lineTo(ix + cos(a) * 11, iy + sin(a) * 11); c.stroke(); }
      circ(c, ix, iy, 5, '#05121a'); circ(c, ix - 3, iy - 3, 2, '#fff'); c.restore();
      const sy = sin(t * 2.2) * 34; c.save(); glow(c, '#ff2a3a', 10); c.strokeStyle = '#ff4a5a'; c.lineWidth = 2; c.beginPath(); c.moveTo(-50, sy); c.lineTo(50, sy); c.stroke(); c.restore();
    } },
    { id: 'ninja', name: 'Shadow Ninja', price: 14000, draw(c, t) {
      bg(c, '#24245a', '#05050f', -30);
      c.save(); glow(c, '#fff6c8', 16); circ(c, 24, -28, 11, '#f4f0d8'); c.restore();
      for (let i = 0; i < 3; i++) { const x = ((t * 8 + i * 40) % 130) - 65; ell(c, x, -40 + i * 12, 16, 3, 'rgba(180,180,220,.25)'); }
      const w = sin(t * 5);
      c.lineCap = 'round'; for (const [k, dy] of [[0, 0], [1, 6]]) { c.strokeStyle = OLc; c.lineWidth = 8; c.beginPath(); c.moveTo(-24, -6); c.bezierCurveTo(-36, -4 + dy, -42, 4 + dy + w * 5, -52, 6 + dy + w * 9 * (k + 1) * .6); c.stroke(); c.strokeStyle = '#d8262e'; c.lineWidth = 5; c.stroke(); }
      circ(c, 0, 8, 31, '#1c1c24', OLc, 3.5);
      rrectS(c, -24, -4, 48, 14, '#e8b083');
      const bl = eyeBlink(t, 3, .4);
      for (const s of [-1, 1]) { ell(c, s * 10, 3, 6, 4 * bl, '#fff'); ell(c, s * 10 + sin(t * .8) * 2, 3, 2.4, 2.6 * bl, '#111'); }
      c.strokeStyle = '#111'; c.lineWidth = 2.5; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 4, -2); c.lineTo(s * 16, -4); c.stroke(); }
      rrectS(c, -30, -14, 60, 8, '#d8262e'); circ(c, 0, -10, 4, '#c8ccd4', OLc, 1.5);
    } },
    { id: 'ghost', name: 'Phantom', price: 14500, draw(c, t) {
      bg(c, '#4a2a7a', '#0c0418');
      for (let i = 0; i < 10; i++) { const a = H(i) * TAU + t * .3, r = 30 + H(i + 1) * 20, tw = .5 + .5 * sin(t * 3 + i * 2); c.globalAlpha = tw; circ(c, cos(a) * r, sin(a) * r, 1.4, '#e8d8ff'); } c.globalAlpha = 1;
      const f = sin(t * 1.6) * 5; c.save(); c.translate(0, f);
      c.save(); glow(c, '#c8a8ff', 20); c.beginPath(); c.moveTo(-26, 30); c.lineTo(-26, -4); c.arc(0, -4, 26, Math.PI, 0); c.lineTo(26, 30);
      for (let i = 0; i <= 8; i++) { const x = 26 - i * 6.5; c.lineTo(x, 30 + (i % 2 ? 6 : 0) + sin(t * 5 + i) * 3); }
      c.closePath(); c.fillStyle = 'rgba(248,244,255,.95)'; c.fill(); c.restore();
      const bl = eyeBlink(t, 2.8);
      ell(c, -9, -4, 5, 7 * bl, '#1a1028'); ell(c, 9, -4, 5, 7 * bl, '#1a1028'); ell(c, 0, 12, 4, 6 + sin(t * 3) * 2, '#1a1028');
      ell(c, -16, 6, 4, 2.5, 'rgba(255,140,200,.5)'); ell(c, 16, 6, 4, 2.5, 'rgba(255,140,200,.5)');
      c.restore();
    } },
    { id: 'oni', name: 'Oni Mask', price: 15000, draw(c, t) {
      bg(c, '#5a0c0c', '#100202');
      for (let i = 0; i < 6; i++) { const ph = (t * .25 + i / 6) % 1; c.globalAlpha = .35 * (1 - ph); circ(c, -30 + H(i) * 60 + sin(t + i) * 6, 50 - ph * 100, 10 + ph * 12, '#6a6a70'); } c.globalAlpha = 1;
      for (const s of [-1, 1]) poly(c, [s * 16, -24, s * 30, -50, s * 34, -46, s * 28, -20], '#f0e6cc', OLc, 3);
      poly(c, [-30, -22, 30, -22, 34, 4, 26, 30, 12, 40, -12, 40, -26, 30, -34, 4], '#c8202a', OLc, 3.5);
      c.strokeStyle = '#7a0e14'; c.lineWidth = 2; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 6, -18); c.quadraticCurveTo(s * 2, -8, s * 6, 0); c.stroke(); }
      for (const s of [-1, 1]) poly(c, [s * 4, -12, s * 26, -18, s * 24, -10, s * 6, -6], '#1a0a0a');
      const p = .6 + .4 * sin(t * 3);
      c.save(); glow(c, '#ffd84a', 14 * p); for (const s of [-1, 1]) ell(c, s * 13, -2, 6, 4, '#ffe070'); c.restore();
      for (const s of [-1, 1]) ell(c, s * 13, -2, 1.6, 3.4, '#3a0a0a');
      poly(c, [-6, 6, 6, 6, 0, 14], '#8a1418');
      poly(c, [-18, 22, 18, 22, 14, 32, -14, 32], '#2a0808', OLc, 2);
      for (const s of [-1, 1]) { poly(c, [s * 14, 22, s * 10, 22, s * 12, 32], '#fff'); poly(c, [s * 6, 32, s * 2, 32, s * 4, 25], '#fff'); }
    } },
    { id: 'tiger', name: 'Roaring Tiger', price: 16000, draw(c, t) {
      bg(c, '#b0620e', '#2a1002');
      const ph = (t % 3.2) / 3.2, op = ph > .55 && ph < .9 ? sin((ph - .55) / .35 * Math.PI) : 0;
      for (const s of [-1, 1]) { circ(c, s * 24, -26, 10, '#e8862a', OLc, 3); circ(c, s * 24, -26, 5, '#f8e0c0'); }
      ell(c, 0, 2, 33, 31, '#ef8a26', OLc, 3.5);
      c.strokeStyle = '#1a0e06'; c.lineWidth = 3.5; c.lineCap = 'round';
      for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(s * (30 - i), -6 + i * 9); c.lineTo(s * (20 - i * 2), -2 + i * 9); c.stroke(); } }
      for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-6 + i * 6, -28); c.lineTo(-4 + i * 4, -18); c.stroke(); }
      ell(c, 0, 18, 18, 13 + op * 5, '#f8ecdc');
      const bl = eyeBlink(t, 3.6, .2);
      for (const s of [-1, 1]) { ell(c, s * 12, -6, 6, 4.5 * bl, '#c8e83a', OLc, 1.5); ell(c, s * 12, -6, 1.6, 4 * bl, '#111'); }
      poly(c, [-6, 6, 6, 6, 0, 12], '#d06070', OLc, 1.5);
      if (op > .05) { ell(c, 0, 20 + op * 4, 11, 4 + op * 10, '#6a0e14', OLc, 2); for (const s of [-1, 1]) { poly(c, [s * 8, 16, s * 4, 16, s * 6, 16 + 6 * op], '#fff'); poly(c, [s * 8, 24 + op * 14, s * 4, 24 + op * 14, s * 6, 18 + op * 12], '#fff'); } }
      else { c.strokeStyle = OLc; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 12); c.lineTo(0, 18); c.moveTo(-7, 21); c.quadraticCurveTo(0, 18, 7, 21); c.stroke(); }
      c.strokeStyle = '#fff'; c.lineWidth = 1.2; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(s * 12, 14 + i * 3); c.lineTo(s * 30, 10 + i * 5); c.stroke(); }
    } },
    { id: 'kathakali', name: 'Kathakali', price: 17000, draw(c, t) {
      bg(c, '#0e4a32', '#02120c');
      c.save(); c.translate(0, 4); const sp = t * .4;
      c.beginPath(); c.arc(0, -4, 46, Math.PI * 1.02, Math.PI * 1.98); c.lineTo(0, -4); c.closePath(); c.fillStyle = '#d8a93a'; c.fill(); c.lineWidth = 3; c.strokeStyle = OLc; c.stroke();
      for (let i = 0; i < 13; i++) { const a = Math.PI * (1.06 + i * .068), r = 40; c.save(); glow(c, '#ffe070', 6 * (.5 + .5 * sin(t * 4 + i))); circ(c, cos(a) * r, -4 + sin(a) * r, 3.2, i % 2 ? '#d02030' : '#2a9a4a', OLc, 1); c.restore(); }
      c.beginPath(); c.arc(0, -4, 32, Math.PI, 0); c.lineTo(0, -4); c.closePath(); c.fillStyle = '#c8202a'; c.fill(); c.stroke();
      for (let i = 0; i < 8; i++) { const a = Math.PI * (1.08 + i * .12); c.strokeStyle = '#ffd84a'; c.lineWidth = 2; c.beginPath(); c.moveTo(cos(a) * 12, -4 + sin(a) * 12); c.lineTo(cos(a) * 30, -4 + sin(a) * 30); c.stroke(); }
      void sp;
      c.lineWidth = 9; c.strokeStyle = '#f8f4ec'; c.beginPath(); c.ellipse(0, 10, 25, 25, 0, .05 * Math.PI, .95 * Math.PI); c.stroke();
      c.fillStyle = '#f8f4ec'; for (let i = 0; i < 9; i++) { const a = Math.PI * (.08 + i * .105); circ(c, cos(a) * 30, 10 + sin(a) * 30, 3.4, '#f8f4ec'); }
      ell(c, 0, 8, 22, 24, '#2e9a3e', OLc, 3);
      c.fillStyle = '#ffd84a'; poly(c, [-3, -12, 3, -12, 0, -2], '#e8501a'); circ(c, 0, -14, 2.5, '#f8f4ec');
      const ex = sin(t * 2.4) * 3.2;
      for (const s of [-1, 1]) { ell(c, s * 9, -2, 7, 4.5, '#fff', '#c8202a', 2); circ(c, s * 9 + ex, -2, 2.6, '#111'); c.strokeStyle = '#111'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(s * 2, -9); c.quadraticCurveTo(s * 9, -13, s * 17, -8); c.stroke(); }
      poly(c, [-2, 2, 2, 2, 3, 10, -3, 10], '#e8a040');
      ell(c, 0, 17, 8, 3.2 + Math.max(0, sin(t * 1.7)) * 1.5, '#d0202a', OLc, 1.5);
      c.restore();
    } },
    { id: 'galaxy', name: 'Galaxy Swirl', price: 18000, draw(c, t) {
      bg(c, '#2a1050', '#02010a', 0);
      for (let i = 0; i < 30; i++) { const tw = .4 + .6 * sin(t * 2 + i * 1.7); c.globalAlpha = tw; circ(c, (H(i) - .5) * 100, (H(i + 30) - .5) * 100, .8, '#fff'); } c.globalAlpha = 1;
      c.save(); c.globalCompositeOperation = 'lighter';
      for (let arm = 0; arm < 2; arm++) for (let i = 0; i < 90; i++) { const k = i / 90, a = arm * Math.PI + k * 5.5 + t * .7, r = 4 + k * 44, j = (H(i + arm * 99) - .5) * 6; c.globalAlpha = (1 - k) * .9; circ(c, cos(a) * r + j, sin(a) * r * .9 + j, 1 + (1 - k) * 2.2, k < .5 ? '#ff8ad8' : '#6ab8ff'); }
      c.globalAlpha = 1; const g = c.createRadialGradient(0, 0, 0, 0, 0, 14); g.addColorStop(0, '#fff'); g.addColorStop(.4, '#ffd8f8'); g.addColorStop(1, 'rgba(255,120,220,0)'); c.fillStyle = g; c.fillRect(-16, -16, 32, 32);
      c.restore();
    } },
    { id: 'dragoneye', name: 'Dragon Eye', price: 19000, draw(c, t) {
      bg(c, '#6a3a0a', '#140802');
      c.strokeStyle = 'rgba(255,190,90,.28)'; c.lineWidth = 1.5; for (let r = -5; r <= 5; r++) for (let q = -5; q <= 5; q++) { c.beginPath(); c.arc(q * 12 + (r % 2 ? 6 : 0), r * 10, 6, 0, Math.PI); c.stroke(); }
      const bl = eyeBlink(t, 4.5, 2), dil = 2.5 + 5 * (.5 + .5 * sin(t * 1.4));
      c.save(); c.beginPath(); c.moveTo(-40, 0); c.quadraticCurveTo(0, -30 * bl, 40, 0); c.quadraticCurveTo(0, 30 * bl, -40, 0); c.closePath(); c.save(); glow(c, '#ffb02a', 22); c.fillStyle = '#ffb02a'; c.fill(); c.restore(); c.clip();
      const g = c.createRadialGradient(0, 0, 2, 0, 0, 34); g.addColorStop(0, '#fff6a0'); g.addColorStop(.5, '#ffb02a'); g.addColorStop(1, '#b0400a'); c.fillStyle = g; c.fillRect(-40, -30, 80, 60);
      c.strokeStyle = 'rgba(120,40,0,.5)'; c.lineWidth = 1; for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; c.beginPath(); c.moveTo(cos(a) * 8, sin(a) * 8); c.lineTo(cos(a) * 30, sin(a) * 30); c.stroke(); }
      ell(c, 0, 0, dil, 22, '#120604'); c.restore();
      c.beginPath(); c.moveTo(-40, 0); c.quadraticCurveTo(0, -30 * bl, 40, 0); c.quadraticCurveTo(0, 30 * bl, -40, 0); c.closePath(); c.lineWidth = 3.5; c.strokeStyle = OLc; c.stroke();
      ell(c, -8, -8 * bl, 4, 2.5, 'rgba(255,255,255,.7)');
    } },
    { id: 'theyyam', name: 'Theyyam Fire', price: 20000, draw(c, t) {
      bg(c, '#7a1002', '#150200');
      c.save(); c.rotate(t * .25);
      for (let i = 0; i < 28; i++) { const a = i / 28 * TAU, l = 48 + (i % 2) * 6; c.save(); c.rotate(a); poly(c, [-3.2, -14, 3.2, -14, 0, -l], i % 3 === 0 ? '#f8f4ec' : i % 3 === 1 ? '#ffd84a' : '#e8501a'); c.restore(); }
      c.restore();
      circ(c, 0, 0, 30, '#f8f4ec', OLc, 2);
      for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; circ(c, cos(a) * 28, sin(a) * 28, 2.5, i % 2 ? '#d02030' : '#111'); }
      ell(c, 0, 4, 22, 24, '#e8501a', OLc, 3);
      c.strokeStyle = '#111'; c.lineWidth = 2; c.beginPath(); c.moveTo(-18, -8); c.quadraticCurveTo(0, -18, 18, -8); c.stroke();
      const bl = eyeBlink(t, 3.2);
      for (const s of [-1, 1]) { circ(c, s * 9, -2, 6.5, '#111'); ell(c, s * 9, -2, 5, 5 * bl, '#fff'); circ(c, s * 9 + sin(t * 1.8) * 1.6, -2, 2.4 * bl, '#111'); }
      c.strokeStyle = '#f8f4ec'; c.lineWidth = 3; c.lineCap = 'round'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, 12); c.bezierCurveTo(s * 10, 8, s * 18, 14, s * 16 + sin(t * 3) * 1.5, 20); c.stroke(); }
      for (const s of [-1, 1]) poly(c, [s * 5, 16, s * 2, 16, s * 4, 25], '#e8eef4', OLc, 1);
      poly(c, [-4, -14, 4, -14, 0, -6], '#ffd84a', OLc, 1);
      for (let i = 0; i < 7; i++) { const ph = (t * 1.6 + H(i)) % 1; flame(c, -30 + i * 10, 52, 5, 10 + 10 * (1 - ph), i % 2 ? '#ff8a2a' : '#ffd34a'); }
    } },
    // ---- legendary
    { id: 'inferno', name: 'Inferno Demon', price: 50000, legend: 1, draw(c, t) {
      bg(c, '#7a0a00', '#100000', 30);
      for (let i = 0; i < 16; i++) { const ph = (t * 1.6 + H(i)) % 1, x = -50 + i * 6.7 + sin(t * 4 + i) * 2; flame(c, x, 56, 7, 30 + 34 * (1 - ph) * (.6 + H(i + 5) * .6), i % 3 ? '#ff5a1a' : '#ffb02a'); }
      for (let i = 0; i < 10; i++) { const ph = (t * 1.6 + H(i + 40)) % 1; flame(c, -40 + i * 9, 56, 4, 18 + 24 * (1 - ph), '#ffe070'); }
      const b = sin(t * 2.4) * 2; c.save(); c.translate(sin(t * 9) * .6, b);
      for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 8, -20); c.bezierCurveTo(s * 34, -24, s * 44, -40, s * 34, -56); c.bezierCurveTo(s * 32, -42, s * 24, -36, s * 22, -10); c.closePath(); const g = c.createLinearGradient(0, -56, 0, -12); g.addColorStop(0, '#ffb02a'); g.addColorStop(.35, '#c02a10'); g.addColorStop(1, '#2a0606'); c.fillStyle = g; c.fill(); c.lineWidth = 3; c.strokeStyle = OLc; c.stroke(); }
      poly(c, [-26, -22, 26, -22, 30, 4, 20, 30, 0, 40, -20, 30, -30, 4], '#7a0c10', OLc, 3.5);
      for (const s of [-1, 1]) poly(c, [s * 4, -10, s * 24, -14, s * 22, -6, s * 6, -4], '#1a0404');
      const p = .7 + .3 * sin(t * 6);
      c.save(); glow(c, '#ffe070', 18); for (const s of [-1, 1]) ell(c, s * 13, -4, 5.5, 3.2, `rgba(255,${200 + 55 * p | 0},120,1)`); c.restore();
      c.beginPath(); c.moveTo(-16, 16); c.quadraticCurveTo(0, 30, 16, 16); c.quadraticCurveTo(0, 22, -16, 16); c.closePath(); c.fillStyle = '#ffb02a'; glow(c, '#ff7a1a', 10); c.fill(); c.shadowBlur = 0;
      for (let i = 0; i < 6; i++) poly(c, [-13 + i * 5.2, 17 + (i === 0 || i === 5 ? 0 : 2), -10.4 + i * 5.2, 17, -11.7 + i * 5.2, 22], '#fff');
      c.restore();
      embers(c, t, 18, i => i % 2 ? '#ffd34a' : '#ff6a1a', 1.1, 9);
    } },
    { id: 'thundergod', name: 'Thunder God', price: 55000, legend: 1, draw(c, t) {
      bg(c, '#2a3448', '#04060c', -30);
      for (let i = 0; i < 7; i++) { const x = ((i * 26 + t * 7) % 160) - 80; circ(c, x, -44 + (i % 2) * 8, 16, 'rgba(70,80,100,.85)'); circ(c, x + 14, -40 + (i % 3) * 5, 12, 'rgba(90,100,120,.8)'); }
      const P = 1.6, k = Math.floor(t / P), ph = (t % P) / P;
      if (ph < .14) { c.globalAlpha = (.14 - ph) / .14 * .5; c.fillStyle = '#dff6ff'; c.fillRect(-64, -64, 128, 128); c.globalAlpha = 1; bolt(c, -30 + H(k) * 60, -60, -40 + H(k + 1) * 80, 60, k * 13, '#8ad8ff', 4, 22); if (H(k + 2) > .4) bolt(c, -50 + H(k + 3) * 100, -60, -50 + H(k + 4) * 100, 30, k * 17 + 5, '#c8e8ff', 2.5, 18); }
      const b = sin(t * 1.8) * 1.5; c.save(); c.translate(0, 8 + b);
      c.beginPath(); c.moveTo(-22, 8); c.quadraticCurveTo(-26, 34, -10, 44); c.lineTo(0, 38); c.lineTo(10, 44); c.quadraticCurveTo(26, 34, 22, 8); c.closePath(); c.fillStyle = '#e8eef4'; c.fill(); c.lineWidth = 3; c.strokeStyle = OLc; c.stroke();
      c.strokeStyle = '#b8c4d0'; c.lineWidth = 1.5; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-12 + i * 8, 14); c.quadraticCurveTo(-14 + i * 9 + sin(t * 3 + i) * 2, 28, -10 + i * 7, 40); c.stroke(); }
      ell(c, 0, -4, 20, 18, '#e8b88a', OLc, 3);
      c.beginPath(); c.arc(0, -10, 24, Math.PI, 0); c.lineTo(24, -6); c.lineTo(-24, -6); c.closePath(); c.fillStyle = '#9aa6b8'; c.fill(); c.stroke();
      rrectS(c, -26, -10, 52, 7, '#c8d2e0'); rrectS(c, -3, -34, 6, 26, '#c8d2e0');
      for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 22, -16); c.quadraticCurveTo(s * 40, -30, s * 46, -48); c.quadraticCurveTo(s * 38, -34, s * 30, -36); c.quadraticCurveTo(s * 36, -24, s * 26, -10); c.closePath(); c.fillStyle = '#f4f8ff'; c.fill(); c.lineWidth = 2.5; c.stroke(); }
      const p = .6 + .4 * sin(t * 5);
      c.save(); glow(c, '#62d8ff', 16 * p); for (const s of [-1, 1]) ell(c, s * 8, 0, 5, 3, '#bff4ff'); c.restore();
      if (Math.floor(t * 6) % 3 === 0) bolt(c, -24, -20, -36, -4, Math.floor(t * 6) * 3, '#62d8ff', 1.6, 8);
      if (Math.floor(t * 6) % 3 === 1) bolt(c, 24, -20, 38, -2, Math.floor(t * 6) * 5, '#62d8ff', 1.6, 8);
      c.restore();
    } },
    { id: 'golddragon', name: 'Golden Dragon', price: 58000, legend: 1, draw(c, t) {
      bg(c, '#5a0a14', '#0a0204');
      for (let i = 0; i < 5; i++) { const x = ((i * 30 + t * 5) % 150) - 75; ell(c, x, 30 + (i % 2) * 10, 20, 6, 'rgba(255,200,120,.12)'); }
      const N = 34, pts = []; for (let i = 0; i < N; i++) { const k = i / N, a = t * 1.3 - k * 4.6, r = 28 + sin(k * 9 + t * 3) * 6; pts.push([cos(a) * r, sin(a) * r * .8]); }
      c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; glow(c, '#ffd84a', 14);
      c.save(); glow(c, '#ffffff', 18); circ(c, 0, 0, 7 + sin(t * 4), '#fff6d0'); c.restore();
      for (const [col, wm] of [[OLc, 1], ['#e8b02a', .78], ['#fff3b0', .25]]) for (let i = 1; i < N; i++) { const w = (9 + 13 * (i / N)) * wm + (wm === 1 ? 4 : 0); c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(pts[i - 1][0], pts[i - 1][1]); c.lineTo(pts[i][0], pts[i][1]); c.stroke(); }
      c.restore();
      for (let i = 4; i < N; i += 3) { const p = pts[i], q = pts[i - 1], a = Math.atan2(p[1] - q[1], p[0] - q[0]) - Math.PI / 2; c.save(); c.translate(p[0], p[1]); c.rotate(a); poly(c, [-3, 0, 3, 0, 0, -6 - i / 6], '#ff6a2a'); c.restore(); }
      const h = pts[N - 1], h0 = pts[N - 2], ang = Math.atan2(h[1] - h0[1], h[0] - h0[0]);
      c.save(); c.translate(h[0], h[1]); c.rotate(ang);
      for (let i = 0; i < 4; i++) flame(c, -10 + i * 4, -10, 3.5, 9 - i, '#ff6a2a', -.5);
      poly(c, [-8, -18, -22, -30, -4, -14], '#fff3b0', OLc, 2); poly(c, [-2, -16, -10, -32, 4, -14], '#fff3b0', OLc, 2);
      const jw = 3 + Math.max(0, sin(t * 3)) * 6;
      poly(c, [-10, 2, 6, 4 + jw * .4, 26, 6 + jw, 22, 12 + jw, 4, 14, -10, 14], '#d8a02a', OLc, 3);
      poly(c, [-12, -14, 10, -14, 26, -6, 30, 2, 22, 4, 6, 4, -12, 4], '#e8b02a', OLc, 3);
      for (let i = 0; i < 3; i++) poly(c, [10 + i * 6, 4, 13 + i * 6, 4, 11.5 + i * 6, 8], '#fff');
      ell(c, 10, -7, 4, 3, '#fff6c8', OLc, 1.5); circ(c, 11, -7, 1.8, '#ff2a2a');
      c.strokeStyle = '#fff3b0'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(26, 0); c.quadraticCurveTo(38, -8 + sin(t * 6) * 5, 44, -2); c.moveTo(24, 6); c.quadraticCurveTo(36, 14 + sin(t * 5) * 5, 42, 10); c.stroke();
      c.restore();
      if (Math.floor(t * 4) % 4 === 0) bolt(c, h[0], h[1], h[0] + cos(ang) * 22, h[1] + sin(ang) * 22, Math.floor(t * 4), '#ffd84a', 1.5, 8);
      embers(c, t, 10, '#ffd84a', .5, 21);
    } },
    { id: 'cosmic', name: 'Cosmic King', price: 60000, legend: 1, draw(c, t) {
      const g = c.createLinearGradient(-50, -50, 50, 50); const hs = (t * 30) % 360; g.addColorStop(0, `hsl(${hs},70%,22%)`); g.addColorStop(.5, `hsl(${(hs + 60) % 360},70%,12%)`); g.addColorStop(1, `hsl(${(hs + 140) % 360},70%,20%)`); c.fillStyle = g; c.fillRect(-64, -64, 128, 128);
      for (let i = 0; i < 34; i++) { const tw = .3 + .7 * Math.abs(sin(t * 1.5 + i * 2.1)); c.globalAlpha = tw; circ(c, (H(i + 3) - .5) * 100, (H(i + 70) - .5) * 100, i % 5 ? .8 : 1.6, '#fff'); } c.globalAlpha = 1;
      const planets = [[38, 12, .9, '#6ab8ff', 5], [30, 9, -1.3, '#ff8ad8', 3.6], [44, 14, .55, '#ffd84a', 4.2]];
      const drawP = back => { for (const [rx, ry, sp, col, r] of planets) { const a = t * sp, z = sin(a); if ((z < 0) !== back) continue; c.save(); glow(c, col, 10); circ(c, cos(a) * rx, sin(a) * ry + 4, r * (1 + z * .15), col); c.restore(); } };
      c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 1; for (const [rx, ry] of planets) { c.beginPath(); c.ellipse(0, 4, rx, ry, 0, 0, TAU); c.stroke(); }
      drawP(true);
      const b = sin(t * 2) * 2; c.save(); c.translate(0, b);
      c.save(); glow(c, '#ffd84a', 20);
      poly(c, [-24, 14, -26, -14, -14, -2, -6, -22, 0, -6, 6, -22, 14, -2, 26, -14, 24, 14], '#ffc82a', OLc, 3); c.restore();
      rrectS(c, -26, 12, 52, 9, '#e8a81a');
      for (const [x, y, col] of [[-6, -22, '#ff2a4a'], [6, -22, '#2ad8ff'], [-26, -14, '#8aff4a'], [26, -14, '#c86aff'], [0, 16, '#ff2a4a']]) { c.save(); glow(c, col, 8 + 6 * sin(t * 4 + x)); circ(c, x, y, 3.4, col, OLc, 1.2); c.restore(); }
      const sw = ((t * .6) % 1) * 80 - 40; c.save(); c.beginPath(); c.rect(-26, -24, 52, 46); c.clip(); c.globalAlpha = .5; c.fillStyle = '#fff'; c.beginPath(); c.moveTo(sw, -24); c.lineTo(sw + 8, -24); c.lineTo(sw - 4, 22); c.lineTo(sw - 12, 22); c.fill(); c.restore();
      c.restore();
      drawP(false);
    } }
  ];

  // ------------------------------------------------------------ animated frames (ring between r 50 and 64)
  const FRAMES = [
    { id: 'fire', name: 'Fire Ring', price: 10000, draw(c, t) {
      for (let i = 0; i < 26; i++) { const a = i / 26 * TAU + t * .4, h = 6 + 6 * (.5 + .5 * sin(t * 9 + i * 1.9)); flame(c, cos(a) * 53, sin(a) * 53, 4.5, h + 4, i % 2 ? '#ff7a1a' : '#ffd34a', a + Math.PI / 2); }
      circ(c, 0, 0, 53, null, '#c0300a', 6); circ(c, 0, 0, 53, null, '#ffb02a', 2);
    } },
    { id: 'ice', name: 'Ice Crystal', price: 10000, draw(c, t) {
      circ(c, 0, 0, 54, null, '#bfefff', 7); circ(c, 0, 0, 54, null, '#ffffff', 2);
      for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, l = 7 + (i % 3) * 3 + sin(t * 2 + i) * 1; c.save(); c.rotate(a); poly(c, [-3, -53, 3, -53, 0, -53 - l], '#dff8ff', '#7fc8e8', 1); c.restore(); }
      const s = t * 1.4; c.save(); glow(c, '#fff', 10); c.strokeStyle = '#ffffff'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 54, s, s + .5); c.stroke(); c.restore();
    } },
    { id: 'neon', name: 'Neon Pulse', price: 11000, draw(c, t) {
      const p = .5 + .5 * sin(t * 4);
      c.save(); glow(c, '#2ad8ff', 8 + 10 * p); c.setLineDash([14, 6]); c.lineDashOffset = -t * 30; circ(c, 0, 0, 53, null, '#62e8ff', 3.5); c.restore();
      c.save(); glow(c, '#ff3aa8', 8 + 10 * (1 - p)); c.setLineDash([10, 8]); c.lineDashOffset = t * 24; circ(c, 0, 0, 59, null, '#ff5ab8', 3); c.restore();
    } },
    { id: 'toxic', name: 'Toxic Drip', price: 12000, draw(c, t) {
      circ(c, 0, 0, 55, null, '#2a6a0a', 9); circ(c, 0, 0, 55, null, '#8aff4a', 4);
      for (let i = 0; i < 9; i++) { const a = Math.PI * (.15 + i * .088), ph = (t * .7 + H(i)) % 1, x = cos(a) * 56, y = sin(a) * 56; ell(c, x, y + 2, 2.5, 3 + ph * 3, '#8aff4a'); if (ph > .5) circ(c, x, y + 4 + (ph - .5) * 16, 1.8, '#b6ff6a'); }
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + t * .6; circ(c, cos(a) * 55, sin(a) * 55, 2 + sin(t * 5 + i), null, '#d8ff9a', 1.2); }
    } },
    { id: 'gold', name: 'Golden Spin', price: 13000, draw(c, t) {
      const g = c.createLinearGradient(-60, -60, 60, 60); g.addColorStop(0, '#fff3b0'); g.addColorStop(.5, '#d8a93a'); g.addColorStop(1, '#8a5a12');
      circ(c, 0, 0, 56, null, OLc, 13); circ(c, 0, 0, 56, null, g, 9);
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + t * .5; c.save(); c.translate(cos(a) * 56, sin(a) * 56); c.rotate(a + Math.PI / 4); c.save(); glow(c, i % 2 ? '#ff3a4a' : '#3ad8ff', 8); poly(c, [0, -5, 5, 0, 0, 5, -5, 0], i % 2 ? '#ff3a4a' : '#3ad8ff', OLc, 1.5); c.restore(); c.restore(); }
      const s = t * 2; c.save(); c.globalAlpha = .8; c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 56, s, s + .3); c.stroke(); c.restore();
    } },
    { id: 'rainbow', name: 'Rainbow', price: 14000, draw(c, t) {
      for (let i = 0; i < 48; i++) { const a0 = i / 48 * TAU, a1 = (i + 1.2) / 48 * TAU; c.strokeStyle = `hsl(${(i * 7.5 + t * 120) % 360},90%,60%)`; c.lineWidth = 8; c.beginPath(); c.arc(0, 0, 56, a0, a1); c.stroke(); }
      circ(c, 0, 0, 61, null, 'rgba(255,255,255,.35)', 1.5);
    } },
    { id: 'vines', name: 'Jungle Vines', price: 15000, draw(c, t) {
      c.strokeStyle = '#2a6a1a'; c.lineWidth = 5; c.beginPath(); for (let i = 0; i <= 80; i++) { const a = i / 80 * TAU, r = 55 + sin(a * 9 + t * 1.5) * 2.5; c.lineTo(cos(a) * r, sin(a) * r); } c.stroke();
      for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + .2, s = .8 + .25 * sin(t * 2 + i); c.save(); c.translate(cos(a) * 56, sin(a) * 56); c.rotate(a + (i % 2 ? .9 : -.9)); c.scale(s, s); ell(c, 0, -6, 4, 7, '#4ac83a', '#1a4a0a', 1.2); c.restore(); }
      for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + t * .2; c.save(); c.translate(cos(a) * 57, sin(a) * 57); for (let k = 0; k < 5; k++) { const b = k / 5 * TAU + t; circ(c, cos(b) * 2.6, sin(b) * 2.6, 2, '#ff8ad8'); } circ(c, 0, 0, 1.6, '#ffd84a'); c.restore(); }
    } },
    { id: 'chains', name: 'Iron Chains', price: 15500, draw(c, t) {
      const n = 22; for (let i = 0; i < n; i++) { const a = i / n * TAU + t * .35; c.save(); c.translate(cos(a) * 56, sin(a) * 56); c.rotate(a + Math.PI / 2); if (i % 2) ell(c, 0, 0, 8.5, 4, null, OLc, 5); else ell(c, 0, 0, 8.5, 4, null, OLc, 5); ell(c, 0, 0, 8.5, 4, null, i % 2 ? '#8a8e98' : '#b8bcc6', 3); c.restore(); }
    } },
    { id: 'electric', name: 'Electric', price: 16000, draw(c, t) {
      circ(c, 0, 0, 55, null, '#1a2a4a', 8); circ(c, 0, 0, 55, null, '#3a6aff', 2);
      const k = Math.floor(t * 12);
      for (let j = 0; j < 3; j++) { const a0 = t * 2.2 + j * TAU / 3, pts = []; for (let i = 0; i <= 10; i++) { const a = a0 + i * .09, r = 55 + (H(k + i + j * 31) - .5) * 9; pts.push([cos(a) * r, sin(a) * r]); }
        c.save(); glow(c, '#62d8ff', 12); for (const [col, w] of [['#62d8ff', 3.5], ['#fff', 1.4]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); for (const p of pts) c.lineTo(p[0], p[1]); c.stroke(); } c.restore(); }
    } },
    { id: 'blood', name: 'Blood Moon', price: 17000, draw(c, t) {
      c.save(); glow(c, '#ff1a2a', 14 + 6 * sin(t * 3)); circ(c, 0, 0, 55, null, '#6a0610', 9); c.restore(); circ(c, 0, 0, 55, null, '#c0101e', 3);
      for (let i = 0; i < 10; i++) { const a = Math.PI * (.1 + i * .09), ph = (t * .55 + H(i + 3)) % 1, x = cos(a) * 57, y = sin(a) * 57; ell(c, x, y, 2.6, 3 + ph * 4, '#a3101e'); if (ph > .55) ell(c, x, y + 6 + (ph - .55) * 12, 2, 2.6, '#c8202e'); }
    } },
    { id: 'glitch', name: 'Glitch', price: 18000, draw(c, t) {
      const k = Math.floor(t * 10), jx = (H(k) - .5) * 5, jy = (H(k + 1) - .5) * 5;
      circ(c, jx, 0, 56, null, 'rgba(255,40,120,.85)', 4); circ(c, -jx, jy, 56, null, 'rgba(40,240,255,.85)', 4); circ(c, 0, 0, 56, null, '#fff', 2);
      for (let i = 0; i < 6; i++) { if (H(k * 3 + i) < .45) continue; const a = H(k + i * 7) * TAU; c.fillStyle = H(i + k) < .5 ? '#ff3aa8' : '#62ffd8'; c.fillRect(cos(a) * 56 - 4, sin(a) * 56 - 2, 6 + H(i) * 10, 3 + H(i + 2) * 4); }
    } },
    { id: 'sakura', name: 'Sakura', price: 20000, draw(c, t) {
      circ(c, 0, 0, 54, null, '#5a2a3a', 5); circ(c, 0, 0, 54, null, '#ffb8d0', 2);
      for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + t * (.3 + H(i) * .2), r = 54 + sin(t * 2 + i) * 6; c.save(); c.translate(cos(a) * r, sin(a) * r); c.rotate(t * 2 + i); for (let k = 0; k < 5; k++) { c.save(); c.rotate(k / 5 * TAU); ell(c, 0, -3, 1.8, 3.2, i % 3 ? '#ffc8dc' : '#ff8ab8'); c.restore(); } circ(c, 0, 0, 1, '#ffd84a'); c.restore(); }
    } },
    // ---- legendary
    { id: 'galaxyorbit', name: 'Galaxy Orbit', price: 50000, legend: 1, draw(c, t) {
      for (let i = 0; i < 40; i++) { const a = H(i) * TAU + t * .15, r = 52 + H(i + 9) * 11, tw = .3 + .7 * Math.abs(sin(t * 2 + i)); c.globalAlpha = tw; circ(c, cos(a) * r, sin(a) * r, .9 + (i % 4 === 0), '#fff'); } c.globalAlpha = 1;
      circ(c, 0, 0, 52, null, 'rgba(160,140,255,.6)', 2);
      for (const [sp, col, r, off] of [[.9, '#6ab8ff', 5, 0], [-1.3, '#ff8ad8', 3.8, 2], [.6, '#ffd84a', 4.4, 4]]) { const a = t * sp + off;
        for (let k = 1; k < 10; k++) { c.globalAlpha = (1 - k / 10) * .5; circ(c, cos(a - Math.sign(sp) * k * .06) * 58, sin(a - Math.sign(sp) * k * .06) * 58, r * (1 - k / 14), col); } c.globalAlpha = 1;
        c.save(); glow(c, col, 12); circ(c, cos(a) * 58, sin(a) * 58, r, col); c.restore(); }
    } },
    { id: 'storm', name: 'Thunder Storm', price: 55000, legend: 1, draw(c, t) {
      for (let i = 0; i < 18; i++) { const a = i / 18 * TAU + t * .12; circ(c, cos(a) * 57, sin(a) * 57, 8 + (i % 3) * 2, i % 2 ? '#3a4458' : '#4a566c'); }
      const P = 1.1, k = Math.floor(t / P), ph = (t % P) / P;
      if (ph < .2) { const a = H(k) * TAU, a2 = a + 1.2 + H(k + 1) * 2; bolt(c, cos(a) * 50, sin(a) * 50, cos(a) * 64, sin(a) * 64, k * 7, '#9fe8ff', 3, 6); bolt(c, cos(a2) * 50, sin(a2) * 50, cos(a2) * 64, sin(a2) * 64, k * 9, '#9fe8ff', 2.4, 6);
        c.save(); c.globalAlpha = (.2 - ph) / .2 * .7; glow(c, '#dff6ff', 20); circ(c, 0, 0, 55, null, '#dff6ff', 5); c.restore(); }
      const k2 = Math.floor(t * 14); const a0 = t * 1.6, pts = []; for (let i = 0; i <= 14; i++) { const a = a0 + i * .1; pts.push([cos(a) * (55 + (H(k2 + i) - .5) * 7), sin(a) * (55 + (H(k2 + i) - .5) * 7)]); }
      c.save(); glow(c, '#62d8ff', 10); c.strokeStyle = '#bff4ff'; c.lineWidth = 2; c.beginPath(); for (const p of pts) c.lineTo(p[0], p[1]); c.stroke(); c.restore();
    } },
    { id: 'phoenix', name: 'Phoenix Wings', price: 58000, legend: 1, draw(c, t) {
      const fl = sin(t * 4) * .18;
      for (const s of [-1, 1]) { c.save(); c.scale(s, 1); c.translate(46, 6); c.rotate(-fl);
        for (let i = 0; i < 6; i++) { const a = -1.3 + i * .32, L = 22 - Math.abs(i - 2) * 2.4; c.save(); c.rotate(a); flame(c, 0, 0, 4.2, L, i % 2 ? '#ff7a1a' : '#ffd34a', Math.PI / 2); c.restore(); }
        c.restore(); }
      for (let i = 0; i < 22; i++) { const a = i / 22 * TAU - t * .6, h = 5 + 4 * (.5 + .5 * sin(t * 8 + i * 2.3)); flame(c, cos(a) * 53, sin(a) * 53, 3.6, h + 3, i % 2 ? '#ff5a1a' : '#ffb02a', a + Math.PI / 2); }
      c.save(); glow(c, '#ffb02a', 14); circ(c, 0, 0, 53, null, '#ffd34a', 3); c.restore();
      c.save(); c.translate(0, -58); c.save(); glow(c, '#ffd84a', 10); poly(c, [-6, 4, 0, -8, 6, 4, 0, 1], '#ffe070', OLc, 1.2); c.restore(); c.restore();
    } },
    { id: 'dragoncrown', name: 'Dragon Crown', price: 60000, legend: 1, draw(c, t) {
      const N = 40, pts = []; for (let i = 0; i < N; i++) { const a = -t * .8 + i / N * TAU * .92, r = 56 + sin(i * .9 + t * 4) * 2.4; pts.push([cos(a) * r, sin(a) * r]); }
      c.save(); c.lineCap = 'round'; glow(c, '#ffd84a', 10);
      for (const [col, w] of [[OLc, 11], ['#e8b02a', 7], ['#fff3b0', 2]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); for (const p of pts) c.lineTo(p[0], p[1]); c.stroke(); } c.restore();
      for (let i = 3; i < N; i += 4) { const p = pts[i]; circ(c, p[0], p[1], 1.6, '#ff6a2a'); }
      const h = pts[0], h0 = pts[1], ang = Math.atan2(h[1] - h0[1], h[0] - h0[0]); c.save(); c.translate(h[0], h[1]); c.rotate(ang); poly(c, [-4, -7, 9, -5, 13, 0, 9, 5, -4, 7], '#e8b02a', OLc, 2); circ(c, 4, -2.5, 1.6, '#ff2a2a'); poly(c, [-3, -6, -10, -12, -1, -7], '#fff3b0'); c.restore();
      c.save(); c.translate(0, -56 + sin(t * 2) * 1.5); glow(c, '#ffd84a', 12); poly(c, [-14, 6, -16, -8, -8, -1, 0, -12, 8, -1, 16, -8, 14, 6], '#ffc82a', OLc, 2); c.restore();
      c.save(); c.translate(0, -56 + sin(t * 2) * 1.5); for (const [x, col] of [[-8, '#ff2a4a'], [0, '#2ad8ff'], [8, '#8aff4a']]) circ(c, x, 2, 1.8, col); c.restore();
    } }
  ];
  function rrectS(c, x, y, w, h, f) { c.beginPath(); c.roundRect(x, y, w, h, Math.min(4, h / 2)); c.fillStyle = f; c.fill(); c.lineWidth = 2.5; c.strokeStyle = OLc; c.stroke(); }

  // ------------------------------------------------------------ fighter portraits
  const IMG = {};
  function charImg(i) {
    const C = CHARS[i]; if (IMG[C.id]) return IMG[C.id];
    const im = new Image(); im.src = C.head ? 'img/h/' + C.id + '.png' : C.look ? LOOKS.portrait(C) : 'img/brawler.png'; return (IMG[C.id] = im);
  }
  function drawChar(c, i) {
    const C = CHARS[i], tc = (typeof tierOf === 'function' ? tierOf(C)[2] : '#666');
    bg(c, tc, '#101014', -20);
    c.globalAlpha = .25; for (let k = 0; k < 6; k++) { c.save(); c.rotate(k / 6 * Math.PI); c.fillStyle = '#fff'; c.fillRect(-60, -1.5, 120, 3); c.restore(); } c.globalAlpha = 1;
    const im = charImg(i); if (!im.complete || !im.naturalWidth) return false;
    const s = 86 / Math.max(im.naturalWidth, im.naturalHeight); c.drawImage(im, -im.naturalWidth * s / 2, 46 - im.naturalHeight * s, im.naturalWidth * s, im.naturalHeight * s);
    return true;
  }
  const byId = (L, id) => L.find(x => x.id === id);
  // key: 'c:<fighter id>' or 'a:<avatar id>'; frame: '' or frame id
  function paint(cv, key, frame, t) {
    const c = cv.getContext('2d'), s = cv.width / 128;
    c.setTransform(s, 0, 0, s, cv.width / 2, cv.height / 2); c.clearRect(-64, -64, 128, 128); c.shadowBlur = 0; c.globalAlpha = 1; c.setLineDash([]);
    c.save(); c.beginPath(); c.arc(0, 0, 50, 0, TAU); c.clip();
    let ok = true;
    if (key && key[0] === 'a') { const A = byId(AVATARS, key.slice(2)); if (A) A.draw(c, t); }
    else { const id = key ? key.slice(2) : 'brawler'; let i = CHARS.findIndex(C => C.id === id); if (i < 0) i = 0; ok = drawChar(c, i); }
    c.restore(); c.shadowBlur = 0; c.globalAlpha = 1; c.setLineDash([]);
    circ(c, 0, 0, 50, null, OLc, 3);
    const F = frame && byId(FRAMES, frame);
    if (F) { c.save(); F.draw(c, t); c.restore(); } else { circ(c, 0, 0, 53, null, OLc, 6); circ(c, 0, 0, 53, null, '#ffd84a', 3); }
    return ok;
  }
  const animated = (key, frame) => { const A = key && key[0] === 'a' && byId(AVATARS, key.slice(2)), F = frame && byId(FRAMES, frame); return !!((A && !A.stat) || (F && !F.stat)); };
  const valid = key => typeof key === 'string' && (key[0] === 'a' ? !!byId(AVATARS, key.slice(2)) : key[0] === 'c' && CHARS.some(C => C.id === key.slice(2)));
  const validF = f => f === '' || (typeof f === 'string' && !!byId(FRAMES, f));
  return { AVATARS, FRAMES, paint, animated, byId, valid, validF, lib: { circ, ell, poly, bg, flame, glow, rrectS, bolt, OLc, TAU, H } };
})();
