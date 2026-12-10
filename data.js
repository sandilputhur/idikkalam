'use strict';
/* IDIKKALAM - game data: poses, moves, weapon classes, the 50 weapons, the 9 fighters. */

// ------------------------------------------------------------------ pose model
// Angles: arms/weapon absolute (0 = down, PI/2 = forward, PI = up). Thigh absolute, shin relative to thigh.
// wa = front-hand weapon direction, wb = back-hand weapon direction (dual wield).
const BASE = { dx: 0, dy: 0, lean: .12, head: -.06, rot: 0, fua: .7, ffa: 2.45, bua: .45, bfa: 2.6,
  fth: .38, fsh: -.45, bth: -.22, bsh: -.25, wa: 2.6, wb: 2.4, plant: true, hy: -62 };
const KEYS = ['dx', 'dy', 'lean', 'head', 'rot', 'fua', 'ffa', 'bua', 'bfa', 'fth', 'fsh', 'bth', 'bsh', 'wa', 'wb', 'hy'];
const P = o => Object.assign({}, BASE, o);
const CROUCH_L = { fth: 1.25, fsh: -2.2, bth: .55, bsh: -2.1 };
const JUMP_L = { plant: false, hy: -70, fth: 1.3, fsh: -2.1, bth: .5, bsh: -2.0 };
const LUNGE_L = { fth: .75, fsh: -.3, bth: -.75, bsh: 0 };
const STEP_L = { fth: .55, fsh: -.4, bth: -.42, bsh: -.2 };
const PC = o => P(Object.assign({}, CROUCH_L, o));
const PJ = o => P(Object.assign({}, JUMP_L, o));

const POSE = {
  guard: P({}),
  crouch: PC({ lean: .35, head: -.25, fua: .8, ffa: 2.5, bua: .6, bfa: 2.6 }),
  block: P({ lean: -.05, head: .15, dx: -4, fua: 1.0, ffa: 2.95, bua: .85, bfa: 3.0 }),
  cblock: PC({ lean: .2, head: .1, fua: 1.0, ffa: 2.95, bua: .85, bfa: 3.0 }),
  jump: PJ({ lean: .1 }),
  jumpUp: P({ plant: false, hy: -66, lean: .05, fth: .7, fsh: -1.0, bth: -.1, bsh: -.6, fua: 1.2, ffa: 2.6 }),
  hurt: P({ lean: -.45, head: -.5, dx: -6, fua: -.3, ffa: .5, bua: -.5, bfa: .2, wa: .3 }),
  hurt2: P({ lean: -.25, head: -.3, dx: -3, fua: .3, ffa: 1.6, bua: .1, bfa: 1.8, wa: 2.0 }),
  air: P({ plant: false, hy: -60, rot: -.55, head: -.5, fth: .9, fsh: -.6, bth: .4, bsh: -.4, fua: 2.4, ffa: 2.9, bua: 2.0, bfa: 2.6, wa: 3.4 }),
  down: P({ plant: false, hy: -21, rot: -1.57, lean: 0, head: -.15, fth: .08, fsh: 0, bth: -.06, bsh: -.08, fua: 2.1, ffa: 2.4, bua: 1.2, bfa: 1.5, wa: 2.4 }),
  dash: P({ lean: .45, head: -.1, fua: -.3, ffa: .9, bua: -.6, bfa: .5, fth: 1.0, fsh: -1.0, bth: -.6, bsh: -.8, wa: .1 }),
  back: P({ plant: false, hy: -66, lean: -.3, fth: .7, fsh: -.3, bth: -.2, bsh: -1.0, fua: .9, ffa: 2.9, bua: .6, bfa: 2.8 }),
  win: P({ lean: -.1, head: -.25, fua: 2.95, ffa: 3.1, bua: -.7, bfa: .9, fth: .2, fsh: -.1, bth: -.2, bsh: -.1, wa: 3.2 }),
  land: P({ lean: .3, head: -.1, fth: .9, fsh: -1.6, bth: .1, bsh: -1.4 }),
  frozen: P({ lean: -.2, head: -.3, fua: .4, ffa: 1.2, bua: .2, bfa: 1.3, wa: 1.5 })
};

