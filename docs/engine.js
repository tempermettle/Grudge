// The rules of GRUDGE. No page code in here, and nothing random that isn't seeded.
//
// A Game asks for one decision at a time (game.d) and game.submit(answer) moves it on.
// Cards are numbered. game.S.name[id] is null when this browser isn't allowed to know what the card is:
// a rival's hand, set cards, lives and deck. When a player's choice turns one of their own cards face up,
// submit() returns its name, and the rival's copy of the game needs that name to follow along.
import { CARDS, MOTIVES, KINDS, HEROES } from './cards.js';
import { stream, shuffle } from './rand.js';

export const PRIZES = 5, HAND = 6, DRAW = 4, RITUALS = 3, JAR = 4, BOOST = 1, PAIR = 2;      // BOOST: the extra cards for winning a motive with two copies out
const C = CARDS;
// The cards that do more when they're used from where they were set. These add Power; the rest have their own line in useSet.
const SET2 = ['Fire Drill', 'Cross My Heart', 'Trial and Error', 'Snap Back', 'It Might Be Useful', 'Sleep on It', 'Tip of My Tongue', 'Measure Twice'];
export const ifSet = (n) => C[n].text.includes('*If this was set');
export const canSet = (n) => ['hex', 'ward', 'charm'].includes(C[n].t);
export const RUNES_MIN = 8;
// Each card has its own copy limit. A card from a school that isn't your hero's gets one fewer; a card with no school doesn't.
export const limitOf = (n, hero) => C[n].limit - (C[n].school && C[n].school !== C[hero]?.school ? 1 : 0);
export const count = (l) => l.reduce((o, x) => { o[x] = (o[x] || 0) + 1; return o; }, {});
export const extras = (d) => Object.entries(count([...d.spells, ...d.familiars])).map(([x, k]) => [x, k - limitOf(x, d.hero)]).filter(([, k]) => k > 0);
const uniq = (l) => new Set(l).size === l.length;

// Any number of schools. The hero decides which cards get their full number of copies.
export function deckProblems(deck) {
  const out = [], type = (x, ...t) => typeof x === 'string' && Object.hasOwn(C, x) && t.includes(C[x].t);
  if (!deck || !Array.isArray(deck.spells) || !Array.isArray(deck.familiars)) return ['That isn’t a deck.'];
  if (!HEROES.includes(deck.hero)) out.push('Pick a hero.');
  if (deck.spells.length !== 40) out.push(`Your spell deck has ${deck.spells.length} cards. It needs 40.`);
  if (!deck.spells.every((x) => type(x, 'rune', 'hex', 'charm', 'ward'))) out.push('There’s a card in the spell deck that doesn’t belong there.');
  else { const k = deck.spells.filter((x) => C[x].t === 'rune').length; if (k < RUNES_MIN) out.push(`You have ${k} rune${k === 1 ? '' : 's'}. You need at least ${RUNES_MIN}, and about 12 works best.`); }
  if (deck.familiars.length !== 12) out.push(`You have ${deck.familiars.length} familiar${deck.familiars.length === 1 ? '' : 's'}. You need 12.`);
  if (!deck.familiars.every((x) => type(x, 'familiar'))) out.push('There’s a card in the familiar deck that doesn’t belong there.');
  if ([...deck.spells, ...deck.familiars].every((x) => type(x, 'rune', 'hex', 'charm', 'ward', 'familiar'))) { const over = extras(deck); if (over.length) out.unshift(`Too many copies${HEROES.includes(deck.hero) ? ` for ${deck.hero}` : ''}. Take out ${over.map(([x, k]) => `${k} ${x}`).join(', ')}.`); }
  return out;
}

// ---------- looking things up
export const findType = (d) => /hex|ward|rune/.exec(d.text)[0];      // what a search of the deck is looking for
export const card = (S, id) => C[S.name[id]];
export const fam = (S, id) => S.f.find((f) => f.id === id);
export const fams = (S, p) => S.f.filter((f) => f.own === p);
const tired = (S, p) => fams(S, p).filter((f) => !f.up);
const wardSpot = (S, p) => { const w = S.p[p].wards, i = w.indexOf(null); return i < 0 ? w.length : i; };      // no limit: the first gap, or a new place at the end
const circles = (S, p, k) => S.p[p].circ.filter((c) => c.k === k).length;
const wild = (f) => (f.charm !== null && f.charmName === 'Hello My Name Is') || f.n === 'Cuckoo';
export const base = (f) => f.base ?? C[f.n].power;          // printed Power, or the one an Imaginary Friend copied
export const forRival = (n) => C[n].text.startsWith('Play this on a rival');
export const guards = (f) => C[f.n].text.includes('*Guard') || f.charmName === 'Spare Key';      // can block while it's resting
export const canBlock = (f) => f.up || guards(f);
export const sameKind = (a, b) => KINDS.some((k) => hasKind(a, k) && hasKind(b, k));
export const DOT = { per: 3, most: 2 };      // Aunt Dot: +1 Power for this many reserve cards, up to this much
const safe = (f) => f.n === 'Jilted Groom' && f.bind.length > 0;      // can't be rested, weakened or taken out of a clash by the rival
const setWards = (S, p) => S.p[p].wards.flatMap((w, i) => (w === null ? [] : [i]));
export const hasKind = (f, k) => wild(f) || C[f.n].kind === k;
export const kinds = (l) => Math.min(4, new Set(l.filter((f) => !wild(f)).map((f) => C[f.n].kind)).size + l.filter(wild).length);
export const company = (f) => C[f.n].text.includes('*With backup') || f.charmName === 'Friendship Bracelet';
export const generic = (f) => !C[f.n].school;                   // no school symbols
const generics = (l) => l.filter(generic).length;
const PAIR2 = ['Short Fuse', 'Quicksilver', 'Mosquito', 'Bin Raccoon', 'Moss’s Dog', 'Mailbox', 'Old Roommate'];

// What a card costs right now: [cards from your hand, cards from your reserve].
export function costs(S, p, name) {
  const c = C[name]; let [h, r] = c.cost;
  if (c.t === 'hex') r += S.f.filter((f) => f.own !== p && f.n === 'The Pawnbroker').length + (S.clash?.tax[p] || 0);
  return c.t === 'ward' && fams(S, p).some((f) => f.n === 'Garden Gnome') ? [0, 0] : [h, r];
}
export const canPay = (S, p, name, not) => { const [h, r] = costs(S, p, name), q = S.p[p]; return q.hand.filter((i) => i !== not).length >= h && q.gr.length >= r; };

// Power, with the reasons, so the table can show its working.
// `defending` is true or false in a clash (or while planning one) and null for a familiar that's only standing around.
export function power(S, f, side, defending) {
  if (S.clash?.nul.includes(f.id)) return { n: 0, base: base(f), why: [[-base(f), 'silenced']] };
  const me = S.p[f.own], o = side.filter((x) => x !== f), why = [];
  const add = (n, w) => { if (n) why.push([n, w]); };
  if (f.tok) add(2 * f.tok, f.tok > 0 ? 'boosted' : 'weakened');
  if (f.charm !== null) {
    add(C[f.charmName].power, f.charmName);
    if (f.charmName === 'Full Pockets' && me.gr.length >= 5) add(2, 'big reserve');
    if (f.charmName === 'Hard Hat' && defending) add(2, 'defending');
    if (f.charmName === 'Heavy Locket') add(Math.min(3, f.bind.length), 'favours');
    if (f.charmName === 'Walkie-Talkie') add(defending === null ? 0 : Math.min(3, fams(S, f.own).filter((x) => !side.includes(x)).length), 'not in the clash');
    if (f.charmName === 'Monogram') add(Math.min(3, fams(S, f.own).filter((x) => x !== f && sameKind(x, f)).length), 'same kind');
    if (f.charmName === 'Moss’s Jacket') add(Math.min(3, generics(fams(S, f.own).filter((x) => x !== f))), 'other generics');
    if (f.charmName === 'House Key') add(setWards(S, f.own).length, 'cards set');
  }
  if (o.length) {
    if (PAIR2.includes(f.n)) add(2, 'backup');
    if (f.n === 'Load-Bearing Promise') add(2 * o.length, 'backup');
    if (f.n === 'Parrot') add(kinds(side), 'backup');
    if (f.n === 'Buzzer Panel' && kinds(side) === side.length) add(2, 'backup');
    if (f.n === 'Goldfish') add(Math.min(3, generics(o)), 'backup');
    add(o.filter((x) => x.n === 'Furnace Hound').length, 'Furnace Hound');
    if (generic(f)) add(o.filter((x) => x.n === 'Funeral Band').length, 'Funeral Band');
  }
  if (f.n === 'Pilot Light' && side.length === 1 && side[0] === f) add(2, 'alone');
  if (f.n === 'Group Photo') add(Math.min(3, kinds(fams(S, f.own).filter((x) => x !== f))), 'different kinds');
  if ((f.n === 'The Notary' || f.n === 'Folding Chair') && defending) add(2, 'defending');
  if (f.n === 'Attic Ghost' && me.gr.length >= 5) add(2, 'big reserve');
  if (f.n === 'The Collector') add(Math.min(3, Math.floor(me.gr.length / 4)), 'big reserve');
  if (f.n === 'The Sign Painter' && me.wards.some((w) => w !== null)) add(2, 'card set');
  if (f.n === 'Porch Moth') add(Math.min(3, S.f.filter((x) => x.tok > 0).length), 'boosted familiars');
  if (f.n === 'Space Heater' && defending === false) add(2, 'attacking');
  if (f.n === 'Lonely Swan' && f.bind.length > 1) add(3, 'favours');
  if (f.n === 'Bathroom Scale' && S.p[1 - f.own].gr.length <= 3) add(3, 'small reserve');
  if (f.n === 'Hedgehog') add(setWards(S, f.own).length, 'cards set');
  if (f.n === 'Smoke Break' && fams(S, f.own).some((x) => x !== f && x.tok > 0)) add(2, 'another one’s boosted');
  if (f.n === 'Ring Bear') add(Math.min(3, f.bind.length), 'favours');
  if (f.n === 'Old Kettle' && fams(S, 1 - f.own).some((x) => x.tok < 0)) add(2, 'a rival’s weakened');
  if (f.n === 'The Night Pharmacist') add(Math.min(3, Math.floor(me.hand.length / 2)), 'cards in hand');
  if (f.n === 'Bedbug' && fams(S, 1 - f.own).some((x) => !x.bind.length)) add(2, 'a rival has no favours');
  if (f.n === 'Stray Cat' && f.moved === S.day) add(2, 'summoned this round');
  if (f.n === 'Dust') add(Math.min(4, Math.floor(me.gr.length / 2)), 'reserve');
  if (f.n === 'House Cat' && fams(S, 1 - f.own).some((x) => !x.up)) add(2, 'a rival’s resting');
  if (f.n === 'Alley Cats') add(Math.min(3, fams(S, f.own).filter((x) => x !== f && hasKind(x, 'Beast')).length), 'other Beasts');
  if (f.n === 'Filing Cabinet') add(kinds(fams(S, f.own)), 'different kinds');
  if (S.clash?.plus[f.id]) add(S.clash.plus[f.id], f.n);
  return { n: Math.max(0, why.reduce((a, w) => a + w[0], base(f))), base: base(f), why };
}
export const sideOf = (S, p) => (S.clash.by === p ? S.clash.atk : S.clash.def).map((id) => fam(S, id));
// What a hero adds to every clash, with these familiars on each side.
export function heroPower(S, p, mine, theirs) {
  const h = S.p[p].hero;
  return h === 'Dr. Pell' ? Math.min(2, theirs.filter((f) => f.bind.length < 2).length) : h === 'Aunt Dot' ? Math.min(DOT.most, Math.floor(S.p[p].gr.length / DOT.per)) : h === 'Abbot' ? kinds(mine) : 0;
}
export function total(S, p) {
  const s = sideOf(S, p), d = S.clash.by !== p;
  return s.reduce((a, f) => a + power(S, f, s, d).n, 0) + S.clash.cards[p].reduce((a, c) => a + c.n, 0) + heroPower(S, p, s, sideOf(S, 1 - p));
}

