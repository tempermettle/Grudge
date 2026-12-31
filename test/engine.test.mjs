import test from 'node:test'; import assert from 'node:assert/strict';
import { Game, audit, deckProblems, cost, power, total, fam, kinds, forRival } from '../docs/engine.js';
import { CARDS, HEROES } from '../docs/cards.js'; import { starter, STARTERS, mixed } from '../docs/decks.js'; import { botMove } from '../docs/bot.js'; import { stream } from '../docs/rand.js';
const mk = (seed, d0, d1, hide) => ({ seed, first: 0, players: [d0, d1].map((deck, i) => ({ name: 'p' + i, hero: deck.hero, haunts: deck.haunts, deck: hide === i ? null : deck, secret: hide === i ? null : 'secret' + i })) });
const pub = (g) => { const S = g.S, z = (l) => l.map((i) => (S.pub[i] ? S.name[i] : i));   // what both players can see
  return JSON.stringify({ t: S.track, d: S.day, f: S.f, s: S.sins, c: S.clash, w: S.win, l: S.log, p: S.p.map((q) => ({ ...q, gr: z(q.gr), disc: z(q.disc), circ: q.circ })) }); };

test('starter decks follow the deck rules', () => { for (const d of STARTERS) assert.deepEqual(deckProblems(d.deck), [], d.name); assert.deepEqual(STARTERS.map((d) => d.deck.hero), HEROES); const r = stream('mix'); for (let i = 0; i < 300; i++) assert.deepEqual(deckProblems(mixed(r)), []); });

// Sometimes do something the bot never would: any card it can pay for, whether or not it helps.
function wander(g, rnd) {
  const S = g.S, d = g.d, p = d.who, q = S.p[p], any = (l) => l[Math.floor(rnd() * l.length)]; if (rnd() < 0.4) return null;
  if (d.k === 'act') {
    const o = [...q.hand.filter((i) => CARDS[S.name[i]].t === 'hex').map((c) => ({ do: 'hex', c, n: S.name[c] })), ...(S.clash.by === p ? [] : q.wards.flatMap((w, h) => (w === null ? [] : [{ do: 'ward', h, n: S.name[w] }])))].filter((a) => !(a.do === 'hex' && S.clash.shut[p]) && cost(S, p, a.n) <= q.gr.length);
    if (!o.length) return null; const { n, ...a } = any(o), k = cost(S, p, n), pip = Math.max(0, k - q.gr.length); return { ...a, pip, pay: q.gr.slice(0, k - pip) };
  }
  if (d.k === 'ritual') {
    const o = q.hand.filter((i) => CARDS[S.name[i]].t === 'charm'), c = any(o); if (c === undefined) return null; const n = S.name[c], k = cost(S, p, n), t = S.f.filter((f) => f.charm === null && (f.own !== p) === forRival(n)), pay = q.hand.filter((i) => i !== c).slice(0, k);
    return t.length && pay.length === k ? { do: 'charm', c, f: any(t).id, pip: 0, pay } : null;
  }
  return null;
}
test('bots play whole games; two browsers that each hide a hand stay in step; the finished game checks out', () => {
  const st = { days: 0, clash: 0, win: 0, first: 0, track: 0, seen: new Set(), used: new Set() }, N = Number(process.env.N || 60);
  for (let s = 0; s < N; s++) {
    const r = stream('t' + s), rnd = () => r(1e6) / 1e6;
    const [d0, d1] = s % 4 < 2 ? [STARTERS[r(10)].deck, STARTERS[r(10)].deck] : [mixed(r), mixed(r)];
    const full = mk('g' + s, d0, d1), g = [new Game(mk('g' + s, d0, d1, 1)), new Game(mk('g' + s, d0, d1, 0))];
    let n = 0, total0 = null;
    while (g[0].d) {
      const w = g[0].d.who, ans = s % 3 ? botMove(g[w], rnd) : wander(g[w], rnd) || botMove(g[w], rnd), x = g[w].submit(ans); assert.ok(!x.error, x.error + JSON.stringify(ans));
      const y = g[1 - w].submit(ans, x.reveal); assert.ok(!y.error, y.error); assert.equal(pub(g[0]), pub(g[1]));
      for (const id in x.reveal) st.seen.add(x.reveal[id]);
      for (const p of [0, 1]) { const S = g[p].S, q = S.p[p];   // no card is ever lost or copied
        const all = [...q.deck, ...q.hand, ...q.gr, ...q.disc, ...q.prize, ...q.circ.map((c) => c.id), ...q.wards.filter((w) => w !== null), ...S.f.filter((f) => f.own === p).flatMap((f) => f.bind.filter((b) => b !== 'pip')), ...S.f.map((f) => f.charm).filter((c) => c !== null && S.owner[c] === p)];
        assert.equal(new Set(all).size, all.length); assert.ok(all.length === 40 || (g[p].d?.k === 'pick' && S.clash && all.length === 39)); /* a hex mid-effect is in nobody's pile yet */ assert.equal(q.fdeck.length + S.f.filter((f) => f.own === p).length, 12);
        assert.ok(S.name.every((nm, i) => S.owner[i] === p || nm === null || S.pub[i]), 'knows a hidden rival card'); assert.ok(q.pips >= 0); }
      if (S_result(g[0]) && S_result(g[0]) !== total0) { total0 = S_result(g[0]); st.clash++; st.win += total0.won; }
      assert.ok(++n < 3000, 'game never ends');
    }
    for (const l of g[0].S.log) for (const m of [/cast (.+) for \d+\./, /flipped a ward\. It’s (.+), for/, /put the (.+) on /, /\{P\} summoned (.+)\./]) { const x = m.exec(l.t); if (x) st.used.add(x[1]); }
    for (const q of g[0].S.p) q.haunts.forEach((h) => st.used.add(h));
    st.days += g[0].S.day; st.first += g[0].S.win === 0; st.track += g[0].S.how === 'track';
    assert.equal(audit(full, g[0].history), null); assert.equal(audit(full, g[1].history), null);
  }
  console.log('days', st.days / N, 'clashes', st.clash / N, 'attackers win', st.win / st.clash, 'first wins', st.first / N, 'by track', st.track / N, 'cards never used', Object.keys(CARDS).filter((c) => !st.used.has(c) && CARDS[c].t !== 'rune'));
});
const S_result = (g) => g.S.result;