// ------------------------------------------------------------------ moves
// su = startup, ac = active, rc = recovery (frames @60fps). limb = hit point. chain = button that continues combo.
const M = (o) => Object.assign({ su: 6, ac: 3, rc: 10, dmg: 5, kb: 4, stun: 16, bstun: 10, r: 20, snd: 'whoosh' }, o);
const MOVES = {
  // ---- unarmed
  jab: M({ su: 5, dmg: 5, kb: 2.2, limb: 'fh', next: 'cross', chain: 'p', fist: 1,
    wind: P({ lean: .05, dx: -3, fua: .4, ffa: 2.2 }), strike: P(Object.assign({ lean: .28, head: -.05, dx: 10, fua: 1.57, ffa: 1.57 }, STEP_L)) }),
  cross: M({ su: 6, rc: 11, dmg: 6, kb: 3, step: 5, stun: 18, bstun: 11, limb: 'bh', next: 'upper', chain: 'p', fist: 1,
    wind: P({ lean: -.05, dx: -6, bua: .1, bfa: 2.4 }), strike: P({ lean: .42, dx: 16, bua: 1.57, bfa: 1.57, fua: .3, ffa: 2.6, fth: .62, fsh: -.5, bth: -.5, bsh: -.1 }) }),
  upper: M({ su: 9, ac: 5, rc: 18, dmg: 10, kb: 6, step: 7, launch: -12.5, stun: 24, bstun: 14, limb: 'fh', r: 22, heavy: 1, snd: 'whoosh2', fist: 1,
    wind: P({ lean: .4, dy: 14, fua: .2, ffa: 1.0, fth: .9, fsh: -1.4, bth: -.1, bsh: -1.0 }),
    strike: P({ lean: -.1, head: -.4, dy: -4, dx: 16, fua: 2.15, ffa: 2.75, fth: .3, fsh: -.1, bth: -.2, bsh: -.2 }) }),
  lpunch: M({ su: 5, rc: 9, dmg: 4, kb: 3, stun: 14, bstun: 9, limb: 'fh', low: 1, crouch: 1, fist: 1,
    wind: PC({ lean: .3, fua: .5, ffa: 2.0 }), strike: PC({ lean: .5, dx: 8, fua: 1.45, ffa: 1.5 }) }),
  lunge: M({ su: 10, ac: 4, rc: 16, dmg: 10, kb: 10, dash: 12, stun: 22, bstun: 13, limb: 'bh', r: 22, heavy: 1, snd: 'whoosh2', fist: 1,
    wind: P({ lean: -.1, dx: -8, bua: -.6, bfa: .6 }), strike: P(Object.assign({ lean: .55, dx: 20, bua: 1.57, bfa: 1.57, fua: .3, ffa: 2.7 }, LUNGE_L)) }),
  apunch: M({ su: 4, ac: 8, rc: 5, dmg: 7, kb: 5, stun: 18, limb: 'fh', r: 22, air: 1, over: 1, fist: 1,
    wind: PJ({ fua: 2.2, ffa: 2.8 }), strike: PJ({ lean: .35, fua: 1.1, ffa: 1.0, bua: -.3, bfa: 1 }) }),
  fkick: M({ su: 8, ac: 4, rc: 13, dmg: 8, kb: 4, stun: 20, bstun: 12, limb: 'ff', r: 24, next: 'hkick', chain: 'k', trail: 1,
    wind: P({ lean: -.1, fth: 1.5, fsh: -2.0, bth: -.1, bsh: -.15 }),
    strike: P({ lean: -.3, head: .05, dx: 14, fth: 1.6, fsh: -.05, bth: -.15, bsh: -.1, fua: .6, ffa: 2.3, bua: -.3, bfa: .6 }) }),
  hkick: M({ su: 11, ac: 4, rc: 18, dmg: 11, kb: 11, step: 5, launch: -9, stun: 24, bstun: 14, limb: 'ff', r: 26, heavy: 1, trail: 1, snd: 'whoosh2',
    wind: P({ lean: -.2, fth: 1.3, fsh: -2.2, bth: .05, bsh: -.1, bua: -.4, bfa: .6 }),
    strike: P({ lean: -.55, head: .2, dx: 20, fth: 2.35, fsh: -.05, bth: -.1, bsh: -.05, fua: .2, ffa: 1.4, bua: -.7, bfa: .3 }) }),
  sweep: M({ su: 9, ac: 5, rc: 20, dmg: 8, kb: 4, launch: -5, stun: 20, bstun: 14, limb: 'ff', r: 26, low: 1, crouch: 1, trail: 1, snd: 'whoosh2',
    wind: P({ lean: .4, fth: .9, fsh: -1.9, bth: .55, bsh: -2.1, fua: .5, ffa: .4 }),
    strike: P({ lean: .55, head: -.1, dx: 10, fth: 1.45, fsh: .05, bth: 1.2, bsh: -2.6, fua: .4, ffa: .3, bua: -.5, bfa: -.2 }) }),
  akick: M({ su: 5, ac: 14, rc: 4, dmg: 9, kb: 7, stun: 20, limb: 'ff', r: 26, air: 1, over: 1, trail: 1,
    wind: PJ({ fth: 1.2, fsh: -2.2, bth: .4 }), strike: PJ({ hy: -68, lean: -.25, fth: 1.25, fsh: -.05, bth: -.2, bsh: -1.6, fua: .9, ffa: 2.4, bua: -.6, bfa: .4 }) }),

  // ---- swords (blade)
  b1: M({ su: 7, ac: 4, rc: 11, dmg: 8, kb: 3, stun: 18, bstun: 11, limb: 'wt', next: 'b2', chain: 'p', wep: 1, trail: 1, snd: 'slash',
    wind: P({ lean: -.1, dx: -4, fua: 2.9, ffa: 3.4, wa: 3.9 }), strike: P(Object.assign({ lean: .35, dx: 12, fua: 1.45, ffa: 1.2, wa: 1.0 }, STEP_L)) }),
  b2: M({ su: 7, ac: 4, rc: 12, dmg: 8, kb: 4, step: 5, stun: 18, bstun: 11, limb: 'wt', next: 'b3', chain: 'p', wep: 1, trail: 1, snd: 'slash',
    wind: P({ lean: .25, dx: 6, fua: .5, ffa: .3, wa: .2 }), strike: P({ lean: -.15, dx: 10, fua: 2.3, ffa: 2.6, wa: 3.0 }) }),
  b3: M({ su: 10, ac: 5, rc: 18, dmg: 12, kb: 9, step: 6, launch: -9, stun: 24, bstun: 14, limb: 'wt', heavy: 1, wep: 1, trail: 1, snd: 'slash2',
    wind: P({ lean: -.25, dx: -8, fua: -.2, ffa: -.6, wa: -1.0 }), strike: P(Object.assign({ lean: .45, dx: 18, fua: 1.6, ffa: 1.6, wa: 1.62 }, LUNGE_L)) }),
  bl: M({ su: 7, ac: 4, rc: 12, dmg: 7, kb: 3, stun: 16, bstun: 10, limb: 'wt', low: 1, crouch: 1, wep: 1, trail: 1, snd: 'slash',
    wind: PC({ lean: .3, fua: 2.5, ffa: 3.0, wa: 3.5 }), strike: PC({ lean: .5, dx: 8, fua: 1.3, ffa: 1.2, wa: .95 }) }),
  bf: M({ su: 9, ac: 4, rc: 14, dmg: 11, kb: 8, dash: 11, stun: 22, bstun: 13, limb: 'wt', heavy: 1, wep: 1, trail: 1, snd: 'slash2',
    wind: P({ lean: -.1, dx: -8, fua: .3, ffa: 1.2, wa: 1.57 }), strike: P(Object.assign({ lean: .55, dx: 22, fua: 1.57, ffa: 1.57, wa: 1.57 }, LUNGE_L)) }),
  ba: M({ su: 5, ac: 10, rc: 5, dmg: 8, kb: 5, stun: 18, limb: 'wt', air: 1, over: 1, wep: 1, trail: 1, snd: 'slash',
    wind: PJ({ fua: 3.0, ffa: 3.5, wa: 4.0 }), strike: PJ({ lean: .3, fua: 1.2, ffa: 1.0, wa: .7 }) }),
  // ---- dual blades
  d1: M({ su: 5, ac: 3, rc: 9, dmg: 6, kb: 2, stun: 16, limb: 'wt', next: 'd2', chain: 'p', wep: 1, trail: 1, snd: 'slash',
    wind: P({ fua: 2.9, ffa: 3.4, wa: 3.9 }), strike: P(Object.assign({ lean: .3, dx: 10, fua: 1.45, ffa: 1.2, wa: 1.0 }, STEP_L)) }),
  d2: M({ su: 5, ac: 3, rc: 9, dmg: 6, kb: 2, step: 4, stun: 16, limb: 'wbt', next: 'd3', chain: 'p', wep: 1, trail: 1, snd: 'slash',
    wind: P({ bua: 2.9, bfa: 3.4, wb: 3.9, fua: .4, ffa: 1.5 }), strike: P({ lean: .38, dx: 14, bua: 1.45, bfa: 1.2, wb: 1.0, fua: .2, ffa: 1.0, wa: .4, fth: .6, fsh: -.45, bth: -.45, bsh: -.15 }) }),
  d3: M({ su: 5, ac: 3, rc: 10, dmg: 6, kb: 3, step: 4, stun: 17, limb: 'wt', next: 'd4', chain: 'p', wep: 1, trail: 1, snd: 'slash',
    wind: P({ lean: .25, fua: .5, ffa: .3, wa: .2 }), strike: P({ lean: -.1, dx: 10, fua: 2.3, ffa: 2.6, wa: 3.0 }) }),
  d4: M({ su: 8, ac: 5, rc: 16, dmg: 10, kb: 9, step: 6, launch: -9, stun: 22, limb: 'wbt', heavy: 1, wep: 1, trail: 1, snd: 'slash2',
    wind: P({ lean: -.2, dx: -6, fua: -.2, ffa: -.6, wa: -1, bua: -.3, bfa: -.7, wb: -1.1 }),
    strike: P(Object.assign({ lean: .45, dx: 18, fua: 1.6, ffa: 1.6, wa: 1.62, bua: 1.5, bfa: 1.5, wb: 1.5 }, LUNGE_L)) }),
  // ---- daggers
  k1: M({ su: 4, ac: 3, rc: 8, dmg: 6, kb: 2, stun: 15, limb: 'wt', next: 'k2', chain: 'p', wep: 1, snd: 'whoosh',
    wind: P({ lean: .05, dx: -3, fua: .4, ffa: 1.6, wa: 1.6 }), strike: P(Object.assign({ lean: .3, dx: 12, fua: 1.57, ffa: 1.57, wa: 1.57 }, STEP_L)) }),
  k2: M({ su: 4, ac: 3, rc: 9, dmg: 6, kb: 2, step: 4, stun: 15, limb: 'wt', next: 'k3', chain: 'p', wep: 1, snd: 'whoosh',
    wind: P({ lean: 0, fua: .6, ffa: 1.9, wa: 1.9 }), strike: P(Object.assign({ lean: .35, dx: 16, fua: 1.75, ffa: 1.8, wa: 1.8 }, STEP_L)) }),
  k3: M({ su: 7, ac: 4, rc: 14, dmg: 9, kb: 6, step: 6, launch: -8, stun: 22, limb: 'wt', heavy: 1, wep: 1, trail: 1, snd: 'slash',
    wind: P({ lean: .25, dx: 6, fua: .5, ffa: .3, wa: .2 }), strike: P({ lean: -.15, dx: 12, fua: 2.3, ffa: 2.6, wa: 3.0 }) }),
  // ---- heavy (axes, hammers, maces, clubs) - two-handed swings
  h1: M({ su: 12, ac: 4, rc: 18, dmg: 13, kb: 5, stun: 26, bstun: 16, limb: 'wt', r: 26, next: 'h2', chain: 'p', heavy: 1, wep: 1, trail: 1, shock: 1, snd: 'whoosh2',
    wind: P({ lean: -.3, dx: -6, dy: -4, fua: 3.1, ffa: 3.4, wa: 3.8, bua: 2.9, bfa: 3.3 }),
    strike: P({ lean: .5, dx: 16, fua: 1.25, ffa: 1.0, wa: .55, bua: 1.1, bfa: .9, fth: .75, fsh: -.6, bth: -.6, bsh: -.2 }) }),
  h2: M({ su: 11, ac: 4, rc: 20, dmg: 12, kb: 10, step: 6, launch: -11, stun: 26, bstun: 16, limb: 'wt', r: 26, heavy: 1, wep: 1, trail: 1, snd: 'whoosh2',
    wind: P({ lean: -.2, dx: -6, fua: -.4, ffa: -.2, wa: -.9, bua: -.3, bfa: -.1 }), strike: P({ lean: .3, dx: 14, fua: 1.8, ffa: 2.1, wa: 2.6, bua: 1.7, bfa: 2.0 }) }),
  hl: M({ su: 10, ac: 5, rc: 20, dmg: 10, kb: 4, launch: -5, stun: 20, bstun: 14, limb: 'wt', r: 26, low: 1, crouch: 1, wep: 1, trail: 1, snd: 'whoosh2',
    wind: PC({ lean: .2, fua: -.3, ffa: -.3, wa: -.7 }), strike: PC({ lean: .55, dx: 10, fua: 1.35, ffa: 1.25, wa: 1.05, bua: 1.2, bfa: 1.1 }) }),
  hf: M({ su: 12, ac: 4, rc: 18, dmg: 14, kb: 8, dash: 10, stun: 26, bstun: 16, limb: 'wt', r: 26, heavy: 1, wep: 1, trail: 1, shock: 1, snd: 'whoosh2',
    wind: P({ lean: -.3, dx: -10, dy: -4, fua: 3.1, ffa: 3.4, wa: 3.8, bua: 2.9, bfa: 3.3 }),
    strike: P(Object.assign({ lean: .55, dx: 20, fua: 1.25, ffa: 1.0, wa: .55, bua: 1.1, bfa: .9 }, LUNGE_L)) }),
  // ---- polearms (long reach thrusts)
  p1: M({ su: 8, ac: 4, rc: 12, dmg: 8, kb: 5, stun: 18, limb: 'wt', r: 22, next: 'p2', chain: 'p', wep: 1, snd: 'whoosh',
    wind: P({ lean: -.05, dx: -10, fua: .6, ffa: 1.3, wa: 1.6, bua: .9, bfa: 1.6 }), strike: P(Object.assign({ lean: .35, dx: 16, fua: 1.55, ffa: 1.55, wa: 1.6, bua: 1.4, bfa: 1.5 }, STEP_L)) }),
  p2: M({ su: 8, ac: 4, rc: 12, dmg: 9, kb: 5, step: 4, stun: 18, limb: 'wt', r: 22, next: 'p3', chain: 'p', wep: 1, snd: 'whoosh',
    wind: P({ lean: -.05, dx: -8, fua: .8, ffa: 1.5, wa: 1.9, bua: 1.0, bfa: 1.7 }), strike: P(Object.assign({ lean: .3, dx: 18, fua: 1.75, ffa: 1.8, wa: 1.85, bua: 1.55, bfa: 1.7 }, STEP_L)) }),
  p3: M({ su: 11, ac: 5, rc: 18, dmg: 12, kb: 9, step: 6, launch: -9, stun: 24, limb: 'wt', r: 26, heavy: 1, wep: 1, trail: 1, snd: 'whoosh2',
    wind: P({ lean: -.25, dx: -6, fua: -.3, ffa: -.5, wa: -1.0, bua: -.2, bfa: -.4 }), strike: P(Object.assign({ lean: .4, dx: 16, fua: 1.5, ffa: 1.4, wa: 1.3, bua: 1.4, bfa: 1.3 }, LUNGE_L)) }),
  pl: M({ su: 9, ac: 5, rc: 18, dmg: 8, kb: 4, launch: -5, stun: 20, limb: 'wt', r: 22, low: 1, crouch: 1, wep: 1, snd: 'whoosh',
    wind: PC({ lean: .3, dx: -8, fua: .7, ffa: 1.2, wa: 1.35 }), strike: PC({ lean: .5, dx: 14, fua: 1.4, ffa: 1.4, wa: 1.35, bua: 1.3, bfa: 1.3 }) }),
  pf: M({ su: 10, ac: 4, rc: 16, dmg: 11, kb: 9, dash: 12, stun: 22, limb: 'wt', r: 22, heavy: 1, wep: 1, snd: 'whoosh2',
    wind: P({ lean: -.1, dx: -12, fua: .4, ffa: 1.2, wa: 1.6, bua: .8, bfa: 1.5 }), strike: P(Object.assign({ lean: .55, dx: 22, fua: 1.57, ffa: 1.57, wa: 1.6, bua: 1.5, bfa: 1.55 }, LUNGE_L)) }),
  pa: M({ su: 5, ac: 10, rc: 5, dmg: 8, kb: 5, stun: 18, limb: 'wt', r: 22, air: 1, over: 1, wep: 1, snd: 'whoosh',
    wind: PJ({ fua: 1.3, ffa: 1.9, wa: 1.9 }), strike: PJ({ lean: .3, fua: 1.1, ffa: 1.05, wa: 1.0 }) }),
  // ---- shield bash
  bash: M({ su: 8, ac: 4, rc: 14, dmg: 7, kb: 13, dash: 8, stun: 26, bstun: 16, limb: 'fh', r: 32, heavy: 1, wep: 1, snd: 'whoosh2',
    wind: P({ lean: -.1, dx: -8, fua: .9, ffa: 1.4 }), strike: P(Object.assign({ lean: .4, dx: 22, fua: 1.55, ffa: 1.55 }, LUNGE_L)) }),
  // ---- ranged
  shoot: M({ su: 6, ac: 1, rc: 14, dmg: 0, limb: 'wt', wep: 1, proj: 1, snd: null,
    wind: P({ lean: .05, fua: 1.4, ffa: 1.5, wa: 1.5, bua: 1.2, bfa: 1.7 }), strike: P({ lean: 0, dx: 4, fua: 1.57, ffa: 1.57, wa: 1.57, bua: 1.45, bfa: 1.62 }) }),
  burst: M({ su: 6, ac: 10, rc: 14, dmg: 0, limb: 'wt', wep: 1, proj: 1, snd: null,
    wind: P({ lean: .05, fua: 1.4, ffa: 1.5, wa: 1.5, bua: 1.2, bfa: 1.7 }), strike: P({ lean: 0, dx: 4, fua: 1.57, ffa: 1.57, wa: 1.57, bua: 1.45, bfa: 1.62 }) }),
  cshoot: M({ su: 6, ac: 1, rc: 14, dmg: 0, limb: 'wt', wep: 1, proj: 1, crouch: 1, snd: null,
    wind: PC({ lean: .2, fua: 1.4, ffa: 1.5, wa: 1.5, bua: 1.2, bfa: 1.7 }), strike: PC({ lean: .2, fua: 1.57, ffa: 1.57, wa: 1.57, bua: 1.45, bfa: 1.62 }) }),
  ashoot: M({ su: 4, ac: 1, rc: 10, dmg: 0, limb: 'wt', wep: 1, proj: 1, air: 1, snd: null,
    wind: PJ({ fua: 1.3, ffa: 1.3, wa: 1.3 }), strike: PJ({ fua: 1.2, ffa: 1.2, wa: 1.2, bua: 1.1, bfa: 1.3 }) }),
  draw: M({ su: 13, ac: 1, rc: 12, dmg: 0, limb: 'wt', wep: 1, proj: 1, snd: null,
    wind: P({ lean: -.05, fua: 1.57, ffa: 1.57, wa: 3.14, bua: 1.4, bfa: 1.75 }), strike: P({ lean: -.08, fua: 1.57, ffa: 1.57, wa: 3.14, bua: .9, bfa: 2.5 }) }),
  throw: M({ su: 8, ac: 1, rc: 12, dmg: 0, limb: 'wt', wep: 1, proj: 1, snd: 'whoosh',
    wind: P({ lean: -.2, dx: -4, fua: 3.2, ffa: 3.6, wa: 3.8 }), strike: P(Object.assign({ lean: .3, dx: 10, fua: 1.4, ffa: 1.4, wa: 1.4 }, STEP_L)) }),
  lob: M({ su: 10, ac: 1, rc: 14, dmg: 0, limb: 'wt', wep: 1, proj: 1, snd: 'whoosh',
    wind: P({ lean: -.15, fua: -.5, ffa: .1, wa: .1 }), strike: P({ lean: .15, dx: 6, fua: 2.4, ffa: 2.7, wa: 2.8 }) }),
  cast: M({ su: 10, ac: 1, rc: 14, dmg: 0, limb: 'wt', wep: 1, proj: 1, snd: 'magic',
    wind: P({ lean: -.1, fua: 2.6, ffa: 3.0, wa: 3.1 }), strike: P(Object.assign({ lean: .3, dx: 8, fua: 1.6, ffa: 1.9, wa: 2.2 }, STEP_L)) }),

  // ---- fighter powers
  sp_brawler: M({ su: 14, ac: 12, rc: 22, dmg: 20, kb: 15, launch: -14, dash: 24, stun: 30, bstun: 18, limb: 'fh', r: 30, heavy: 1, special: 1, trail: 1, fist: 1, snd: 'special',
    wind: P({ lean: .5, dy: 10, fua: -.6, ffa: .2, bua: -.8, bfa: 0, fth: .9, fsh: -1.4, bth: -.3, bsh: -1.0 }),
    strike: P(Object.assign({ lean: .6, dx: 22, fua: 1.57, ffa: 1.57, bua: -.5, bfa: .4 }, LUNGE_L)) }),
  sp_warrior: M({ su: 10, ac: 24, rc: 18, dmg: 6, kb: 5, dash: 13, hold: 1, hits: 3, every: 8, armor: 1, stun: 22, bstun: 12, limb: 'fh', r: 38, special: 1, snd: 'special',
    wind: PC({ lean: .3, fua: 1.2, ffa: 1.6 }), strike: P(Object.assign({ lean: .5, dx: 20, fua: 1.5, ffa: 1.5, bua: .4, bfa: 1.9 }, LUNGE_L)) }),
  sp_chef: M({ su: 6, ac: 36, rc: 10, nohit: 1, special: 1, snd: null,
    wind: P({ lean: -.05, fua: 1.2, ffa: 2.8 }), strike: P({ lean: -.12, head: -.25, fua: .95, ffa: 3.35, bua: .3, bfa: 1.0 }) }),
  sp_soldier: M({ su: 10, ac: 90, rc: 20, nohit: 1, special: 1, jet: 1, snd: null,
    wind: PC({ lean: .4, fua: .3, ffa: 1.0, bua: .1, bfa: .8 }), strike: P({ plant: false, hy: -64, lean: .5, fth: .3, fsh: -.4, bth: -.2, bsh: -.5, fua: 1.3, ffa: 1.1, bua: .9, bfa: 1.0, wa: 1.2 }) }),
  sp_woodsman: M({ su: 14, ac: 1, rc: 22, nohit: 1, special: 1, snd: null,
    wind: P({ lean: -.2, head: -.4, fua: 2.5, ffa: 2.5, wa: 4.0, bua: 2.2, bfa: 2.6 }), strike: P({ lean: -.25, head: -.45, fua: 2.6, ffa: 2.6, wa: 4.1, bua: 1.6, bfa: 3.0 }) }),
  sp_wizard: M({ su: 16, ac: 1, rc: 18, nohit: 1, special: 1, snd: null,
    wind: P({ lean: -.15, fua: 2.8, ffa: 3.1, wa: 3.2, bua: 2.6, bfa: 3.0 }), strike: P(Object.assign({ lean: .35, dx: 10, fua: 1.57, ffa: 1.7, wa: 2.0, bua: 1.5, bfa: 1.6 }, STEP_L)) }),
  sp_boxer: M({ su: 8, ac: 34, rc: 16, dmg: 3, kb: 1.2, dash: 10, hits: 6, every: 5, stun: 18, bstun: 10, limb: 'fh', r: 30, special: 1, fist: 1, snd: 'special',
    wind: P({ lean: .3, dy: 6, fua: .3, ffa: 2.2, bua: .2, bfa: 2.3 }), strike: P(Object.assign({ lean: .4, dx: 16, fua: 1.57, ffa: 1.57 }, STEP_L)) }),
  sp_agent: M({ su: 14, ac: 5, rc: 18, dmg: 16, kb: 11, launch: -9, unbl: 1, stun: 26, limb: 'ff', r: 30, heavy: 1, special: 1, trail: 1, snd: 'special',
    wind: P({ lean: .2, dy: 8 }), strike: P({ lean: -.55, head: .2, dx: 20, fth: 2.35, fsh: -.05, bth: -.1, bsh: -.05, fua: .2, ffa: 1.4, bua: -.7, bfa: .3 }) }),
  sp_bandit: M({ su: 6, ac: 10, rc: 18, dmg: 10, kb: 10, dash: 17, unbl: 1, steal: 1, stun: 26, limb: 'fh', r: 32, special: 1, snd: 'special',
    wind: P({ lean: .3, dx: -6, fua: .2, ffa: 1.0, bua: .1, bfa: .9 }), strike: P(Object.assign({ lean: .55, dx: 18, fua: 1.5, ffa: 1.4, bua: 1.4, bfa: 1.3 }, LUNGE_L)) })
};
// derived variants
const clone = (id, o) => Object.assign({}, MOVES[id], o);
MOVES.g1 = clone('b1', { su: 10, rc: 15, dmg: 12, kb: 5, heavy: 1, next: 'g2', snd: 'slash2' });
MOVES.g2 = clone('b3', { su: 13, rc: 20, dmg: 15, kb: 11, launch: -11, next: null });
MOVES.gf = clone('bf', { su: 12, dmg: 14 });
MOVES.kl = clone('bl', { su: 5, dmg: 6 });
MOVES.kf = clone('bf', { su: 7, dash: 13, dmg: 9, trail: 0 });
MOVES.ha = clone('ba', { su: 7, dmg: 11, heavy: 1 });
MOVES.w1 = clone('h1', { su: 10, dmg: 11, r: 30 });
MOVES.w2 = clone('h2', { su: 10, dmg: 11, r: 30, next: null });
MOVES.w1.next = 'w2';
MOVES.sw1 = clone('b1', { dmg: 7, next: null });