// What a hex or ward would add right now, after paying `paid` cards from the reserve. `h` is the spot it was set in, or null from the hand.
export function spellPower(S, p, name, paid = 0, h = null) {
  const c = C[name], cl = S.clash, mine = sideOf(S, p), theirs = sideOf(S, 1 - p), gr = S.p[p].gr.length - paid, me = S.p[p], rv = S.p[1 - p], last = cl.hexes.at(-1), theirLast = cl.hexes.filter((x) => x.p !== p).at(-1), most = Math.max(0, ...KINDS.map((k) => mine.filter((f) => hasKind(f, k)).length)), others = setWards(S, p).filter((i) => i !== h).length;
  const x = {
    'Add Fuel': () => 2 * cl.cards[1 - p].some((h) => C[h.name].t === 'hex'),
    'It’s Catching': () => Math.min(4, 2 * Math.max(0, mine.length - 1)),
    'I Gave My Word': () => 2 * (cl.by !== p),
    'I Remember Everything': () => 2 * (gr >= 5),
    'You Look Tired': () => 2 * fams(S, 1 - p).some((f) => !f.up),
    'Roll Call': () => Math.min(3, kinds(mine)),
    'Full Name': () => 2 * mine.some((a) => theirs.some((b) => KINDS.some((k) => hasKind(a, k) && hasKind(b, k)))),
    'Read the Sign': () => 2 * (others > 0),
    'Tangled Up': () => Math.min(3, mine.length + theirs.length),
    'I Was Saving That': () => Math.min(4, Math.floor(gr / 2)),
    'Right Now': () => 2 * (cl.by === p),
    'Say That Again': () => 3 * cl.hexes.some((x) => x.p === p),
    'I’m Not Even Mad': () => 3 * me.lost,
    'Pinky Swear': () => Math.min(4, mine.reduce((a, f) => a + f.bind.length, 0)),
    'Make It a Double': () => (last ? Math.min(4, C[last.name].power) : 0),
    'Gone Off': () => 3 * theirs.some((f) => f.tok < 0),
    'You Owe Me': () => Math.min(3, fams(S, 1 - p).filter((f) => !f.bind.length).length),
    'Running on Empty': () => 3 * (rv.gr.length <= 2),
    'Keep Moving': () => 2 * (me.came === S.day),
    'I Had It First': () => 2 * (gr > rv.gr.length),
    'Everything Must Go': () => Math.min(6, Math.floor(gr / 2)),
    'Heavy Eyelids': () => Math.min(3, fams(S, 1 - p).filter((f) => !f.up).length),
    'Runs in the Family': () => (most > 2 ? 4 : most > 1 ? 2 : 0),
    'Plan B': () => 5 * (others > 0),
    'Make Me': () => 2 * (theirs.length > mine.length),
    'The Last Word': () => 3 * (h === null && me.hand.length === (cl.casting ? 0 : 1)),
    'And Another Thing': () => 2 * (mine.length > 0 && mine.every(generic)),
    'We All Think So': () => Math.min(4, generics(mine)),
    'Neighbourhood Watch': () => Math.min(4, generics(fams(S, p))),
    'Chaperone': () => Math.min(3, mine.length),
    'Shake Well': () => (theirLast ? Math.min(4, C[theirLast.name].power) : 0),
    'Swear Jar': () => Math.min(JAR, S.day - (me.wset[h ?? 0] ?? S.day)),
    'Wet Paint': () => 3 * (cl.flips > 0),
    'Backdraft': () => 2 * (cl.atk.length > 1),
    'Closet Avalanche': () => Math.min(4, Math.floor(gr / 2)),
    'Caller ID': () => Math.min(3, kinds(fams(S, p))),
  }[name];
  return c.power + (x ? Number(x()) : 0) + (h !== null && SET2.includes(name) ? 2 : 0) + (c.t === 'hex' ? cl.next[p] : c.t === 'ward' ? 3 * fams(S, p).filter((f) => f.n === 'The Doorman').length : 0);
}

// ---------- the game
export class Game {
  // o = { seed, first, players: [{ name, hero, deck, secret }, ...] }. deck and secret are null for a player whose cards are hidden here.
  constructor(o) {
    const S = this.S = { name: [], owner: [], pub: [], f: [], p: [], day: 1, first: o.first, who: o.first, part: 'wake', sins: {}, mdeck: [], mdisc: [], clash: null, result: null, win: null, how: '', log: [], n: 0, tally: [0, 1].map(() => ({ atk: 0, won: 0, open: 0, left: 0 })) };      // tally: attacks made and won, attacks not blocked by somebody who could, familiars gone for want of a favour
    this.rng = o.players.map((q) => (q.secret ? stream(q.secret + '|' + o.seed) : null));
    this.history = []; this.shown = {}; this.actor = null;
    this.table = stream('table|' + o.seed);
    o.players.forEach((q, p) => {
      const me = { name: q.name, hero: q.hero, hu: false, deck: [], hand: [], gr: [], disc: [], prize: [], circ: [], fdeck: [], wards: [null, null, null], wset: [0, 0, 0], wseen: [false, false, false], rit: RITUALS, came: 0, lost: false };
      S.p.push(me);
      const known = q.deck ? q.deck.familiars.slice().sort() : Array(12).fill(null);
      me.fdeck = known.map((n) => this.mint(p, n));
      me.deck = this.mix(p, q.deck ? q.deck.spells : Array(40).fill(null));
      me.prize = me.deck.splice(0, PRIZES);
      if (q.start && q.deck) this.easyStart(me);
    });
    // Each player brings one of every motive. The deck of ten is shared, so both browsers shuffle it from the same seed. `n` is how many copies are out.
    for (const s in MOTIVES) S.sins[s] = { up: false, n: 0 };
    S.mdeck = shuffle([...Object.keys(MOTIVES), ...Object.keys(MOTIVES)], this.table); this.layOut();
    this.run = this.main();
    this.d = this.run.next().value || null;
  }
  // Turns motives up until five different ones are out. A second copy goes on the first, and that motive's prize counts twice.
  layOut() {
    const S = this.S, l = Object.values(S.sins);
    while (l.some((x) => !x.n)) {
      if (!S.mdeck.length) { S.mdeck = shuffle(S.mdisc.splice(0), this.table); if (!S.mdeck.length) return; }
      const x = S.sins[S.mdeck.shift()]; x.up = true; x.n++;
    }
  }
  // A newcomer's first game against the computer: if there's no useful rune in the first six cards, trade one of them for a rune from further down.
  easyStart(me) {
    const S = this.S, top = me.deck.slice(0, 6), n = {}; for (const i of me.fdeck) { const c = C[S.name[i]]; if (!c.cost[1]) n[c.kind] = (n[c.kind] || 0) + 1; }
    const rune = (i) => C[S.name[i]].t === 'rune' && n[C[S.name[i]].kind]; if (top.some(rune)) return;
    const from = me.deck.slice(6).filter(rune).sort((a, b) => n[C[S.name[b]].kind] - n[C[S.name[a]].kind])[0], to = top.find((i) => C[S.name[i]].t !== 'rune') ?? top[0];
    if (from !== undefined) [S.name[from], S.name[to]] = [S.name[to], S.name[from]];
  }
  mint(p, name) { const e = this.early?.[this.S.name.length]; if (e && name === null && p === this.actor) name = e; this.S.name.push(name); this.S.owner.push(p); this.S.pub.push(false); return this.S.name.length - 1; }
  // Shuffled cards get new numbers, so nobody can follow one through a shuffle.
  mix(p, names) {
    const l = this.rng[p] ? shuffle(names.slice().sort(), this.rng[p]) : names.map(() => null);
    return l.map((n) => this.mint(p, n));
  }

