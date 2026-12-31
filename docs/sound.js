// Small sounds, made on the spot: no files. The browser only allows them after the first tap.
let ctx = null, on = true;
export const setSound = (v) => { on = v; };
addEventListener('pointerdown', () => { try { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); } catch { /* no sound here */ } });
// a note: pitch, when it starts, how long, how loud, what shape, and where the pitch slides to
function note(f, at = 0, len = 0.15, vol = 0.12, type = 'triangle', to = f) {
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len + 0.02);
}
const SOUNDS = {
  card: () => note(320, 0, 0.09, 0.09, 'triangle', 180),
  summon: () => { note(196, 0, 0.25, 0.1, 'sine', 392); note(392, 0.12, 0.3, 0.07); },
  attack: () => { note(140, 0, 0.3, 0.2, 'sawtooth', 70); note(110, 0.16, 0.35, 0.16, 'sawtooth', 55); },
  hex: () => note(520, 0, 0.22, 0.07, 'square', 880),
  drop: () => note(240, 0, 0.07, 0.06, 'triangle', 150),
  tick: () => note(660, 0, 0.04, 0.035, 'square'),
  favour: () => { note(784, 0, 0.12, 0.06, 'sine'); note(1046, 0.07, 0.2, 0.05, 'sine'); },
  leave: () => [330, 294, 247].forEach((f, i) => note(f, i * 0.16, 0.2, 0.06, 'sine')),
  win: () => [392, 494, 587].forEach((f, i) => note(f, i * 0.1, 0.25, 0.11)),
  lose: () => [330, 277, 220].forEach((f, i) => note(f, i * 0.13, 0.28, 0.11)),
  night: () => { note(262, 0, 0.6, 0.07, 'sine'); note(392, 0.2, 0.7, 0.05, 'sine'); },
  victory: () => [392, 494, 587, 784].forEach((f, i) => note(f, i * 0.14, 0.4, 0.13)),
  defeat: () => [294, 262, 220, 165].forEach((f, i) => note(f, i * 0.2, 0.45, 0.12)),
};
export const heardIn = (S, me, from) => {                     // which sound the newest lines call for: the biggest one wins
  if (S.win !== null) return S.win === me ? 'victory' : 'defeat'; const l = S.log.slice(from), has = (r) => l.find((x) => r.test(x.t)), won = has(/(won|lost) the .+ clash/);
  return won ? ((won.p === me) === / won the /.test(won.t) ? 'win' : 'lose') : has(/ attacked for /) ? 'attack' : has(/The round ended/) ? 'night' : has(/\} summoned /) ? 'summon' : has(/\} (cast|used) /) ? 'hex' : l.length ? 'card' : null;
};
export const play = (n) => { if (on && ctx?.state === 'running' && SOUNDS[n]) SOUNDS[n](); };
