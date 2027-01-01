import test from 'node:test'; import assert from 'node:assert/strict';
import { Game, audit, deckProblems, costs, canPay, PAIR, power, total, fam, kinds, forRival } from '../docs/engine.js';
import { CARDS, HEROES } from '../docs/cards.js'; import { starter, STARTERS, mixed } from '../docs/decks.js'; import { botMove } from '../docs/bot.js'; import { stream } from '../docs/rand.js';
const mk = (seed, d0, d1, hide) => ({ seed, first: 0, players: [d0, d1].map((deck, i) => ({ name: 'p' + i, hero: deck.hero, deck: hide === i ? null : deck, secret: hide === i ? null : 'secret' + i })) });
const pub = (g) => { const S = g.S, z = (l) => l.map((i) => (S.pub[i] ? S.name[i] : i));   // what both players can see
  return JSON.stringify({ d: S.day, f: S.f, s: S.sins, c: S.clash, w: S.win, l: S.log, p: S.p.map((q) => ({ ...q, gr: z(q.gr), disc: z(q.disc), circ: q.circ })) }); };

test('starter decks follow the deck rules', () => { for (const d of STARTERS) assert.deepEqual(deckProblems(d.deck), [], d.name); assert.deepEqual(STARTERS.map((d) => d.deck.hero), HEROES); const r = stream('mix'); for (let i = 0; i < 300; i++) assert.deepEqual(deckProblems(mixed(r)), []); });

// Sometimes do something the bot never would: any card it can pay for, whether or not it helps.
function wander(g, rnd) {
  const S = g.S, d = g.d, p = d.who, q = S.p[p], any = (l) => l[Math.floor(rnd() * l.length)]; if (rnd() < 0.4) return null;
  if (d.k === 'act') {
    const o = [...q.hand.filter((i) => CARDS[S.name[i]].t === 'hex').map((c) => ({ do: 'hex', c, n: S.name[c] })), ...(S.clash.by === p ? [] : q.wards.flatMap((w, h) => (w === null || CARDS[S.name[w]].t !== 'ward' ? [] : [{ do: 'ward', h, n: S.name[w] }])))].filter((a) => !(a.do === 'hex' && S.clash.shut[p]) && canPay(S, p, a.n, a.c));
    if (!o.length) return null; const { n, ...a } = any(o), [h, r] = costs(S, p, n); return { ...a, pay: [...q.hand.filter((i) => i !== a.c).slice(0, h), ...q.gr.slice(0, r)] };
  }
  if (d.k === 'ritual') {
    const o = q.hand.filter((i) => CARDS[S.name[i]].t === 'charm'), c = any(o); if (c === undefined) return null; const n = S.name[c], [h, r] = costs(S, p, n), t = S.f.filter((f) => f.charm === null && (f.own !== p) === forRival(n)), pay = [...q.hand.filter((i) => i !== c).slice(0, h), ...q.gr.slice(0, r)];
    return t.length && canPay(S, p, n, c) ? { do: 'charm', c, f: any(t).id, pay } : null;
  }
  return null;
}
test('bots play whole games; two browsers that each hide a hand stay in step; the finished game checks out', () => {
  const st = { days: 0, clash: 0, win: 0, first: 0, seen: new Set(), used: new Set() }, N = Number(process.env.N || 60);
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
        const all = [...q.deck, ...q.hand, ...q.gr, ...q.disc, ...q.prize, ...q.circ.map((c) => c.id), ...q.wards.filter((w) => w !== null), ...S.f.filter((f) => f.own === p).flatMap((f) => f.bind), ...S.f.map((f) => f.charm).filter((c) => c !== null && S.owner[c] === p)];
        assert.equal(new Set(all).size, all.length); assert.ok(all.length === 40 || (g[p].d?.k === 'pick' && S.clash && all.length === 39)); /* a hex mid-effect is in nobody's pile yet */ assert.equal(q.fdeck.length + S.f.filter((f) => f.own === p).length, 12);
        assert.ok(S.name.every((nm, i) => S.owner[i] === p || nm === null || S.pub[i]), 'knows a hidden rival card'); }
      if (S_result(g[0]) && S_result(g[0]) !== total0) { total0 = S_result(g[0]); st.clash++; st.win += total0.won; }
      assert.ok(++n < 3000, 'game never ends');
    }
    for (const l of g[0].S.log) for (const m of [/cast (.+) for \d+\./, /used a (?:ward|set card)\. It’s (.+), for/, /put the (.+) on /, /\{P\} summoned (.+)\./]) { const x = m.exec(l.t); if (x) st.used.add(x[1]); }
    st.days += g[0].S.day; st.first += g[0].S.win === 0; 
    assert.equal(audit(full, g[0].history), null); assert.equal(audit(full, g[1].history), null);
  }
  console.log('days', st.days / N, 'clashes', st.clash / N, 'attackers win', st.win / st.clash, 'first wins', st.first / N, 'cards never used', Object.keys(CARDS).filter((c) => !st.used.has(c) && CARDS[c].t !== 'rune'));
});
const S_result = (g) => g.S.result;