  submit(ans, reveal) {
    const S = this.S, d = this.d;
    if (!d) return { error: 'The game is over.' };
    ans = JSON.parse(JSON.stringify(ans));
    const early = {}; if (reveal) for (const k in reveal) {
      const id = Number(k), n = reveal[k];
      if (Number.isInteger(id) && id >= S.name.length && Object.hasOwn(C, n)) { early[id] = n; continue; }      // a card this move shuffles up and then turns over
      if (!Object.hasOwn(C, n) || S.owner[id] !== d.who || (S.name[id] !== null && S.name[id] !== n)) return { error: 'That card can’t be what they say it is.' };
      S.name[id] = n;
    }
    let bad; try { bad = d.check(ans); } catch { bad = 'That isn’t a move.'; }
    if (bad) return { error: bad };
    this.actor = d.who; this.shown = {}; this.early = early; S.n++;
    this.d = this.run.next(ans).value || null;
    if (S.win !== null) this.d = null;
    this.early = null; this.history.push({ who: this.actor, ans, r: this.shown });
    return { reveal: this.shown };
  }
  concede(p) { const S = this.S; if (S.win !== null) return; S.win = 1 - p; S.how = 'concede'; this.d = null; this.say(p, '{P} left the table.'); }

  // ---------- small moves
  say(p, t) { this.S.log.push({ p, t, day: this.S.day }); }
  show(id) {
    const S = this.S; if (S.pub[id]) return S.name[id];
    if (S.name[id] === null) throw new Error('A hidden card turned face up without a name.');
    S.pub[id] = true; this.shown[id] = S.name[id]; return S.name[id];
  }
  take(list, id) { const i = list.indexOf(id); if (i < 0) throw new Error('No such card'); list.splice(i, 1); return id; }
  draw(p, n = 1) {
    const q = this.S.p[p]; let got = 0;
    for (; n > 0; n--) {
      if (!q.deck.length && q.disc.length) { const l = q.disc.map((i) => this.S.name[i]); q.disc = []; q.deck = this.mix(p, l); this.say(p, '{P} shuffled {their} discard pile into a new deck.'); }
      if (!q.deck.length && q.gr.length) { const l = q.gr.map((i) => this.S.name[i]); q.gr = []; q.deck = this.mix(p, l); this.say(p, '{P} ran out of cards, so {they} shuffled {their} reserve into a new deck.'); }      // or a player who never casts anything would have nothing left to play
      if (q.deck.length) { q.hand.push(q.deck.shift()); got++; }
    }
    return got;
  }
  // One token, two sides. Focusing an unfocused familiar only takes the token off. Becoming focused sets off its When boosted line.
  *focus(f) { if (f.tok > 0) return; f.tok++; if (!f.tok) { this.say(f.own, `${f.n} isn’t weakened any more.`); return; } this.say(f.own, `${f.n} is boosted.`); this.wick(f.own); yield* this.whenFocused(f); }
  // Heroes who do something once a round do it the first time they can. It's only ever good news.
  once(p, hero) { const q = this.S.p[p]; if (q.hero !== hero || q.hu) return false; q.hu = true; return true; }
  wick(p) { if (this.once(p, 'Wick')) { this.draw(p, 2); this.say(p, 'Wick: {P} drew 2 cards.'); } }
  unfocus(f, to = f.tok - 1, by = 1 - f.own) {
    if (f.tok < 0) return; f.tok = to; this.say(f.own, f.tok ? `${f.n} is weakened.` : `${f.n} isn’t boosted any more.`);
    if (by !== f.own && this.once(by, 'Sorrel')) { this.draw(by, 2); this.say(by, 'Sorrel: {P} drew 2 cards.'); }
    if (f.tok < 0) for (const x of fams(this.S, 1 - f.own)) if (x.n === 'Secondhand Smoke') { this.draw(x.own); this.say(x.own, 'Secondhand Smoke: {P} drew a card.'); }
  }
  *whenFocused(f) {
    const S = this.S, p = f.own, r = 1 - p, n = f.n;
    if (n === 'Fireflies') this.one(p, n);
    if (n === 'The Landlord') yield* this.loosen(p, n);
    else if (n === 'Storage Unit') yield* this.fromGrudge(p, 2, n);
    else if (n === 'Wrong Number') yield* this.dig(p, 3, 1, n);
    else if (n === 'Junkyard Dog') yield* this.askWard(p, n);
    else if (n === 'Counted Sheep') yield* this.restOne(p, fams(S, r), n);
  }
  // Only the owner's browser knows their top card, so if somebody else's move set this off, the owner's browser answers for it.
  *ready(p, why, text) { if (this.actor !== p) yield* this.pick(p, 'top', [0], why, text); }
  // Turns some of `p`'s own cards face up. If somebody else's move set it off, `p`'s browser has to say what they are.
  *reveal(p, ids, why, text) { if (ids.some((id) => !this.S.pub[id])) yield* this.ready(p, why, text); for (const id of ids) this.show(id); }
  // A favour (`bind` here) is a card, face down under a familiar. Unless a card says otherwise it's the top card of its owner's deck. When it comes off it goes to their reserve, face up.
  topBind(f, n = 1) {
    const h = this.S.p[f.own].hand; let k = 0; for (; n > 0; n--) if (this.draw(f.own)) { f.bind.push(h.pop()); k++; }
    if (k) this.say(f.own, `${f.n} got ${k === 1 ? 'a favour' : k + ' favours'}.`);
  }
  putUnder(f, list, id) { f.bind.push(this.take(list, id)); this.say(f.own, `${f.n} got a favour.`); }
  *unbind(f) { yield* this.reveal(f.own, f.bind.slice(-1), f.n, 'It loses a favour. The card goes to your reserve.'); this.S.p[f.own].gr.push(f.bind.pop()); this.say(f.own, `${f.n} lost a favour.`); }
  // Puts one more familiar into the clash, on its owner's side. Most cards want a resting one.
  *join(p, list, why, text = 'Who joins the clash?') {
    const cl = this.S.clash, k = cl.by === p ? 'atk' : 'def', [f] = yield* this.pickFam(p, list.filter((f) => !cl[k].includes(f.id)), why, text);
    if (f) { cl[k].push(f.id); this.say(p, `${f.n} joined the clash.`); }
  }
  *standOne(p, list, why, may) { const [f] = yield* this.pickFam(p, list.filter((f) => !f.up && this.S.f.includes(f)), why, 'Who stands up?', { may }); if (f) this.stand(f); return f; }
  *walk(p, why, list) {      // a rival familiar leaves the clash and rests
    const cl = this.S.clash, [f] = yield* this.pickFam(p, list.filter((f) => !safe(f)), why, 'Who leaves the clash?'); if (!f) return;
    for (const k of ['atk', 'def']) cl[k] = cl[k].filter((x) => x !== f.id); f.up = false; this.say(f.own, `${f.n} left the clash and rested.`);
  }
  // Back to the familiar deck, whatever it's wearing or holding.
  *leave(f) {
    const S = this.S, p = f.own; if (f.bind.length) { yield* this.reveal(p, f.bind, f.n, 'It’s leaving. Its favours go to your reserve.'); S.p[p].gr.push(...f.bind.splice(0)); }
    S.f = S.f.filter((x) => x !== f); S.p[p].fdeck.push(f.id);
    if (S.clash) for (const k of ['atk', 'def']) S.clash[k] = S.clash[k].filter((x) => x !== f.id);
    if (f.charm !== null) {
      const o = S.owner[f.charm], q = S.p[o];
      if (f.charmName === 'Wool Scarf') { q.hand.push(f.charm); this.say(o, '{P} took {their} Wool Scarf back.'); } else q.disc.push(f.charm);
      if (f.charmName === 'Price on Your Head') { this.draw(o, 2); this.say(o, 'Price on Your Head: {P} drew 2 cards.'); }
    }
    if (f.n === 'Mailbox') this.one(p, f.n);
    if (f.n === 'Last Witness') { const [x] = yield* this.pickFam(p, fams(S, p), f.n, 'Who gets 2 favours?'); if (x) this.topBind(x, 2); }
  }
  stand(f) { if (!f.up) { f.up = true; this.say(f.own, `${f.n} stood up.`); } }
  one(p, why) { this.draw(p); this.say(p, `${why}: {P} drew a card.`); }
  setWard(p, id) { const q = this.S.p[p], i = wardSpot(this.S, p); q.wards[i] = this.take(q.hand, id); q.wset[i] = this.S.day; q.wseen[i] = false; this.say(p, '{P} set a card.'); }
  // Hand cards go to the reserve, reserve cards go under the deck. Sorted out first, so a hand card never pays twice.
  spend(p, ids) { const q = this.S.p[p], h = ids.filter((id) => q.hand.includes(id)), r = ids.filter((id) => !h.includes(id)); this.pay(p, h, 'hand', 'gr'); this.pay(p, r, 'gr', 'deck'); }
  pay(p, ids, from, to) { const q = this.S.p[p]; for (const id of ids) { this.take(q[from], id); this.show(id); q[to].push(id); } }

