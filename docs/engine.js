// The rules of GRUDGE. No page code in here, and nothing random that isn't seeded.
//
// A Game asks for one decision at a time (game.d) and game.submit(answer) moves it on.
// Cards are numbered. game.S.name[id] is null when this browser isn't allowed to know what the card is:
// a rival's hand, wards, lives and deck. When a player's choice turns one of their own cards face up,
// submit() returns its name, and the rival's copy of the game needs that name to follow along.
import { CARDS, MOTIVES, HAUNTS, KINDS, HEROES } from './cards.js';
import { stream, shuffle } from './rand.js';

export const TRACK = 3, PRIZES = 6, HAND = 6, RITUALS = 3;
const C = CARDS;
export const RUNES_MIN = 8;
// Each card has its own copy limit. A card from a school that isn't your hero's gets one fewer; a card with no school doesn't.
export const limitOf = (n, hero) => C[n].limit - (C[n].school && C[n].school !== C[hero]?.school ? 1 : 0);
export const count = (l) => l.reduce((o, x) => { o[x] = (o[x] || 0) + 1; return o; }, {});
export const extras = (d) => Object.entries(count([...d.spells, ...d.familiars])).map(([x, k]) => [x, k - limitOf(x, d.hero)]).filter(([, k]) => k > 0);
const uniq = (l) => new Set(l).size === l.length;
const isInt = (n) => Number.isInteger(n) && n >= 0;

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
  if (!Array.isArray(deck.haunts) || deck.haunts.length !== 5 || !uniq(deck.haunts) || !deck.haunts.every((h) => HAUNTS.includes(h))) out.push('Pick 5 different hideouts.');
  return out;
}

// ---------- looking things up
export const findType = (d) => /hex|ward|rune/.exec(d.text)[0];      // what a search of the deck is looking for
export const card = (S, id) => C[S.name[id]];
export const fam = (S, id) => S.f.find((f) => f.id === id);
export const fams = (S, p) => S.f.filter((f) => f.own === p);
export const arena = (S, p) => S.f.filter((f) => f.own === p && f.at === 'a');
export const atHaunt = (S, p, i) => S.f.find((f) => f.own === p && f.at === i);
export const freeHaunts = (S, p) => [0, 1, 2].filter((i) => !atHaunt(S, p, i));
const wardSpots = (S, p) => [0, 1, 2].filter((i) => S.p[p].wards[i] === null);
const circles = (S, p, k) => S.p[p].circ.filter((c) => c.k === k).length;
const wild = (f) => (f.charm !== null && f.charmName === 'Hello My Name Is') || f.n === 'Cuckoo';
export const base = (f) => f.base ?? C[f.n].power;          // printed Power, or the one an Imaginary Friend copied
export const forRival = (n) => C[n].text.startsWith('Play this on a rival');
export const buttsIn = (f) => C[f.n].text.includes('*Guard') || f.charmName === 'Spare Key';
export const sameKind = (a, b) => KINDS.some((k) => hasKind(a, k) && hasKind(b, k));
const DOT = { per: 4, most: 2 };      // Aunt Dot: +1 Power for this many reserve cards, up to this much
const safe = (f) => f.n === 'Jilted Groom' && f.bind.length > 0;      // can't be moved, rested or unfocused by the rival
const setWards = (S, p) => [0, 1, 2].filter((i) => S.p[p].wards[i] !== null);
export const hasKind = (f, k) => wild(f) || C[f.n].kind === k;
export const kinds = (l) => Math.min(4, new Set(l.filter((f) => !wild(f)).map((f) => C[f.n].kind)).size + l.filter(wild).length);
export const company = (f) => C[f.n].text.includes('*With backup') || f.charmName === 'Friendship Bracelet';
export const generic = (f) => !C[f.n].school;                   // no school symbols
const generics = (l) => l.filter(generic).length;
export const pays = (h, f) => !C[h].wants || (C[h].wants === 'generic' ? generic(f) : C[f.n].school === C[h].wants);      // some hideouts only pay for their own school
const PAIR2 = ['Short Fuse', 'Quicksilver', 'Mosquito', 'Bin Raccoon', 'Moss’s Dog', 'Mailbox', 'Old Roommate'];

export function cost(S, p, name) {           // from the hand for familiars and charms, from the reserve for hexes and wards
  const c = C[name];
  if (c.t === 'rune') return 0;
  let n = c.cost;
  if (c.t === 'familiar') n = Math.max(0, n - S.p[p].stop);
  if (c.t === 'hex') { n += S.f.filter((f) => f.own !== p && f.at === 'a' && f.n === 'The Pawnbroker').length; n += S.clash?.tax[p] || 0; }
  if (c.t === 'ward' && fams(S, p).some((f) => f.n === 'Garden Gnome')) return 0;
  return n;
}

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
    if (f.charmName === 'Walkie-Talkie') add(fams(S, f.own).filter((x) => x.at !== 'a').length, 'at hideouts');
    if (f.charmName === 'Monogram') add(Math.min(3, fams(S, f.own).filter((x) => x !== f && sameKind(x, f)).length), 'same kind');
    if (f.charmName === 'Moss’s Jacket') add(Math.min(3, generics(arena(S, f.own).filter((x) => x !== f))), 'other generics');
    if (f.charmName === 'House Key') add(setWards(S, f.own).length, 'wards set');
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
  if (f.n === 'The Sign Painter' && me.wards.some((w) => w !== null)) add(2, 'ward set');
  if (f.n === 'Porch Moth') add(Math.min(3, S.f.filter((x) => x.at === 'a' && x.tok > 0).length), 'boosted familiars');
  if (f.n === 'Space Heater' && defending === false) add(2, 'attacking');
  if (f.n === 'Lonely Swan' && f.bind.length > 1) add(3, 'favours');
  if (f.n === 'Bathroom Scale' && S.p[1 - f.own].gr.length <= 3) add(3, 'small reserve');
  if (f.n === 'Hedgehog') add(setWards(S, f.own).length, 'wards set');
  if (f.n === 'Smoke Break' && fams(S, f.own).some((x) => x !== f && x.tok > 0)) add(2, 'another one’s boosted');
  if (f.n === 'Ring Bear') add(Math.min(3, f.bind.length), 'favours');
  if (f.n === 'Old Kettle' && fams(S, 1 - f.own).some((x) => x.tok < 0)) add(2, 'a rival’s weakened');
  if (f.n === 'The Night Pharmacist') add(Math.min(3, Math.floor(me.hand.length / 2)), 'cards in hand');
  if (f.n === 'Bedbug' && fams(S, 1 - f.own).some((x) => !x.bind.length)) add(2, 'a rival has no favours');
  if (f.n === 'Stray Cat' && f.moved === S.day) add(2, 'moved this round');
  if (f.n === 'Dust') add(Math.min(4, Math.floor(me.gr.length / 2)), 'reserve');
  if (f.n === 'House Cat' && arena(S, 1 - f.own).some((x) => !x.up)) add(2, 'a rival’s resting');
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