// ------------------------------------------------------------------ weapon classes
// set: w = weapon-button chain, d = down+weapon, f = forward+weapon, a = in air. k = sprite scale (units per px). gwa = idle weapon angle.
const CLS = {
  fists:  { name: 'Unarmed', set: { w: 'jab', d: 'lpunch', f: 'lunge', a: 'apunch' } },
  blade:  { name: 'Sword', k: .48, gwa: 2.6, set: { w: 'b1', d: 'bl', f: 'bf', a: 'ba' }, melee: 1 },
  great:  { name: 'Great Sword', k: .56, gwa: 2.7, set: { w: 'g1', d: 'bl', f: 'gf', a: 'ba' }, melee: 1 },
  dual:   { name: 'Dual Blades', k: .42, gwa: 2.6, set: { w: 'd1', d: 'kl', f: 'bf', a: 'ba' }, melee: 1, dual: 1 },
  dagger: { name: 'Dagger', k: .3, gwa: 1.9, set: { w: 'k1', d: 'kl', f: 'kf', a: 'ba' }, melee: 1 },
  heavy:  { name: 'Heavy', k: .5, gwa: 2.75, set: { w: 'h1', d: 'hl', f: 'hf', a: 'ha' }, melee: 1, twoHand: 1 },
  pole:   { name: 'Polearm', k: .82, gwa: 1.95, set: { w: 'p1', d: 'pl', f: 'pf', a: 'pa' }, melee: 1, twoHand: 1, grip: .3 },
  whip:   { name: 'Chain', k: .62, gwa: 2.6, set: { w: 'w1', d: 'hl', f: 'hf', a: 'ha' }, melee: 1 },
  staff:  { name: 'Magic Staff', k: .6, gwa: 2.9, set: { w: 'cast', d: 'bl', f: 'sw1', a: 'ba' }, ranged: 1, grip: .32 },
  fist:   { name: 'Fist Weapon', k: .2, set: { w: 'jab', d: 'lpunch', f: 'lunge', a: 'apunch' }, onFist: 1 },
  shield: { name: 'Shield', k: .4, set: { w: 'bash', d: 'lpunch', f: 'bash', a: 'apunch' }, onArm: 1 },
  gun:    { name: 'Gun', k: .3, gwa: 1.25, set: { w: 'shoot', d: 'cshoot', f: 'shoot', a: 'ashoot' }, ranged: 1 },
  bow:    { name: 'Bow', k: .44, gwa: 2.9, set: { w: 'draw', d: 'draw', f: 'draw', a: 'apunch' }, ranged: 1, grip: .5 },
  xbow:   { name: 'Crossbow', k: .38, gwa: 1.3, set: { w: 'shoot', d: 'cshoot', f: 'shoot', a: 'ashoot' }, ranged: 1 },
  thrown: { name: 'Thrown', k: .24, gwa: 2.4, set: { w: 'throw', d: 'throw', f: 'throw', a: 'throw' }, ranged: 1, hideCd: 1 },
  bomb:   { name: 'Explosive', k: .24, gwa: 2.2, set: { w: 'lob', d: 'lob', f: 'lob', a: 'lob' }, ranged: 1, hideCd: 1, center: 1 }
};

// ------------------------------------------------------------------ the 50 weapons (sprite index = array index)
// [name, class, damage x, speed x, price, element, projectile spec]
const WEAPONS = [
  ['Basic Sword', 'blade', 1.0, 1.0, 0, 'steel'],
  ['Double Sword', 'great', 1.3, .85, 700, 'steel'],
  ['Broad Sword', 'dual', .9, 1.05, 600, 'steel'],
  ['Katana', 'blade', 1.1, 1.2, 650, 'steel'],
  ['Scimitar', 'blade', 1.1, 1.05, 450, 'steel'],
  ['Dagger', 'dagger', .9, 1.25, 150, 'steel'],
  ['Fantasy Blade', 'blade', 1.25, 1.1, 1100, 'ice'],
  ['Crystal Sword', 'blade', 1.3, 1.0, 1200, 'ice'],
  ['Fire Sword', 'blade', 1.3, 1.05, 1300, 'fire'],
  ['Ancient Blade', 'blade', 1.2, 1.0, 900, 'gold'],
  ['Hatchet', 'heavy', .85, 1.2, 200, 'steel'],
  ['Heavy Axe', 'heavy', 1.25, .9, 750, 'steel'],
  ['Battle Axe', 'heavy', 1.3, .88, 850, 'steel'],
  ['Double Axe', 'heavy', 1.4, .82, 950, 'steel'],
  ['War Hammer', 'heavy', 1.5, .78, 1000, 'steel'],
  ['Mace', 'heavy', 1.05, 1.0, 350, 'steel'],
  ['Spiked Mace', 'heavy', 1.15, .95, 500, 'steel'],
  ['Wooden Club', 'heavy', .8, 1.05, 100, 'wood'],
  ['Spiked Club', 'heavy', 1.0, 1.0, 300, 'wood'],
  ['Steel Mace', 'heavy', 1.2, .92, 650, 'steel'],
  ['Spear', 'pole', 1.0, 1.05, 400, 'steel'],
  ['Trident', 'pole', 1.15, 1.0, 700, 'steel'],
  ['Double Spear', 'pole', 1.25, .95, 900, 'steel'],
  ['Basic Bow', 'bow', 1.0, 1.0, 450, 'wood', { k: 'arrow', spd: 19, dmg: 9, cd: 46, grav: .12 }],
  ['Crossbow', 'xbow', 1.0, 1.0, 800, 'wood', { k: 'bolt', spd: 26, dmg: 11, cd: 52 }],
  ['Javelin', 'thrown', 1.0, 1.15, 500, 'steel', { k: 'kunai', spd: 21, dmg: 8, cd: 32 }],
  ['Hunter Bow', 'bow', 1.2, 1.05, 850, 'wood', { k: 'arrow', spd: 22, dmg: 10, cd: 42, grav: .1 }],
  ['Sling', 'thrown', .8, 1.3, 150, 'wood', { k: 'stone', spd: 18, dmg: 6, cd: 26, grav: .25 }],
  ['Flail', 'whip', 1.2, .92, 800, 'steel'],
  ['Chain Blade', 'whip', 1.1, 1.02, 900, 'steel'],
  ['Revolver', 'gun', 1.0, 1.0, 900, 'bullet', { k: 'bullet', spd: 28, dmg: 10, cd: 42 }],
  ['SMG', 'gun', 1.0, 1.0, 1000, 'bullet', { k: 'bullet', spd: 28, dmg: 4, cd: 52, burst: 3 }],
  ['Plasma Rifle', 'gun', 1.0, 1.0, 1300, 'plasma', { k: 'plasma', spd: 16, dmg: 12, cd: 54 }],
  ['Shotgun', 'gun', 1.0, 1.0, 1100, 'bullet', { k: 'pellet', spd: 24, dmg: 3.4, cd: 64, pellets: 5, life: 16 }],
  ['Laser Gun', 'gun', 1.0, 1.15, 1200, 'laser', { k: 'laser', spd: 34, dmg: 8, cd: 34 }],
  ['Dynamite', 'bomb', 1.3, 1.0, 800, 'fire', { k: 'bomb', dmg: 16, cd: 96, radius: 150, fuse: 18 }],
  ['Bomb', 'bomb', 1.1, 1.0, 600, 'fire', { k: 'bomb', dmg: 13, cd: 86, radius: 135, fuse: 12 }],
  ['Grenade', 'bomb', 1.0, 1.0, 500, 'fire', { k: 'bomb', dmg: 12, cd: 80, radius: 130, fuse: 8 }],
  ['Sci-Fi Bomb', 'bomb', 1.4, 1.0, 1400, 'plasma', { k: 'bomb', dmg: 18, cd: 100, radius: 170, fuse: 6, plasma: 1 }],
  ['Molotov', 'bomb', .9, 1.0, 700, 'fire', { k: 'bomb', dmg: 6, cd: 100, radius: 90, fuse: 0, fire: 1 }],
  ['Fire Staff', 'staff', 1.1, 1.0, 1000, 'fire', { k: 'fireball', spd: 13, dmg: 11, cd: 54 }],
  ['Magic Wand', 'staff', .95, 1.15, 800, 'fire', { k: 'fireball', spd: 15, dmg: 9, cd: 42 }],
  ['Gauntlet', 'fist', 1.4, .92, 600, 'steel'],
  ['Brass Knuckles', 'fist', 1.25, 1.05, 350, 'gold'],
  ['Round Shield', 'shield', 1.0, 1.0, 400, 'wood', { guard: .9 }],
  ['Heavy Shield', 'shield', 1.2, .92, 700, 'steel', { guard: .82 }],
  ['Cyber Blade', 'blade', 1.3, 1.15, 1300, 'laser'],
  ['Twin Blades', 'dual', .85, 1.2, 650, 'steel'],
  ['Giant Shears', 'great', 1.2, .92, 750, 'steel'],
  ['Laser Sword', 'blade', 1.45, 1.1, 1500, 'laser'],
  // ---- v5.7 EXCLUSIVE: bought with diamonds only (art = a recoloured sprite, same shape as sprite w[8])
  ['Diamond Katana', 'blade', 1.5, 1.22, 0, 'ice', null, 500, 3],
  ['Dragon Fang Axe', 'heavy', 1.7, .86, 0, 'fire', null, 800, 12],
  ['Thunder Spear', 'pole', 1.55, 1.08, 0, 'laser', null, 1200, 20],
  ['Void Blaster', 'gun', 1.0, 1.0, 0, 'plasma', { k: 'plasma', spd: 18, dmg: 16, cd: 46 }, 1800, 30],
  ['Celestial Blade', 'blade', 1.75, 1.15, 0, 'gold', null, 2500, 49],
  // ---- v6.3: season 2 / 3 weapons (diamonds, unlock with the season) and the exclusive heroes' own weapons
  ['Storm Rifle', 'gun', 1.0, 1.0, 0, 'laser', { k: 'laser', spd: 36, dmg: 7, cd: 40, burst: 3 }, 3000, 33, 2],
  ['Rail Cannon', 'gun', 1.0, 1.0, 0, 'plasma', { k: 'plasma', spd: 22, dmg: 20, cd: 56 }, 4000, 32, 2],
  ['Sun Lance', 'pole', 1.85, 1.05, 0, 'gold', null, 5000, 21, 3],
  ['Abyss Blade', 'great', 2.0, .92, 0, 'plasma', null, 6000, 1, 3],
  ['Hunter Spear', 'pole', 1.6, 1.1, 0, 'steel', null, 1500, 20],
  ['Arc Gauntlet', 'fist', 1.7, 1.15, 0, 'laser', null, 1500, 42]
].map((w, i) => ({ id: i, name: w[0], cls: w[1], dmg: w[2], spd: w[3], price: w[4], el: w[5], pr: w[6] || null, dia: w[7] || 0, spr: w[8], season: w[9] || 0 }));
if (window.SPRITES) for (const w of WEAPONS) if (w.spr != null) SPRITES.weapons[w.id] = SPRITES.weapons[w.spr];
const ELEM = { steel: '#ffffff', wood: '#f3e6c8', ice: '#a6ecff', fire: '#ffae3d', gold: '#ffe08a', laser: '#7fdcff', plasma: '#86ffd2', bullet: '#fff2a0' };

