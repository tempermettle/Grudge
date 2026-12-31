// Learn by playing: one short guided game on the real table, with the real rules. Every move is set up ahead of time.
//
// A step is one of these:
//   { say, next }     the guide talks, and waits for the button
//   { say, keys, a }  your move. keys(x) lists the buttons that glow (by data-k), and a(x) is the answer they add up to
//   { rival, say }    the rival's move, which waits for Next so there's time to read
// x has S (the game), u (what you've picked so far), hand(name), fam(name), out(name) and pay(n, keep).
import { Game, total } from './engine.js';
import { CARDS } from './cards.js';
import { starter } from './decks.js';

const FILL = ['Chalk Dust', 'Road Flare', 'Add Fuel', 'Fan the Flames', 'Promise Kept', 'I Gave My Word', 'Cross My Heart', 'Evil Eye'];

// The short version: one game, one idea at a time, with the words on the table beside the thing to tap. Preview at #basics.
//   look  what a talking step is about: a selector
//   gate  a pause inside a move, { when, say, next }, so quick tapping can't run past it
//   card  a card to show large while talking about it
//   auto  a rival move that happens by itself
//   part  which line of PARTS this belongs to
export const PARTS = ['Play a rune', 'Summon a familiar', 'Attack'];
const drew = { auto: () => ({ do: 'draw' }) };
export const BASICS = { id: 'basics', hero: 'Wick', name: 'The basics', line: 'One short game that shows you how to win.', by: 'wick',
  done: 'You won your attack, so the marker moved to your end of the track. In a full game you need three wins like that. Everything else gets explained the first time it comes up.',
  you: { hand: ['Beast Rune', 'Road Flare', 'Road Flare', 'Fan the Flames'], fdeck: ['Furnace Hound', 'Somebody’s Bear', 'Pilot Light', 'Toaster', 'The Intern'] },
  rival: { hand: ['Evil Eye', 'Spit', 'Water It Down'], fdeck: ['Lab Rat'], fams: [['Moss’s Dog', 2]] }, track: 2,
  steps: [
    { who: 'wick', part: 0, look: () => '[data-k="plfdeck"]', say: '**Familiars** fight for you. A **rune** brings one out of this deck.', next: 'Next' },
    { part: 0, say: (x) => (x.u.mode === 'chalk' ? '' : 'Tap your **Beast Rune**.'), keys: (x) => (x.u.mode === 'chalk' ? ['go'] : ['hd' + x.hand('Beast Rune')]), a: (x) => ({ do: 'chalk', c: x.hand('Beast Rune') }) },
    drew,
    { also: '[data-k="plgr"]', part: 1, say: (x) => (x.u.i === undefined ? 'Tap the rune to choose a Beast.' : x.u.f === undefined ? 'Tap the Beast you want.' : x.u.pay.length < 3 ? 'It costs 3 cards. Tap any 3 in your hand.' : ''),
      keys: (x) => (x.u.i === undefined ? ['cBeast'] : x.u.f === undefined ? ['Furnace Hound', 'Somebody’s Bear'].map((n) => 'summon:' + x.home(n)) : x.u.pay.length < 3 ? x.spare([]) : ['go']),
      a: (x) => ({ do: 'use', i: 0, f: x.u.f ?? x.home('Furnace Hound'), pay: x.pay(3, []), pip: 0, bind: [], bpip: 0 }) },
    drew,
    { part: 2, say: (x) => (!x.u.mode ? 'Tap it to attack.' : !x.u.sin ? 'Pick your prize. Tap **Love**.' : ''), keys: (x) => (!x.u.mode ? ['fam' + x.mine.id] : x.u.sin ? ['go'] : ['sLove']), a: (x) => ({ do: 'clash', f: [x.mine.id], sin: 'Love' }) },
    { part: 2, look: (x) => `[data-k="fam${x.fam('Moss’s Dog')}"]`, say: 'Your rival, Sorrel, can block.', rival: (x) => ({ f: [x.fam('Moss’s Dog')] }) },
    { part: 2, look: () => '.strip', say: (x) => `The most **Power** wins. You have ${x.sum(0)}, and Sorrel has ${x.sum(1)}.`, rival: () => ({ do: 'pass' }) },
    { part: 2, say: 'You’re ahead. **Pass** to end the clash and win.', keys: () => ['pass'], a: () => ({ do: 'pass' }) },
  ] };