  // ---------- asking for choices
  // Asks `who` to choose from `from`. Skipped when there's nothing to choose. `may` means they can say no.
  *pick(who, type, from, why, text, { min = 1, max = 1, may = false, loose = null } = {}) {
    if (!from.length) return [];
    max = Math.min(max, from.length); min = may ? 0 : Math.min(min, max);
    const a = yield { k: 'pick', who, type, from, why, text, min, max, may, ok: loose, check: (a) => {
      if (!Array.isArray(a.v) || !uniq(a.v) || a.v.length > max || a.v.length < min) return 'Pick again.';
      return a.v.every((x) => from.includes(x) && (!loose || loose(x))) ? null : 'Pick one that’s lit up.';
    } };
    return a.v;
  }
  *kind(p, why, text, list) { const [k] = yield* this.pick(p, 'kind', KINDS.filter((k) => list.some((f) => hasKind(f, k))), why, text); if (k) this.say(p, `{P} said ${k}.`); return k; }
  // At random, but the same card in both browsers. Only its owner can turn it over.
  *lose(p, why) {
    const q = this.S.p[p]; if (!q.hand.length) return; const id = q.hand[this.table(q.hand.length)];
    yield* this.ready(p, why, 'You discard a card at random.'); this.take(q.hand, id); this.show(id); q.disc.push(id); this.say(p, `{P} discarded ${this.S.name[id]} at random.`);
  }
  *look(p, why, text, hexes) {          // look at the rival's hand; hexes = how many to discard
    const S = this.S, r = S.p[1 - p]; if (!r.hand.length) return []; yield* this.ready(1 - p, why, 'Your rival looks at your hand.');
    for (const id of r.hand) this.show(id); this.say(p, `{P} looked at {theirs} hand.`);
    const isHex = (id) => card(S, id).t === 'hex', n = hexes && r.hand.some(isHex) ? 1 : 0;
    const v = yield* this.pick(p, 'look', r.hand.slice(), why, n ? text : 'This is their hand.', { min: n, max: n, loose: isHex });
    for (const id of v) { r.disc.push(this.take(r.hand, id)); this.say(p, `{P} discarded ${S.name[id]} from it.`); }
    return r.hand.filter(isHex);
  }
  *spoil(p, why) {                    // discard a rival's set card without looking first
    const S = this.S, r = S.p[1 - p], [i] = yield* this.pick(p, 'theirward', setWards(S, 1 - p), why, 'Discard which of their set cards?'); if (i === undefined) return;
    yield* this.ready(1 - p, why, 'Your rival discards one of your set cards.'); const id = r.wards[i]; r.wards[i] = null; this.show(id); r.disc.push(id); this.say(p, `{P} discarded a set card. It was ${S.name[id]}.`);
  }
  *sniff(p, why) {                    // look at a rival's set card and leave it where it is
    const S = this.S, r = S.p[1 - p], l = setWards(S, 1 - p), [i] = l.length > 1 ? yield* this.pick(p, 'theirward', l, why, 'Look at which of their set cards?') : l; if (i === undefined) return;
    yield* this.ready(1 - p, why, 'Your rival looks at one of your set cards. It stays where it is.'); const id = r.wards[i]; this.show(id); r.wseen[i] = true; this.say(p, `${why}: {P} looked at a set card. It’s ${S.name[id]}.`);
    yield* this.pick(p, 'look', [id], why, 'This is their set card. It stays where it is.', { min: 0, max: 0 });
  }
  *find(p, why, t, text, quiet) {     // search the deck, show what you found (unless it's quiet), shuffle
    const S = this.S, q = S.p[p], ok = (id) => S.name[id] === null || C[S.name[id]].t === t;
    const [id] = yield* this.pick(p, 'deck', q.deck.slice(), why, text, { may: true, loose: ok }); let n = null;
    if (id !== undefined) { this.take(q.deck, id); n = quiet ? S.name[id] : this.show(id); }
    q.deck = this.mix(p, q.deck.map((i) => S.name[i])); return id === undefined ? null : { id, n };
  }
  *deckToGrudge(p, n, why) { const q = this.S.p[p], got = []; if (q.deck.length) yield* this.ready(p, why, 'The top of your deck goes into your reserve.'); for (; n > 0 && q.deck.length; n--) { const id = q.deck.shift(); this.show(id); q.gr.push(id); got.push(id); } if (got.length) this.say(p, `${why}: {P} put ${got.map((i) => this.S.name[i]).join(' and ')} into {their} reserve.`); return got; }
  *discToGrudge(p, n, why) { const q = this.S.p[p], v = n >= q.disc.length ? q.disc.slice() : yield* this.pick(p, 'discard', q.disc.slice(), why, `Put ${n} cards from your discard pile into your reserve.`, { min: n, max: n }); for (const id of v) q.gr.push(this.take(q.disc, id)); if (v.length) this.say(p, `${why}: {P} put ${v.length === 1 ? 'a card' : v.length + ' cards'} back into {their} reserve.`); }
  *bindFrom(p, f, n, why, may) { const q = this.S.p[p], v = !may && n >= q.gr.length ? q.gr.slice() : yield* this.pick(p, 'grudge', q.gr.slice(), why, `Put ${may ? 'up to ' : ''}${n} cards from your reserve under ${f.n}. Each one is a favour.`, { min: n, max: n, may }); for (const id of v) this.putUnder(f, q.gr, id); }
  *pickFam(who, list, why, text, o) { const v = yield* this.pick(who, 'fam', list.map((f) => f.id), why, text, o); return v.map((id) => fam(this.S, id)); }
  // Setting a card from a hidden hand always asks, so the question itself gives nothing away.
  *askWard(p, why) {
    const S = this.S, q = S.p[p]; if (!q.hand.length) return;
    const ok = (id) => S.name[id] === null || canSet(S.name[id]);
    const from = q.hand.slice();
    const [id] = yield* this.pick(p, 'ward', from, why, 'Set a card from your hand.', { may: true, loose: ok }); if (id !== undefined) this.setWard(p, id);
  }
  *fromGrudge(p, n, why) {
    const q = this.S.p[p]; if (!q.gr.length) return;
    const v = n >= q.gr.length ? q.gr.slice() : yield* this.pick(p, 'grudge', q.gr.slice(), why, `Take ${n === 1 ? 'a card' : n + ' cards'} from your reserve.`, { min: n, max: n });
    for (const id of v) q.hand.push(this.take(q.gr, id));
    this.say(p, `{P} took ${v.length === 1 ? this.S.name[v[0]] : v.length + ' cards'} back from {their} reserve.`);
  }
  *eatGrudge(p, n, why) {
    const r = this.S.p[1 - p]; if (!r.gr.length) return;
    const v = n >= r.gr.length ? r.gr.slice() : yield* this.pick(p, 'rivalgrudge', r.gr.slice(), why, `Discard ${n} cards from your rival’s reserve.`, { min: n, max: n });
    for (const id of v) r.disc.push(this.take(r.gr, id));
    this.say(p, `{P} discarded ${v.length === 1 ? 'a card' : v.length + ' cards'} from {theirs} reserve.`);
  }
  *loosen(p, why) { const [f] = yield* this.pickFam(p, fams(this.S, 1 - p).filter((f) => f.bind.length), why, 'Remove a favour from a rival familiar.'); if (f) yield* this.unbind(f); }
  *focusOne(p, list, why, text = 'Pick a familiar to boost.') { const [f] = yield* this.pickFam(p, list.filter((f) => f.tok < 1), why, text); if (f) yield* this.focus(f); }
  *unfocusOne(p, list, why, n = 1) { const v = yield* this.pickFam(p, list.filter((f) => f.tok > -1 && !safe(f)), why, n > 1 ? `Weaken up to ${n} rival familiars.` : 'Pick a rival familiar to weaken.', { max: n }); for (const f of v) this.unfocus(f); }
  *restOne(p, list, why, n = 1) { const v = yield* this.pickFam(p, list.filter((f) => f.up && !safe(f)), why, n > 1 ? `Rest ${n} rival familiars.` : 'Rest a rival familiar.', { min: n, max: n }); for (const f of v) { f.up = false; this.say(p, `{P} rested ${f.n}.`); } }
  *dig(p, n, k, why) {
    const q = this.S.p[p], top = q.deck.slice(0, n); if (!top.length) return;
    const v = yield* this.pick(p, 'peek', top, why, `These are the top ${top.length} cards of your deck. Take ${k}.`, { min: k, max: k });
    q.deck.splice(0, top.length); q.hand.push(...v); q.deck.push(...top.filter((x) => !v.includes(x)));
    this.say(p, `{P} looked at {their} top ${top.length} cards and kept ${v.length}.`);
  }

  // ---------- the day
  *main() {
    const S = this.S;
    this.say(S.first, '{P} won the coin flip and {go} first.');
    for (S.day = 1; ; S.day++) {
      S.part = 'wake'; const order = [S.first, 1 - S.first]; S.who = S.first;
      for (const f of S.f) { if (!f.stun) f.up = true; f.stun = false; }
      for (const p of order) { const q = S.p[p]; q.rit = RITUALS; q.lost = false; q.hu = false; q.circ.forEach((c) => { c.up = true; }); this.draw(p, S.day > 1 ? DRAW : HAND); }
      if (S.day === 1) for (const p of order) yield* this.redraw(p);
      for (const p of order) { for (const f of fams(S, p)) if (S.f.includes(f)) yield* this.dusk(p, f, f.n); yield* this.heroDusk(p); }
      S.part = 'feud';
      for (let t = 0; t < RITUALS * 2; t++) { S.who = (S.first + t) % 2; yield* this.ritual(S.who); if (S.win !== null) return; }
      yield* this.toll(order); S.first = 1 - S.first;
    }
  }
  // No rune in your first six cards? You may show them, shuffle them back and draw six more, once. It always asks, so asking gives nothing away.
  *redraw(p) {
    const S = this.S, q = S.p[p], runes = () => q.hand.some((id) => S.name[id] !== null && C[S.name[id]].t === 'rune');
    const a = yield { k: 'redraw', who: p, runes, check: (a) => (typeof a.yes !== 'boolean' ? 'Yes or no?' : a.yes && runes() ? 'You have a rune, so you keep this hand.' : null) }; if (!a.yes) return;
    for (const id of q.hand) this.show(id);
    q.deck = this.mix(p, [...q.deck, ...q.hand.splice(0)].map((id) => S.name[id])); this.draw(p, HAND); this.say(p, '{P} had no rune, so {they} drew a new hand.');
  }
  *dusk(p, f, n) {
    const S = this.S, r = 1 - p;
    if (n === 'Vending Machine') { this.draw(p); this.say(p, 'Vending Machine: {P} drew a card.'); }
    else if (n === 'The Previous Owner') yield* this.fromGrudge(p, 1, n);
    else if (n === 'The Line Cook') yield* this.focusOne(p, fams(S, p).filter((x) => x !== f), n);
    else if (n === 'Fumes') yield* this.unfocusOne(p, fams(S, r), n);
    else if (n === 'Toll Booth') yield* this.eatGrudge(p, 2, n);
    else if (n === 'Junk Drawer') yield* this.deckToGrudge(p, 1, n);
    else if (n === 'Music Box') yield* this.restOne(p, fams(S, r).filter((x) => base(x) <= 5), n);
    else if (n === 'Billboard') yield* this.wardBack(p, n);
  }
  *heroDusk(p) {
    const h = this.S.p[p].hero;
    if (h === 'Stencil' && this.S.p[p].wards.every((w) => w === null)) yield* this.askWard(p, h);
  }
  *wardBack(p, why) { const q = this.S.p[p], [id] = yield* this.pick(p, 'discard', q.disc.filter((i) => card(this.S, i).t === 'ward'), why, 'Take a ward from your discard pile.'); if (id !== undefined) { q.hand.push(this.take(q.disc, id)); this.say(p, `${why}: {P} took ${this.S.name[id]} back.`); } }
  *resetWard(p, why, may, text) {      // set one straight from the discard pile, so everybody knows what it is
    const S = this.S, q = S.p[p];
    const [id] = yield* this.pick(p, 'discard', q.disc.filter((i) => card(S, i).t === 'ward'), why, text, { may }); if (id === undefined) return false;
    const i = wardSpot(S, p); q.wards[i] = this.take(q.disc, id); q.wset[i] = S.day; q.wseen[i] = true; this.say(p, `{P} set ${S.name[id]} again.`); return true;
  }
  *toll(order) {
    const S = this.S; S.part = 'toll';
    for (const p of order) for (const f of fams(S, p)) {
      if (f.n === 'Tapeworm') yield* this.loosen(p, f.n);
      if (f.n === 'Piggy Bank') this.one(p, f.n);
      if (f.charmName === 'Side Effects' && f.bind.length) yield* this.unbind(f);
    }
    // Everybody loses a binding at the same moment. Then whoever had none goes, one at a time.
    const out = S.f.filter((f) => !f.bind.length || f.charmName === 'Lit Fuse'), gone = out.map((f) => f.n); for (const f of out) if (!f.bind.length) S.tally[f.own].left++;
    const stay = S.f.filter((f) => !out.includes(f)), by = this.actor;
    for (const p of [by, 1 - by]) yield* this.reveal(p, stay.filter((f) => f.own === p).map((f) => f.bind.at(-1)), 'End phase', 'One favour comes off each of your familiars and goes to your reserve.');
    for (const f of stay) S.p[f.own].gr.push(f.bind.pop());
    const last = out.filter((f) => f.n === 'Last Witness'); for (const f of [...out.filter((f) => !last.includes(f)), ...last]) yield* this.leave(f);
    this.layOut();
    this.say(null, gone.length ? `The round ended. No favours left, so ${gone.length > 1 ? 'these' : 'this one'} left: ${gone.join(', ')}.` : 'The round ended. Everybody stayed.');
  }