// ------------------------------------------------------------------ fighters
const CHARS = [
  { id: 'brawler', name: 'Brawler', price: 0, hp: 100, spd: 1.0, pow: 1.0, sig: -1, body: 'jacket', power: 'Rage Rush',
    desc: 'Explodes forward in a blur and launches the enemy sky-high with a huge uppercut.',
    pal: { torso: '#303036', torsoD: '#1f1f24', hi: '#55555f', shirt: '#c6ccd6', sleeve: '#303036', sleeveD: '#1f1f24', hand: '#e35d57', handD: '#b8443f', legs: '#2f58ae', legsD: '#21407f', shoe: '#2a2a2e', glow: '#ff6a3d' } },
  { id: 'warrior', name: 'Warrior', price: 400, hp: 110, spd: .95, pow: 1.05, sig: 0, body: 'armor', power: 'Shield Charge',
    desc: 'Charges behind her shield, slamming the enemy three times. Attacks cannot stop her.',
    head: { h: 92, ox: -4, oy: -10 },
    pal: { torso: '#2b2b31', torsoD: '#1d1d22', hi: '#4a4a52', acc: '#c42f2f', accD: '#8e1f1f', sleeve: '#2b2b31', sleeveD: '#1d1d22', hand: '#6b4630', handD: '#4e3322', legs: '#2b2b31', legsD: '#1d1d22', shoe: '#9e2626', glow: '#ff4a4a' } },
  { id: 'chef', name: 'Big Chef', price: 500, hp: 125, spd: .85, pow: 1.0, sig: 17, body: 'chef', power: 'Feast',
    desc: 'Eats a giant drumstick: heals 25 HP and hits 30% harder for 8 seconds.',
    head: { h: 108, ox: -2, oy: -22 },
    pal: { torso: '#e6dcc4', torsoD: '#c9bd9f', hi: '#f6f0e0', acc: '#f4efe2', sleeve: '#e6dcc4', sleeveD: '#c9bd9f', fore: '#f2b48f', foreD: '#d99573', hand: '#f2b48f', handD: '#d99573', legs: '#3a3a40', legsD: '#2a2a2f', shoe: '#222', glow: '#ffcf6a' } },
  { id: 'woodsman', name: 'Woodsman', price: 600, hp: 105, spd: 1.0, pow: 1.0, sig: 26, body: 'hunter', power: 'Arrow Rain',
    desc: 'Fires a volley into the sky that rains down on the enemy. Block it standing up.',
    head: { h: 96, ox: -2, oy: -6 },
    pal: { torso: '#4f7a35', torsoD: '#3c5e28', hi: '#6a9a4a', acc: '#6b4a2e', sleeve: '#4f7a35', sleeveD: '#3c5e28', hand: '#f0b48c', handD: '#d2946c', legs: '#486c2f', legsD: '#375424', shoe: '#6b4a2e', glow: '#b6ff6a' } },
  { id: 'boxer', name: 'Boxer', price: 700, hp: 100, spd: 1.15, pow: 1.0, sig: -1, body: 'bare', power: 'Champion Flurry', fistBonus: 1.25,
    desc: 'Blitzes in with six lightning punches and a title-winning uppercut. Fists hit 25% harder.',
    head: { h: 86, ox: -2, oy: -6 },
    pal: { torso: '#f2b48f', torsoD: '#d99573', hi: '#ffd2b5', acc: '#d92b2b', sleeve: '#f2b48f', sleeveD: '#d99573', hand: '#d92b2b', handD: '#a51e1e', legs: '#242428', legsD: '#1a1a1d', shin: '#f2b48f', shinD: '#d99573', shoe: '#1c1c1c', glow: '#ff5a3a' } },
  { id: 'bandit', name: 'Bandit', price: 800, hp: 95, spd: 1.2, pow: .95, sig: 5, body: 'stripes', power: 'Steal',
    desc: 'Lunges and robs the enemy: steals 10 HP and their whole power bar. Cannot be blocked.',
    head: { h: 90, ox: -2, oy: -6 },
    pal: { torso: '#f2f2f2', torsoD: '#cfcfcf', hi: '#ffffff', acc: '#2a2a2e', sleeve: '#f2f2f2', sleeveD: '#cfcfcf', hand: '#2a2a2e', handD: '#1c1c1f', legs: '#2d3e63', legsD: '#22304d', shoe: '#5a3a26', glow: '#ffd84a' } },
  { id: 'agent', name: 'Agent', price: 1000, hp: 95, spd: 1.1, pow: 1.05, sig: 30, body: 'jacket', power: 'Shadow Step',
    desc: 'Vanishes in smoke, reappears behind the enemy and lands an unblockable kick.',
    head: { h: 100, ox: -4, oy: -4 },
    pal: { torso: '#262629', torsoD: '#18181a', hi: '#45454d', shirt: '#6f7480', sleeve: '#262629', sleeveD: '#18181a', hand: '#1c1c1e', handD: '#111', legs: '#2a2c33', legsD: '#1e2026', shoe: '#5a3a26', glow: '#b07fff' } },
  { id: 'soldier', name: 'Soldier', price: 1200, hp: 115, spd: .95, pow: 1.1, sig: 32, body: 'soldier', power: 'Jet Strike',
    desc: 'Blasts into the air on a jetpack and dives onto the enemy with a huge explosion.',
    head: { h: 92, ox: -2, oy: -6 },
    pal: { torso: '#2f4470', torsoD: '#223252', hi: '#4a6496', acc: '#1c2740', sleeve: '#2f4470', sleeveD: '#223252', hand: '#26324a', handD: '#1b2436', legs: '#2f4470', legsD: '#223252', shoe: '#1d2638', glow: '#6ab4ff' } },
  { id: 'wizard', name: 'Wizard', price: 1500, hp: 90, spd: .95, pow: 1.15, sig: 40, body: 'robe', power: 'Frost Orb',
    desc: 'Hurls a huge orb of ice that freezes the enemy solid for nearly two seconds.',
    head: { h: 88, ox: -2, oy: 0, hat: { h: 64, ox: -4, oy: -50 } },
    pal: { torso: '#7b3fa0', torsoD: '#5e2c7e', hi: '#9a5cc2', acc: '#4a2464', sleeve: '#7b3fa0', sleeveD: '#5e2c7e', hand: '#f0c0a0', handD: '#d6a080', legs: '#3a2a40', legsD: '#2a1e2e', shoe: '#4a3020', glow: '#8fe6ff' } }
];