test('random legal-looking nonsense is refused and changes nothing', () => {
  const g = new Game(mk('x', STARTERS[0].deck, STARTERS[1].deck)), before = pub(g);
  for (const a of [null, 5, {}, { do: 'clash', f: [], sin: 'Revenge' }, { do: 'clash', f: [1], sin: 'constructor' }, { do: 'use', i: 0 }, { do: 'chalk', c: -1 }, { do: 'send', f: [99] }, { do: 'brood', take: 1, bury: 2 }, { v: [1] }]) assert.ok(g.submit(a).error);
  assert.equal(pub(g), before);
});

test('a lie about a card is caught', () => {
  const d = STARTERS.map((s) => s.deck), me = new Game(mk('q', d[0], d[1], 1)), them = new Game(mk('q', d[0], d[1], 0));
  for (const p of [0, 1]) { const x = [me, them][p].submit({ yes: false }); assert.ok(!x.error); [them, me][p].submit({ yes: false }, x.reveal); }
  const id = me.S.p[0].hand[0]; me.S.name[id] = 'Beast Rune';      // whatever it was, say it's a circle
  const x = me.submit({ do: 'chalk', c: id }); assert.ok(!x.error); assert.ok(!them.submit({ do: 'chalk', c: id }, x.reveal).error);
  const real = new Game(mk('q', d[0], d[1])); if (real.S.name[id] !== 'Beast Rune') assert.ok(audit(mk('q', d[0], d[1]), them.history, 0));
});