test('random legal-looking nonsense is refused and changes nothing', () => {
  const g = new Game(mk('x', STARTERS[0].deck, STARTERS[1].deck)), before = pub(g);
  for (const a of [null, 5, {}, { do: 'clash', f: [], sin: 'Revenge' }, { do: 'clash', f: [1], sin: 'constructor' }, { do: 'use', i: 0 }, { do: 'chalk', c: -1 }, { do: 'send', f: [99] }, { do: 'brood', take: 1, bury: 2 }, { v: [1] }]) assert.ok(g.submit(a).error);
  assert.equal(pub(g), before);
});

test('a lie about a card is caught', () => {
  const d = STARTERS.map((s) => s.deck), me = new Game(mk('q', d[0], d[1], 1)), them = new Game(mk('q', d[0], d[1], 0));
  const id = me.S.p[0].hand[0]; me.S.name[id] = 'Beast Rune';      // whatever it was, say it's a circle
  const x = me.submit({ do: 'chalk', c: id }); assert.ok(!x.error); assert.ok(!them.submit({ do: 'chalk', c: id }, x.reveal).error);
  const real = new Game(mk('q', d[0], d[1])); if (real.S.name[id] !== 'Beast Rune') assert.ok(audit(mk('q', d[0], d[1]), them.history, 0));
});