// ------------------------------------------------------------------ v3: power archetypes for the new fighters
// Every archetype is animated with the fighter's own equipped weapon (or fists).
const SPW = o => M(Object.assign({ special: 1, snd: 'special', wl: 1 }, o));
const RAISE = P({ lean: -.15, head: -.35, fua: 3.0, ffa: 3.1, wa: 3.14, bua: 2.5, bfa: 2.9, wb: 3 });
Object.assign(MOVES, {
  sp_cyclone: SPW({ su: 10, ac: 42, rc: 16, dmg: 4, kb: 2.5, hits: 6, every: 7, dash: 5, hold: 1, area: 165, stun: 18, bstun: 8, r: 40, spin: 1,
    wind: P({ lean: -.25, dx: -6, fua: 3.0, ffa: 3.5, wa: 3.9, bua: 2.6, bfa: 3.0 }), strike: P({ lean: .2, fua: 1.57, ffa: 1.57, wa: 1.6, bua: -1.2, bfa: -1 }) }),
  sp_skyfall: SPW({ su: 8, ac: 90, rc: 20, nohit: 1, jet: 1,
    wind: PC({ lean: .4, fua: -.4, ffa: .3, bua: -.6, bfa: .2, wa: .2 }),
    airPose: PJ({ lean: -.2, head: -.2, fua: 3.1, ffa: 3.4, wa: 3.9, bua: 2.9, bfa: 3.3 }),
    strike: P({ lean: .6, dy: 18, fua: 1.0, ffa: .5, wa: .2, bua: .9, bfa: .5, fth: 1.1, fsh: -1.6, bth: -.2, bsh: -1.2 }) }),
  sp_phantom: SPW({ su: 8, ac: 12, rc: 26, nohit: 1,
    wind: P({ lean: .3, dx: -8, fua: -.4, ffa: .3, wa: -.2, bua: -.6, bfa: .2 }), strike: P(Object.assign({ lean: .6, dx: 10, fua: 1.4, ffa: 1.3, wa: 1.1, bua: -.6, bfa: .3 }, LUNGE_L)) }),
  sp_hurl: SPW({ su: 14, ac: 1, rc: 18, nohit: 1,
    wind: P({ lean: -.3, dx: -8, fua: 3.3, ffa: 3.7, wa: 3.9 }), strike: P(Object.assign({ lean: .4, dx: 12, fua: 1.4, ffa: 1.3, wa: 1.3 }, LUNGE_L)) }),
  sp_dragon: SPW({ su: 8, ac: 22, rc: 18, dmg: 6, kb: 2, hits: 3, every: 7, area: 125, stun: 22, bstun: 10, r: 34, trail: 1,
    wind: PC({ lean: .5, fua: .2, ffa: .6, wa: .3, bua: -.4, bfa: .3 }),
    strike: P({ plant: false, hy: -64, lean: -.15, head: -.4, fua: 2.9, ffa: 3.1, wa: 3.2, bua: .4, bfa: 1.0, fth: .9, fsh: -1.4, bth: -.3, bsh: -.6 }) }),
  sp_eruption: SPW({ su: 14, ac: 1, rc: 22, nohit: 1,
    wind: P({ lean: -.2, head: -.3, fua: 3.0, ffa: 3.3, wa: 3.7, bua: 2.7, bfa: 3.1 }), strike: PC({ lean: .6, fua: 1.0, ffa: .3, wa: .05, bua: .9, bfa: .3 }) }),
  sp_barrage: SPW({ su: 16, ac: 1, rc: 18, nohit: 1, wind: P({ lean: .1, fua: .4, ffa: .9, wa: 1.0 }), strike: RAISE }),
  sp_thunder: SPW({ su: 18, ac: 1, rc: 22, nohit: 1, wind: PC({ lean: .3, fua: .3, ffa: .6, wa: .5 }), strike: Object.assign({}, RAISE, { bua: 2.9, bfa: 3.1 }) }),
  sp_vortex: SPW({ su: 14, ac: 1, rc: 18, nohit: 1,
    wind: P({ lean: -.15, fua: 2.6, ffa: 3.0, wa: 3.1, bua: 2.4, bfa: 2.9 }), strike: P(Object.assign({ lean: .3, dx: 8, fua: 1.57, ffa: 1.75, wa: 2.0, bua: 1.5, bfa: 1.7 }, STEP_L)) }),
  sp_clone: SPW({ su: 12, ac: 1, rc: 18, nohit: 1,
    wind: P({ lean: -.1, fua: .3, ffa: 1.2, wa: 1.4 }), strike: P(Object.assign({ lean: .25, dx: 6, fua: 1.6, ffa: 1.6, wa: 1.6, bua: -.3, bfa: .5 }, STEP_L)) }),
  sp_drain: SPW({ su: 10, ac: 8, rc: 18, dmg: 15, kb: 7, dash: 18, r: 36, stun: 24, drain: .5, trail: 1, heavy: 1,
    wind: P({ lean: -.1, dx: -8, fua: .3, ffa: 1.2, wa: 1.57 }), strike: P(Object.assign({ lean: .55, dx: 22, fua: 1.57, ffa: 1.57, wa: 1.57 }, LUNGE_L)) }),
  sp_berserk: SPW({ su: 20, ac: 1, rc: 14, nohit: 1,
    wind: PC({ lean: .5, head: .3, fua: .2, ffa: 2.4, bua: .1, bfa: 2.5 }), strike: P({ lean: -.3, head: -.7, fua: 2.3, ffa: 2.0, wa: 2.4, bua: 2.2, bfa: 1.8, wb: 2.2 }) }),
  sp_hook: SPW({ su: 10, ac: 1, rc: 34, nohit: 1,
    wind: P({ lean: -.2, dx: -4, fua: 3.2, ffa: 3.6, wa: 3.8 }), strike: P(Object.assign({ lean: .3, dx: 10, fua: 1.4, ffa: 1.4, wa: 1.4 }, STEP_L)) }),
  sp_hookfin: SPW({ su: 4, ac: 6, rc: 22, dmg: 16, kb: 8, launch: -14, r: 36, area: 140, stun: 30, heavy: 1, trail: 1,
    wind: P({ lean: .4, dy: 14, fua: .2, ffa: 1.0, wa: .4, fth: .9, fsh: -1.4, bth: -.1, bsh: -1.0 }),
    strike: P({ lean: -.1, head: -.4, dy: -4, dx: 16, fua: 2.6, ffa: 2.9, wa: 3.1, fth: .3, fsh: -.1, bth: -.2, bsh: -.2 }) }),
  sp_meteor: SPW({ su: 18, ac: 1, rc: 20, nohit: 1, wind: PC({ lean: .3, fua: .2, ffa: .5, wa: .4 }), strike: RAISE }),
  sp_counter: SPW({ su: 4, ac: 54, rc: 18, nohit: 1, counter: 1,
    wind: P({ lean: .1, fua: .9, ffa: 2.0, wa: 1.57, bua: .8, bfa: 2.1 }), strike: PC({ lean: .25, head: .1, fua: 1.0, ffa: 2.3, wa: 1.57, bua: .9, bfa: 2.2 }),
    slash: P(Object.assign({ lean: .5, dx: 14, fua: 1.6, ffa: 1.6, wa: 1.62 }, LUNGE_L)) }),
  sp_sprint: SPW({ su: 6, ac: 45, rc: 18, nohit: 1, ghost: 1,
    wind: PC({ lean: .55, fua: -.5, ffa: .4, wa: .2, bua: -.7, bfa: .4 }), strike: P(Object.assign({ lean: .55, dx: 10, fua: 1.5, ffa: 1.5, wa: 1.5, bua: -.7, bfa: .3 }, LUNGE_L)) }),
  sp_web: SPW({ su: 10, ac: 1, rc: 28, nohit: 1,
    wind: P({ lean: -.1, fua: 1.2, ffa: 2.2, wa: 1.6, bua: .3, bfa: 1.2 }), strike: P(Object.assign({ lean: .3, dx: 8, fua: 1.55, ffa: 1.55, wa: 1.55, bua: -.3, bfa: .4 }, STEP_L)) }),
  sp_flight: SPW({ su: 10, ac: 58, rc: 16, nohit: 1,
    wind: PC({ lean: .4, fua: -.3, ffa: .3, bua: -.5, bfa: .3 }),
    strike: P(Object.assign({ lean: .15, head: .3, fua: -.4, ffa: .3, wa: .3, bua: -.6, bfa: .2 }, STEP_L)) }),
  sp_missiles: SPW({ su: 14, ac: 1, rc: 26, nohit: 1,
    wind: PC({ lean: .45, fua: .2, ffa: .6, bua: .1, bfa: .5 }), strike: P({ lean: -.2, head: -.3, fua: 2.4, ffa: 2.6, wa: 2.4, bua: 2.3, bfa: 2.6 }) }),
  sp_pounce: SPW({ su: 10, ac: 26, rc: 20, nohit: 1,
    wind: PC({ lean: .65, fua: -.6, ffa: .3, wa: -.4, bua: -.8, bfa: .2 }), airPose: PJ({ lean: .55, fua: 1.45, ffa: 1.35, wa: 1.3, bua: -.8, bfa: .2 }),
    strike: P(Object.assign({ lean: .6, dx: 14, fua: 1.4, ffa: 1.3, wa: 1.2, bua: -.6, bfa: .3 }, LUNGE_L)) }),
  sp_swagger: SPW({ su: 40, ac: 2, rc: 26, nohit: 1,
    wind: P({ lean: -.05, head: -.15, fua: 2.6, ffa: 3.1, wa: 2.2, bua: .1, bfa: .6 }), strike: P(Object.assign({ lean: .45, dx: 16, fua: 1.95, ffa: 1.85, wa: 1.75, bua: -.4, bfa: .5 }, LUNGE_L)) }),
  sp_beam: SPW({ su: 16, ac: 34, rc: 16, nohit: 1, beam: 1,
    wind: P({ lean: -.2, dx: -6, fua: 2.4, ffa: 2.9, wa: 3.1, bua: 2.3, bfa: 2.8 }), strike: P(Object.assign({ lean: .2, fua: 1.57, ffa: 1.57, wa: 1.57, bua: 1.45, bfa: 1.62 }, STEP_L)) })
});
// power elements: colours and on-hit effects
const PEL = {
  fire: { c: '#ff8a2a', c2: '#ffd34a', d: 'Sets the enemy on fire.' }, ice: { c: '#8fe6ff', c2: '#ffffff', d: 'Freezes the enemy solid.' },
  shadow: { c: '#9b5cff', c2: '#2a1640', d: 'Cannot be blocked.' }, lightning: { c: '#ffe94a', c2: '#ffffff', d: 'Stuns for longer.' },
  poison: { c: '#8aff4a', c2: '#2f6a12', d: 'Poisons the enemy.' }, holy: { c: '#fff2b0', c2: '#ffd84a', d: 'Heals the user.' },
  blood: { c: '#ff2a3a', c2: '#6a0010', d: 'Steals health.' }, plasma: { c: '#62ffd8', c2: '#e0fff6', d: 'Extra damage.' },
  wind: { c: '#cfffff', c2: '#7fd0c0', d: 'Huge knockback.' }, earth: { c: '#d0a060', c2: '#6a4a2a', d: 'Launches the enemy high.' },
  water: { c: '#3aa8ff', c2: '#cfefff', d: 'Huge knockback.' }, stone: { c: '#c8c8bc', c2: '#5a5a55', d: 'Turns the enemy to stone.' },
  void: { c: '#c03aff', c2: '#100018', d: 'Cannot be blocked.' }
};
const PTYPE = {
  cyclone: 'Spins into a whirlwind of weapon strikes that shreds everything nearby.',
  skyfall: 'Leaps sky-high and crashes down weapon-first, blasting a shockwave on landing.',
  phantom: 'Dashes straight through the enemy. A moment later the hits land. Cannot be blocked.',
  hurl: 'Hurls a giant spinning copy of their weapon that flies out and comes back.',
  dragon: 'A rising weapon strike that carries the enemy up in a pillar of energy.',
  eruption: 'Stabs the ground and sends an eruption racing along the floor. Block it low.',
  barrage: 'Summons a rain of copies of their weapon onto the enemy. Block it standing.',
  thunder: 'Raises the weapon to the sky and calls three strikes down on the enemy.',
  vortex: 'Opens a vortex that drags the enemy in, grinds them, then explodes.',
  clone: 'Sends a shadow double charging across the stage.',
  drain: 'A lunging strike that drinks the enemy\'s life to heal.',
  berserk: 'Roars, blasting the enemy back, then fights 30% harder and 15% faster for 8 seconds.',
  hook: 'Throws a chained hook that drags the enemy in for a brutal finisher.',
  meteor: 'Calls three meteors down from the sky onto the enemy.',
  counter: 'Takes a perfect guard stance. Any hit - even a projectile - is punished with a teleport counter.',
  beam: 'Fires a devastating beam from their weapon across the whole stage.',
  sprint: 'Zig-zags through the enemy at super speed: five hits and a launching uppercut. Cannot be blocked.',
  web: 'Shoots a silk strand that wraps the enemy and yanks them in for a flying kick.',
  flight: 'Plants his feet and sweeps burning eye-lasers across the floor. Block it standing.',
  missiles: 'Launches six homing micro-missiles that chase the enemy.',
  pounce: 'Leaps across the stage like a tiger and lands a spear strike with claw slashes.',
  swagger: 'Puts the shades on: the enemy freezes in fear. Struts in and swings for a home run.'
};
// finishers for the original nine
const EXEC0 = { brawler: ['behead', 'Head Hunter'], warrior: ['bisect', 'Cleaved'], chef: ['halve', 'Chopped'], woodsman: ['bisect', 'Timber!'],
  boxer: ['heart', 'Heart Stopper'], bandit: ['heart', 'Pickpocket'], agent: ['abyss', 'Vanished', 'hands'], soldier: ['explode', 'Grenade Hug'], wizard: ['shatter', 'Ice Statue', 'ice'] };
for (const C of CHARS) C.ex = EXEC0[C.id];