// Things a real game brings up that the short version leaves out. Each is said once, the first time it matters.
const mine = (S, p) => S.f.filter((f) => f.own === p), held = (S, p, t) => S.p[p].hand.filter((i) => CARDS[S.name[i]].t === t);
export const TIPS = [
  { id: 'start', on: 'ritual', at: () => '.track', say: 'In a full game the marker starts in the middle. Move it three spots to your end to win. Your rival is trying to move it to theirs.' },
  { id: 'block', on: 'block', at: () => '.arena.me', say: 'You’re being attacked. Tap the familiars you want to block with, or don’t block. A familiar that blocks can’t fight again until the next round.' },
  { id: 'hex', on: 'act', if: (S, p, can) => held(S, p, 'hex').some(can), at: () => '.hand .card.lit', say: 'The cards that are lit up are **hexes**. You can use them now to add Power. You pay for them with cards from your **reserve**. The dark pile at the top right says how many.' },
  { id: 'life', on: 'ritual', if: (S, p) => S.p[p].prize.length < 6, at: () => '.who.me .lives', say: 'You lost a **life**, so it’s now a card in your hand. You still draw your full number next round, so it’s an extra card to help you catch up. But if you lose a clash with no lives left, you lose the game.' },
  { id: 'draw', on: 'ritual', if: (S) => S.day === 2, at: () => '.hand', say: (S, p) => `You draw ${CARDS[S.p[p].hero].draw} cards every round, even if you kept some.${S.p[p].hero === 'Marlo' ? ' Marlo draws 1 more than the others, because Marlo attacks with two familiars at once, and they cost more.' : ''}` },
  { id: 'leaving', on: 'ritual', if: (S, p) => mine(S, p).some((f) => !f.bind.length), at: (S, p) => `[data-k="fam${mine(S, p).find((f) => !f.bind.length).id}"]`, say: 'This familiar has no favours, so it leaves when this round ends. Attack with it first. Next time you summon, tap an extra card: it adds a favour, and the familiar stays one more round.' },
  { id: 'rest', on: 'ritual', if: (S, p) => mine(S, p).some((f) => !f.up), at: (S, p) => `[data-k="fam${mine(S, p).find((f) => !f.up).id}"]`, say: 'This familiar is **resting**, because it was in a clash. It can’t attack or block again until the next round starts.' },
  { id: 'favour', on: 'ritual', if: (S, p) => S.p[p].pips > 0, at: () => '.who.me .fav', say: 'You have a **favour** to use. When you summon a familiar, you can put it on them. Each favour keeps a familiar for one more round.' },
  { id: 'ward', on: 'ritual', if: (S, p) => held(S, p, 'ward').length > 0, at: (S, p) => `[data-k="hd${held(S, p, 'ward')[0]}"]`, say: 'This card is a **ward**. Set it face down beside your hero for free. You can set as many as you like. When you’re attacked, you can pay its cost to use it.' },
  { id: 'charm', on: 'ritual', if: (S, p) => held(S, p, 'charm').length && mine(S, p).length, at: (S, p) => `[data-k="hd${held(S, p, 'charm')[0]}"]`, say: 'This card is a **charm**. You put it on a familiar, and it stays there until that familiar leaves.' },
  { id: 'motive', on: 'ritual', if: (S, p) => S.day > 1 && mine(S, p).some((f) => f.up), at: () => '.sins', say: 'These are the **motives** you can fight for. Each gives the winner a different prize. The number is how many favours you also get for winning it.' },
];

function build(L) {
  const g = new Game({ seed: 'lesson-' + L.id, first: 0, players: [L.hero, 'Sorrel'].map((hero, i) => ({ name: i ? 'Sorrel' : 'You', hero, deck: starter(hero), secret: 'lesson' })) }), S = g.S;
  const mint = (p, n, up) => { if (!CARDS[n]) throw new Error('No card called ' + n); const id = g.mint(p, n); S.pub[id] = !!up; return id; };
  S.f = []; S.log = []; S.day = L.day || 1; S.track = L.track || 0;
  for (const s in L.sins || {}) S.sins[s].pips = L.sins[s];
  [L.you, L.rival].forEach((o, p) => {
    const q = S.p[p], some = (n) => Array.from({ length: n }, (_, i) => mint(p, FILL[i % FILL.length]));
    q.hand = o.hand.map((n) => mint(p, n)); q.gr = (o.gr || []).map((n) => mint(p, n, true)); q.disc = []; q.deck = some(20); q.prize = some(o.prizes || 6);
    q.circ = (o.circ || []).map((k) => ({ id: mint(p, k + ' Rune', true), k, up: true })); q.fdeck = o.fdeck.map((n) => mint(p, n)); q.wards = (o.wards || [null, null, null]).map((n) => (n ? mint(p, n) : null));
    for (const [n, b] of o.fams || []) S.f.push({ id: mint(p, n, true), own: p, n, up: true, tok: 0, bind: Array(b).fill('pip'), charm: null, charmName: null });
  });
  return g;
}
const need = (v, n) => { if (v === undefined) throw new Error('The lesson can’t find ' + n); return v; };