// ---------- set up a table by hand
const PALS = ['Furnace Hound', 'Dumpster', 'Load-Bearing Promise', 'The Notary', 'Pilot Light', 'Short Fuse', 'Minor Duke', 'Love Lock', 'Set in Stone', 'Moss’s Dog', 'The Arsonist', 'The Landlord'];
function table(d0 = { ...starter('Vesper'), familiars: PALS }, d1 = { ...starter('Sorrel'), familiars: PALS }) {
  const g = new Game(mk('hand', d0, d1)), S = g.S;
  const put = (p, n, at = 'a', o = {}) => { const id = g.mint(p, n); S.pub[id] = true; const f = { id, own: p, n, at, up: true, tok: 0, bind: [], charm: null, charmName: null, ...o }; S.f.push(f); return f; };
  const give = (p, n, z = 'hand') => { const id = g.mint(p, n); S.p[p][z].push(id); if (z === 'gr') S.pub[id] = true; return id; };
  const ward = (p, n, i) => { S.p[p].wards[i] = g.mint(p, n); };
  S.p.forEach((q) => { q.hand = []; });
  const go = (a) => { if (a.pip) { const q = S.p[g.d.who], hand = ['use', 'charm'].includes(a.do), z = hand ? 'hand' : 'gr', l = Array.from({ length: a.pip }, () => { const id = g.mint(g.d.who, 'Spit'); S.pub[id] = !hand; q[z].unshift(id); return id; }); a = { ...a, pay: [...a.pay, ...l], pip: 0 }; const y = g.submit(a); assert.ok(!y.error, y.error); for (const k of ['gr', 'deck', 'hand']) q[k] = q[k].filter((i) => !l.includes(i)); return y; } const x = g.submit(a); assert.ok(!x.error, x.error); return x; };
  return { g, S, put, give, ward, go };
}
test('the rules doc’s “Watch one” clash, 13 to 12', () => {
  const { g, S, put, give, ward, go } = table();
  const fuse = put(0, 'Short Fuse'), wall = put(0, 'Load-Bearing Promise'), repo = put(1, 'The Landlord', 'a', { bind: ['pip'] }); put(1, 'Moss’s Dog'); ward(1, 'The Small Print', 0);
  const spit = give(0, 'Spit'), every = give(1, 'Chalk Dust'), gr = [0, 1, 2, 3].map(() => give(1, 'Spit', 'gr')); S.sins.Jealousy.pips = 1;
  go({ do: 'clash', f: [fuse.id, wall.id], sin: 'Jealousy' }); assert.equal(S.p[0].pips, 0); assert.equal(total(S, 0), 12);
  go({ f: [repo.id] }); go({ do: 'hex', c: every, pay: gr.slice(0, 2), pip: 0 }); assert.equal(total(S, 1), 9);
  go({ do: 'pass' });
  const k = cost(S, 1, 'The Small Print'); assert.equal(k, 2);   // another school's cards cost the same
  go({ do: 'ward', h: 0, pay: gr.slice(2, 4), pip: 0 }); assert.equal(total(S, 1), 12);
  go({ do: 'hex', c: spit, pay: [], pip: 0 }); go({ do: 'pass' }); go({ do: 'pass' });
  assert.equal(S.track, 1); assert.equal(S.p[0].pips, 1); assert.equal(S.sins.Jealousy.pips, 0); assert.equal(S.p[1].prize.length, 5); assert.equal(g.d.why, 'Jealousy'); go({ v: [repo.id] });
  assert.equal(repo.bind.length, 0); assert.equal(g.d.why, 'Short Fuse'); go({ v: [wall.id] });
  assert.ok(fuse.up && wall.up && !repo.up); assert.equal(wall.tok, 1); assert.equal(g.d.who, 1); assert.equal(g.d.k, 'ritual');
});
test('put on as many favours as you like: cards go to your Grudge, and favours come off at dawn', () => {
  const { S, give, g, go } = table(), q = S.p[0]; q.haunts = ['The Ringing Payphone', 'The Burn Barrel', 'The Last Bus Stop']; q.circ.push({ id: 0, k: 'Golem', up: true }); q.pips = 2; const f = q.fdeck.find((i) => S.name[i] === 'Load-Bearing Promise'), l = [1, 2, 3].map(() => give(0, 'Spit'));
  assert.ok(g.submit({ do: 'use', i: 0, f, at: 0, pay: [], pip: 3, bind: l, bpip: 3 }).error); assert.ok(g.submit({ do: 'use', i: 0, f, at: 0, pay: [l[0]], pip: 2, bind: l, bpip: 0 }).error);
  const gr = q.gr.length; go({ do: 'use', i: 0, f, at: 0, pay: [], pip: 3, bind: l, bpip: 2 }); const x = S.f.at(-1);
  assert.deepEqual(x.bind, Array(5).fill('pip')); assert.equal(q.pips, 0); assert.equal(q.gr.length, gr + 3); assert.ok(l.every((i) => q.gr.includes(i)));
  while (S.day === 1 || S.day === 0) go({ do: 'draw' }); assert.equal(x.bind.length, 4); assert.equal(S.p[0].pips, 0);
});
test('a tie costs nobody and the sin comes back with a pip', () => {
  const { S, put, go } = table(); const a = put(0, 'The Notary'), b = put(1, 'Moss’s Dog');
  go({ do: 'clash', f: [a.id], sin: 'Love' }); go({ f: [b.id] }); go({ do: 'pass' }); go({ do: 'pass' });
  assert.ok(S.result.tie && S.sins.Love.up); assert.equal(S.sins.Love.pips, 1); assert.equal(S.p[0].prize.length + S.p[1].prize.length, 12); assert.ok(!a.up && !b.up);
});
test('cards from another school cost the same, and favours never pay a cost', () => {
  const { S, give, g, go } = table(); S.p[0].hero = 'Wick'; assert.equal(cost(S, 0, 'Load-Bearing Promise'), 3); assert.equal(cost(S, 0, 'Dumpster'), 3);
  S.p[0].circ.push({ id: 0, k: 'Golem', up: true }); S.p[0].pips = 4; const l = [1, 2, 3].map(() => give(0, 'Spit')), f = S.p[0].fdeck.find((i) => S.name[i] === 'Load-Bearing Promise');
  assert.ok(g.submit({ do: 'use', i: 0, f, at: 0, pay: [], pip: 3, bind: [], bpip: 0 }).error); assert.ok(g.submit({ do: 'use', i: 0, f, at: 0, pay: l.slice(1), pip: 1, bind: [], bpip: 0 }).error); go({ do: 'use', i: 0, f, at: 0, pay: l, pip: 0, bind: [], bpip: 1 }); assert.equal(S.p[0].pips, 3);
});
test('focus: two circles of a kind and it arrives focused, and its When focused line goes off once', () => {
  const { g, S, go, put } = table(); const q = S.p[0]; q.hero = 'Wick'; q.pips = 9; q.circ.push(...['Beast', 'Beast', 'Golem', 'Golem'].map((k) => ({ id: 0, k, up: true })));
  put(0, 'Pilot Light', 0); put(0, 'The Notary', 1); const id = (n) => q.fdeck.find((i) => S.name[i] === n);
  assert.ok(g.submit({ do: 'use', i: 0, f: id('Furnace Hound'), at: 0, pay: [], pip: 0, bind: [], bpip: 0 }).error);   // that hideout is taken
  go({ do: 'use', i: 0, f: id('Furnace Hound'), at: 2, pay: [], pip: 3, bind: [], bpip: 0 }); const h = S.f.at(-1); assert.equal(h.tok, 1); assert.equal(g.d.why, 'Furnace Hound'); go({ v: [h.id] }); assert.equal(h.at, 'a');
  go({ do: 'draw' }); go({ do: 'use', i: 2, f: id('Dumpster'), at: 2, pay: [], pip: 3, bind: [], bpip: 0 });
  const f = S.f.at(-1); assert.equal(f.bind.length, 1); assert.equal(power(S, f, [f], false).n, 8);
});
test('focusing an unfocused familiar only takes the token off', () => {
  const { g, S, go, put, give } = table(); const a = put(0, 'Minor Duke', 'a', { tok: -1 }), b = put(1, 'Dumpster'); S.p[0].hero = 'Wick'; S.p[0].pips = 9; const x = give(0, 'Fan the Flames'), y = give(0, 'Fan the Flames');
  go({ do: 'clash', f: [a.id], sin: 'Love' }); go({ f: [] }); go({ do: 'pass' }); go({ do: 'hex', c: x, pay: [], pip: 2 }); go({ v: [a.id] }); assert.equal(a.tok, 0); assert.ok(b.up);
  go({ do: 'pass' }); go({ do: 'hex', c: y, pay: [], pip: 2 }); go({ v: [a.id] }); assert.equal(a.tok, 1); assert.equal(g.d.why, 'Minor Duke'); go({ v: [b.id] }); assert.ok(!b.up);
});
test('a rival can set off your Golem, and both browsers give it a coin', () => {
  const d = STARTERS.map((s) => s.deck), g = [new Game(mk('z', d[0], d[1], 1)), new Game(mk('z', d[0], d[1], 0))];
  for (const x of g) { const S = x.S; for (const [p, n, tok] of [[0, 'Minor Duke', 0], [1, 'Dumpster', -1]]) { const id = x.mint(p, n); S.pub[id] = true; S.f.push({ id, own: p, n, at: 'a', up: true, tok, bind: [], charm: null, charmName: null }); } const h = x.mint(0, 'Lead into Gold'); S.p[0].hand.push(h); for (let i = 0; i < 4; i++) { const id = x.mint(0, 'Spit'); S.pub[id] = true; S.p[0].gr.push(id); } }
  const go = (p, a) => { const x = g[p].submit(a); assert.ok(!x.error, x.error); const y = g[1 - p].submit(a, x.reveal); assert.ok(!y.error, y.error); assert.equal(pub(g[0]), pub(g[1])); };
  const S = g[0].S, [a, b] = S.f; go(0, { do: 'clash', f: [a.id], sin: 'Love' }); go(1, { f: [b.id] }); go(1, { do: 'pass' }); go(0, { do: 'hex', c: S.p[0].hand.at(-1), pay: S.p[0].gr.slice(0, CARDS['Lead into Gold'].cost), pip: 0 }); 
  if (g[0].d.k === 'pick' && g[0].d.type === 'fam') go(0, { v: [b.id] });
  assert.equal(b.bind.length, 1); assert.equal(b.tok, 1);
});
test('losing with no prize cards left loses the game, and so does the tracker', () => {
  let t = table(); let a = t.put(0, 'Dumpster'); t.S.p[1].prize = []; t.go({ do: 'clash', f: [a.id], sin: 'Love' }); t.go({ do: 'pass' }); t.go({ do: 'pass' }); assert.equal(t.S.win, 0); assert.equal(t.S.how, 'prize'); assert.equal(t.g.d, null);
  t = table(); a = t.put(0, 'Dumpster'); t.S.track = 2; t.go({ do: 'clash', f: [a.id], sin: 'Love' }); t.go({ do: 'pass' }); t.go({ do: 'pass' }); assert.equal(t.S.how, 'track');
});
test('the Toll takes a binding, sends the unbound home, and fills unused sins', () => {
  const { S, put, go, give } = table(); const a = put(0, 'Dumpster', 'a', { bind: ['pip'] }), b = put(0, 'Pilot Light', 0), c = give(0, 'Fat Leech'); S.p[0].hero = 'Dr. Pell'; S.p[0].pips = 1; const r = put(1, 'Lab Rat');
  go({ do: 'charm', c, f: r.id, pay: [], pip: 1 }); assert.equal(power(S, r, [r], false).n, 0); for (let i = 0; i < 5; i++) go({ do: 'draw' });
  assert.equal(S.day, 2); assert.ok(S.f.includes(a) && !S.f.includes(b)); assert.equal(a.bind.length, 0); assert.equal(S.sins.Fear.pips, 1); assert.ok(S.p[0].disc.includes(c)); assert.equal(S.first, 1);
});
test('Hello My Name Is counts as every kind', () => { const f = (n, w) => ({ n, charm: w ? 1 : null, charmName: w ? 'Hello My Name Is' : null }); assert.equal(kinds([f('Lab Rat'), f('Parrot', 1)]), 2); assert.equal(kinds([f('Lab Rat'), f('Parrot')]), 1); });
test('there are five motives, and Jealousy binds one of yours or takes a binding off a rival', () => {
  for (const mine of [true, false]) {
    const t = table(), a = t.put(0, 'Dumpster'), b = t.put(1, 'Moose', 0); b.bind.push('pip'); a.bind.length = 0; t.S.p[0].gr.push(t.S.p[0].deck.shift()); const gr = t.S.p[0].gr.length;
    assert.deepEqual(Object.keys(t.S.sins), ['Revenge', 'Love', 'Money', 'Jealousy', 'Fear']);
    t.go({ do: 'clash', f: [a.id], sin: 'Jealousy' }); if (t.g.d.k === 'block') t.go({ f: [] }); t.go({ do: 'pass' }); t.go({ do: 'pass' });
    assert.equal(t.g.d.why, 'Jealousy'); assert.ok(t.g.d.from.includes(a.id) && t.g.d.from.includes(b.id)); const n = b.bind.length;
    t.go({ v: [mine ? a.id : b.id] }); if (mine && t.g.d.why === 'Jealousy') t.go({ v: [t.S.p[0].gr.at(-1)] });
    assert.equal(a.bind.length, mine ? 1 : 0); assert.equal(b.bind.length, mine ? n : n - 1); assert.equal(t.S.p[0].gr.length, mine ? gr - 1 : gr);
  }
});

test('summon into the street, even with full hideouts: it can attack that night, and it counts as moving in', () => {
  const { S, put, give, go } = table(undefined, undefined), q = S.p[0]; q.circ.push({ id: 0, k: 'Beast', up: true }, { id: 0, k: 'Golem', up: true }); for (let i = 0; i < 3; i++) put(0, 'The Notary', i);
  const l = [1, 2, 3].map(() => give(0, 'Spit')); go({ do: 'use', i: 0, f: q.fdeck.find((i) => S.name[i] === 'Furnace Hound'), at: 'a', pay: l, pip: 0, bind: [], bpip: 0 });
  const h = S.f.at(-1); assert.equal(h.at, 'a'); assert.ok(h.up); assert.equal(h.moved, S.day); assert.equal(h.bind.length, 0); go({ do: 'draw' }); go({ do: 'clash', f: [h.id], sin: 'Love' }); assert.ok(S.clash);
});