// ------------------------------------------------------------------ v3: 50 new fighters (drawn procedurally, see looks.js)
// [id, name, price, hp, spd, pow, signature weapon, body, gear, look, palette, [power, element, level, power name], [finisher, name, variant]]
const NEW_FIGHTERS = [
  // ---- SKILLED
  ['ronin', 'Ronin', 1800, 100, 1.1, 1.04, 3, 'gi', ['scarf'], { head: 'straw', skin: '#e3ad86', stubble: 1 }, { t: '#39465f', a: '#d8cfb8', l: '#262b38', scarf: '#b8262b', g: '#cfffff' }, ['phantom', 'wind', 1, 'Gale Step'], ['behead', 'Clean Cut']],
  ['shade', 'Shade', 2000, 92, 1.22, 1.0, 5, 'gi', ['scarf'], { head: 'ninja', c1: '#1d1d24', c2: '#c22a2a', skin: '#e8b896' }, { t: '#24242c', a: '#c22a2a', l: '#1d1d24', scarf: '#c22a2a', g: '#9b5cff' }, ['clone', 'shadow', 1, 'Shadow Double'], ['abyss', 'Swallowed', 'hands']],
  ['brute', 'Brute', 2200, 125, .88, 1.08, 18, 'tank', [], { head: 'punk', skin: '#e9a27c', hair: '#5fd34a' }, { t: '#e4dfd2', a: '#3a3a40', l: '#33507a', bare: 1, g: '#ff4a3a' }, ['berserk', 'blood', 1, 'Rampage'], ['heart', 'Heartbreaker']],
  ['trueno', 'El Trueno', 2400, 105, 1.12, 1.03, -1, 'bare', ['cape'], { head: 'lucha', c1: '#f2c12e', c2: '#d12b2b', skin: '#d99a6c' }, { t: '#d99a6c', a: '#d12b2b', l: '#d12b2b', shin: '#f2c12e', cape: '#d12b2b', bare: 1, g: '#ffe94a' }, ['skyfall', 'lightning', 1, 'Thunder Drop'], ['crush', 'Piledriver']],
  ['bjorn', 'Bjorn', 2600, 118, .92, 1.07, 12, 'fur', [], { head: 'viking', skin: '#efb58e', beard: '#d0702a', metal: '#9aa0a8', braid: 1 }, { t: '#6b4a33', a: '#d8c8b0', l: '#4a3a2e', g: '#ffb04a' }, ['skyfall', 'earth', 1, 'Ragnarok Leap'], ['bisect', 'Split in Two']],
  ['centurion', 'Centurion', 2800, 110, 1.0, 1.05, 20, 'armor', ['cape'], { head: 'gladiator', skin: '#d9a07a', metal: '#d8a93a', crest: '#c22a2a', stubble: 1 }, { t: '#c9a24a', a: '#8e1f1f', l: '#6e3a22', cape: '#a8221f', g: '#ffd84a' }, ['hurl', 'earth', 1, 'Spear of Rome'], ['impale', 'Skewered']],
  ['dusty', 'Dusty', 3000, 98, 1.12, 1.05, 30, 'jacket', [], { head: 'cowboy', skin: '#e2a985', c1: '#7a4a2a', c2: '#b32a2a' }, { t: '#8a6a48', a: '#5a3a22', shirt: '#d6c6a0', l: '#3a4a6a', shoe: '#5a3a22', g: '#ffd27a' }, ['phantom', 'fire', 1, 'High Noon'], ['explode', 'Dynamite Surprise']],
  ['monk', 'Iron Monk', 3200, 105, 1.15, 1.02, 42, 'robe', ['beads'], { head: 'monk', skin: '#e3ad86' }, { t: '#e3821f', a: '#a8461a', l: '#c96a16', g: '#ffd84a' }, ['dragon', 'holy', 1, 'Rising Lotus'], ['explode', 'Pressure Point']],
  ['redbeard', 'Redbeard', 3500, 112, 1.0, 1.06, 4, 'jacket', [], { head: 'pirate', skin: '#e8b08a', beard: '#b8361f', c1: '#1e1e22' }, { t: '#9a1f22', a: '#d8a93a', shirt: '#e8e0cc', l: '#2a2a33', shoe: '#3a2418', g: '#3aa8ff' }, ['hook', 'water', 1, 'Anchor Hook'], ['abyss', 'Davy Jones', 'tentacles']],
  // ---- VETERAN
  ['morbus', 'Dr. Morbus', 4000, 100, 1.0, 1.08, 39, 'cloak', [], { head: 'plague', c1: '#1d1d22', c2: '#e8e0c8', eye: '#8aff4a' }, { t: '#2a2a30', a: '#5a4a3a', l: '#1f1f24', hand: '#3a3026', g: '#8aff4a' }, ['eruption', 'poison', 2, 'Pestilence'], ['melt', 'Black Death']],
  ['shogun', 'Shogun', 4400, 115, 1.0, 1.1, 1, 'armor', ['pads'], { head: 'samurai', c1: '#2a2a30', c2: '#d8a93a', menpo: '#8e1f1f', skin: '#e3ad86' }, { t: '#8e1f1f', a: '#2a2a30', l: '#2a2a30', g: '#ff3a3a' }, ['cyclone', 'blood', 2, 'Crimson Tempest'], ['behead', 'Final Honor']],
  ['yeti', 'Yeti', 4800, 130, .85, 1.1, -1, 'fur', [], { head: 'beast', kind: 'yeti', c1: '#e8eef2', c2: '#8fa8b8', eye: '#6ae0ff' }, { t: '#e8eef2', a: '#b8c8d4', l: '#d8e2ea', hand: '#8fa8b8', shoe: '#8fa8b8', g: '#8fe6ff' }, ['skyfall', 'ice', 2, 'Avalanche'], ['shatter', 'Deep Freeze', 'ice']],
  ['ankhra', 'Ankh-Ra', 5200, 108, .95, 1.08, 9, 'wraps', [], { head: 'mummy', c1: '#d8cba8', eye: '#ffd84a' }, { t: '#d8cba8', a: '#a89a78', l: '#c8bb98', hand: '#c8bb98', g: '#ffd84a' }, ['vortex', 'earth', 2, 'Sandstorm Tomb'], ['swarm', 'Scarab Swarm', 'scarab']],
  ['grinner', 'Grinner', 5600, 98, 1.18, 1.06, 47, 'stripes', [], { head: 'jester', c1: '#6a2a9a', c2: '#3aa84a', skin: '#f4f0f0' }, { t: '#6a2a9a', a: '#3aa84a', l: '#2a2a33', hand: '#f4f0f0', g: '#c86aff' }, ['clone', 'shadow', 2, 'Funhouse'], ['halve', 'Sawed in Half']],
  ['fenrir', 'Fenrir', 6000, 112, 1.15, 1.1, 42, 'fur', ['tail'], { head: 'beast', kind: 'wolf', c1: '#6a6a74', c2: '#3a3a42', eye: '#ffcf4a' }, { t: '#4a3a33', a: '#6a6a74', l: '#3a3a44', hand: '#6a6a74', tail: '#6a6a74', g: '#ff3a3a' }, ['berserk', 'blood', 2, 'Blood Moon'], ['heart', 'Feeding Time']],
  ['unit7', 'Unit-7', 6500, 110, 1.0, 1.1, 34, 'robot', [], { head: 'robot', c1: '#b8c0c8', c2: '#5a6470', eye: '#4ae0ff' }, { t: '#b8c0c8', a: '#4ae0ff', l: '#7a8490', hand: '#5a6470', g: '#4ae0ff' }, ['thunder', 'lightning', 2, 'Overload'], ['lightning', 'Short Circuit']],
  ['sunking', 'Sun King', 7000, 108, 1.0, 1.12, 21, 'royal', ['cape'], { head: 'pharaoh', skin: '#b8784a', c1: '#d8a93a', c2: '#1f4aa8' }, { t: '#f2ead8', a: '#d8a93a', l: '#f2ead8', hand: '#b8784a', cape: '#1f4aa8', g: '#ffcf4a' }, ['meteor', 'fire', 2, 'Wrath of the Sun'], ['incinerate', 'Sunburn', 'fire']],
  ['toxin', 'Toxin', 7500, 112, 1.02, 1.1, 37, 'soldier', [], { head: 'gasmask', c1: '#2f3a2a', c2: '#6a6a62', eye: '#b6ff4a' }, { t: '#d8c22a', a: '#2f3a2a', l: '#c8b22a', hand: '#2f3a2a', g: '#8aff4a' }, ['barrage', 'poison', 2, 'Toxic Rain'], ['melt', 'Acid Bath']],
  // ---- ELITE
  ['brynja', 'Brynja', 8500, 115, 1.05, 1.12, 22, 'plate', ['wings'], { head: 'valk', skin: '#f2c4a4', hair: '#f2d36a', metal: '#c8ccd4' }, { t: '#c8ccd4', a: '#3a6ab8', l: '#8a8f98', wing: '#ffffff', g: '#fff2b0' }, ['dragon', 'holy', 3, 'Valhalla Rise'], ['impale', 'Spear of the Gods']],
  ['oni', 'Oni', 9000, 125, .95, 1.15, 18, 'gi', [], { head: 'oni', skin: '#c8322a', hair: '#f2f2f2', eye: '#ffd84a' }, { t: '#2a2a33', a: '#d8a93a', l: '#2a2a33', hand: '#c8322a', fore: '#c8322a', g: '#ff6a2a' }, ['eruption', 'fire', 3, 'Hellfire Path'], ['crush', 'Oni\'s Fist']],
  ['xeno', 'Xeno', 9500, 100, 1.15, 1.12, 32, 'cyber', [], { head: 'alien', skin: '#7ad86a' }, { t: '#2a3a48', a: '#62ffd8', l: '#22303c', hand: '#7ad86a', g: '#62ffd8' }, ['vortex', 'plasma', 3, 'Gravity Well'], ['soul', 'Abduction']],
  ['grim', 'Grim', 10000, 110, 1.08, 1.15, 29, 'cloak', [], { head: 'hood', inner: 'skull', c1: '#1a1a20', eye: '#7fffd4' }, { t: '#1a1a20', a: '#3a3a44', l: '#141418', hand: '#e8e4d8', g: '#7fffd4' }, ['drain', 'shadow', 3, 'Soul Harvest'], ['soul', 'Reaped']],
  ['valor', 'Sir Valor', 10500, 128, .95, 1.12, 6, 'plate', ['cape'], { head: 'knight', metal: '#c8ccd4', plume: '#3a6ab8' }, { t: '#c8ccd4', a: '#3a6ab8', l: '#9aa0a8', hand: '#9aa0a8', cape: '#2a4a98', g: '#fff2b0' }, ['counter', 'holy', 3, 'Divine Riposte'], ['bisect', 'Judgement']],
  ['cyra', 'Cyra', 11000, 105, 1.2, 1.12, 46, 'cyber', [], { head: 'cyborg', skin: '#f0c0a0', hair: '#e83a8a', metal: '#8a94a0', eye: '#ff2a4a' }, { t: '#1f2230', a: '#ff3a8a', l: '#1a1c28', g: '#ff3a8a' }, ['phantom', 'plasma', 3, 'Zero Frame'], ['halve', 'Laser Cut']],
  ['warlord', 'Warlord', 11500, 135, .9, 1.16, 13, 'armor', ['pads'], { head: 'orc', skin: '#6a9a3a', metal: '#4a4a52', eye: '#ff3a2a' }, { t: '#3a3a42', a: '#8e1f1f', l: '#3a2a22', hand: '#6a9a3a', fore: '#6a9a3a', g: '#ff4a2a' }, ['cyclone', 'earth', 3, 'Bone Grinder'], ['bisect', 'Warpath']],
  ['hexa', 'Hexa', 12000, 100, 1.05, 1.16, 41, 'robe', [], { head: 'witch', skin: '#8ac86a', hair: '#2a2a33', c1: '#24242c', c2: '#8a3ac8' }, { t: '#3a2a4a', a: '#8a3ac8', l: '#2a2233', hand: '#8ac86a', g: '#9aff4a' }, ['thunder', 'poison', 3, 'Green Lightning'], ['swarm', 'Bat Feast', 'bat']],
  ['jack', 'Jack', 12500, 112, 1.05, 1.15, 48, 'cloak', ['scarf'], { head: 'pumpkin', c1: '#e8782a', eye: '#ffd84a' }, { t: '#2a3a22', a: '#6a3a1a', l: '#2a2a22', hand: '#3a2a1e', scarf: '#8a2a1a', g: '#ff8a2a' }, ['barrage', 'fire', 3, 'Lantern Rain'], ['incinerate', 'Hallow Burn', 'fire']],
  ['frostine', 'Frostine', 13000, 108, 1.08, 1.16, 7, 'royal', ['cape'], { head: 'crown', kind: 'ice', skin: '#e8f2fa', hair: '#f4fbff', eye: '#6ae0ff' }, { t: '#bfe6f8', a: '#4aa8e0', l: '#8ac8e8', hand: '#e8f2fa', cape: '#4a8ac8', g: '#8fe6ff' }, ['eruption', 'ice', 3, 'Glacier Spikes'], ['shatter', 'Frozen Heart', 'ice']],
  ['drakon', 'Drakon', 13500, 125, 1.0, 1.17, 8, 'scales', ['tail', 'wings'], { head: 'dragon', skin: '#c8322a', c2: '#f2c24a', eye: '#ffd84a' }, { t: '#c8322a', a: '#f2c24a', l: '#a82a22', hand: '#c8322a', fore: '#c8322a', wing: '#8e1f1f', tail: '#c8322a', g: '#ff8a2a' }, ['dragon', 'fire', 3, 'Dragon Ascent'], ['incinerate', 'Dragonfire', 'fire']],
  ['kage', 'Kage', 14000, 102, 1.25, 1.14, 25, 'gi', ['scarf'], { head: 'ninja', c1: '#e8e8ec', c2: '#c22a2a', skin: '#e8b896' }, { t: '#e8e8ec', a: '#c22a2a', l: '#d0d0d8', scarf: '#c22a2a', g: '#ffffff' }, ['clone', 'wind', 3, 'Shadow Army'], ['behead', 'Silent Death']],
  // ---- MASTER
  ['malphas', 'Malphas', 15000, 125, 1.05, 1.2, 29, 'bare', ['wings'], { head: 'demon', skin: '#b8222a', eye: '#ffd84a' }, { t: '#b8222a', a: '#2a1a1a', l: '#2a1a1a', bare: 1, wing: '#3a1418', g: '#ff4a1a' }, ['hook', 'fire', 4, 'Hellchain'], ['abyss', 'Gates of Hell', 'hands']],
  ['thunra', 'Thunra', 15500, 118, 1.12, 1.18, 14, 'cyber', [], { head: 'elemental', kind: 'storm' }, { t: '#1f2a48', a: '#ffe94a', l: '#1a2238', hand: '#2a3a68', g: '#ffe94a' }, ['thunder', 'lightning', 4, 'Storm Hammer'], ['lightning', 'Thunder God']],
  ['vlad', 'Vladislav', 16000, 110, 1.15, 1.18, 2, 'royal', ['cape', 'collar'], { head: 'vampire', skin: '#e8e4ec', hair: '#141418', eye: '#ff2a2a' }, { t: '#1a1a20', a: '#8e1f2a', l: '#1a1a20', hand: '#e8e4ec', cape: '#1a1a20', capeIn: '#8e1f2a', g: '#ff2a3a' }, ['drain', 'blood', 4, 'Blood Thirst'], ['heart', 'Heart Feast']],
  ['granite', 'Granite', 16500, 145, .82, 1.2, 42, 'stone', [], { head: 'golem', skin: '#8a8a84', eye: '#ff8a2a' }, { t: '#8a8a84', a: '#ff8a2a', l: '#7a7a74', hand: '#8a8a84', fore: '#8a8a84', shoe: '#6a6a64', g: '#ff8a2a' }, ['skyfall', 'earth', 4, 'Landslide'], ['crush', 'Pancake']],
  ['neonronin', 'Neon Ronin', 17000, 110, 1.2, 1.18, 3, 'cyber', ['scarf'], { head: 'samurai', c1: '#1a1a24', c2: '#3affd8', menpo: '#2a2a38', skin: '#e3ad86', visor: '#3affd8', eye: '#3affd8' }, { t: '#1a1a24', a: '#3affd8', l: '#14141c', scarf: '#ff3a8a', g: '#3affd8' }, ['cyclone', 'plasma', 4, 'Neon Storm'], ['halve', 'Neon Slice']],
  ['ymir', 'Ymir', 17500, 140, .88, 1.2, 11, 'fur', [], { head: 'viking', skin: '#a8c8e0', beard: '#f4fbff', metal: '#6a8aa8', braid: 1 }, { t: '#4a6a8a', a: '#e8f4fa', l: '#3a5470', hand: '#a8c8e0', fore: '#a8c8e0', g: '#8fe6ff' }, ['meteor', 'ice', 4, 'Hailstorm'], ['shatter', 'Permafrost', 'ice']],
  ['voodoo', 'Mama Voodoo', 18000, 105, 1.1, 1.2, 40, 'tribal', [], { head: 'skullmask', skin: '#6a4232', c1: '#e8e4d8', c2: '#c83a8a' }, { t: '#6a4232', a: '#c83a8a', l: '#3a2a22', hand: '#6a4232', fore: '#6a4232', bare: 1, g: '#c83aff' }, ['vortex', 'poison', 4, 'Spirit Totem'], ['swarm', 'Crow Feast', 'crow']],
  ['headsman', 'Headsman', 18500, 140, .9, 1.22, 13, 'bare', [], { head: 'hood', inner: 'exec', c1: '#1a1a1e', skin: '#d89a78' }, { t: '#d89a78', a: '#1a1a1e', l: '#2a2a2e', bare: 1, g: '#ff2a2a' }, ['berserk', 'blood', 4, 'Bloodlust'], ['behead', 'Off With the Head']],
  ['wraith', 'Wraith', 19000, 100, 1.2, 1.2, 28, 'cloak', [], { head: 'hood', inner: 'eyes', c1: '#2a2a3a', eye: '#9fe8ff' }, { t: '#2a2a3a', a: '#4a4a5e', l: '#22222e', hand: '#c8d8e8', g: '#9fe8ff' }, ['vortex', 'void', 4, 'Void Grasp'], ['abyss', 'Eternal Night', 'hands']],
  ['titan', 'Titan MK-II', 20000, 145, .85, 1.22, 38, 'robot', ['pads'], { head: 'robot', kind: 'heavy', c1: '#3a3f4a', c2: '#d8a93a', eye: '#ff3a2a' }, { t: '#3a3f4a', a: '#d8a93a', l: '#2a2e38', hand: '#2a2e38', g: '#ff6a2a' }, ['meteor', 'plasma', 4, 'Orbital Strike'], ['explode', 'Self Destruct']],
  ['gorgona', 'Gorgona', 20500, 108, 1.12, 1.2, 26, 'royal', [], { head: 'snakehair', skin: '#7ab86a', hair: '#3a8a3a', eye: '#ffd84a' }, { t: '#2a6a3a', a: '#d8a93a', l: '#24583a', hand: '#7ab86a', g: '#c8ff6a' }, ['beam', 'stone', 4, 'Stone Gaze'], ['shatter', 'Petrified', 'stone']],
  ['mortis', 'Mortis', 21000, 112, 1.05, 1.22, 40, 'robe', [], { head: 'skull', c1: '#e8e4d8', crown: '#4a3a6a', eye: '#b06aff' }, { t: '#2a1f3a', a: '#b06aff', l: '#1f1a2a', hand: '#e8e4d8', g: '#b06aff' }, ['barrage', 'shadow', 4, 'Bone Storm'], ['soul', 'Phylactery']],
  ['taurus', 'Taurus', 21500, 145, .95, 1.22, 13, 'bare', ['tail'], { head: 'beast', kind: 'bull', c1: '#5a3a26', c2: '#3a2418', eye: '#ff3a2a' }, { t: '#5a3a26', a: '#3a2418', l: '#3a2418', hand: '#5a3a26', fore: '#5a3a26', shoe: '#1a1a1a', tail: '#5a3a26', bare: 1, g: '#ff4a2a' }, ['phantom', 'earth', 4, 'Stampede'], ['impale', 'Gored']],
  ['seraph', 'Seraph', 22000, 115, 1.12, 1.22, 9, 'robe', ['wings'], { head: 'halo', skin: '#f4d4b8', hair: '#f2d36a', eye: '#ffe9a0' }, { t: '#f4f2ea', a: '#d8a93a', l: '#e8e4d8', wing: '#ffffff', g: '#fff2b0' }, ['beam', 'holy', 4, 'Heaven\'s Light'], ['incinerate', 'Smite', 'holy']],
  // ---- LEGEND
  ['yami', 'Yami', 24000, 125, 1.12, 1.26, 1, 'armor', ['pads', 'cape'], { head: 'samurai', c1: '#141418', c2: '#8e1f1f', menpo: 'skull', skin: '#e3ad86', eye: '#ff2a2a' }, { t: '#1a1a20', a: '#8e1f1f', l: '#141418', cape: '#5a0a10', g: '#ff2a2a' }, ['cyclone', 'shadow', 5, 'Thousand Cuts'], ['bisect', 'Death Blossom']],
  ['leviathan', 'Leviathan', 25000, 140, 1.0, 1.25, 21, 'scales', [], { head: 'squid', skin: '#2a8a8a', eye: '#ffe94a' }, { t: '#1f5a6a', a: '#62ffd8', l: '#1a4a58', hand: '#2a8a8a', fore: '#2a8a8a', g: '#3aa8ff' }, ['hook', 'water', 5, 'Tentacle Grab'], ['abyss', 'The Deep', 'tentacles']],
  ['ifrit', 'Ifrit', 26000, 128, 1.12, 1.27, 8, 'stone', [], { head: 'elemental', kind: 'fire' }, { t: '#2a1a1a', a: '#ff8a2a', l: '#221414', hand: '#3a1a14', fore: '#2a1a1a', shoe: '#1a1010', g: '#ff8a2a' }, ['meteor', 'fire', 5, 'Armageddon'], ['incinerate', 'Ashes', 'fire']],
  ['nihil', 'Nihil', 27500, 130, 1.12, 1.28, 49, 'royal', ['cape'], { head: 'crown', kind: 'void', skin: '#2a1a3a', hair: '#0a0a12', eye: '#e06aff' }, { t: '#14101c', a: '#c03aff', l: '#100c18', hand: '#2a1a3a', cape: '#1a0a2a', capeIn: '#c03aff', g: '#c03aff' }, ['beam', 'void', 5, 'Event Horizon'], ['explode', 'Erased']],
  ['ryujin', 'Ryujin', 29000, 140, 1.1, 1.28, 8, 'royal', ['tail', 'wings'], { head: 'dragon', skin: '#d8a93a', c2: '#f4f0e0', eye: '#4ae0ff' }, { t: '#d8a93a', a: '#8e1f1f', l: '#b8892a', hand: '#d8a93a', fore: '#d8a93a', wing: '#8e1f1f', tail: '#d8a93a', g: '#ffe94a' }, ['dragon', 'lightning', 5, 'Emperor\'s Ascent'], ['lightning', 'Heaven\'s Wrath']],
  // ---- EXCLUSIVE (diamonds only)
  ['kalari', 'Kalari Veeran', 31000, 135, 1.25, 1.3, 3, 'gi', ['scarf'], { head: 'ninja', c1: '#c8322a', c2: '#ffd84a', skin: '#c88a5a' }, { t: '#c8322a', a: '#ffd84a', l: '#8e1f1f', scarf: '#ffd84a', g: '#ffd84a' }, ['cyclone', 'fire', 5, 'Kalari Whirl'], ['xcut', 'Urumi Lash']],
  ['adamant', 'Adamant', 31500, 165, .85, 1.32, 13, 'stone', [], { head: 'golem', skin: '#7ad8f0', eye: '#ffffff' }, { t: '#7ad8f0', a: '#e8faff', l: '#5ab8d8', hand: '#7ad8f0', fore: '#7ad8f0', shoe: '#3a98b8', g: '#bff4ff' }, ['skyfall', 'ice', 5, 'Diamond Rain'], ['crush', 'Diamond Crush']],
  ['garuda', 'Garuda', 32000, 130, 1.25, 1.32, 21, 'robe', ['wings'], { head: 'halo', skin: '#d89a5a', hair: '#8e1f1f', eye: '#ffd84a' }, { t: '#e8742a', a: '#ffd84a', l: '#8e3a1a', wing: '#ff8a2a', g: '#ffb84a' }, ['dragon', 'fire', 5, 'Sky Talon'], ['skydrop', 'Garuda Drop']],
  ['yaksha', 'Yaksha', 32500, 150, 1.1, 1.34, 29, 'bare', ['wings'], { head: 'demon', skin: '#2a5ad8', eye: '#ffe94a' }, { t: '#2a5ad8', a: '#141428', l: '#141428', bare: 1, wing: '#141440', g: '#6a8aff' }, ['vortex', 'void', 5, 'Night Hunger'], ['abyss', 'Yaksha Gate', 'hands']],
  ['zenith', 'ZENITH', 33000, 155, 1.2, 1.38, 49, 'robot', ['wings'], { head: 'robot', kind: 'omega', c1: '#f4f4f8', c2: '#3ae8ff', eye: '#3ae8ff' }, { t: '#e8e8ee', a: '#3ae8ff', l: '#c8c8d0', hand: '#d8d8e0', wing: 'energy', g: '#3ae8ff' }, ['beam', 'plasma', 5, 'Zenith Ray'], ['orbital', 'Zenith Strike']],
  // ---- v6.3 EXCLUSIVE heroes (original characters)
  ['vajra', 'Vajra', 33500, 130, 1.4, 1.34, 60, 'gi', ['scarf'], { head: 'ninja', c1: '#1a3a8a', c2: '#ffe94a', skin: '#c88a5a' }, { t: '#1a3a8a', a: '#ffe94a', l: '#14245a', scarf: '#ffe94a', g: '#ffe94a' }, ['sprint', 'lightning', 5, 'Lightning Rush'], ['speedforce', 'Thunder Rush']],
  ['silkviper', 'Silk Viper', 34000, 125, 1.35, 1.33, -1, 'gi', [], { head: 'ninja', c1: '#141414', c2: '#3ad86a', skin: '#d8a888' }, { t: '#141414', a: '#3ad86a', l: '#0e0e0e', g: '#3ad86a' }, ['web', 'poison', 5, 'Silk Snare'], ['cocoon', 'Silk Cocoon']],
  ['aethon', 'Aethon', 34500, 140, 1.2, 1.36, -1, 'royal', ['cape'], { head: 'halo', skin: '#e8c8a8', hair: '#141418', eye: '#ff4a2a' }, { t: '#f4f2ea', a: '#d8a93a', l: '#2a3a8a', cape: '#d8a93a', capeIn: '#8e1f1f', g: '#ff6a3a' }, ['flight', 'holy', 5, 'Sun Eyes'], ['solarjudge', 'Solar Judgement']],
  ['voltknight', 'Volt Knight', 35000, 150, 1.05, 1.36, 32, 'robot', ['pads'], { head: 'robot', kind: 'heavy', c1: '#1f6a6a', c2: '#c8d8e0', eye: '#3affd8' }, { t: '#1f6a6a', a: '#c8d8e0', l: '#164e4e', hand: '#1f6a6a', g: '#3affd8' }, ['missiles', 'plasma', 5, 'Micro Missiles'], ['reactor', 'Reactor Burst']],
  ['velan', 'Velan', 35500, 150, 1.15, 1.37, 59, 'bare', [], { head: 'viking', skin: '#8a5a3a', beard: '#2a1a12', metal: '#6a4a2a' }, { t: '#8a5a3a', a: '#c8823a', l: '#4a3a22', hand: '#8a5a3a', fore: '#8a5a3a', bare: 1, g: '#ffb84a' }, ['pounce', 'earth', 5, 'Tiger Pounce'], ['tigerspear', "Hunter's Spear"]],
  ['shades', 'Shades', 36000, 145, 1.1, 1.38, 17, 'jacket', [], { head: 'cyborg', skin: '#c8885a', hair: '#141414', metal: '#0a0a0a', eye: '#0a0a0a' }, { t: '#e8e4dc', a: '#141414', l: '#141414', g: '#ff3a3a' }, ['swagger', 'blood', 5, 'Mass Entry'], ['homerun', 'Shades Off']],
  // ---- v6.3 LEGEND, season 2
  ['kaiju', 'Kaiju', 33000, 155, .85, 1.3, 12, 'scales', ['tail'], { head: 'dragon', skin: '#3a8a4a', c2: '#d8f04a', eye: '#ff3a2a' }, { t: '#3a8a4a', a: '#d8f04a', l: '#2a6a3a', hand: '#3a8a4a', fore: '#3a8a4a', tail: '#3a8a4a', g: '#8aff4a' }, ['eruption', 'earth', 5, 'Atomic Stomp'], ['bigfoot', 'City Crusher']],
  ['vortexa', 'Vortexa', 33500, 120, 1.2, 1.3, 40, 'robe', [], { head: 'witch', skin: '#bfe6f8', hair: '#3ae8ff', c1: '#1a1a2a', c2: '#3ae8ff' }, { t: '#1a2a3a', a: '#3ae8ff', l: '#141e2a', hand: '#bfe6f8', g: '#3ae8ff' }, ['vortex', 'wind', 5, 'Eye of the Storm'], ['gas', 'Tempest Choke']],
  ['nightmare', 'Nightmare', 34000, 125, 1.2, 1.31, 28, 'cloak', [], { head: 'hood', inner: 'eyes', c1: '#1a0a14', eye: '#ff2a4a' }, { t: '#1a0a14', a: '#5a0a1a', l: '#140a10', hand: '#3a2a32', g: '#ff2a4a' }, ['clone', 'shadow', 5, 'Bad Dream'], ['shadow', 'Never Wake']],
  ['sentinel', 'Sentinel', 34500, 155, .9, 1.31, 38, 'robot', ['pads'], { head: 'robot', kind: 'heavy', c1: '#e8e8ee', c2: '#d8323a', eye: '#ff3a2a' }, { t: '#e8e8ee', a: '#d8323a', l: '#c8c8d0', hand: '#d8d8e0', g: '#ff3a2a' }, ['meteor', 'plasma', 5, 'Purge Protocol'], ['press', 'Crushed']],
  ['raijin', 'Raijin', 35000, 125, 1.22, 1.32, 14, 'cyber', [], { head: 'elemental', kind: 'storm' }, { t: '#2a1a48', a: '#c06aff', l: '#1e1438', hand: '#3a2a68', g: '#c06aff' }, ['thunder', 'lightning', 5, 'Purple Storm'], ['lightning', 'Sky Splitter']],
  ['crimsononi', 'Crimson Oni', 36000, 150, 1.0, 1.33, 13, 'bare', ['pads'], { head: 'demon', skin: '#d8323a', eye: '#ffe94a' }, { t: '#d8323a', a: '#141414', l: '#2a1a1a', bare: 1, g: '#ff6a2a' }, ['berserk', 'fire', 5, 'Oni Rage'], ['crush', 'Demon Slam']],
  // ---- v6.3 LEGEND, season 3
  ['solaris', 'Solaris', 38000, 135, 1.15, 1.35, 9, 'robe', ['wings'], { head: 'halo', skin: '#f4d4b8', hair: '#ffd84a', eye: '#ffffff' }, { t: '#ffd84a', a: '#ffffff', l: '#e8c84a', wing: '#ffe9a0', g: '#fff2b0' }, ['beam', 'holy', 6, 'Solar Flare'], ['sunbeam', 'Supernova']],
  ['abyssal', 'Abyssal', 38500, 150, 1.0, 1.35, 21, 'scales', [], { head: 'squid', skin: '#5a2a8a', eye: '#3affd8' }, { t: '#3a1a5a', a: '#3affd8', l: '#2a1448', hand: '#5a2a8a', fore: '#5a2a8a', g: '#3affd8' }, ['hook', 'water', 6, 'Deep Grip'], ['drown', 'Into the Trench']],
  ['frostfang', 'Frostfang', 39000, 150, 1.05, 1.36, 11, 'fur', [], { head: 'viking', skin: '#d8e8f4', beard: '#ffffff', metal: '#8ac8e8', braid: 1 }, { t: '#8ac8e8', a: '#ffffff', l: '#5a8ab0', hand: '#d8e8f4', fore: '#d8e8f4', g: '#bff4ff' }, ['eruption', 'ice', 6, 'Frozen Spikes'], ['frostbite', 'Deep Freeze']],
  ['inferno', 'Inferno', 40000, 135, 1.2, 1.37, 8, 'stone', [], { head: 'elemental', kind: 'fire' }, { t: '#1a1a3a', a: '#3a8aff', l: '#14142a', hand: '#1a2a5a', fore: '#1a1a3a', shoe: '#101020', g: '#3a8aff' }, ['meteor', 'fire', 6, 'Blue Hellfire'], ['incinerate', 'Blue Ashes', 'fire']],
  ['dreadknight', 'Dread Knight', 41000, 160, .95, 1.38, 13, 'armor', ['pads', 'cape'], { head: 'skull', c1: '#d8d4c8', crown: '#2a2a32', eye: '#ff3a2a' }, { t: '#2a2a32', a: '#8e1f1f', l: '#1e1e24', cape: '#3a0a10', g: '#ff3a2a' }, ['cyclone', 'shadow', 6, 'Death March'], ['trophy', 'Dark Trophy']],
  ['aurora', 'Aurora', 42000, 130, 1.25, 1.38, 7, 'royal', ['cape'], { head: 'crown', kind: 'ice', skin: '#f8e8f4', hair: '#ffb2d8', eye: '#ff6ac8' }, { t: '#f8d8ec', a: '#ff6ac8', l: '#e8b8d8', hand: '#f8e8f4', cape: '#c84a9a', g: '#ff9ad8' }, ['eruption', 'ice', 6, 'Crystal Bloom'], ['icicle', 'Frozen Rose']],
  ['omega', 'OMEGA', 30000, 145, 1.15, 1.3, 49, 'robot', ['wings'], { head: 'robot', kind: 'omega', c1: '#1a1a20', c2: '#ffd84a', eye: '#ffd84a' }, { t: '#1a1a20', a: '#ffd84a', l: '#141418', hand: '#2a2a30', wing: 'energy', g: '#ffd84a' }, ['clone', 'plasma', 5, 'Omega Protocol'], ['explode', 'Deletion']]
];
(function () {
  const sh = (h, k) => {
    const n = parseInt(h.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)));
    return '#' + [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => f(v).toString(16).padStart(2, '0')).join('');
  };
  for (const r of NEW_FIGHTERS) {
    const [id, name, price, hp, spd, pow, sig, body, acc, look, q, pw, ex] = r;
    const skin = look.skin || q.hand || '#e8b48c';
    const sleeve = q.bare ? skin : (q.s || q.t), hand = q.hand || skin;
    const pal = { torso: q.t, torsoD: sh(q.t, -.2), hi: sh(q.t, .18), acc: q.a, accD: sh(q.a, -.25), shirt: q.shirt || q.a, skin,
      sleeve, sleeveD: sh(sleeve, -.2), fore: q.fore || sleeve, foreD: sh(q.fore || sleeve, -.2), hand, handD: sh(hand, -.2),
      legs: q.l, legsD: sh(q.l, -.2), shin: q.shin, shinD: q.shin ? sh(q.shin, -.2) : undefined, shoe: q.shoe || sh(q.l, -.35), glow: q.g,
      cape: q.cape, capeIn: q.capeIn, scarf: q.scarf, wing: q.wing, tail: q.tail };
    CHARS.push({ id, name, price, hp, spd, pow, sig, body, acc, look, pal, gen: 1, power: pw[3], pw: { type: pw[0], el: pw[1], lvl: pw[2] }, ex,
      desc: PTYPE[pw[0]] + ' ' + PEL[pw[1]].d });
  }
})();
for (const C of CHARS) if (C.acc && C.acc.includes('wings')) {
  C.acc = C.acc.filter(a => a !== 'wings'); if (!C.acc.includes('cape')) C.acc.push('cape');
  const w = C.pal.wing && C.pal.wing !== 'energy' ? C.pal.wing : C.pal.acc || C.pal.torsoD;
  C.pal.cape = C.pal.cape || w; C.pal.capeIn = C.pal.capeIn || C.pal.torsoD; delete C.pal.wing;
}
const TIERS = [[1500, 'ROOKIE', '#9aa0a8'], [3500, 'SKILLED', '#5fd34a'], [7500, 'VETERAN', '#3aa8ff'], [14000, 'ELITE', '#b06aff'], [22000, 'MASTER', '#ff8a2a'], [1e9, 'LEGEND', '#ff3a4a'], [2e9, 'EXCLUSIVE', '#3ae8ff']];
const DIA_PRICE = { kalari: 1000, adamant: 2500, garuda: 4500, yaksha: 7000, zenith: 10000, vajra: 3000, silkviper: 3500, aethon: 5000, voltknight: 5500, velan: 6000, shades: 7500 };
const SEASON_OF = { kaiju: 2, vortexa: 2, nightmare: 2, sentinel: 2, raijin: 2, crimsononi: 2, solaris: 3, abyssal: 3, frostfang: 3, inferno: 3, dreadknight: 3, aurora: 3 };
// v3.9 prices: the top fighter costs 100,000; the rise is steeper the stronger the fighter (base = original power ranking)
for (const C of CHARS) { C.base = C.price; const p = C.price * (1 + 7 / 3 * C.price / 30000); C.price = p < 10000 ? Math.round(p / 100) * 100 : Math.round(p / 500) * 500; }
for (const C of CHARS) { if (DIA_PRICE[C.id]) { C.dia = DIA_PRICE[C.id]; C.price = 9e6 + C.dia; } if (SEASON_OF[C.id]) C.season = SEASON_OF[C.id]; }   // sorted last, never sold for coins
const tierOf = C => C.dia ? TIERS[6] : TIERS.find(t => C.base <= t[0]);