  // ---------- rituals
  checkPay(p, a, [h, r], not) {
    const q = this.S.p[p], from = (l, z) => l.filter((id) => q[z].includes(id)).length;
    if (!Array.isArray(a.pay) || !uniq(a.pay)) return 'You can’t pay with that.';
    if (!a.pay.every((id) => id !== not && (q.hand.includes(id) || q.gr.includes(id)))) return 'You can’t pay with that.';
    return from(a.pay, 'hand') === h && from(a.pay, 'gr') === r ? null : `That costs ${h} from your hand and ${r} from your reserve.`;
  }
  checkWear(p, a, id) {
    const S = this.S, n = S.name[id], f = fam(S, a.f); if (!f || f.charm !== null) return 'Pick a familiar without a charm.';
    if ((f.own === p) === forRival(n)) return forRival(n) ? 'That one goes on a rival familiar.' : 'Pick one of your own familiars.';
    return this.checkPay(p, a, costs(S, p, n), id);
  }
  checkRitual(p, a) {
    const S = this.S, q = S.p[p], inHand = (t) => q.hand.includes(a.c) && card(S, a.c)?.t === t;
    if (a.do === 'pass') return null;
    if (a.do === 'chalk') return inHand('rune') ? null : 'That isn’t a rune in your hand.';
    if (a.do === 'ward') return !q.hand.includes(a.c) || (S.name[a.c] !== null && !canSet(S.name[a.c])) ? 'You can only set a hex, a ward or a charm.' : null;
    if (a.do === 'charm') return inHand('charm') ? this.checkWear(p, a, a.c) : 'That isn’t a charm in your hand.';
    if (a.do === 'use') {
      const c = q.circ[a.i]; if (!c || !c.up) return 'That rune’s been used this round.';
      if (!q.fdeck.includes(a.f)) return 'That familiar isn’t in your deck.';
      const f = card(S, a.f); if (!f || f.t !== 'familiar' || f.kind !== c.k) return `That rune summons a ${c.k}.`;
      const bad = this.checkPay(p, a, costs(S, p, S.name[a.f])); if (bad) return bad;
      if (a.boost !== undefined && !(Array.isArray(a.boost) && a.boost.length === PAIR && circles(S, p, c.k) > 1 && uniq([...a.boost, ...a.pay]) && a.boost.every((id) => q.gr.includes(id)))) return `Boosting takes two ${c.k} runes and ${PAIR} cards from your reserve.`;
      if (!Array.isArray(a.bind) || !uniq([...a.bind, ...a.pay]) || !a.bind.every((id) => q.hand.includes(id))) return 'You can’t use that for a favour.';
      return null;
    }
    if (a.do === 'clash') {
      if (!Object.hasOwn(S.sins, a.sin) || !S.sins[a.sin].up) return 'Pick a motive that’s out.';
      return Array.isArray(a.f) && a.f.length && uniq(a.f) && a.f.every((id) => { const f = fam(S, id); return f && f.own === p && f.up; }) ? null : 'Pick your standing familiars.';
    }
    return 'That isn’t something you can do.';
  }
  *ritual(p) {
    const S = this.S, q = S.p[p];
    const a = yield { k: 'ritual', who: p, check: (a) => this.checkRitual(p, a) };
    q.rit--; S.result = null;
    if (a.do === 'pass') this.say(p, '{P} passed.');
    else if (a.do === 'chalk') {
      const n = this.show(a.c); this.take(q.hand, a.c); q.circ.push({ id: a.c, k: C[n].kind, up: true });
      this.say(p, `{P} played a ${n}.${circles(S, p, C[n].kind) === 2 ? ` That’s two, so {they} can pay to boost {their} ${C[n].kind}s.` : ''}`);
    } else if (a.do === 'ward') this.setWard(p, a.c);
    else if (a.do === 'charm') { this.take(q.hand, a.c); yield* this.playCharm(p, a, a.c); }
    else if (a.do === 'use') yield* this.summon(p, a);
    else yield* this.clash(p, a);
  }
  *playCharm(p, a, id) {
    const S = this.S, f = fam(S, a.f), n = this.show(id); this.spend(p, a.pay);
    // the charm belongs to whoever played it, but leaves with the familiar
    f.charm = id; f.charmName = n; this.say(p, `{P} put the ${n} on ${f.n}.`);
    if (n === 'Promise Ring' || n === 'Packed Lunch') this.topBind(f);
    if (n === 'Packed Lunch' && generic(f)) this.topBind(f);
    if (['Strong Coffee', 'Energy Drink', 'Short Leash'].includes(n)) this.stand(f);
    if (n === 'Matchbook' || (n === 'Employee of the Month' && !fams(S, p).some((x) => x !== f && sameKind(x, f)))) yield* this.focus(f);
    if (n === 'Snake Oil') this.draw(p);
    if (n === 'Tote Bag') yield* this.bindFrom(p, f, 2, n);
    if (n === 'Weighted Blanket') f.stun = true;
    if (n === 'Tool Belt') yield* this.askWard(p, n);
  }
  *summon(p, a) {
    const S = this.S, q = S.p[p], cir = q.circ[a.i], n = this.show(a.f), r = 1 - p;
    cir.up = false; this.spend(p, a.pay); if (a.boost) this.pay(p, a.boost, 'gr', 'deck');
    for (const id of a.bind) this.take(q.hand, id);
    this.take(q.fdeck, a.f);
    const f = { id: a.f, own: p, n, up: true, moved: S.day, tok: 0, bind: a.bind.slice(), charm: null, charmName: null };
    S.f.push(f); q.came = S.day; this.say(p, `{P} summoned ${n}${f.bind.length ? ` with ${f.bind.length === 1 ? 'a favour' : f.bind.length + ' favours'}` : ''}.`);
    const mine = () => fams(S, p).filter((x) => x !== f);
    const pair = !!a.boost; if (pair) { f.tok = 1; this.say(p, `{P} paid ${PAIR} reserve cards, so ${n} arrived boosted.`); }      // needs two of its runes out
    // Your others that stand up when somebody arrives: first the ones that do it by themselves, then the ones that ask.
    for (const x of mine()) if (x.n === 'Tailgater' || x.charmName === 'Carpool') this.stand(x);
    for (const x of mine()) if (x.n === 'Escalator' && x.used !== S.day && (yield* this.standOne(p, fams(S, p), x.n, true))) x.used = S.day;
    if (f.bind.length && this.once(p, 'Vesper')) { this.draw(p); this.say(p, 'Vesper: {P} drew a card.'); }
    if (generic(f) && this.once(p, 'Gil')) this.topBind(f);
    if (pair) this.wick(p);
    switch (n) {
      case 'The Best Man': yield* this.bindGrudge(p, mine(), n); break;
      case 'Ball and Chain': this.topBind(f, 2); break;
      case 'The Debt Collector': { const k = Math.min(3, fams(S, r).filter((x) => !x.bind.length).length); if (k) { this.draw(p, k); this.say(p, `${n}: {P} drew ${k === 1 ? 'a card' : k + ' cards'}.`); } break; }
      case 'The Census Taker': { const k = Math.min(3, kinds(fams(S, p))); this.draw(p, k); this.say(p, `${n}: {P} drew ${k === 1 ? 'a card' : k + ' cards'}.`); break; }
      case 'Echo': if (mine().some((x) => x.n === n)) { this.draw(p, 2); this.say(p, 'Echo: {P} drew 2 cards.'); } break;
      case 'The Estate Lawyer': { const v = yield* this.pick(p, 'hand', q.hand.slice(), n, 'Put up to 2 cards from your hand into your reserve. You draw that many.', { max: 2, may: true }); for (const id of v) { this.take(q.hand, id); this.show(id); q.gr.push(id); } if (v.length) { this.draw(p, v.length); this.say(p, `${n}: {P} swapped ${v.length === 1 ? 'a card' : v.length + ' cards'}.`); } break; }
      case 'Rat in the Walls': { const x = yield* this.find(p, n, 'ward', 'Find a ward in your deck and put it in your hand.', true); if (x) { q.hand.push(x.id); this.say(p, '{P} found a ward.'); } break; }
      case 'The Arsonist': yield* this.focusOne(p, mine(), n); break;
      case 'Love Lock': this.topBind(f); break;
      case 'Set in Stone': yield* this.focus(f); break;
      case 'Lab Rat': yield* this.unfocusOne(p, fams(S, r), n); break;
      case 'Night Guard': this.draw(p); break;
      case 'Soup Kitchen Cook': for (const x of yield* this.pickFam(p, mine().filter(generic), n, 'Who gets lunch? Put a favour on up to 2.', { max: 2, may: true })) this.topBind(x); break;
      case 'Golden Goose': this.draw(p, 2); break;
      case 'Parking Meter': yield* this.loosen(p, n); break;
      case 'The Landlord': yield* this.eatGrudge(p, 2, n); break;
      case 'Basement Vampire': { const [x] = yield* this.pickFam(p, fams(S, r).filter((x) => x.tok === 1 && !safe(x)), n, 'Take the boost off which rival familiar?'); if (x) { this.unfocus(x); yield* this.focus(f); } break; }
      case 'The Dog Walker': case 'Getaway Car': yield* this.standOne(p, mine(), n); break;
      case 'The Bus Driver': for (const x of mine()) this.stand(x); break;
      case 'Homing Pigeon': this.draw(p); this.say(p, `${n}: {P} drew a card.`); break;
      case 'Undertow': case 'Tow Truck': yield* this.restOne(p, fams(S, r), n); break;
      case 'Storage Unit': yield* this.fromGrudge(p, 2, n); break;
      case 'Snooze Button': yield* this.restOne(p, fams(S, r).filter((x) => base(x) <= 3), n); break;
      case 'Counted Sheep': yield* this.restOne(p, fams(S, r), n); break;
      case 'The Sandman': { const l = S.p[r].circ.map((c, i) => i).filter((i) => S.p[r].circ[i].up); const [i] = yield* this.pick(p, 'theircircle', l, n, 'Rest one of your rival’s runes.'); if (i !== undefined) { S.p[r].circ[i].up = false; this.say(p, `{P} rested a ${S.p[r].circ[i].k} Rune.`); } break; }
      case 'Wrong Number': yield* this.dig(p, 3, 1, n); break;
      case 'The Registrar': {
        const x = yield* this.find(p, n, 'rune', 'Find a rune in your deck and play it, free.');
        if (x) { q.circ.push({ id: x.id, k: C[x.n].kind, up: true }); this.say(p, `The Registrar played a ${x.n}.`); } break;
      }
      case 'Wet Cement': yield* this.askWard(p, n); break;
      case 'Junkyard Dog': {
        const [id] = yield* this.pick(p, 'discard', q.disc.filter((i) => card(S, i).t === 'ward'), n, 'Take a ward from your discard pile.');
        if (id !== undefined) q.hand.push(this.take(q.disc, id)); break;
      }
      case 'The Matchmaker': for (const x of mine()) this.topBind(x); break;
      case 'The Bartender': yield* this.unfocusOne(p, fams(S, r), n, 2); break;
      case 'House Guest': yield* this.lose(r, n); break;
      case 'The Dentist': for (const x of fams(S, r)) if (x.bind.length) yield* this.unbind(x); break;
      case 'Magpie': yield* this.deckToGrudge(p, 2, n); break;
      case 'The Auctioneer': yield* this.bindFrom(p, f, 2, n, true); break;
      case 'White Noise Machine': { const [x] = yield* this.pickFam(p, fams(S, r), n, 'Who stays resting next round?'); if (x) { x.stun = true; this.say(p, `${x.n} won’t stand up in the next start phase.`); } break; }
      case 'Night Nurse': yield* this.standOne(p, mine(), n); break;
      case 'Imaginary Friend': { const [x] = yield* this.pickFam(p, mine(), n, 'Whose printed Power does it copy?'); if (x) { f.base = base(x); this.say(p, `Imaginary Friend copied ${x.n}. It’s ${f.base} Power now.`); } break; }
      case 'Phone Book': { const x = yield* this.find(p, n, 'hex', 'Find a hex in your deck and put it in your hand.'); if (x) { q.hand.push(x.id); this.say(p, `{P} found ${x.n}.`); } break; }
      case 'The City Clerk': { const l = () => fams(S, r).filter((x) => x.up && !safe(x)), k = yield* this.kind(p, n, 'Say a kind. All of theirs get rested.', l()); if (k) for (const x of l().filter((x) => hasKind(x, k))) { x.up = false; this.say(p, `{P} rested ${x.n}.`); } break; }
      case 'The Locksmith': yield* this.spoil(p, n); break;
    }
    if (pair) yield* this.whenFocused(f);      // after When summoned, which is never the worse order
  }