// Stands in for a Match, so the table can't tell the difference.
export class Lesson {
  constructor(n, { change = () => {}, u = () => ({}) } = {}) { Object.assign(this, { n, L: BASICS, g: build(BASICS), seat: 0, stuck: null, checked: '', i: 0, did: [], read: false, change, u }); }
  get who() { return this.step?.who || this.L.steps.findLast((s, i) => i <= this.i && s.who && !s.rival)?.who || 'wick'; }      // whoever spoke last, unless it was the rival's move
  get mood() { return this.step?.mood || (this.who === 'sorrel' ? 'glad' : 'calm'); }
  get step() { return this.L.steps[this.i]; }
  get done() { return this.i >= this.L.steps.length; }
  get over() { return this.g.S.win !== null; }
  get gated() { return !!this.step?.gate && !this.read && this.step.gate.when(this.x); }
  get talking() { return !!(this.step?.next || this.step?.rival) || this.gated; }
  get button() { return (this.gated ? this.step.gate : this.step).next || 'Next'; }
  get card() { const c = !this.gated && this.step?.card; return (typeof c === 'function' ? c(this.x) : c) || ''; }
  get look() { const l = (this.gated ? this.step.gate : this.step)?.look; return l ? l(this.x) : ''; }
  get part() { const v = this.step?.part; return typeof v === 'function' ? v(this.x) : v ?? PARTS.length; }
  get x() {
    const S = this.g.S, find = (l, n) => need(l.find((i) => S.name[i] === n), n), rest = (p, keep) => S.p[p].hand.filter((i) => !keep.includes(S.name[i]));
    return { S, u: this.u(), mine: S.f.find((f) => f.own === 0), sum: (p) => total(S, p), hand: (n, p = 0) => find(S.p[p].hand, n), home: (n, p = 0) => find(S.p[p].fdeck, n), fam: (n) => need(S.f.find((f) => f.n === n), n).id, pay: (k, keep, p = 0) => rest(p, keep).slice(0, k),
      spare: (keep) => { const u = this.u(); return rest(0, keep).filter((i) => !u.pay.includes(i) && !u.bind.includes(i)).map((i) => 'hd' + i); } };
  }
  get say() { const s = this.gated ? this.step.gate.say : this.step?.say; return typeof s === 'function' ? s(this.x) : s || ''; }
  get keys() { const s = this.step; return !s ? [] : this.talking ? ['next'] : s.keys ? s.keys(this.x).flatMap((k) => (/^ph\d$/.test(k) ? [k, k.slice(1)] : /^pick:/.test(k) ? [k, 'fam' + k.slice(5)] : [k])) : []; }      // the table works as well as the panel
  next() { if (!this.talking) return; if (this.gated) { this.read = true; return this.change(); } if (this.step.rival) { const a = this.step.rival(this.x), x = this.g.submit(a); if (x.error) this.stuck = x.error; this.did.push({ i: this.i, a }); } this.forward(); }
  forward() {
    this.i++; this.read = false;
    while (this.step?.auto) { const a = this.step.auto(this.x), x = this.g.submit(a); if (x.error) { this.stuck = x.error; break; } this.did.push({ i: this.i, a }); this.i++; }
    this.change();
  }
  play(ans) { if (!this.step?.keys) return 'Hold on a second.'; const x = this.g.submit(ans); if (x.error) return x.error; this.did.push({ i: this.i, a: ans, me: true }); this.forward(); return null; }
  get canUndo() { return this.did.some((d) => d.me); }
  undo() {      // back to just before your last move
    const n = this.did.findLastIndex((d) => d.me); if (n < 0) return; this.i = this.did[n].i; this.did.length = n; this.read = false;
    this.g = build(this.L); for (const d of this.did) this.g.submit(d.a); this.change();
  }
  leave() {} close() {}
}
