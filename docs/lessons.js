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
export const PARTS = ['Your two decks', 'Play a rune', 'Summon a familiar', 'Put a favour on it', 'Attack', 'Add Power with a hex'];
const drew = { auto: () => ({ do: 'draw' }) };
export const BASICS = { id: 'basics', hero: 'Wick', name: 'The basics', line: 'One short game that shows you how to win.', by: 'wick',
  done: 'You attacked, won, and moved the marker to your end. In a full game it starts in the middle, so you need three wins. You can also win by making your rival lose a clash when they have no lives left. New things get explained the first time they come up.',
  you: { hand: ['Beast Rune', 'Road Flare', 'Road Flare', 'Chalk Dust', 'Fan the Flames', 'Promise Kept'], fdeck: ['Furnace Hound', 'Somebody’s Bear', 'Pilot Light', 'Toaster', 'The Intern'], haunts: ['The Ringing Payphone', 'The Burn Barrel', 'The Last Bus Stop'] },
  rival: { hand: ['Evil Eye', 'Spit', 'Water It Down'], gr: ['Spit', 'Spit', 'Water It Down'], fdeck: ['Lab Rat'], haunts: ['The Pet Cemetery', 'The Laundromat', 'The Ringing Payphone'], fams: [['Moss’s Dog', 'a', 2]] }, track: 2,
  steps: [
    { who: 'wick', part: 0, look: () => '.track', say: 'This track shows who’s winning. Each time you attack and win, the gold marker moves one spot toward your end. You need one more win.', next: 'How do I attack?' },
    { part: 0, look: () => '[data-k="plfdeck"]', say: 'You attack with creatures called **familiars**. They’re in this deck, your **familiar deck**. You never draw from it. You choose from it.', next: 'How do I choose one?' },
    { part: 0, look: () => '.pile.deck', say: 'You need a **rune**. Runes are in your other deck, the **spell deck**. That’s the deck you draw your hand from.', next: 'Next' },
    { part: 1, say: (x) => (x.u.mode === 'chalk' ? 'Runes are free. Tap **Play it**.' : 'You already have a rune in your hand. Tap your **Beast Rune**.'), keys: (x) => (x.u.mode === 'chalk' ? ['go'] : ['hd' + x.hand('Beast Rune')]), a: (x) => ({ do: 'chalk', c: x.hand('Beast Rune') }) },
    drew,
    { also: '[data-k="plgr"]', part: (x) => (x.u.at !== undefined && x.u.pay.length > 2 ? 3 : 2), gate: { when: (x) => x.u.pay.length > 2, look: () => '.hand', say: 'It’s paid for. It will leave the table when this round ends, unless you give it a **favour**.', next: 'How do I do that?' },
      say: (x) => (x.u.i === undefined ? 'A Beast Rune lets you summon one Beast from your familiar deck each round. Tap the rune to open the deck.' : x.u.f === undefined ? 'These are your familiars. Only the Beasts are lit, because you have a Beast Rune. Tap the one you want.' : x.u.at === undefined ? 'Tap **Here** to put it in the **street**. That’s where familiars attack and block.' : x.u.pay.length < 3 ? 'It costs 3 cards from your hand. Tap any 3. They go to the pile called your **reserve**.' : !x.u.bind.length ? 'Tap one more card. It becomes a favour, which keeps your familiar for one more round.' : 'Tap **Summon it**.'),
      keys: (x) => (x.u.i === undefined ? ['cBeast'] : x.u.f === undefined ? ['Furnace Hound', 'Somebody’s Bear'].map((n) => 'summon:' + x.home(n)) : x.u.at === undefined ? ['ha', 'pha'] : x.u.pay.length < 3 || !x.u.bind.length ? x.spare(['Chalk Dust']) : ['go']),
      a: (x) => { const l = x.pay(4, ['Chalk Dust']); return { do: 'use', i: 0, f: x.u.f ?? x.home('Furnace Hound'), at: 'a', pay: l.slice(0, 3), pip: 0, bind: l.slice(3), bpip: 0 }; } },
    drew,
    { part: 4, card: (x) => x.mine.n, look: () => '.show .pw', say: 'The number at the bottom right of a card is its **Power**. That’s how strong it is in a fight. You can ignore the words in the middle for now.', next: 'Next' },
    { part: 4, say: (x) => (!x.u.mode ? `Time to attack. Tap your **${x.mine.n}**.` : !x.u.sin ? 'Now choose your prize. Tap **Love**. If you win, you draw 3 cards.' : 'Tap **Fight for Love** to attack.'), keys: (x) => (!x.u.mode ? ['fam' + x.mine.id] : x.u.sin ? ['go'] : ['sLove']), a: (x) => ({ do: 'clash', f: [x.mine.id], sin: 'Love' }) },
    { part: 4, look: (x) => `[data-k="fam${x.fam('Moss’s Dog')}"]`, say: 'Now your rival, Sorrel, chooses who blocks. Sorrel has one familiar, Moss’s Dog.', rival: (x) => ({ f: [x.fam('Moss’s Dog')] }) },
    { part: 4, look: () => '.strip', say: (x) => `The Dog is blocking. The side with more Power wins. You have ${x.sum(0)} and Sorrel has ${x.sum(1)}.`, next: 'So I win?' },
    { part: 5, look: () => '.strip', say: 'Not yet. You can both add Power with cards before the clash ends. Sorrel goes first.', rival: (x) => ({ do: 'hex', c: x.hand('Evil Eye', 1), pay: x.S.p[1].gr.slice(0, 3), pip: 0 }) },
    { part: 5, look: () => '.strip', say: (x) => (x.sum(0) < x.sum(1) ? `Sorrel’s card added 3 Power. Now you’re losing, ${x.sum(0)} to ${x.sum(1)}.` : `Sorrel’s card added 3 Power. Now it’s tied, ${x.sum(0)} to ${x.sum(1)}, and nobody wins a tie.`), next: 'How do I add Power?' },
    { part: 5, card: 'Chalk Dust', look: () => '.show .pw', say: 'With this card in your hand. It’s a **hex**, a spell for clashes. It adds 2 Power.', next: 'What does it cost?' },
    { part: 5, card: 'Chalk Dust', look: () => '.show .cc, [data-k="plgr"]', say: 'A dark pile means you pay from your **reserve**. That’s the pile you paid into before. This hex costs 2.', next: 'Use it' },
    { part: 5, say: (x) => (x.u.mode !== 'cast' ? 'Tap **Chalk Dust** in your hand.' : x.u.pay.length < 2 ? 'These are the cards in your reserve. Tap any 2 to pay.' : 'Tap **Cast it**.'),
      keys: (x) => (x.u.mode !== 'cast' ? ['hd' + x.hand('Chalk Dust')] : x.u.pay.length > 1 ? ['go'] : x.S.p[0].gr.filter((i) => !x.u.pay.includes(i)).map((i) => 'pay:' + i)), a: (x) => ({ do: 'hex', c: x.hand('Chalk Dust'), pay: x.S.p[0].gr.slice(0, 2), pip: 0 }) },
    { part: 5, look: () => '.strip', say: (x) => `You’re ahead, ${x.sum(0)} to ${x.sum(1)}. Now Sorrel can add more Power, or pass.`, rival: () => ({ do: 'pass' }) },
    { part: 5, say: 'Sorrel passed. If you pass too, the clash ends and you win it. Tap **Pass**.', keys: () => ['pass'], a: () => ({ do: 'pass' }) },
  ] };