  // ---------- a clash
  checkAct(p, a) {
    const S = this.S, q = S.p[p];
    if (a.do === 'pass') return null;
    if (a.do === 'hex' && S.clash.shut[p]) return 'You can’t cast any more hexes in this clash.';
    if (a.do === 'hex') return q.hand.includes(a.c) && card(S, a.c)?.t === 'hex' ? this.checkPay(p, a, costs(S, p, S.name[a.c]), a.c) : 'That isn’t a hex in your hand.';
    if (a.do === 'ward') { if (S.clash.by === p) return 'Only the defender uses wards.'; const id = q.wards[a.h]; return id === null || id === undefined || card(S, id)?.t !== 'ward' ? 'There’s no ward there.' : this.checkPay(p, a, costs(S, p, S.name[id])); }
    if (a.do === 'set') {
      const id = q.wards[a.h], t = id === null || id === undefined ? null : card(S, id)?.t;
      if (t === 'hex') return S.clash.shut[p] ? 'You can’t cast any more hexes in this clash.' : this.checkPay(p, a, costs(S, p, S.name[id]));
      if (t !== 'charm') return 'There’s no hex or charm there.';
      const f = fam(S, a.f), bad = this.checkWear(p, a, id); return bad || (sideOf(S, f.own).includes(f) ? null : 'Pick a familiar in this clash.');
    }
    return 'Cast a hex, use a set card or pass.';
  }
  *clash(p, a) {
    const S = this.S, r = 1 - p, sin = S.sins[a.sin]; sin.up = false;
    const cl = S.clash = { by: p, sin: a.sin, atk: a.f.slice(), def: [], cards: [[], []], stay: [], turn: r, step: 'declare', passes: 0,
      hexes: [], next: [0, 0], tax: [0, 0], shut: [false, false], nul: [], plus: {}, flips: 0, cons: [], ends: [], dare: false, tie: false, casting: false };
    S.tally[p].atk++; this.say(p, `{P} attacked for ${a.sin} with ${a.f.map((id) => fam(S, id).n).join(' and ')}${sin.n > 1 ? ', and it’s boosted' : ''}.`);
    for (let i = 0; i < cl.atk.length; i++) yield* this.attacks(p, fam(S, cl.atk[i]));      // the list can grow
    if (cl.atk.length > 1 && this.once(p, 'Marlo')) { this.draw(p, 2); this.say(p, 'Marlo: {P} drew 2 cards.'); }
    cl.step = 'block';
    const can = fams(S, r).filter(canBlock).map((f) => f.id);
    if (can.length) {
      const b = yield { k: 'block', who: r, from: can, check: (b) => (Array.isArray(b.f) && uniq(b.f) && b.f.every((x) => can.includes(x)) ? null : 'Pick familiars that can block.') };
      cl.def = b.f.slice(); if (!cl.def.length) S.tally[r].open++;
    }
    this.say(r, cl.def.length ? `{P} blocked with ${cl.def.map((id) => fam(S, id).n).join(' and ')}.` : can.length ? '{P} didn’t block.' : '{P} had nobody to block with.');
    cl.step = 'act';
    while (cl.passes < 2) {
      const w = cl.turn, b = yield { k: 'act', who: w, check: (x) => this.checkAct(w, x) };
      if (b.do === 'pass') { cl.passes++; this.say(w, '{P} passed.'); } else { cl.passes = 0; yield* (b.do === 'hex' ? this.hex(w, b) : b.do === 'set' ? this.useSet(w, b) : this.ward(w, b)); }
      cl.turn = 1 - w;
    }
    yield* this.finish(p, a.sin);
  }
  *attacks(p, f) {
    const S = this.S, r = 1 - p, cl = S.clash, n = f.n;
    if (n === 'Fire Inspector') yield* this.unfocusOne(p, fams(S, r), n);
    if (n === 'Monster Under the Bed') yield* this.restOne(p, fams(S, r), n);
    if (n === 'Slot Machine') { const [id] = yield* this.deckToGrudge(p, 1, n); if (id !== undefined && card(S, id).t === 'hex') { cl.plus[f.id] = 5; this.say(p, 'Slot Machine paid out: +5 Power.'); } }
    if (n === 'Moss’s Dog') yield* this.sniff(p, n);
    if (n === 'Toaster') yield* this.focus(f);
    if (n === 'Something Borrowed' && f.bind.length) { const [x] = yield* this.pickFam(p, [f], n, 'Remove a favour from it for 4 more Power?', { may: true }); if (x) { yield* this.unbind(f); cl.plus[f.id] = 4; } }
    if (n === 'Guinea Pig') { this.draw(p); this.say(p, 'Guinea Pig: {P} drew a card.'); }
    if (n === 'Cold Spot') yield* this.loosen(p, n);
    if (n === 'The Bouncer') yield* this.restOne(p, fams(S, r), n);
    if (n === 'Pack Mule') yield* this.deckToGrudge(p, 2, n);
    if (n === 'The Babysitter') yield* this.restOne(p, fams(S, r).filter((x) => base(x) <= 3), n);
    if (n === 'Hitchhiker') yield* this.join(p, tired(S, p), n, 'Who attacks too?');
  }
  // A hex or a charm from where it was set. It works the same as from the hand, and some cards do a little more.
  *useSet(p, a) {
    const S = this.S, q = S.p[p], id = q.wards[a.h], n = this.show(id); q.wards[a.h] = null;
    if (C[n].t === 'hex') {
      yield* this.hex(p, { ...a, c: id });
      if (n === 'Whatever') this.one(p, n);
      if (n === 'Cry About It') yield* this.lose(1 - p, n);
      return;
    }
    this.say(p, `{P} used a set card. It’s ${n}.`); yield* this.playCharm(p, a, id); const f = fam(S, a.f);
    if (n === 'Road Flare') yield* this.focus(f);
    if (n === 'Fat Leech' && f.bind.length) yield* this.unbind(f);
    if (n === 'Friendship Bracelet') this.topBind(f);
    if (['Hard Hat', 'Spare Key', 'Lucky Penny'].includes(n)) this.one(p, n);
  }
  *hex(p, a) {
    const S = this.S, q = S.p[p], r = 1 - p, cl = S.clash, n = this.show(a.c), old = sideOf(S, p).concat(sideOf(S, r));
    if (a.h === undefined) this.take(q.hand, a.c); this.spend(p, a.pay);
    cl.casting = true; const pow = spellPower(S, p, n, 0, a.h ?? null), e = { name: n, n: pow, p }; cl.casting = false; cl.next[p] = 0; cl.tax[p] = 0;
    cl.cards[p].push(e); cl.hexes.push(e); this.say(p, a.h === undefined ? `{P} cast ${n} for ${pow}.` : `{P} used a set card. It’s ${n}, for ${pow}.`);
    const more = (k) => { if (k) { e.n += k; this.say(p, `${n} added ${k} more.`); } };
    const mine = () => sideOf(S, p), theirs = () => sideOf(S, r);
    switch (n) {
      case 'Fan the Flames': yield* this.focusOne(p, mine(), n); break;
      case 'Promise Kept': yield* this.focusOne(p, mine().filter((f) => f.bind.length), n); break;
      case 'Ask Anybody': yield* this.focusOne(p, mine().filter(generic), n); break;
      case 'Same Time Tomorrow': { const [f] = yield* this.pickFam(p, mine().filter((f) => generic(f) && !cl.stay.includes(f.id)), n, 'Who stays standing?'); if (f) cl.stay.push(f.id); break; }
      case 'I Can Wait': yield* this.bindHand(p, fams(S, p).filter(generic), n); this.draw(p); break;
      case 'Cross My Heart': yield* this.bindGrudge(p, fams(S, p), n); break;
      case 'Fair Trade': { const [id] = yield* this.pick(p, 'hand', q.hand.slice(), n, 'Put a card from your hand into your reserve. Then you draw 2.'); if (id !== undefined) { this.take(q.hand, id); this.show(id); q.gr.push(id); } this.draw(p, 2); break; }
      case 'Water It Down': yield* this.unfocusOne(p, theirs(), n); break;
      case 'Bleed Dry': yield* this.eatGrudge(p, 2, n); break;
      case 'Bitten Through': yield* this.loosen(p, n); this.draw(p); break;
      case 'I’ll Take That': { const [f] = yield* this.pickFam(p, theirs().filter((f) => f.tok === 1 && !safe(f)), n, 'Take the boost off which rival familiar?'); if (f) { this.unfocus(f); yield* this.focusOne(p, mine(), n); } break; }
      case 'Reel It In': yield* this.join(p, tired(S, p), n); break;
      case 'Lead into Gold': { const [f] = yield* this.pickFam(p, old.filter((f) => f.tok && (f.own === p || f.tok < 0 || !safe(f))), n, 'Pick a boosted or weakened familiar.'); if (f && f.tok > 0) this.unfocus(f, -1, p); else if (f) { f.tok = 0; yield* this.focus(f); } break; }
      case 'I Kept the Receipt': yield* this.fromGrudge(p, 1, n); break;
      case 'Go to Bed': yield* this.restOne(p, fams(S, r).filter((f) => !cl.atk.includes(f.id) && !cl.def.includes(f.id)), n); break;
      case 'Five More Minutes': { const [f] = yield* this.pickFam(p, mine(), n, 'Who stays standing?'); if (f) cl.stay.push(f.id); break; }
      case 'Tip of My Tongue': yield* this.dig(p, 3, 1, n); break;
      case 'Second Coat': { const [id] = yield* this.pick(p, 'discard', q.disc.filter((i) => card(S, i).t === 'ward'), n, 'Take a ward from your discard pile.'); if (id !== undefined) q.hand.push(this.take(q.disc, id)); break; }
      case 'No Trespassing': yield* this.askWard(p, n); break;
      case 'Burned Bridges': for (const f of [...mine(), ...theirs()]) if (f.bind.length) yield* this.unbind(f); break;
      case 'You and Me, Outside': {
        if (!mine().length || !theirs().length) break;
        const [x] = yield* this.pickFam(p, mine(), n, 'Pick yours for the fight.'), [y] = yield* this.pickFam(p, theirs(), n, `Who does ${x.n} face?`), pw = (f, s) => power(S, f, s, cl.by !== f.own).n;
        if (pw(x, mine()) > pw(y, theirs())) more(3); break;
      }
      case 'We Had a Deal': cl.tax[r]++; break;
      case 'Over My Dead Body': case 'Sleep on It': cl.cons.push({ p, n }); break;
      case 'Fire Drill': case 'Rude Awakening': case 'Snap Back': cl.ends.push({ p, n }); break;
      case 'Acquired Taste': { const v = yield* this.pick(p, 'hand', q.hand.slice(), n, 'Put up to 3 cards from your hand into your reserve.', { max: 3, may: true }); for (const id of v) { this.take(q.hand, id); this.show(id); q.gr.push(id); } more(v.length); break; }
      case 'Trial and Error': { this.draw(p, 2); const [id] = yield* this.pick(p, 'hand', q.hand.slice(), n, 'Put a card from your hand on the bottom of your deck.'); if (id !== undefined) q.deck.push(this.take(q.hand, id)); break; }
      case 'Cry About It': yield* this.lose(r, n); break;
      case 'You Can Leave Now': { const [f] = yield* this.pickFam(p, theirs().filter((f) => !f.bind.length), n, 'Who leaves?'); if (f) { this.say(p, `{P} made ${f.n} leave.`); yield* this.leave(f); } break; }
      case 'Cut in Line': yield* this.join(p, fams(S, p).filter((f) => f.up), n); break;
      case 'Take a Walk': yield* this.walk(p, n, theirs()); break;
      case 'Tag, You’re It': yield* this.focusOne(p, fams(S, p).filter((f) => f.moved === S.day), n); break;
      case 'Finders Keepers': this.one(p, n); break;
      case 'It Might Be Useful': yield* this.discToGrudge(p, 3, n); break;
      case 'Everything Must Go': q.deck.push(...q.gr.splice(0)); break;
      case 'Shh': cl.shut[r] = true; this.say(r, '{P} can’t cast any more hexes in this clash.'); break;
      case 'It Was Just a Dream': { const x = cl.hexes.filter((x) => x.p === r).at(-1); if (x) { x.n = 0; this.say(p, `${x.name} doesn’t count any more.`); } break; }
      case 'I Know What You Did': more(Math.min(3, (yield* this.look(p, n, '', false)).length)); break;
      case 'Don’t Call Me That': { const l = () => theirs().filter((f) => f.tok > -1 && !safe(f)), k = yield* this.kind(p, n, 'Say a kind. All of theirs in the clash get weakened.', l()); if (k) for (const f of l().filter((f) => hasKind(f, k))) this.unfocus(f); break; }
      case 'I’d Know It Anywhere': { const x = yield* this.find(p, n, 'rune', 'Find a rune in your deck and put it in your hand.'); if (x) { q.hand.push(x.id); this.say(p, `{P} found a ${x.n}.`); } break; }
      case 'Plan B': { const [i] = yield* this.pick(p, 'myward', setWards(S, p), n, 'Discard which of your set cards?'); if (i !== undefined) { const id = q.wards[i]; q.wards[i] = null; this.show(id); q.disc.push(id); this.say(p, `{P} discarded {their} own ${S.name[id]}.`); } break; }
      case 'Peel It Off': yield* this.spoil(p, n); break;
      case 'Good as New': yield* this.resetWard(p, n, false, 'Set which ward from your discard pile?'); break;
      case 'Measure Twice': cl.next[p] = 3; break;
      case 'Back Me Up': yield* this.join(p, fams(S, p).filter((f) => f.bind.length), n); break;
      case 'Blood in the Water': if (theirs().some((f) => !f.bind.length)) yield* this.join(p, tired(S, p), n); break;
      case 'Speak of the Devil': yield* this.join(p, tired(S, p).filter((f) => mine().some((x) => sameKind(x, f))), n); break;
      case 'Whatever': this.draw(p); break;
      case 'Double Dare': cl.dare = true; break;
    }
    q.disc.push(a.c);
  }
  *ward(p, a) { this.spend(p, a.pay); yield* this.flip(p, a.h); }
  *flip(p, h) {
    yield* this.reveal(p, [this.S.p[p].wards[h]], 'Your ward', 'You use it.');
    const S = this.S, q = S.p[p], r = 1 - p, cl = S.clash, id = q.wards[h], n = this.show(id), foes = () => sideOf(S, r), pow = spellPower(S, p, n, 0, h), jar = Math.min(JAR, S.day - q.wset[h]);
    q.wards[h] = null; cl.flips++; cl.cards[p].push({ name: n, n: pow, p }); this.say(p, `{P} used a ward. It’s ${n}, for ${pow}.`);
    for (const f of fams(S, p)) if (f.n === 'The Old Caretaker') { this.draw(p); this.say(p, 'The Old Caretaker: {P} drew a card.'); } else if (f.n === 'Ghost Sign') yield* this.focus(f);
    switch (n) {
      case 'Do Not Drink': this.draw(p); break;
      case 'Bad Blood': for (const f of foes()) if (f.bind.length) yield* this.unbind(f); break;
      case 'Clothesline': yield* this.walk(p, n, foes()); break;
      case 'Do Not Disturb': cl.stay.push(...cl.def); break;
      case 'Hot Doorknob': yield* this.unfocusOne(p, foes(), n); break;
      case 'Smoke Alarm': yield* this.focusOne(p, sideOf(S, p), n); break;
      case 'Spiked Punch': for (const f of foes()) if (!safe(f)) this.unfocus(f); break;
      case 'Flypaper': { const [f] = yield* this.pickFam(p, foes(), n, 'Who sticks to it?'); if (f) { f.stun = true; this.say(p, `${f.n} won’t stand up in the next start phase.`); } break; }
      case 'Final Notice': yield* this.eatGrudge(p, 3, n); break;
      case 'Revolving Door': case 'Who’s There?': yield* this.join(p, tired(S, p), n, 'Who blocks too?'); break;
      case 'Yard Sale': yield* this.join(p, tired(S, p), n, 'Who blocks too?'); yield* this.fromGrudge(p, 1, n); break;
      case 'Road Closed': cl.tie = true; break;
      case 'Swear Jar': if (jar) { this.draw(p, jar); this.say(p, `Swear Jar: {P} took ${jar === 1 ? 'a card' : jar + ' cards'}.`); } break;
      case 'Packing Peanuts': yield* this.fromGrudge(p, 2, n); break;
      case 'Lullaby': { const [f] = yield* this.pickFam(p, foes(), n, 'Who adds no Power?'); if (f) { cl.nul.push(f.id); this.say(p, `${f.n} adds no Power to this clash.`); } break; }
      case 'Bad Dream': yield* this.restOne(p, fams(S, r).filter((f) => !cl.atk.includes(f.id)), n); break;
      case 'Restraining Order': { const k = yield* this.kind(p, n, 'Say a kind. Attackers of that kind add no Power.', foes()); if (k) cl.nul.push(...foes().filter((f) => hasKind(f, k)).map((f) => f.id)); break; }
      case 'Doorbell Camera': yield* this.look(p, n, 'Discard a hex from their hand.', true); break;
      case 'Welcome Mat': cl.ends.push({ p, n }); break;
      case 'Tripwire': { const l = setWards(S, p), [i] = yield* this.pick(p, 'myward', l, n, 'Which other ward will you use too?', { may: true, loose: (h) => q.wards[h] !== null && [undefined, 'ward'].includes(card(S, q.wards[h])?.t) }); if (i !== undefined) yield* this.flip(p, i); break; }
    }
    (n === 'Beware of Dog' ? q.hand : q.disc).push(id);
  }
  *bindGrudge(p, list, why) {
    const S = this.S, q = S.p[p]; if (!q.gr.length || !list.length) return;
    const [f] = list.length > 1 || why !== 'Jealousy' ? yield* this.pickFam(p, list, why, 'Who gets the favour?') : list;      // Jealousy has asked already
    const [id] = yield* this.pick(p, 'grudge', q.gr.slice(), why, `Which card goes under ${f.n} as a favour?`);
    this.putUnder(f, q.gr, id);
  }
  *bindHand(p, list, why) {
    const S = this.S, q = S.p[p]; if (!q.hand.length || !list.length) return;
    const [f] = yield* this.pickFam(p, list, why, 'Who gets the favour?');
    const [id] = yield* this.pick(p, 'hand', q.hand.slice(), why, `Which card from your hand goes under ${f.n} as a favour?`);
    this.putUnder(f, q.hand, id);
  }
  *finish(p, sin) {
    const S = this.S, r = 1 - p, cl = S.clash, A = total(S, p), D = total(S, r), tie = cl.tie || A === D, won = !tie && A > D;
    const sides = [[p, sideOf(S, p)], [r, sideOf(S, r)]];
    for (const [w, s] of sides) {
      const lodger = s.some((f) => f.n === 'Sleepwalker');
      for (const f of s) if (!(cl.stay.includes(f.id) || (s.length > 1 && (company(f) || lodger)) || (w === r ? f.charmName === 'Slippers' : f.charmName === 'Bus Pass' || f.n === 'Shopping Cart'))) f.up = false;
    }
    S.clash = null;
    const kept = new Set(), spider = function* (g, w, s) { if (s.length > 1) for (const f of s) if (f.n === 'Corner Spider' && !kept.has(f)) { kept.add(f); const [x] = yield* g.pickFam(w, s.filter((x) => x !== f && !x.up), f.n, 'Who else stays standing?'); if (x) g.stand(x); } };
    const two = S.sins[sin].n; S.result = { by: p, sin, A, D, won, tie, n: two }; if (won) S.tally[p].won++;
    for (const c of cl.cons) if (!tie && (c.p === p) !== won) { if (c.n === 'Sleep on It') for (const f of sides[c.p === p ? 0 : 1][1]) f.up = true; else this.draw(c.p, 2); this.say(c.p, `${c.n}: ${c.n === 'Sleep on It' ? '{P’s} familiars are standing' : '{P} drew 2 cards'}.`); }
    this.say(p, tie ? `The ${sin} clash was a tie${A === D ? ` at ${A}` : ''}. Nobody loses, and ${sin} stays out.` : won ? `{P} won the ${sin} clash, ${A} to ${D}.` : `{P} lost the ${sin} clash, ${A} to ${D}.`);
    if (tie) S.sins[sin].up = true;
    else {
      const l = won ? r : p, q = S.p[l];
      const w = 1 - l; q.lost = true; for (let i = 0; i < two; i++) S.mdisc.push(sin); S.sins[sin].n = 0;
      for (let i = cl.dare ? 2 : 1; i > 0; i--) {
        if (!q.prize.length) { S.win = w; S.how = 'prize'; this.say(l, '{P} ran out of lives.'); return; }
        q.hand.push(q.prize.shift()); this.say(l, `{P} lost a life. ${q.prize.length ? `${q.prize.length} left` : 'That was the last one'}.`);
      }
      if (S.p[l].hero === 'Lull' && !S.p[l].hu) { const [x] = yield* this.pickFam(l, sides[l === p ? 0 : 1][1].filter((f) => !f.up && S.f.includes(f)), 'Lull', 'Stand up one of your familiars from that clash?', { may: true }); if (x) { S.p[l].hu = true; this.stand(x); } }
      if (won) {
        for (const f of sides[0][1]) if (f.n === 'The Graveyard Shift') this.stand(f);
        yield* spider(this, ...sides[0]);
        yield* this.reward(p, sin, two);
        for (const f of sides[0][1]) if (f.charmName === 'Lucky Penny') { this.draw(p); this.say(p, 'Lucky Penny: {P} drew a card.'); }
        else if (f.charmName === 'Baby Tooth') yield* this.loosen(p, f.charmName); else if (f.charmName === 'Fat Wallet') this.one(p, f.charmName);
      }
      for (const f of sides[won ? 1 : 0][1]) if (f.charmName === 'Kick Me Sign') { const o = S.owner[f.charm]; this.draw(o); this.say(o, 'Kick Me Sign: {P} drew a card.'); }
    }
    // "when the clash ends" and "if your side wins", attacker first
    for (const [w, s] of sides) {
      const win = !tie && (w === p) === won; yield* spider(this, w, s);
      if (s.length > 1) for (const f of s) {
        const o = s.filter((x) => x !== f);
        if (f.n === 'Crossing Guard') yield* this.askWard(w, f.n);
        if (f.n === 'Bin Raccoon') yield* this.fromGrudge(w, 2, f.n);
        if (win && f.n === 'Quicksilver') { this.draw(w, 2); this.say(w, 'Quicksilver: {P} drew 2 cards.'); }
        if (win && f.n === 'Mosquito') { yield* this.loosen(w, f.n); yield* this.focus(f); }
        if (win && f.n === 'Short Fuse') yield* this.focusOne(w, o, f.n);
      }
      for (const e of cl.ends) if (e.p === w) yield* this.standOne(w, e.n === 'Snap Back' ? s : fams(S, w), e.n);
    }
  }
  // The prize, once for each copy of the motive. Drawing and taking back come to the same in one go; the others ask each time.
  *reward(p, sin, n = 1) {
    if (sin === 'Love') { this.draw(p, 3); this.say(p, 'Love: {P} drew 3 cards.'); }
    else if (sin === 'Money') { this.draw(p, 2); this.say(p, 'Money: {P} drew 2 cards.'); yield* this.fromGrudge(p, 2, sin); }
    else yield* this.prize(p, sin);
    if (n > 1) { this.draw(p, BOOST); this.say(p, `{P} drew ${BOOST === 1 ? '1 more card' : BOOST + ' more cards'}, because ${sin} was boosted.`); }
  }
  *prize(p, sin) {
    const S = this.S, why = sin;
    if (sin === 'Revenge') {
      const [f] = yield* this.pickFam(p, S.f.filter((f) => (f.own === p ? f.tok < 1 : f.tok > -1 && !safe(f))), why, 'Boost one of yours, or weaken a rival one.');
      if (f && f.own === p) yield* this.focus(f); else if (f) this.unfocus(f);
    } else if (sin === 'Jealousy') {
      const q = S.p[p], [f] = yield* this.pickFam(p, S.f.filter((f) => (f.own === p ? q.gr.length : f.bind.length)), why, q.gr.length ? 'Put a card from your reserve under one of yours as a favour, or remove a favour from a rival one.' : 'Remove a favour from a rival familiar.');
      if (f && f.own === p) yield* this.bindGrudge(p, [f], why); else if (f) yield* this.unbind(f);
    } else {
      const [f] = yield* this.pickFam(p, S.f.filter((f) => (f.own === p ? !f.up : f.up && !safe(f))), why, 'Stand up one of yours, or rest a rival one.');      // Fear
      if (f && f.own === p) this.stand(f); else if (f) { f.up = false; this.say(p, `{P} rested ${f.n}.`); }
    }
  }
}

// Plays a finished game again with both decks open and checks that every card was what its owner said.
export function audit(opts, history, concededBy) {
  try {
    for (const q of opts.players) if (deckProblems(q.deck).length) return 'A deck breaks the deck rules.';
    const g = new Game(opts);
    for (const h of history) {
      if (!g.d || g.d.who !== h.who) return 'The moves don’t line up.';
      const x = g.submit(h.ans); if (x.error) return x.error;
      const a = JSON.stringify(x.reveal), b = JSON.stringify(h.r); if (a !== b) return 'A card wasn’t what its owner said.';
    }
    return g.S.win === null && concededBy == null ? 'The game isn’t finished.' : null;
  } catch (e) { return String(e.message || e); }
}