// What a hex or ward would add right now, after paying `paid` cards from the reserve. `h` is the haunt a ward is on.
export function spellPower(S, p, name, paid = 0, h = 0) {
  const c = C[name], cl = S.clash, mine = sideOf(S, p), theirs = sideOf(S, 1 - p), gr = S.p[p].gr.length - paid, me = S.p[p], rv = S.p[1 - p], last = cl.hexes.at(-1), theirLast = cl.hexes.filter((x) => x.p !== p).at(-1), most = Math.max(0, ...KINDS.map((k) => mine.filter((f) => hasKind(f, k)).length));
  const x = {
    'Add Fuel': () => 2 * cl.cards[1 - p].some((h) => C[h.name].t === 'hex'),
    'It’s Catching': () => Math.min(4, 2 * Math.max(0, mine.length - 1)),
    'I Gave My Word': () => 2 * (cl.by !== p),
    'I Remember Everything': () => 2 * (gr >= 5),
    'You Look Tired': () => 2 * arena(S, 1 - p).some((f) => !f.up),
    'Roll Call': () => Math.min(3, kinds(mine)),
    'Full Name': () => 2 * mine.some((a) => theirs.some((b) => KINDS.some((k) => hasKind(a, k) && hasKind(b, k)))),
    'Read the Sign': () => 2 * S.p[p].wards.some((w) => w !== null),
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
    'Keep Moving': () => 2 * fams(S, p).some((f) => f.moved === S.day),
    'I Had It First': () => 2 * (gr > rv.gr.length),
    'Everything Must Go': () => Math.min(6, Math.floor(gr / 2)),
    'Heavy Eyelids': () => Math.min(3, fams(S, 1 - p).filter((f) => !f.up).length),
    'Runs in the Family': () => (most > 2 ? 4 : most > 1 ? 2 : 0),
    'Plan B': () => 5 * (setWards(S, p).length > 0),
    'Make Me': () => 2 * (theirs.length > mine.length),
    'The Last Word': () => 3 * (me.hand.length === (cl.casting ? 0 : 1)),
    'And Another Thing': () => 2 * (mine.length > 0 && mine.every(generic)),
    'We All Think So': () => Math.min(4, generics(mine)),
    'Neighbourhood Watch': () => Math.min(4, generics(arena(S, p))),
    'Chaperone': () => Math.min(3, mine.length),
    'Shake Well': () => (theirLast ? Math.min(4, C[theirLast.name].power) : 0),
    'Swear Jar': () => Math.min(4, S.day - me.wset[h]),
    'Wet Paint': () => 3 * (cl.flips > 0),
    'Backdraft': () => 2 * (cl.atk.length > 1),
    'Closet Avalanche': () => Math.min(4, Math.floor(gr / 2)),
    'Caller ID': () => Math.min(3, kinds(arena(S, p))),
  }[name];
  return c.power + (x ? Number(x()) : 0) + (c.t === 'hex' ? cl.next[p] : c.t === 'ward' ? 3 * fams(S, p).filter((f) => f.n === 'The Doorman').length : 0);
}

// ---------- the game
export class Game {
  // o = { seed, first, players: [{ name, hero, haunts, deck, secret }, ...] }. deck and secret are null for a player whose cards are hidden here.
  constructor(o) {
    const S = this.S = { name: [], owner: [], pub: [], f: [], p: [], track: 0, day: 1, first: o.first, who: o.first, part: 'wake', sins: {}, clash: null, result: null, win: null, how: '', log: [], n: 0, tally: [0, 1].map(() => ({ atk: 0, won: 0, open: 0, left: 0 })) };      // tally: attacks made and won, attacks not blocked by somebody who could, familiars gone for want of a favour
    this.rng = o.players.map((q) => (q.secret ? stream(q.secret + '|' + o.seed) : null));
    this.history = []; this.shown = {}; this.actor = null;
    const table = this.table = stream('table|' + o.seed);
    o.players.forEach((q, p) => {
      const haunts = shuffle((q.haunts || q.deck.haunts).slice().sort(), table).slice(0, 3);
      const me = { name: q.name, hero: q.hero, hu: false, deck: [], hand: [], gr: [], disc: [], prize: [], circ: [], fdeck: [], haunts, wards: [null, null, null], wset: [0, 0, 0], wseen: [false, false, false], pips: 0, rit: RITUALS, stop: 0, lost: false };
      S.p.push(me);
      const known = q.deck ? q.deck.familiars.slice().sort() : Array(12).fill(null);
      me.fdeck = known.map((n) => this.mint(p, n));
      me.deck = this.mix(p, q.deck ? q.deck.spells : Array(40).fill(null));
      me.prize = me.deck.splice(0, PRIZES);
      if (q.start && q.deck) this.easyStart(me);
    });
    for (const s in MOTIVES) S.sins[s] = { up: true, pips: 0 };
    this.run = this.main();
    this.d = this.run.next().value || null;
  }
  // A newcomer's first game against the computer: if there's no useful rune in the first six cards, trade one of them for a rune from further down.
  easyStart(me) {
    const S = this.S, top = me.deck.slice(0, 6), n = {}; for (const i of me.fdeck) { const c = C[S.name[i]]; if (c.cost <= 4) n[c.kind] = (n[c.kind] || 0) + 1; }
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
    const S = this.S, p = f.own, r = 1 - p, n = f.n, cl = S.clash, calm = (l) => l.filter((x) => !cl || (!cl.atk.includes(x.id) && !cl.def.includes(x.id)));
    if (n === 'Fireflies') this.pip(p, n);
    if (n === 'The Landlord') yield* this.loosen(p, n);
    else if (n === 'Storage Unit') yield* this.fromGrudge(p, 2, n);
    else if (n === 'Wrong Number') yield* this.dig(p, 3, 1, n);
    else if (n === 'Junkyard Dog') yield* this.askWard(p, n);
    else if (n === 'Counted Sheep' || C[n].kind === 'Devil') yield* this.restOne(p, arena(S, r), n);
    else if (C[n].kind === 'Golem') this.topBind(f);
    else if (C[n].kind === 'Shade') yield* this.rivalHome(p, n, 'Move a rival familiar out of the street to a hideout.', calm(arena(S, r)));
    else if (f.at !== 'a') { const [x] = yield* this.pickFam(p, [f], n, `Move ${n} into the street?`, { may: true }); if (x) yield* this.enter(x); }
  }
  // Only the owner's browser knows their top card, so if somebody else's move set this off, the owner's browser answers for it.
  *ready(p, why, text) { if (this.actor !== p) yield* this.pick(p, 'top', [0], why, text); }
  // Every favour (`bind` here) is a token. It comes from the pile unless a player spent one of theirs, and goes back to the pile when it comes off.
  topBind(f, n = 1) { for (let i = 0; i < n; i++) f.bind.push('pip'); this.say(f.own, `${f.n} got ${n === 1 ? 'a favour' : n + ' favours'}.`); }
  unbind(f) { f.bind.pop(); this.say(f.own, `${f.n} lost a favour.`); }
  toHaunt(f, i) {
    const S = this.S; f.at = i;
    if (S.clash) for (const k of ['atk', 'def']) S.clash[k] = S.clash[k].filter((x) => x !== f.id);
    this.say(f.own, `${f.n} moved to ${S.p[f.own].haunts[i]}.`);
  }
  // Every way into the street comes through here. `join` puts it into the clash as well.
  *enter(f, join) { f.at = 'a'; if (join) this.S.clash[this.S.clash.by === f.own ? 'atk' : 'def'].push(f.id); this.say(f.own, `${f.n} ${join ? 'joined the clash' : 'moved into the street'}.`); yield* this.entered(f); }
  *entered(f) {
    f.moved = this.S.day;
    if (f.n === 'Homing Pigeon') { this.draw(f.own); this.say(f.own, 'Homing Pigeon: {P} drew a card.'); }
    if (f.charmName === 'Carpool') { const [x] = yield* this.pickFam(f.own, fams(this.S, f.own).filter((x) => x.at !== 'a'), 'Carpool', `Bring somebody in with ${f.n}?`, { may: true }); if (x) yield* this.enter(x); }
    for (const x of fams(this.S, f.own)) if (x.n === 'Tailgater' && x !== f && x.at !== 'a') { const [y] = yield* this.pickFam(f.own, [x], x.n, `Follow ${f.n} into the street?`, { may: true }); if (y) yield* this.enter(y); }
  }
  *join(p, list, why) { const [f] = yield* this.pickFam(p, list.filter((f) => f.at !== 'a' && f.up), why, 'Who joins the clash?'); if (f) yield* this.enter(f, true); }
  *bring(p, why, { n = 1, not = null, up = false, may = true, text = 'Who moves into the street?' } = {}) {
    const v = yield* this.pickFam(p, fams(this.S, p).filter((f) => f.at !== 'a' && f !== not), why, text, { min: 1, max: n, may });
    for (const f of v) { if (f.at !== 'a') yield* this.enter(f); if (up) { f.up = true; this.say(p, `${f.n} stood up.`); } }
  }
  // Back to the familiar deck, whatever it's wearing or holding.
  *leave(f) {
    const S = this.S, p = f.own; S.f = S.f.filter((x) => x !== f); S.p[p].fdeck.push(f.id);
    if (S.clash) for (const k of ['atk', 'def']) S.clash[k] = S.clash[k].filter((x) => x !== f.id);
    if (f.charm !== null) {
      const o = S.owner[f.charm], q = S.p[o];
      if (f.charmName === 'Wool Scarf') { q.hand.push(f.charm); this.say(o, '{P} took {their} Wool Scarf back.'); } else q.disc.push(f.charm);
      if (f.charmName === 'Price on Your Head') { this.draw(o, 2); this.say(o, 'Price on Your Head: {P} drew 2 cards.'); }
    }
    if (f.n === 'Mailbox') this.pip(p, f.n);
    if (f.n === 'Last Witness') { const [x] = yield* this.pickFam(p, fams(S, p), f.n, 'Who gets 2 favours?'); if (x) this.topBind(x, 2); }
  }
  stand(f) { if (!f.up) { f.up = true; this.say(f.own, `${f.n} stood up.`); } }
  pip(p, why) { this.S.p[p].pips++; this.say(p, `${why}: {P} took a favour.`); }
  setWard(p, id, i) { const q = this.S.p[p]; q.wards[i] = this.take(q.hand, id); q.wset[i] = this.S.day; q.wseen[i] = false; this.say(p, `{P} set a ward on ${q.haunts[i]}.`); }
  pay(p, ids, pip, from, to) { const q = this.S.p[p]; q.pips -= pip; for (const id of ids) { this.take(q[from], id); this.show(id); q[to].push(id); } }