// Things a real game brings up that the short version leaves out. Each is said once, the first time it matters.
const mine = (S, p) => S.f.filter((f) => f.own === p), held = (S, p, t) => S.p[p].hand.filter((i) => CARDS[S.name[i]].t === t);
export const TIPS = [
  { id: 'start', on: 'ritual', at: () => '.track', say: 'In a full game the marker starts in the middle. Move it three spots to your end to win. Your rival is trying to move it to theirs.' },
  { id: 'block', on: 'block', at: () => '.arena.me', say: 'You’re being attacked. Tap the familiars you want to block with, or don’t block. A familiar that blocks can’t fight again until the next round.' },
  { id: 'hex', on: 'act', if: (S, p, can) => held(S, p, 'hex').some(can), at: () => '.hand .card.lit', say: 'The cards that are lit up are **hexes**. You can use them now to add Power. You pay for them with cards from your **reserve**. The dark pile at the top right says how many.' },
  { id: 'life', on: 'ritual', if: (S, p) => S.p[p].prize.length < 6, at: () => '.who.me', say: 'You lost a **life**, and it turned into a card in your hand. If you lose a clash when you have no lives left, you lose the game.' },
  { id: 'leaving', on: 'ritual', if: (S, p) => mine(S, p).some((f) => !f.bind.length), at: (S, p) => `[data-k="fam${mine(S, p).find((f) => !f.bind.length).id}"]`, say: 'This familiar has no favours, so it leaves the table when this round ends. Attack with it first if you can.' },
  { id: 'rest', on: 'ritual', if: (S, p) => mine(S, p).some((f) => !f.up), at: (S, p) => `[data-k="fam${mine(S, p).find((f) => !f.up).id}"]`, say: 'This familiar is **resting**, because it was in a clash. It can’t attack or block again until the next round starts.' },
  { id: 'favour', on: 'ritual', if: (S, p) => S.p[p].pips > 0, at: () => '.who.me', say: 'You have a **favour** to use. When you summon a familiar, you can put it on them. Each favour keeps a familiar for one more round.' },
  { id: 'ward', on: 'ritual', if: (S, p) => held(S, p, 'ward').length && S.p[p].circ.length, at: (S, p) => `[data-k="hd${held(S, p, 'ward')[0]}"]`, say: 'This card is a **ward**. Put it face down at one of your hideouts for free. When you’re attacked, you can pay its cost to use it.' },
  { id: 'charm', on: 'ritual', if: (S, p) => held(S, p, 'charm').length && mine(S, p).length, at: (S, p) => `[data-k="hd${held(S, p, 'charm')[0]}"]`, say: 'This card is a **charm**. You put it on a familiar, and it stays there until that familiar leaves.' },
  { id: 'motive', on: 'ritual', if: (S, p) => S.day > 1 && mine(S, p).some((f) => f.at === 'a' && f.up), at: () => '.sins', say: 'These are the **motives** you can fight for. Each gives the winner a different prize. The number is how many favours you also get for winning it.' },
];