// ---------- set up a table by hand
const PALS = ['Furnace Hound', 'Dumpster', 'Load-Bearing Promise', 'The Notary', 'Pilot Light', 'Short Fuse', 'Minor Duke', 'Love Lock', 'Set in Stone', 'Moss’s Dog', 'The Arsonist', 'The Landlord'];
function table(d0 = { ...starter('Vesper'), familiars: PALS }, d1 = { ...starter('Sorrel'), familiars: PALS }) {
  const g = new Game(mk('hand', d0, d1)), S = g.S; while (g.d.k === 'redraw') g.submit({ yes: false }); for (const k in S.sins) S.sins[k] = { up: true, n: 1 }; S.mdeck = Object.keys(S.sins); S.mdisc = [];
  const put = (p, n, o = {}) => { const id = g.mint(p, n); S.pub[id] = true; const f = { id, own: p, n, up: true, tok: 0, bind: [], charm: null, charmName: null, ...o }; f.bind = f.bind.map((b) => (b === 'pip' ? g.mint(p, 'Spit') : b)); S.f.push(f); return f; };
  const give = (p, n, z = 'hand') => { const id = g.mint(p, n); S.p[p][z].push(id); if (z === 'gr') S.pub[id] = true; return id; };
  const ward = (p, n, i) => { S.p[p].wards[i] = g.mint(p, n); };
  S.p.forEach((q) => { q.hand = []; });
  const go = (a) => { if (a.pip) { const q = S.p[g.d.who], l = ['hand', 'gr'].flatMap((z, i) => Array.from({ length: a.pip[i] }, () => { const id = g.mint(g.d.who, 'Spit'); S.pub[id] = z === 'gr'; q[z].unshift(id); return id; })); a = { ...a, pay: [...a.pay, ...l], pip: 0 }; const y = g.submit(a); assert.ok(!y.error, y.error); for (const k of ['gr', 'deck', 'hand']) q[k] = q[k].filter((i) => !l.includes(i)); return y; } const x = g.submit(a); assert.ok(!x.error, x.error); while (g.d?.type === 'top') g.submit({ v: [0] }); return x; };
  return { g, S, put, give, ward, go };
}
test('the rules doc’s “Watch one” clash, 11 to 10', () => {
  const { g, S, put, give, ward, go } = table();
  const fuse = put(0, 'Short Fuse'), wall = put(0, 'Load-Bearing Promise'), repo = put(1, 'The Landlord', { bind: ['pip'] }); put(1, 'Moss’s Dog'); ward(1, 'The Small Print', 0);
  const spit = give(0, 'Spit'), gr = [0, 1].map(() => give(1, 'Spit', 'gr')); S.sins.Jealousy.n = 2; const mine = give(0, 'Spit', 'gr');
  go({ do: 'clash', f: [fuse.id, wall.id], sin: 'Jealousy' }); assert.equal(total(S, 0), 10);
  go({ f: [repo.id] }); assert.equal(total(S, 1), 7);
  go({ do: 'ward', h: 0, pay: gr }); assert.equal(total(S, 1), 10);
  go({ do: 'hex', c: spit, pay: [] }); assert.equal(total(S, 0), 11); go({ do: 'pass' }); go({ do: 'pass' });
  assert.equal(S.sins.Jealousy.up, false); assert.equal(S.p[1].prize.length, 4); assert.equal(g.d.why, 'Jealousy'); go({ v: [repo.id] });
  assert.equal(repo.bind.length, 0); assert.equal(S.p[0].hand.length, 1); assert.ok(S.p[0].gr.includes(mine)); assert.equal(g.d.why, 'Short Fuse'); go({ v: [wall.id] });
  assert.ok(fuse.up && wall.up && !repo.up); assert.equal(wall.tok, 1); assert.equal(g.d.who, 1); assert.equal(g.d.k, 'ritual');
});
test('put as many of your cards under it as you like: they stay hidden, and one comes off to your reserve each round', () => {
  const { S, give, g, go } = table(), q = S.p[0]; q.circ.push({ id: 0, k: 'Golem', up: true }); const f = q.fdeck.find((i) => S.name[i] === 'Load-Bearing Promise'), l = [1, 2, 3].map(() => give(0, 'Spit')), r = give(0, 'Spit', 'gr'), pay = [l[0], r];
  assert.ok(g.submit({ do: 'use', i: 0, f, pay, bind: [l[0]] }).error); assert.ok(g.submit({ do: 'use', i: 0, f, pay: [l[0]], bind: l.slice(1) }).error);
  const gr = q.gr.length; go({ do: 'use', i: 0, f, pay, bind: l.slice(1) }); const x = S.f.at(-1);
  assert.deepEqual(x.bind, l.slice(1)); assert.equal(q.gr.length, gr); assert.ok(q.gr.includes(l[0])); assert.equal(q.deck.at(-1), r); assert.ok(l.slice(1).every((i) => !S.pub[i]));
  while (S.day === 1) go({ do: 'pass' }); assert.equal(x.bind.length, 1); assert.equal(q.gr.length, gr + 1); assert.ok(S.pub[q.gr.at(-1)]);
});
test('a tie costs nobody and the motive stays out', () => {
  const { S, put, go } = table(); const a = put(0, 'The Notary'), b = put(1, 'Moss’s Dog');
  go({ do: 'clash', f: [a.id], sin: 'Love' }); go({ f: [b.id] }); go({ do: 'pass' }); go({ do: 'pass' });
  assert.ok(S.result.tie && S.sins.Love.up); assert.equal(S.sins.Love.n, 1); assert.equal(S.p[0].prize.length + S.p[1].prize.length, 10); assert.ok(!a.up && !b.up);
});
test('a card that costs both needs the right number from each pile, and nothing else pays', () => {
  const { S, give, g, go } = table(); S.p[0].hero = 'Wick'; assert.deepEqual(costs(S, 0, 'Load-Bearing Promise'), [1, 1]); assert.deepEqual(costs(S, 0, 'Dumpster'), [0, 2]);
  S.p[0].circ.push({ id: 0, k: 'Golem', up: true }); const l = [1, 2, 3].map(() => give(0, 'Spit')), r = [1, 2].map(() => give(0, 'Spit', 'gr')), f = S.p[0].fdeck.find((i) => S.name[i] === 'Load-Bearing Promise');
  for (const pay of [[], [l[0]], [r[0]], l.slice(0, 2), r, [l[0], l[0]], [...l.slice(0, 2), r[0]], [l[0], f]]) assert.ok(g.submit({ do: 'use', i: 0, f, pay, bind: [] }).error);
  assert.equal(canPay(S, 0, 'Load-Bearing Promise'), true); go({ do: 'use', i: 0, f, pay: [l[0], r[0]], bind: l.slice(1, 2) }); assert.equal(S.f.at(-1).bind.length, 1); assert.deepEqual(S.p[0].gr, [r[1], l[0]]);
});
test('two runes of a kind: the boost is 2 reserve cards, only if you pay, and its When boosted line goes off once', () => {
  const { g, S, go, put, give } = table(); const q = S.p[0]; q.circ.push(...['Beast', 'Beast', 'Devil', 'Devil', 'Shade'].map((k) => ({ id: 0, k, up: true })));
  const b = put(1, 'Dumpster', { bind: ['pip', 'pip'] }), id = (n) => q.fdeck.find((i) => S.name[i] === n), h2 = [1, 2].map(() => give(0, 'Spit')), r = [1, 2, 3, 4, 5, 6].map(() => give(0, 'Spit', 'gr'));
  const no = (a) => assert.ok(g.submit({ do: 'use', bind: [], ...a }).error), hound = { i: 0, f: id('Furnace Hound'), pay: h2 };
  for (const boost of [[], [r[0]], r.slice(0, 3), [r[0], r[0]], h2, null]) no({ ...hound, boost }); no({ i: 4, f: id('Short Fuse'), pay: [h2[0]], boost: r.slice(0, 2) });
  no({ i: 2, f: id('The Landlord'), pay: r.slice(0, 2), boost: r.slice(1, 3) });
  const n = q.deck.length; go({ do: 'use', ...hound, bind: [] }); assert.equal(S.f.at(-1).tok, 0); assert.equal(q.deck.length, n); go({ do: 'pass' });
  go({ do: 'use', i: 2, f: id('The Landlord'), pay: r.slice(0, 2), boost: r.slice(2, 4), bind: [] }); assert.equal(q.deck.length, n + 2 * PAIR); if (g.d.k === 'pick') go({ v: [b.id] });
  const f = S.f.at(-1); assert.equal(f.tok, 1); assert.equal(b.bind.length, 1); assert.equal(power(S, f, [f], false).n, CARDS['The Landlord'].power + 2);
});
test('focusing an unfocused familiar only takes the token off', () => {
  const { g, S, go, put, give } = table(); const a = put(0, 'Minor Duke', { tok: -1 }), b = put(1, 'Dumpster'); S.p[0].hero = 'Wick'; const x = give(0, 'Fan the Flames'), y = give(0, 'Fan the Flames');
  go({ do: 'clash', f: [a.id], sin: 'Love' }); go({ f: [] }); go({ do: 'pass' }); go({ do: 'hex', c: x, pay: [], pip: [1, 0] }); go({ v: [a.id] }); assert.equal(a.tok, 0); assert.ok(b.up);
  go({ do: 'pass' }); go({ do: 'hex', c: y, pay: [], pip: [1, 0] }); go({ v: [a.id] }); assert.equal(a.tok, 1);
});
test('a rival can set off your When boosted line, and both browsers agree', () => {
  const d = STARTERS.map((s) => s.deck), g = [new Game(mk('z', d[0], d[1], 1)), new Game(mk('z', d[0], d[1], 0))];
  for (const x of g) { const S = x.S; for (const [p, n, tok] of [[0, 'Minor Duke', 0], [1, 'Fireflies', -1]]) { const id = x.mint(p, n); S.pub[id] = true; S.f.push({ id, own: p, n, up: true, tok, bind: [], charm: null, charmName: null }); } const h = x.mint(0, 'Lead into Gold'); S.p[0].hand.push(h); for (let i = 0; i < 4; i++) { const id = x.mint(0, 'Spit'); S.pub[id] = true; S.p[0].gr.push(id); } }
  for (const p of [0, 1]) { const x = g[p].submit({ yes: false }); g[1 - p].submit({ yes: false }, x.reveal); }
  const go = (p, a) => { const x = g[p].submit(a); assert.ok(!x.error, x.error); const y = g[1 - p].submit(a, x.reveal); assert.ok(!y.error, y.error); assert.equal(pub(g[0]), pub(g[1])); };
  const S = g[0].S, [a, b] = S.f, n = S.p[1].hand.length; go(0, { do: 'clash', f: [a.id], sin: 'Love' }); go(1, { f: [b.id] }); go(1, { do: 'pass' }); go(0, { do: 'hex', c: S.p[0].hand.at(-1), pay: S.p[0].gr.slice(0, CARDS['Lead into Gold'].cost[1]), pip: 0 });
  if (g[0].d.k === 'pick' && g[0].d.type === 'fam') go(0, { v: [b.id] });
  assert.equal(S.p[1].hand.length, n + 1); assert.equal(b.tok, 1);
});
test('losing with no lives left loses the game', () => {
  let t = table(); let a = t.put(0, 'Dumpster'); t.S.p[1].prize = []; t.go({ do: 'clash', f: [a.id], sin: 'Love' }); t.go({ do: 'pass' }); t.go({ do: 'pass' }); assert.equal(t.S.win, 0); assert.equal(t.S.how, 'prize'); assert.equal(t.g.d, null);
});
test('the Toll takes a binding, sends the unbound home, and lays out new motives', () => {
  const { S, put, go, give } = table(); const a = put(0, 'Dumpster', { bind: ['pip'] }), b = put(0, 'Pilot Light'), c = give(0, 'Fat Leech'); S.p[0].hero = 'Dr. Pell'; const r = put(1, 'Lab Rat'); S.sins.Love = { up: false, n: 0 }; S.mdeck = ['Fear', 'Love', 'Money']; const pay = give(0, 'Spit', 'gr'), n = S.p[0].gr.length;
  go({ do: 'charm', c, f: r.id, pay: [pay] }); assert.equal(power(S, r, [r], false).n, 0); for (let i = 0; i < 5; i++) go({ do: 'pass' });
  assert.equal(S.day, 2); assert.ok(S.f.includes(a) && !S.f.includes(b)); assert.equal(a.bind.length, 0); assert.equal(S.p[0].gr.length, n); assert.ok(S.sins.Love.up); assert.equal(Object.values(S.sins).filter((x) => x.up).length, 5); assert.ok(S.p[0].disc.includes(c)); assert.equal(S.first, 1);
});
test('Hello My Name Is counts as every kind', () => { const f = (n, w) => ({ n, charm: w ? 1 : null, charmName: w ? 'Hello My Name Is' : null }); assert.equal(kinds([f('Lab Rat'), f('Parrot', 1)]), 2); assert.equal(kinds([f('Lab Rat'), f('Parrot')]), 1); });
test('there are five motives, and Jealousy binds one of yours or takes a binding off a rival', () => {
  for (const mine of [true, false]) {
    const t = table(), a = t.put(0, 'Dumpster'), b = t.put(1, 'Moose'); b.bind.push(t.give(1, 'Spit')); t.S.p[0].gr.push(t.S.p[0].deck.shift()); const gr = t.S.p[0].gr.length;
    assert.deepEqual(Object.keys(t.S.sins), ['Revenge', 'Love', 'Money', 'Jealousy', 'Fear']);
    t.go({ do: 'clash', f: [a.id], sin: 'Jealousy' }); if (t.g.d.k === 'block') t.go({ f: [] }); t.go({ do: 'pass' }); t.go({ do: 'pass' });
    assert.equal(t.g.d.why, 'Jealousy'); assert.ok(t.g.d.from.includes(a.id) && t.g.d.from.includes(b.id)); const n = b.bind.length;
    t.go({ v: [mine ? a.id : b.id] }); if (mine && t.g.d.why === 'Jealousy') t.go({ v: [t.S.p[0].gr.at(-1)] });
    assert.equal(a.bind.length, mine ? 1 : 0); assert.equal(b.bind.length, mine ? n : n - 1); assert.equal(t.S.p[0].gr.length, mine ? gr - 1 : gr);
  }
});

test('a summoned familiar arrives standing and can attack in the same round', () => {
  const { S, give, go } = table(undefined, undefined), q = S.p[0]; q.circ.push({ id: 0, k: 'Beast', up: true });
  const l = [1, 2].map(() => give(0, 'Spit')); go({ do: 'use', i: 0, f: q.fdeck.find((i) => S.name[i] === 'Furnace Hound'), pay: l, pip: 0, bind: [] });
  const h = S.f.at(-1); assert.ok(h.up); assert.equal(h.bind.length, 0); go({ do: 'pass' }); go({ do: 'clash', f: [h.id], sin: 'Love' }); assert.ok(S.clash);
});