  // ---------- asking for choices
  // Asks `who` to choose from `from`. Skipped when there's nothing to choose. `may` means they can say no.
  *pick(who, type, from, why, text, { min = 1, max = 1, may = false, loose = null } = {}) {
    if (!from.length) return [];
    max = Math.min(max, from.length); min = may ? 0 : Math.min(min, max);
    const a = yield { k: 'pick', who, type, from, why, text, min, max, may, check: (a) => {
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
  *spoil(p, why) {                    // discard a rival's ward without looking first
    const S = this.S, r = S.p[1 - p], [i] = yield* this.pick(p, 'theirhaunt', setWards(S, 1 - p), why, 'Discard which of their wards?'); if (i === undefined) return;
    yield* this.ready(1 - p, why, 'Your rival discards one of your wards.'); const id = r.wards[i]; r.wards[i] = null; this.show(id); r.disc.push(id); this.say(p, `{P} discarded a ward. It was ${S.name[id]}.`);
  }
  *sniff(p, why) {                    // look at a rival's ward and leave it where it is
    const S = this.S, r = S.p[1 - p], l = setWards(S, 1 - p), [i] = l.length > 1 ? yield* this.pick(p, 'theirhaunt', l, why, 'Look at which of their wards?') : l; if (i === undefined) return;
    yield* this.ready(1 - p, why, 'Your rival looks at one of your wards. It stays where it is.'); const id = r.wards[i]; this.show(id); r.wseen[i] = true; this.say(p, `${why}: {P} looked at the ward on ${r.haunts[i]}. It’s ${S.name[id]}.`);
    yield* this.pick(p, 'look', [id], why, `This is the ward on ${r.haunts[i]}. It stays there.`, { min: 0, max: 0 });
  }
  *find(p, why, t, text, quiet) {     // search the deck, show what you found (unless it's quiet), shuffle
    const S = this.S, q = S.p[p], ok = (id) => S.name[id] === null || C[S.name[id]].t === t;
    const [id] = yield* this.pick(p, 'deck', q.deck.slice(), why, text, { may: true, loose: ok }); let n = null;
    if (id !== undefined) { this.take(q.deck, id); n = quiet ? S.name[id] : this.show(id); }
    q.deck = this.mix(p, q.deck.map((i) => S.name[i])); return id === undefined ? null : { id, n };
  }
  *deckToGrudge(p, n, why) { const q = this.S.p[p], got = []; if (q.deck.length) yield* this.ready(p, why, 'The top of your deck goes into your reserve.'); for (; n > 0 && q.deck.length; n--) { const id = q.deck.shift(); this.show(id); q.gr.push(id); got.push(id); } if (got.length) this.say(p, `${why}: {P} put ${got.map((i) => this.S.name[i]).join(' and ')} into {their} reserve.`); return got; }
  *discToGrudge(p, n, why) { const q = this.S.p[p], v = n >= q.disc.length ? q.disc.slice() : yield* this.pick(p, 'discard', q.disc.slice(), why, `Put ${n} cards from your discard pile into your reserve.`, { min: n, max: n }); for (const id of v) q.gr.push(this.take(q.disc, id)); if (v.length) this.say(p, `${why}: {P} put ${v.length === 1 ? 'a card' : v.length + ' cards'} back into {their} reserve.`); }
  *bindFrom(p, f, n, why, may) { const q = this.S.p[p], v = !may && n >= q.gr.length ? q.gr.slice() : yield* this.pick(p, 'grudge', q.gr.slice(), why, `Put ${may ? 'up to ' : ''}${n} cards from your reserve on the bottom of your deck. Each one puts a favour on ${f.n}.`, { min: n, max: n, may }); for (const id of v) q.deck.push(this.take(q.gr, id)); if (v.length) this.topBind(f, v.length); }
  *pickFam(who, list, why, text, o) { const v = yield* this.pick(who, 'fam', list.map((f) => f.id), why, text, o); return v.map((id) => fam(this.S, id)); }
  *sendHome(who, f, why, up) {
    if (who !== f.own && safe(f)) return false;
    const free = freeHaunts(this.S, f.own); if (!free.length) return false;
    const [i] = free.length > 1 ? yield* this.pick(who, f.own === who ? 'myhaunt' : 'theirhaunt', free, why, `Which hideout does ${f.n} go to?`) : free;
    this.toHaunt(f, i); if (up) f.up = true; return true;
  }
  *rivalHome(p, why, text, list = arena(this.S, 1 - p)) {
    if (!freeHaunts(this.S, 1 - p).length) return;
    const [f] = yield* this.pickFam(p, list.filter((f) => !safe(f)), why, text);
    if (f) yield* this.sendHome(p, f, why);
  }
  // Setting a ward from a hidden hand always asks, so the question itself gives nothing away.
  *askWard(p, why) {
    const S = this.S, q = S.p[p], spots = wardSpots(S, p); if (!spots.length || !q.hand.length) return;
    const isWard = (id) => S.name[id] === null || C[S.name[id]].t === 'ward';
    const from = q.hand.slice();
    const [id] = yield* this.pick(p, 'ward', from, why, 'Set a ward from your hand.', { may: true, loose: isWard }); if (id === undefined) return;
    const [i] = spots.length > 1 ? yield* this.pick(p, 'myhaunt', spots, why, 'Which hideout holds it?') : spots;
    this.setWard(p, id, i);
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
  *loosen(p, why) { const [f] = yield* this.pickFam(p, fams(this.S, 1 - p).filter((f) => f.bind.length), why, 'Remove a favour from a rival familiar.'); if (f) this.unbind(f); }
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
      for (const s in S.sins) S.sins[s].up = true;
      for (const f of S.f) { if (!f.stun) f.up = true; f.stun = false; }
      for (const p of order) { const q = S.p[p]; q.rit = RITUALS; q.stop = 0; q.lost = false; q.hu = false; q.circ.forEach((c) => { c.up = true; }); this.draw(p, Math.max(0, HAND - q.hand.length)); }
      for (const p of order) { const l = [0, 1, 2].map((i) => atHaunt(S, p, i)); for (let i = 0; i < 3; i++) if (l[i] && pays(S.p[p].haunts[i], l[i])) yield* this.haunt(p, S.p[p].haunts[i], l[i]); }
      for (const p of order) { for (const f of fams(S, p)) if (S.f.includes(f)) yield* this.dusk(p, f, f.n); yield* this.heroDusk(p); }
      S.part = 'feud';
      for (let t = 0; t < RITUALS * 2; t++) { S.who = (S.first + t) % 2; yield* this.ritual(S.who); if (S.win !== null) return; }
      yield* this.toll(order); S.first = 1 - S.first;
    }
  }
  *dusk(p, f, n) {
    const S = this.S, r = 1 - p;
    if (n === 'Vending Machine') { this.draw(p); this.say(p, 'Vending Machine: {P} drew a card.'); }
    else if (n === 'The Previous Owner') yield* this.fromGrudge(p, 1, n);
    else if (n === 'The Line Cook') yield* this.focusOne(p, fams(S, p).filter((x) => x !== f), n);
    else if (n === 'Fumes') yield* this.unfocusOne(p, fams(S, r), n);
    else if (n === 'Toll Booth') yield* this.eatGrudge(p, 2, n);
    else if (n === 'Escalator') yield* this.bring(p, n, { not: f });
    else if (n === 'Junk Drawer') yield* this.deckToGrudge(p, 1, n);
    else if (n === 'Music Box') yield* this.restOne(p, arena(S, r).filter((x) => base(x) <= 5), n);
    else if (n === 'Billboard') yield* this.wardBack(p, n);
  }
  *heroDusk(p) {
    const h = this.S.p[p].hero;
    if (h === 'Marlo') yield* this.bring(p, h);
    else if (h === 'Stencil' && this.S.p[p].wards.every((w) => w === null)) yield* this.askWard(p, h);
  }
  *wardBack(p, why) { const q = this.S.p[p], [id] = yield* this.pick(p, 'discard', q.disc.filter((i) => card(this.S, i).t === 'ward'), why, 'Take a ward from your discard pile.'); if (id !== undefined) { q.hand.push(this.take(q.disc, id)); this.say(p, `${why}: {P} took ${this.S.name[id]} back.`); } }
  *resetWard(p, why, may, text) {      // set one straight from the discard pile, so everybody knows what it is
    const S = this.S, q = S.p[p], spots = wardSpots(S, p); if (!spots.length) return false;
    const [id] = yield* this.pick(p, 'discard', q.disc.filter((i) => card(S, i).t === 'ward'), why, text, { may }); if (id === undefined) return false;
    const [i] = spots.length > 1 ? yield* this.pick(p, 'myhaunt', spots, why, 'Which hideout holds it?') : spots;
    q.wards[i] = this.take(q.disc, id); q.wset[i] = S.day; q.wseen[i] = true; this.say(p, `{P} set ${S.name[id]} again, on ${q.haunts[i]}.`); return true;
  }
  *haunt(p, n, f) {
    const S = this.S, q = S.p[p], r = 1 - p;
    if (n === 'The Ringing Payphone') { this.draw(p); this.say(p, 'The Ringing Payphone: {P} drew a card.'); }
    else if (n === 'The Laundromat') yield* this.fromGrudge(p, 1, n);
    else if (n === 'The Burn Barrel') { this.say(p, 'The Burn Barrel is lit.'); yield* this.focus(f); }
    else if (n === 'The Last Bus Stop') { q.stop = 1; this.say(p, 'The Last Bus Stop: {P’s} next familiar costs 1 less.'); }
    else if (n === 'The Pet Cemetery') yield* this.eatGrudge(p, 2, n);
    else if (n === 'The All-Night Diner') this.pip(p, n);
    else if (n === 'The Rooftop' && f.at !== 'a') { const [x] = yield* this.pickFam(p, [f], n, `Move ${f.n} into the street?`, { may: true }); if (x) yield* this.enter(x); }
    else if (n === 'The Lost and Found') yield* this.discToGrudge(p, 2, n);
    else if (n === 'The Drained Pool') yield* this.unfocusOne(p, fams(this.S, 1 - p), n);
    else if (n === 'The Tattoo Parlour') this.topBind(f);
    else if (n === 'The Condemned Fire Hall') { for (const x of fams(S, p)) yield* this.focus(x); }
    else if (n === 'The Wedding Chapel') this.topBind(f, 2);
    else if (n === 'The Back of the Pharmacy') { this.draw(p); this.say(p, `${n}: {P} drew a card.`); yield* this.unfocusOne(p, fams(S, r), n); }
    else if (n === 'The Blood Clinic') yield* this.loosen(p, n);
    else if (n === 'The Bus Depot') { yield* this.bring(p, n, { n: 3, text: 'Who gets a ride into the street? Then you draw a card.' }); this.draw(p); this.say(p, `${n}: {P} drew a card.`); }
    else if (n === 'The Sixth Floor') yield* this.deckToGrudge(p, 3, n);
    else if (n === 'The Mattress Shop') yield* this.restOne(p, arena(S, r), n);
    else if (n === 'The Records Basement' || n === 'The Community Centre') { const k = n === 'The Records Basement' ? Math.min(2, kinds(fams(S, p))) : generics(fams(S, p)) > 2 ? 2 : 1; this.draw(p, k); this.say(p, `${n}: {P} drew ${k === 1 ? 'a card' : k + ' cards'}.`); }
    else if (n === 'The Sign Shop') { if (!(yield* this.resetWard(p, n, true, 'Set a ward from your discard pile, or skip this to set one from your hand.'))) yield* this.askWard(p, n); }
  }
  *toll(order) {
    const S = this.S; S.part = 'toll';
    for (const s in S.sins) if (S.sins[s].up) S.sins[s].pips++;
    for (const p of order) for (const f of fams(S, p)) {
      if (f.n === 'Tapeworm') yield* this.loosen(p, f.n);
      if (f.n === 'Piggy Bank') this.pip(p, f.n);
      if (f.charmName === 'Side Effects' && f.bind.length) this.unbind(f);
    }
    // Everybody loses a binding at the same moment. Then whoever had none goes, one at a time.
    const out = S.f.filter((f) => !f.bind.length || f.charmName === 'Lit Fuse'), gone = out.map((f) => f.n); for (const f of out) if (!f.bind.length) S.tally[f.own].left++;
    for (const f of S.f) if (!out.includes(f)) f.bind.pop();
    const last = out.filter((f) => f.n === 'Last Witness'); for (const f of [...out.filter((f) => !last.includes(f)), ...last]) yield* this.leave(f);
    this.say(null, gone.length ? `The round ended. No favours left, so ${gone.length > 1 ? 'these' : 'this one'} left: ${gone.join(', ')}.` : 'The round ended. Everybody stayed.');
  }

  // ---------- rituals
  checkPay(p, a, need, list, not) {
    const q = this.S.p[p];
    if (!Array.isArray(a.pay) || !uniq(a.pay) || a.pip) return 'You can’t pay with that.';
    if (!a.pay.every((id) => q[list].includes(id) && id !== not)) return 'You can’t pay with that.';
    return a.pay.length === need ? null : `That costs ${need}.`;
  }
  checkRitual(p, a) {
    const S = this.S, q = S.p[p], inHand = (t) => q.hand.includes(a.c) && card(S, a.c)?.t === t;
    if (a.do === 'draw') return null;
    if (a.do === 'chalk') return inHand('rune') ? null : 'That isn’t a rune in your hand.';
    if (a.do === 'ward') return !q.hand.includes(a.c) || (S.name[a.c] !== null && card(S, a.c).t !== 'ward') ? 'That isn’t a ward in your hand.' : wardSpots(S, p).includes(a.at) ? null : 'That hideout already holds a ward.';
    if (a.do === 'send') return Array.isArray(a.f) && a.f.length && uniq(a.f) && a.f.every((id) => { const f = fam(S, id); return f && f.own === p && f.at !== 'a'; }) ? null : 'Pick familiars at your hideouts.';
    if (a.do === 'brood') return !q.gr.includes(a.take) ? 'Pick a card from your reserve.' : q.gr.length === 1 ? (a.bury === null ? null : 'There’s nothing left to put back.') : a.bury !== a.take && q.gr.includes(a.bury) ? null : 'Pick a different card to put back.';
    if (a.do === 'charm') {
      if (!inHand('charm')) return 'That isn’t a charm in your hand.';
      const f = fam(S, a.f); if (!f || f.charm !== null) return 'Pick a familiar without a charm.';
      if ((f.own === p) === forRival(S.name[a.c])) return forRival(S.name[a.c]) ? 'That one goes on a rival familiar.' : 'Pick one of your own familiars.';
      return this.checkPay(p, a, cost(S, p, S.name[a.c]), 'hand', a.c);
    }
    if (a.do === 'use') {
      const c = q.circ[a.i]; if (!c || !c.up) return 'That rune’s been used this round.';
      if (!q.fdeck.includes(a.f)) return 'That familiar isn’t in your deck.';
      const f = card(S, a.f); if (!f || f.t !== 'familiar' || f.kind !== c.k) return `That rune summons a ${c.k}.`;
      if (a.at !== 'a' && !freeHaunts(S, p).includes(a.at)) return 'It needs an empty hideout, or the street.';
      const bad = this.checkPay(p, a, cost(S, p, S.name[a.f]), 'hand'); if (bad) return bad;
      if (!Array.isArray(a.bind) || !uniq([...a.bind, ...a.pay]) || !a.bind.every((id) => q.hand.includes(id)) || !isInt(a.bpip) || a.bpip > q.pips) return 'You can’t use that for a favour.';
      return null;
    }
    if (a.do === 'clash') {
      if (!Object.hasOwn(S.sins, a.sin) || !S.sins[a.sin].up) return 'Pick a motive that’s face up.';
      return Array.isArray(a.f) && a.f.length && uniq(a.f) && a.f.every((id) => { const f = fam(S, id); return f && f.own === p && f.at === 'a' && f.up; }) ? null : 'Pick standing familiars in the street.';
    }
    return 'That isn’t something you can do.';
  }
  *ritual(p) {
    const S = this.S, q = S.p[p];
    const a = yield { k: 'ritual', who: p, check: (a) => this.checkRitual(p, a) };
    q.rit--; S.result = null;
    if (a.do === 'draw') { this.draw(p); this.say(p, '{P} drew a card.'); }
    else if (a.do === 'chalk') {
      const n = this.show(a.c); this.take(q.hand, a.c); q.circ.push({ id: a.c, k: C[n].kind, up: true });
      this.say(p, `{P} played a ${n}.${circles(S, p, C[n].kind) === 2 ? ` That’s two, so {their} ${C[n].kind}s arrive boosted.` : ''}`);
    } else if (a.do === 'ward') this.setWard(p, a.c, a.at);
    else if (a.do === 'send') { const l = a.f.map((id) => fam(S, id)); l.forEach((f) => { f.at = 'a'; }); this.say(p, `{P} sent ${l.map((f) => f.n).join(' and ')} into the street.`); for (const f of l) yield* this.entered(f); }
    else if (a.do === 'brood') {
      q.hand.push(this.take(q.gr, a.take)); if (a.bury !== null) q.deck.push(this.take(q.gr, a.bury));
      this.say(p, `{P} took ${S.name[a.take]} back.`);
    } else if (a.do === 'charm') {
      const f = fam(S, a.f), n = this.show(a.c); this.take(q.hand, a.c); this.pay(p, a.pay, a.pip, 'hand', 'gr');
      // the charm belongs to whoever played it, but leaves with the familiar
      f.charm = a.c; f.charmName = n; this.say(p, `{P} put the ${n} on ${f.n}.`);
      if (n === 'Promise Ring' || n === 'Packed Lunch') this.topBind(f);
      if (n === 'Packed Lunch' && generic(f)) this.topBind(f);
      if (n === 'Strong Coffee' || n === 'Energy Drink') this.stand(f);
      if (n === 'Matchbook' || (n === 'Employee of the Month' && !fams(S, p).some((x) => x !== f && sameKind(x, f)))) yield* this.focus(f);
      if (n === 'Snake Oil') this.draw(p);
      if (n === 'Tote Bag') yield* this.bindFrom(p, f, 2, n);
      if (n === 'Weighted Blanket') f.stun = true;
      if (n === 'Tool Belt') yield* this.askWard(p, n);
      if ((n === 'Short Leash' || n === 'Energy Drink') && f.at !== 'a') { const [y] = yield* this.pickFam(p, [f], n, `Move ${f.n} into the street?`, { may: true }); if (y) yield* this.enter(y); }
    } else if (a.do === 'use') yield* this.summon(p, a);
    else yield* this.clash(p, a);
  }
  *summon(p, a) {
    const S = this.S, q = S.p[p], cir = q.circ[a.i], n = this.show(a.f), r = 1 - p;
    cir.up = false; this.pay(p, a.pay, a.pip, 'hand', 'gr'); q.stop = 0; q.pips -= a.bpip;
    this.pay(p, a.bind, 0, 'hand', 'gr');
    this.take(q.fdeck, a.f);
    const f = { id: a.f, own: p, n, at: a.at, up: true, tok: 0, bind: Array(a.bind.length + a.bpip).fill('pip'), charm: null, charmName: null };
    S.f.push(f); this.say(p, `{P} summoned ${n}${a.at === 'a' ? ' into the street' : ''}${f.bind.length ? ` with ${f.bind.length === 1 ? 'a favour' : f.bind.length + ' favours'}` : ''}.`);
    const mine = () => fams(S, p).filter((x) => x !== f);
    const pair = circles(S, p, cir.k) > 1; if (pair) { f.tok = 1; this.say(p, `${n} arrived boosted.`); }      // two of its circles out
    if (a.at === 'a') yield* this.entered(f);
    if (f.bind.length && this.once(p, 'Vesper')) { this.draw(p); this.say(p, 'Vesper: {P} drew a card.'); }
    if (generic(f) && this.once(p, 'Gil')) { this.S.p[p].pips += 2; this.say(p, 'Gil: {P} took 2 favours.'); }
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
      case 'The Dog Walker': { const [x] = yield* this.pickFam(p, mine().filter((x) => x.at !== 'a'), n, 'Pick a familiar to drive into the street.'); if (x) yield* this.enter(x); break; }
      case 'Undertow': yield* this.rivalHome(p, n, 'Move a rival familiar out of the street to a hideout.'); break;
      case 'Tow Truck': { const [x] = yield* this.pickFam(p, fams(S, r).filter((x) => x.at !== 'a' && !safe(x)), n, 'Drag a rival familiar from its hideout into the street.'); if (x) { x.at = 'a'; x.up = false; this.say(p, `Tow Truck dragged ${x.n} into the street, resting.`); yield* this.entered(x); } break; }
      case 'Storage Unit': yield* this.fromGrudge(p, 2, n); break;
      case 'Snooze Button': yield* this.restOne(p, arena(S, r).filter((x) => base(x) <= 3), n); break;
      case 'Counted Sheep': yield* this.restOne(p, arena(S, r), n); break;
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
      case 'Getaway Car': { const [x] = yield* this.pickFam(p, [f], n, 'Move the Getaway Car into the street?', { may: true }); if (x) { yield* this.enter(x); yield* this.bring(p, n, { text: 'Who rides along?' }); } break; }
      case 'The Matchmaker': for (const x of mine()) this.topBind(x); break;
      case 'The Bartender': yield* this.unfocusOne(p, fams(S, r), n, 2); break;
      case 'House Guest': yield* this.lose(r, n); break;
      case 'The Dentist': for (const x of fams(S, r)) if (x.bind.length) this.unbind(x); break;
      case 'The Bus Driver': yield* this.bring(p, n, { n: 3, not: f, text: 'Who gets a ride into the street?' }); break;
      case 'Magpie': yield* this.deckToGrudge(p, 2, n); break;
      case 'The Auctioneer': yield* this.bindFrom(p, f, 2, n, true); break;
      case 'White Noise Machine': { const [x] = yield* this.pickFam(p, fams(S, r), n, 'Who stays resting next round?'); if (x) { x.stun = true; this.say(p, `${x.n} won’t stand up in the next start phase.`); } break; }
      case 'Night Nurse': { const [x] = yield* this.pickFam(p, mine().filter((x) => !x.up), n, 'Stand up one of your other familiars.'); if (x) this.stand(x); break; }
      case 'Imaginary Friend': { const [x] = yield* this.pickFam(p, mine(), n, 'Whose printed Power does it copy?'); if (x) { f.base = base(x); this.say(p, `Imaginary Friend copied ${x.n}. It’s ${f.base} Power now.`); } break; }
      case 'Phone Book': { const x = yield* this.find(p, n, 'hex', 'Find a hex in your deck and put it in your hand.'); if (x) { q.hand.push(x.id); this.say(p, `{P} found ${x.n}.`); } break; }
      case 'The City Clerk': { const l = () => arena(S, r).filter((x) => x.up && !safe(x)), k = yield* this.kind(p, n, 'Say a kind. All of theirs in the street get rested.', l()); if (k) for (const x of l().filter((x) => hasKind(x, k))) { x.up = false; this.say(p, `{P} rested ${x.n}.`); } break; }
      case 'The Locksmith': yield* this.spoil(p, n); break;
    }
    if (pair) yield* this.whenFocused(f);      // after When summoned, which is never the worse order
  }

  // ---------- a clash
  checkAct(p, a) {
    const S = this.S, q = S.p[p];
    if (a.do === 'pass') return null;
    if (a.do === 'hex' && S.clash.shut[p]) return 'You can’t cast any more hexes in this clash.';
    if (a.do === 'hex') return q.hand.includes(a.c) && card(S, a.c)?.t === 'hex' ? this.checkPay(p, a, cost(S, p, S.name[a.c]), 'gr') : 'That isn’t a hex in your hand.';
    if (a.do === 'ward') { if (S.clash.by === p) return 'Only the defender uses wards.'; const id = q.wards[a.h]; return id === null || id === undefined || card(S, id)?.t !== 'ward' ? 'There’s no ward there.' : this.checkPay(p, a, cost(S, p, S.name[id]), 'gr'); }
    return 'Cast a hex, use a ward or pass.';
  }
  *clash(p, a) {
    const S = this.S, r = 1 - p, sin = S.sins[a.sin]; sin.up = false;
    const cl = S.clash = { by: p, sin: a.sin, atk: a.f.slice(), def: [], cards: [[], []], stay: [], wash: [], turn: r, step: 'declare', passes: 0,
      hexes: [], next: [0, 0], tax: [0, 0], shut: [false, false], nul: [], plus: {}, flips: 0, cons: [], ends: [], dare: false, tie: false, casting: false };
    S.tally[p].atk++; this.say(p, `{P} attacked for ${a.sin} with ${a.f.map((id) => fam(S, id).n).join(' and ')}${sin.pips ? `, with ${sin.pips} favour${sin.pips > 1 ? 's' : ''} on it` : ''}.`);
    for (let i = 0; i < cl.atk.length; i++) yield* this.attacks(p, fam(S, cl.atk[i]));      // the list can grow
    const eager = fams(S, r).filter((f) => f.at !== 'a' && f.up && buttsIn(f));
    if (eager.length) { const v = yield* this.pickFam(r, eager, 'Guard', 'Move any of these into the street before you block.', { max: 3, may: true }); for (const f of v) if (f.at !== 'a') yield* this.enter(f); }
    cl.step = 'block';
    const can = arena(S, r).filter((f) => f.up || f.n === 'Night Owl').map((f) => f.id);
    if (can.length) {
      const b = yield { k: 'block', who: r, from: can, check: (b) => (Array.isArray(b.f) && uniq(b.f) && b.f.every((x) => can.includes(x)) ? null : 'Pick standing familiars in the street.') };
      cl.def = b.f.slice(); if (!cl.def.length) S.tally[r].open++;
    }
    this.say(r, cl.def.length ? `{P} blocked with ${cl.def.map((id) => fam(S, id).n).join(' and ')}.` : can.length ? '{P} didn’t block.' : '{P} had nobody to block with.');
    cl.step = 'act';
    while (cl.passes < 2) {
      const w = cl.turn, b = yield { k: 'act', who: w, check: (x) => this.checkAct(w, x) };
      if (b.do === 'pass') { cl.passes++; this.say(w, '{P} passed.'); } else { cl.passes = 0; yield* (b.do === 'hex' ? this.hex(w, b) : this.ward(w, b)); }
      cl.turn = 1 - w;
    }
    yield* this.finish(p, a.sin);
  }
  *attacks(p, f) {
    const S = this.S, r = 1 - p, cl = S.clash, n = f.n;
    if (n === 'Fire Inspector') yield* this.unfocusOne(p, arena(S, r), n);
    if (n === 'Monster Under the Bed') yield* this.restOne(p, arena(S, r), n);
    if (n === 'Slot Machine') { const [id] = yield* this.deckToGrudge(p, 1, n); if (id !== undefined && card(S, id).t === 'hex') { cl.plus[f.id] = 5; this.say(p, 'Slot Machine paid out: +5 Power.'); } }
    if (n === 'Moss’s Dog') yield* this.sniff(p, n);
    if (n === 'Toaster') yield* this.focus(f);
    if (n === 'Something Borrowed' && f.bind.length) { const [x] = yield* this.pickFam(p, [f], n, 'Remove a favour from it for 4 more Power?', { may: true }); if (x) { this.unbind(f); cl.plus[f.id] = 4; } }
    if (n === 'Guinea Pig') { this.draw(p); this.say(p, 'Guinea Pig: {P} drew a card.'); }
    if (n === 'Cold Spot') yield* this.loosen(p, n);
    if (n === 'The Bouncer') yield* this.rivalHome(p, n, 'Move a rival familiar out of the street to a hideout.');
    if (n === 'Pack Mule') yield* this.deckToGrudge(p, 2, n);
    if (n === 'The Babysitter') yield* this.restOne(p, arena(S, r).filter((x) => base(x) <= 3), n);
    if (n === 'Hitchhiker') yield* this.join(p, fams(S, p), n);
  }
  *hex(p, a) {
    const S = this.S, q = S.p[p], r = 1 - p, cl = S.clash, n = this.show(a.c), old = sideOf(S, p).concat(sideOf(S, r));
    this.take(q.hand, a.c); this.pay(p, a.pay, a.pip, 'gr', 'deck');
    cl.casting = true; const pow = spellPower(S, p, n), e = { name: n, n: pow, p }; cl.casting = false; cl.next[p] = 0; cl.tax[p] = 0;
    cl.cards[p].push(e); cl.hexes.push(e); this.say(p, `{P} cast ${n} for ${pow}.`);
    const more = (k) => { if (k) { e.n += k; this.say(p, `${n} added ${k} more.`); } };
    const mine = () => sideOf(S, p), theirs = () => sideOf(S, r);
    switch (n) {
      case 'Fan the Flames': yield* this.focusOne(p, mine(), n); break;
      case 'Promise Kept': yield* this.focusOne(p, mine().filter((f) => f.bind.length), n); break;
      case 'Ask Anybody': yield* this.focusOne(p, mine().filter(generic), n); break;
      case 'Same Time Tomorrow': { const [f] = yield* this.pickFam(p, mine().filter((f) => generic(f) && !cl.stay.includes(f.id)), n, 'Who stays standing?'); if (f) cl.stay.push(f.id); break; }
      case 'I Can Wait': yield* this.bindHand(p, fams(S, p).filter(generic), n); this.draw(p); break;
      case 'Cross My Heart': yield* this.bindGrudge(p, arena(S, p), n); break;
      case 'Fair Trade': { const [id] = yield* this.pick(p, 'hand', q.hand.slice(), n, 'Put a card from your hand into your reserve. Then you draw 2.'); if (id !== undefined) { this.take(q.hand, id); this.show(id); q.gr.push(id); } this.draw(p, 2); break; }
      case 'Water It Down': yield* this.unfocusOne(p, theirs(), n); break;
      case 'Bleed Dry': yield* this.eatGrudge(p, 2, n); break;
      case 'Bitten Through': yield* this.loosen(p, n); this.draw(p); break;
      case 'I’ll Take That': { const [f] = yield* this.pickFam(p, theirs().filter((f) => f.tok === 1 && !safe(f)), n, 'Take the boost off which rival familiar?'); if (f) { this.unfocus(f); yield* this.focusOne(p, mine(), n); } break; }
      case 'Reel It In': yield* this.join(p, fams(S, p), n); break;
      case 'Snap Back': { const [f] = yield* this.pickFam(p, mine(), n, 'Who leaves when this clash ends?'); if (f) cl.wash.push(f.id); break; }
      case 'Lead into Gold': { const [f] = yield* this.pickFam(p, old.filter((f) => f.tok && (f.own === p || f.tok < 0 || !safe(f))), n, 'Whose token are you using?'); if (f && f.tok > 0) this.unfocus(f, -1, p); else if (f) { f.tok = 0; yield* this.focus(f); } break; }
      case 'I Kept the Receipt': yield* this.fromGrudge(p, 1, n); break;
      case 'Go to Bed': yield* this.restOne(p, arena(S, r).filter((f) => !cl.atk.includes(f.id) && !cl.def.includes(f.id)), n); break;
      case 'Five More Minutes': { const [f] = yield* this.pickFam(p, mine(), n, 'Who stays standing?'); if (f) cl.stay.push(f.id); break; }
      case 'Tip of My Tongue': yield* this.dig(p, 3, 1, n); break;
      case 'Second Coat': { const [id] = yield* this.pick(p, 'discard', q.disc.filter((i) => card(S, i).t === 'ward'), n, 'Take a ward from your discard pile.'); if (id !== undefined) q.hand.push(this.take(q.disc, id)); break; }
      case 'No Trespassing': yield* this.askWard(p, n); break;
      case 'Burned Bridges': for (const f of [...mine(), ...theirs()]) if (f.bind.length) this.unbind(f); break;
      case 'You and Me, Outside': {
        if (!mine().length || !theirs().length) break;
        const [x] = yield* this.pickFam(p, mine(), n, 'Pick yours for the fight.'), [y] = yield* this.pickFam(p, theirs(), n, `Who does ${x.n} face?`), pw = (f, s) => power(S, f, s, cl.by !== f.own).n;
        if (pw(x, mine()) > pw(y, theirs())) more(3); break;
      }
      case 'We Had a Deal': cl.tax[r]++; break;
      case 'Over My Dead Body': case 'Sleep on It': cl.cons.push({ p, n }); break;
      case 'Fire Drill': case 'Rude Awakening': cl.ends.push({ p, n }); break;
      case 'Acquired Taste': { const v = yield* this.pick(p, 'hand', q.hand.slice(), n, 'Put up to 3 cards from your hand into your reserve.', { max: 3, may: true }); for (const id of v) { this.take(q.hand, id); this.show(id); q.gr.push(id); } more(v.length); break; }
      case 'Trial and Error': { this.draw(p, 2); const [id] = yield* this.pick(p, 'hand', q.hand.slice(), n, 'Put a card from your hand on the bottom of your deck.'); if (id !== undefined) q.deck.push(this.take(q.hand, id)); break; }
      case 'Cry About It': yield* this.lose(r, n); break;
      case 'You Can Leave Now': { const [f] = yield* this.pickFam(p, theirs().filter((f) => !f.bind.length), n, 'Who leaves?'); if (f) { this.say(p, `{P} made ${f.n} leave.`); yield* this.leave(f); } break; }
      case 'Cut in Line': { const [f] = yield* this.pickFam(p, arena(S, p).filter((f) => f.up && !cl.atk.includes(f.id) && !cl.def.includes(f.id)), n, 'Who joins the clash?'); if (f) { cl[cl.by === p ? 'atk' : 'def'].push(f.id); this.say(p, `${f.n} joined the clash.`); } break; }
      case 'Take a Walk': yield* this.rivalHome(p, n, 'Who goes to a hideout?', theirs()); break;
      case 'Tag, You’re It': yield* this.focusOne(p, fams(S, p).filter((f) => f.moved === S.day), n); break;
      case 'Finders Keepers': this.pip(p, n); break;
      case 'It Might Be Useful': yield* this.discToGrudge(p, 3, n); break;
      case 'Everything Must Go': q.deck.push(...q.gr.splice(0)); break;
      case 'Shh': cl.shut[r] = true; this.say(r, '{P} can’t cast any more hexes in this clash.'); break;
      case 'It Was Just a Dream': { const x = cl.hexes.filter((x) => x.p === r).at(-1); if (x) { x.n = 0; this.say(p, `${x.name} doesn’t count any more.`); } break; }
      case 'I Know What You Did': more(Math.min(3, (yield* this.look(p, n, '', false)).length)); break;
      case 'Don’t Call Me That': { const l = () => theirs().filter((f) => f.tok > -1 && !safe(f)), k = yield* this.kind(p, n, 'Say a kind. All of theirs in the clash get weakened.', l()); if (k) for (const f of l().filter((f) => hasKind(f, k))) this.unfocus(f); break; }
      case 'I’d Know It Anywhere': { const x = yield* this.find(p, n, 'rune', 'Find a rune in your deck and put it in your hand.'); if (x) { q.hand.push(x.id); this.say(p, `{P} found a ${x.n}.`); } break; }
      case 'Plan B': { const [i] = yield* this.pick(p, 'myhaunt', setWards(S, p), n, 'Discard which of your wards?'); if (i !== undefined) { const id = q.wards[i]; q.wards[i] = null; this.show(id); q.disc.push(id); this.say(p, `{P} discarded {their} own ${S.name[id]}.`); } break; }
      case 'Peel It Off': yield* this.spoil(p, n); break;
      case 'Good as New': yield* this.resetWard(p, n, false, 'Set which ward from your discard pile?'); break;
      case 'Measure Twice': cl.next[p] = 3; break;
      case 'Back Me Up': yield* this.join(p, fams(S, p).filter((f) => f.bind.length), n); break;
      case 'Blood in the Water': if (theirs().some((f) => !f.bind.length)) yield* this.join(p, fams(S, p), n); break;
      case 'Speak of the Devil': yield* this.join(p, fams(S, p).filter((f) => mine().some((x) => sameKind(x, f))), n); break;
      case 'Whatever': this.draw(p); break;
      case 'Double Dare': cl.dare = true; break;
    }
    q.disc.push(a.c);
  }
  *ward(p, a) { this.pay(p, a.pay, a.pip, 'gr', 'deck'); yield* this.flip(p, a.h); }
  *flip(p, h) {
    const S = this.S, q = S.p[p], r = 1 - p, cl = S.clash, id = q.wards[h], n = this.show(id), foes = () => sideOf(S, r), pow = spellPower(S, p, n, 0, h), jar = S.day - q.wset[h];
    q.wards[h] = null; cl.flips++; cl.cards[p].push({ name: n, n: pow, p }); this.say(p, `{P} used a ward. It’s ${n}, for ${pow}.`);
    for (const f of fams(S, p)) if (f.n === 'The Old Caretaker') { this.draw(p); this.say(p, 'The Old Caretaker: {P} drew a card.'); } else if (f.n === 'Ghost Sign') yield* this.focus(f);
    switch (n) {
      case 'Do Not Drink': this.draw(p); break;
      case 'Bad Blood': for (const f of foes()) if (f.bind.length) this.unbind(f); break;
      case 'Clothesline': if (freeHaunts(S, r).length) { const [f] = yield* this.pickFam(p, foes().filter((f) => !safe(f)), n, 'Who falls through?'); if (f) yield* this.sendHome(p, f, n); } break;
      case 'Do Not Disturb': cl.stay.push(...cl.def); break;
      case 'Hot Doorknob': yield* this.unfocusOne(p, foes(), n); break;
      case 'Smoke Alarm': yield* this.focusOne(p, sideOf(S, p), n); break;
      case 'Spiked Punch': for (const f of foes()) if (!safe(f)) this.unfocus(f); break;
      case 'Flypaper': { const [f] = yield* this.pickFam(p, foes(), n, 'Who sticks to it?'); if (f) { f.stun = true; this.say(p, `${f.n} won’t stand up in the next start phase.`); } break; }
      case 'Final Notice': yield* this.eatGrudge(p, 3, n); break;
      case 'Revolving Door': case 'Who’s There?': yield* this.join(p, fams(S, p), n); break;
      case 'Yard Sale': yield* this.join(p, fams(S, p), n); yield* this.fromGrudge(p, 1, n); break;
      case 'Road Closed': cl.tie = true; break;
      case 'Swear Jar': if (jar) { q.pips += jar; this.say(p, `Swear Jar: {P} took ${jar} favour${jar > 1 ? 's' : ''}.`); } break;
      case 'Packing Peanuts': yield* this.fromGrudge(p, 2, n); break;
      case 'Lullaby': { const [f] = yield* this.pickFam(p, foes(), n, 'Who adds no Power?'); if (f) { cl.nul.push(f.id); this.say(p, `${f.n} adds no Power to this clash.`); } break; }
      case 'Bad Dream': yield* this.restOne(p, arena(S, r).filter((f) => !cl.atk.includes(f.id)), n); break;
      case 'Restraining Order': { const k = yield* this.kind(p, n, 'Say a kind. Attackers of that kind add no Power.', foes()); if (k) cl.nul.push(...foes().filter((f) => hasKind(f, k)).map((f) => f.id)); break; }
      case 'Doorbell Camera': yield* this.look(p, n, 'Discard a hex from their hand.', true); break;
      case 'Welcome Mat': cl.ends.push({ p, n }); break;
      case 'Tripwire': { const l = setWards(S, p), [i] = l.length > 1 ? yield* this.pick(p, 'myhaunt', l, n, 'Which other ward will you use too?') : l; if (i !== undefined) yield* this.flip(p, i); break; }
    }
    (n === 'Beware of Dog' ? q.hand : q.disc).push(id);
  }
  *bindGrudge(p, list, why) {
    const S = this.S, q = S.p[p]; if (!q.gr.length || !list.length) return;
    const [f] = list.length > 1 || why !== 'Jealousy' ? yield* this.pickFam(p, list, why, 'Who gets the favour?') : list;      // Jealousy has asked already
    const [id] = yield* this.pick(p, 'grudge', q.gr.slice(), why, `Which card goes under your deck to put a favour on ${f.n}?`);
    q.deck.push(this.take(q.gr, id)); this.say(p, `{P} put ${S.name[id]} under {their} deck.`); this.topBind(f);
  }
  *bindHand(p, list, why) {
    const S = this.S, q = S.p[p]; if (!q.hand.length || !list.length) return;
    const [f] = yield* this.pickFam(p, list, why, 'Who gets the favour?');
    const [id] = yield* this.pick(p, 'hand', q.hand.slice(), why, `Which card from your hand goes into your reserve to put a favour on ${f.n}?`);
    this.pay(p, [id], 0, 'hand', 'gr'); this.say(p, `{P} put ${S.name[id]} into {their} reserve.`); this.topBind(f);
  }
  *finish(p, sin) {
    const S = this.S, r = 1 - p, cl = S.clash, A = total(S, p), D = total(S, r), tie = cl.tie || A === D, won = !tie && A > D;
    const sides = [[p, sideOf(S, p)], [r, sideOf(S, r)]];
    for (const [w, s] of sides) {
      const lodger = s.some((f) => f.n === 'Sleepwalker');
      for (const f of s) if (!(cl.stay.includes(f.id) || (s.length > 1 && (company(f) || lodger)) || (w === r && f.charmName === 'Slippers'))) f.up = false;
    }
    const wash = cl.wash.slice(); S.clash = null;
    S.result = { by: p, sin, A, D, won, tie }; if (won) S.tally[p].won++;
    for (const c of cl.cons) if (!tie && (c.p === p) !== won) { if (c.n === 'Sleep on It') for (const f of sides[c.p === p ? 0 : 1][1]) f.up = true; else this.draw(c.p, 2); this.say(c.p, `${c.n}: ${c.n === 'Sleep on It' ? '{P’s} familiars are standing' : '{P} drew 2 cards'}.`); }
    this.say(p, tie ? `The ${sin} clash was a tie${A === D ? ` at ${A}` : ''}. Nobody loses, and ${sin} is back with a favour on it.` : won ? `{P} won the ${sin} clash, ${A} to ${D}.` : `{P} lost the ${sin} clash, ${A} to ${D}.`);
    if (tie) { S.sins[sin].up = true; S.sins[sin].pips++; }
    else {
      const l = won ? r : p, q = S.p[l];
      const w = 1 - l, got = S.sins[sin].pips; q.lost = true;
      for (let i = cl.dare ? 2 : 1; i > 0; i--) {
        if (!q.prize.length) { S.win = w; S.how = 'prize'; this.say(l, '{P} ran out of lives.'); return; }
        q.hand.push(q.prize.shift()); this.say(l, `{P} lost a life. ${q.prize.length ? `${q.prize.length} left` : 'That was the last one'}.`);
      }
      if (S.p[l].hero === 'Lull' && !S.p[l].hu) { const [x] = yield* this.pickFam(l, sides[l === p ? 0 : 1][1].filter((f) => !f.up && S.f.includes(f)), 'Lull', 'Stand up one of your familiars from that clash?', { may: true }); if (x) { S.p[l].hu = true; this.stand(x); } }
      if (got) { S.p[w].pips += got; S.sins[sin].pips = 0; this.say(w, `{P} took the ${got === 1 ? 'favour' : got + ' favours'} on ${sin}.`); }
      if (won) {
        S.track += p === 0 ? 1 : -1;
        if (Math.abs(S.track) >= TRACK) { S.win = p; S.how = 'track'; this.say(p, '{P} pushed the track all the way.'); return; }
        for (const f of sides[0][1]) if (f.n === 'The Graveyard Shift') this.stand(f);
        yield* this.reward(p, sin);
        for (const f of sides[0][1]) if (f.charmName === 'Lucky Penny') { this.draw(p); this.say(p, 'Lucky Penny: {P} drew a card.'); }
        else if (f.charmName === 'Baby Tooth') yield* this.loosen(p, f.charmName); else if (f.charmName === 'Fat Wallet') this.pip(p, f.charmName);
      }
      for (const f of sides[won ? 1 : 0][1]) if (f.charmName === 'Kick Me Sign') { const o = S.owner[f.charm]; this.draw(o); this.say(o, 'Kick Me Sign: {P} drew a card.'); }
    }
    // "when the clash ends" and "if your side wins", attacker first
    for (const [w, s] of sides) {
      const win = !tie && (w === p) === won;
      if (s.length > 1) for (const f of s) {
        const o = s.filter((x) => x !== f);
        if (f.n === 'Crossing Guard') yield* this.askWard(w, f.n);
        if (f.n === 'Bin Raccoon') yield* this.fromGrudge(w, 2, f.n);
        if (f.n === 'Corner Spider' && freeHaunts(S, w).length) { const [x] = yield* this.pickFam(w, o.filter((x) => x.at === 'a'), f.n, 'Move one of the others to a hideout?', { may: true }); if (x) yield* this.sendHome(w, x, f.n, true); }
        if (win && f.n === 'Quicksilver') { this.draw(w, 2); this.say(w, 'Quicksilver: {P} drew 2 cards.'); }
        if (win && f.n === 'Mosquito') { yield* this.loosen(w, f.n); yield* this.focus(f); }
        if (win && f.n === 'Short Fuse') yield* this.focusOne(w, o, f.n);
      }
      for (const f of s) if (wash.includes(f.id) && f.at === 'a') yield* this.sendHome(w, f, 'Snap Back', true);
      for (const f of s) if ((f.n === 'Shopping Cart' || f.charmName === 'Bus Pass') && f.at === 'a' && S.f.includes(f) && freeHaunts(S, w).length) { const [x] = yield* this.pickFam(w, [f], f.n === 'Shopping Cart' ? f.n : f.charmName, `Move ${f.n} to a hideout, standing up?`, { may: true }); if (x) yield* this.sendHome(w, x, x.n, true); }
      for (const e of cl.ends) if (e.p === w) yield* this.bring(w, e.n, e.n === 'Rude Awakening' ? { may: false, up: true, text: 'Who moves into the street and stands up?' } : { n: 3 });
    }
  }
  *reward(p, sin) {
    const S = this.S, r = 1 - p, why = sin;
    if (sin === 'Revenge') {
      const [f] = yield* this.pickFam(p, S.f.filter((f) => (f.own === p ? f.tok < 1 : f.tok > -1 && !safe(f))), why, 'Boost one of yours, or weaken a rival one.');
      if (f && f.own === p) yield* this.focus(f); else if (f) this.unfocus(f);
    } else if (sin === 'Love') { this.draw(p, 3); this.say(p, 'Love: {P} drew 3 cards.'); }
    else if (sin === 'Money') yield* this.fromGrudge(p, 4, why);
    else if (sin === 'Jealousy') {
      const q = S.p[p], [f] = yield* this.pickFam(p, S.f.filter((f) => (f.own === p ? q.gr.length : f.bind.length)), why, q.gr.length ? 'Put a favour on one of yours by putting a card from your reserve under your deck, or remove a favour from a rival one.' : 'Remove a favour from a rival familiar.');
      if (f && f.own === p) yield* this.bindGrudge(p, [f], why); else if (f) this.unbind(f);
    } else {
      const free = freeHaunts(S, r).length;      // Fear
      const [f] = yield* this.pickFam(p, S.f.filter((f) => (f.own === p ? f.at !== 'a' : f.at === 'a' && free && !safe(f))), why, 'Move one of yours into the street, or a rival one out of it.');
      if (f) { if (f.own === p) yield* this.enter(f); else yield* this.sendHome(p, f, why); }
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