function build(L) {
  const g = new Game({ seed: 'lesson-' + L.id, first: 0, players: [L.hero, 'Sorrel'].map((hero, i) => ({ name: i ? 'Sorrel' : 'You', hero, deck: starter(hero), secret: 'lesson' })) }), S = g.S;
  const mint = (p, n, up) => { if (!CARDS[n]) throw new Error('No card called ' + n); const id = g.mint(p, n); S.pub[id] = !!up; return id; };
  S.f = []; S.log = []; S.day = L.day || 1; S.track = L.track || 0;
  for (const s in L.sins || {}) S.sins[s].pips = L.sins[s];
  [L.you, L.rival].forEach((o, p) => {
    const q = S.p[p], some = (n) => Array.from({ length: n }, (_, i) => mint(p, FILL[i % FILL.length]));
    q.hand = o.hand.map((n) => mint(p, n)); q.gr = (o.gr || []).map((n) => mint(p, n, true)); q.disc = []; q.deck = some(20); q.prize = some(o.prizes || 6);
    q.circ = (o.circ || []).map((k) => ({ id: mint(p, k + ' Rune', true), k, up: true })); q.fdeck = o.fdeck.map((n) => mint(p, n)); q.haunts = o.haunts; q.wards = (o.wards || [null, null, null]).map((n) => (n ? mint(p, n) : null));
    for (const [n, at, b] of o.fams || []) S.f.push({ id: mint(p, n, true), own: p, n, at, up: true, tok: 0, bind: Array(b).fill('pip'), charm: null, charmName: null });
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