// ---- v3.6 grab & throw (forward + KICK up close)
MOVES.grab = M({ su: 5, ac: 4, rc: 18, nohit: 1, grab: 1, snd: 'whoosh',
  wind: P({ lean: .3, dx: 6, fua: 1.3, ffa: 1.6, bua: 1.1, bfa: 1.5, wa: 1.3 }), strike: P(Object.assign({ lean: .45, dx: 16, fua: 1.55, ffa: 1.6, bua: 1.4, bfa: 1.6, wa: 1.4 }, STEP_L)) });
MOVES.toss = M({ su: 1, ac: 34, rc: 16, nohit: 1, toss: 1, snd: null,
  wind: MOVES.grab.strike, strike: P({ lean: -.5, head: -.5, fua: 3.0, ffa: 3.2, bua: 2.8, bfa: 3.1, wa: 3.3 }),
  lift: P({ lean: -.1, head: -.2, dy: 6, fua: 2.4, ffa: 2.8, bua: 2.2, bfa: 2.7, wa: 2.8, fth: .7, fsh: -1.2, bth: -.2, bsh: -.8 }),
  slam: P({ lean: -.9, head: -.6, fua: 3.6, ffa: 3.8, bua: 3.5, bfa: 3.7, wa: 3.9, fth: .9, fsh: -1.4, bth: -.5, bsh: -.4 }) });
