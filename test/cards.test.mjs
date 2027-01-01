// One small table for each card that came after the first hundred, checking that it does what it says.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Game, power, total, fam, costs, company, guards } from '../docs/engine.js'; import { CARDS as C, NEW, HEROES } from '../docs/cards.js'; import { starter } from '../docs/decks.js';
const done = new Set();
function table() {
  const d = [starter('Vesper'), starter('Vesper')], g = new Game({ seed: 'cards', first: 0, players: d.map((deck, i) => ({ name: 'p' + i, hero: deck.hero, deck, secret: 's' + i })) }), S = g.S; while (g.d.k === 'redraw') g.submit({ yes: false }); for (const k in S.sins) S.sins[k] = { up: true, n: 1 }; S.mdeck = Object.keys(S.sins); S.mdisc = [];
  S.p.forEach((q) => { q.hand = []; });
  const put = (p, n, o = {}) => { const id = g.mint(p, n); S.pub[id] = true; const f = { id, own: p, n, up: true, tok: 0, bind: [], charm: null, charmName: null, ...o }; f.bind = f.bind.map((b) => (b === 'pip' ? g.mint(p, 'Spit') : b)); S.f.push(f); return f; };
  const give = (p, n, z = 'hand') => { const id = g.mint(p, n); if (z === 'fdeck') S.p[p].fdeck.push(id); else if (z === 'top') S.p[p].deck.unshift(id); else S.p[p][z].push(id); if (z === 'gr' || z === 'disc') S.pub[id] = true; return id; };
  const ward = (p, n, i = 0) => { S.p[p].wards[i] = g.mint(p, n); S.p[p].wset[i] = S.day; };
  const wear = (f, n, by = f.own) => { f.charm = g.mint(by, n); f.charmName = n; S.pub[f.charm] = true; return f; };
  const go = (a) => { if (a.pip) { const q = S.p[g.d.who], l = ['hand', 'gr'].flatMap((z, i) => Array.from({ length: a.pip[i] }, () => { const id = g.mint(g.d.who, 'Spit'); S.pub[id] = z === 'gr'; q[z].unshift(id); return id; })); a = { ...a, pay: [...a.pay, ...l], pip: 0 }; const y = g.submit(a); assert.ok(!y.error, y.error); for (const k of ['gr', 'deck', 'hand']) q[k] = q[k].filter((i) => !l.includes(i)); return y; } const x = g.submit(a); assert.ok(!x.error, x.error); return x; };
  // answer every question until it's a plain turn again: `say` gives the answers wanted, by the card asking
  const settle = (say = {}) => { while (g.d?.k === 'pick') { const d = g.d; let v = say[d.why]; if (typeof v === 'function') v = v(d); go({ v: v === undefined ? (d.may ? d.from.slice(0, 1) : d.from.filter((i) => typeof i !== 'number' || !['ward', 'deck', 'look'].includes(d.type) || (d.type === 'ward' ? C[S.name[i]].t === 'ward' : d.type === 'look' ? C[S.name[i]].t === 'hex' : true)).slice(0, d.min)) : [v].flat() }); } };
  const T = { g, S, put, give, ward, wear, go, settle, r: S.p };
  T.bodies = (p, n, z = 'gr') => Array.from({ length: n }, () => give(p, 'Spit', z));
  T.summon = (p, n, say, two) => { done.add(n); while (S.who !== p || g.d.who !== p) go({ do: 'pass' }); const i = S.p[p].circ.push({ id: 0, k: C[n].kind, up: true }) - 1; if (two) S.p[p].circ.push({ id: 0, k: C[n].kind, up: true }); const f = give(p, n, 'fdeck'); go({ do: 'use', i, f, pay: [], pip: costs(S, p, n), bind: [], ...(two && { boost: T.bodies(p, 2) }) }); settle(say); return fam(S, f); };
  T.charm = (n, f, say) => { done.add(n); const c = give(0, n); go({ do: 'charm', c, f: f.id, pay: [], pip: costs(S, 0, n) }); settle(say); return c; };
  // p0 attacks with `a`, p1 blocks with `b`; then it's p1's go
  T.clash = (a, b = [], say) => { go({ do: 'clash', f: a.map((f) => f.id), sin: 'Love' }); settle(say); if (g.d.k === 'block') go({ f: b.map((f) => f.id) }); };
  T.pass = () => go({ do: 'pass' });
  T.hex = (p, n, say, prep) => { done.add(n); if (g.d.who !== p) T.pass(); const c = give(p, n); prep?.(); const was = S.clash ? total(S, p) : 0; go({ do: 'hex', c, pay: [], pip: costs(S, p, n) }); settle(say); return S.clash ? total(S, p) - was : 0; };
  T.flip = (n, say, h = 0) => { done.add(n); if (g.d.who !== 1) T.pass(); if (S.p[1].wards[h] === null) ward(1, n, h); const was = total(S, 1); go({ do: 'ward', h, pay: [], pip: costs(S, 1, n) }); settle(say); return total(S, 1) - was; };
  T.end = (say) => { while (g.d?.k === 'act') T.pass(); settle(say); };
  T.day = (say) => { const n = S.day; while (S.day === n || g.d?.k === 'pick') { if (g.d.k === 'pick') settle(say); else if (g.d.k === 'act') T.pass(); else go({ do: 'pass' }); } };
  return T;
}
const pw = (S, f, side = [f], d = null) => power(S, f, side, d).n;
const is = assert.equal, B = (n) => ({ bind: Array(n).fill('pip') });
const T = {
  // ----- from the first hundred, changed when the hideouts went
  'The Dog Walker'() { const t = table(), x = t.put(0, 'Moose', { up: false }); t.summon(0, 'The Dog Walker'); is(x.up, true); },
  'Corner Spider'() { const t = table(), f = t.put(0, 'Corner Spider'), l = [t.put(0, 'Pigeon'), t.put(0, 'Moose')]; t.clash([f, ...l]); t.end({ 'Corner Spider': [l[1].id] }); assert.deepEqual([f, ...l].map((x) => x.up), [true, false, true]); const u = table(), a = u.put(0, 'Dumpster'), g = u.put(1, 'Corner Spider'), h = u.put(1, 'Pigeon'); u.clash([a], [g, h]); u.end(); assert.ok(g.up && h.up); const v = table(), z = v.put(0, 'Corner Spider'); v.clash([z]); v.end(); is(z.up, false); },
  'Undertow'() { const t = table(), b = t.put(1, 'Moose'); t.summon(0, 'Undertow'); is(b.up, false); },
  'Tow Truck'() { const t = table(), b = t.put(1, 'Moose'); t.summon(0, 'Tow Truck'); is(b.up, false); },
  'Counted Sheep'() { const t = table(), l = [t.put(1, 'Moose'), t.put(1, 'Pigeon')]; t.summon(0, 'Counted Sheep', {}, true); assert.ok(l.every((x) => !x.up)); },
  'Reel It In'() { const t = table(), a = t.put(0, 'Pigeon'), b = t.put(0, 'Moose', { up: false }); t.put(0, 'Dumpster'); t.clash([a]); is(t.hex(0, 'Reel It In'), 9); assert.deepEqual(t.S.clash.atk, [a.id, b.id]); t.end(); is(b.up, false); },
  'Snap Back'() { const t = table(), a = t.put(0, 'Pigeon'); t.put(0, 'Moose', { up: false }); t.clash([a]); t.hex(0, 'Snap Back'); t.end({ 'Snap Back': (d) => { assert.deepEqual(d.from, [a.id]); return d.from; } }); is(a.up, true); },
  'Short Leash'() { const t = table(), f = t.put(0, 'Moose', { up: false }); t.charm('Short Leash', f); is(f.up, true); },
  'Slippers'() { const t = table(), a = t.put(0, 'Pigeon'), f = t.put(1, 'Moose'); t.wear(f, 'Slippers'); t.clash([a], [f]); t.end(); is(f.up, true); },
  'Clothesline'() { const t = table(), l = [t.put(0, 'Moose'), t.put(0, 'Pigeon')]; t.clash(l); t.flip('Clothesline', { Clothesline: l[0].id }); is(l[0].up, false); is(total(t.S, 0), 2); },
  // ----- familiars
  'Moss’s Dog'() {
    const t = table(), dog = t.put(0, 'Moss’s Dog'); t.ward(1, 'The Small Print', 0); t.ward(1, 'Tripwire', 2); const id = t.r[1].wards[2]; let shown;
    t.clash([dog], [], { 'Moss’s Dog': (d) => { if (d.type === 'theirward') { assert.deepEqual(d.from, [0, 2]); return [2]; } if (d.type === 'look') { shown = d.from; return []; } return d.from; } });
    assert.deepEqual(shown, [id]); is(t.r[1].wards[2], id); is(t.S.pub[id], true); is(t.S.pub[t.r[1].wards[0]], false); assert.deepEqual(t.r[1].wseen, [false, false, true]);
    const n = table(), d = n.put(0, 'Moss’s Dog'); n.clash([d]); is(n.g.d.k, 'act');                                  // no wards, no question
    const o = table(), m = o.put(0, 'Moose'); o.put(0, 'Moss’s Dog'); o.ward(1, 'Tripwire'); o.clash([m]); is(o.S.pub[o.r[1].wards[0]], false); },      // only when the dog attacks
  'Mailbox'() { const t = table(), f = t.put(0, 'Mailbox'), n = t.r[0].hand.length; while (t.S.f.includes(f) && t.S.day === 1) t.go({ do: 'pass' }); assert.ok(!t.S.f.includes(f)); is(t.r[0].hand.length, n + 1 + 4);
    const u = table(), g = u.put(0, 'Mailbox'), x = u.put(1, 'Pigeon'); u.clash([g], [x]); const m = u.r[0].hand.length; u.hex(1, 'You Can Leave Now'); assert.ok(!u.S.f.includes(g)); is(u.r[0].hand.length, m + 1); },
  'Porch Moth'() { const t = table(), m = t.put(0, 'Porch Moth'); is(pw(t.S, m), 2); for (let i = 0; i < 4; i++) t.put(i % 2, 'Pigeon', { tok: 1 }); is(pw(t.S, m), 5); },
  'Space Heater'() { const t = table(), h = t.put(0, 'Space Heater'); is(pw(t.S, h), 3); is(pw(t.S, h, [h], false), 5); t.clash([h]); is(total(t.S, 0), 5); },
  'Fire Inspector'() { const t = table(), a = t.put(0, 'Fire Inspector'), b = t.put(1, 'Pigeon'); t.clash([a]); is(b.tok, -1); },
  'Getaway Car'() { const t = table(), x = t.put(0, 'Pigeon', { up: false }), f = t.summon(0, 'Getaway Car'); is(f.up, true); is(x.up, true); },
  'Last Witness'() { const t = table(), w = t.put(0, 'Last Witness'), x = t.put(0, 'Moose', { bind: ['pip'] }); done.add(w.n); t.day(); assert.ok(!t.S.f.includes(w)); is(x.bind.length, 2); },
  'Lonely Swan'() { const t = table(), f = t.put(0, 'Lonely Swan', { bind: ['pip'] }); is(pw(t.S, f), 4); f.bind.push('pip'); is(pw(t.S, f), 7); },
  'Jilted Groom'() { const t = table(), g = t.put(1, 'Jilted Groom', { bind: ['pip'] }), a = t.put(0, 'Fire Inspector'); t.clash([a], [g]); is(g.tok, 0); t.hex(0, 'Take a Walk'); assert.ok(t.S.clash.def.includes(g.id) && g.up); t.end(); },
  'The Matchmaker'() { const t = table(), l = [t.put(0, 'Pigeon'), t.put(0, 'Moose')]; t.summon(0, 'The Matchmaker'); assert.deepEqual(l.map((f) => f.bind.length), [1, 1]); },
  'Vending Machine'() { const t = table(); t.put(0, 'Vending Machine', { bind: ['pip'] }); t.day(); is(t.r[0].hand.length, 5); },
  'Slot Machine'() { for (const [n, k] of [['Spit', 11], ['Beast Rune', 6]]) { const t = table(), f = t.put(0, 'Slot Machine'); t.give(0, n, 'top'); t.clash([f]); is(total(t.S, 0), k); is(t.r[0].gr.length, 1); } },
  'Secondhand Smoke'() { const t = table(), b = t.put(1, 'Pigeon'); t.put(0, 'Secondhand Smoke'); const a = t.put(0, 'Fire Inspector'); t.clash([a]); is(b.tok, -1); is(t.r[0].hand.length, 1); },
  'The Bartender'() { const t = table(), l = [t.put(1, 'Pigeon'), t.put(1, 'Moose')]; t.summon(0, 'The Bartender', { 'The Bartender': (d) => d.from }); assert.deepEqual(l.map((f) => f.tok), [-1, -1]); },
  'Tapeworm'() { const t = table(), b = t.put(1, 'Moose', { bind: ['pip'] }); t.put(0, 'Tapeworm'); t.day(); assert.ok(!t.S.f.includes(b)); },
  'House Guest'() { const t = table(); t.bodies(1, 3, 'hand'); t.summon(0, 'House Guest'); is(t.r[1].hand.length, 2); is(t.r[1].disc.length, 1); },
  'Bathroom Scale'() { const t = table(), f = t.put(0, 'Bathroom Scale'); is(pw(t.S, f), 9); t.bodies(1, 4); is(pw(t.S, f), 6); },
  'The Dentist'() { const t = table(), l = [t.put(1, 'Pigeon', { bind: ['pip', 'pip'] }), t.put(1, 'Moose', { bind: ['pip'] })]; t.summon(0, 'The Dentist'); assert.deepEqual(l.map((f) => f.bind.length), [1, 0]); },
  'Homing Pigeon'() { const t = table(), f = t.summon(0, 'Homing Pigeon'); is(t.r[0].hand.length, 1); assert.ok(guards(f)); },
  'Shopping Cart'() { const t = table(), f = t.put(0, 'Shopping Cart'); t.clash([f]); t.end(); assert.ok(f.up); const u = table(), a = u.put(0, 'Pigeon'), c = u.put(1, 'Shopping Cart'); u.clash([a], [c]); u.end(); is(c.up, false); },
  'Hitchhiker'() { const t = table(), f = t.put(0, 'Hitchhiker'), x = t.put(0, 'Space Heater', { up: false }); t.put(0, 'Moose'); t.clash([f]); assert.deepEqual(t.S.clash.atk, [f.id, x.id]); is(total(t.S, 0), 13); },
  'The Bus Driver'() { const t = table(), l = [t.put(0, 'Pigeon', { up: false }), t.put(0, 'Moose', { up: false })]; t.summon(0, 'The Bus Driver'); assert.ok(l.every((x) => x.up)); },
  'Magpie'() { const t = table(); t.summon(0, 'Magpie'); is(t.r[0].gr.length, 2); },
  'Piggy Bank'() { const t = table(); t.put(0, 'Piggy Bank'); t.day(); is(t.r[0].hand.length, 1 + 4); },
  'The Previous Owner'() { const t = table(); t.put(0, 'The Previous Owner', { bind: ['pip'] }); t.bodies(0, 2); t.day(); is(t.r[0].gr.length, 2); is(t.r[0].hand.length, 5); },
  'The Auctioneer'() { const t = table(); t.bodies(0, 3); const f = t.summon(0, 'The Auctioneer', { 'The Auctioneer': (d) => d.from.slice(0, 2) }); is(f.bind.length, 2); is(t.r[0].gr.length, 1); },
  'Night Owl'() { const t = table(), a = t.put(0, 'Pigeon'), o = t.put(1, 'Night Owl', { up: false }); t.clash([a], [o]); is(total(t.S, 1), 3); assert.ok(guards(o)); },
  'White Noise Machine'() { const t = table(), b = t.put(1, 'Moose', { up: false, bind: ['pip', 'pip'] }); t.summon(0, 'White Noise Machine'); t.day(); is(b.up, false); t.day(); is(b.up, true); },
  'Night Nurse'() { const t = table(), x = t.put(0, 'Moose', { up: false }); t.summon(0, 'Night Nurse'); assert.ok(x.up); },
  'Monster Under the Bed'() { const t = table(), f = t.put(0, 'Monster Under the Bed'), b = t.put(1, 'Moose'); t.clash([f]); is(b.up, false); is(t.g.d.k, 'act'); },
  'Imaginary Friend'() { const t = table(); t.put(0, 'Moose'); const f = t.summon(0, 'Imaginary Friend'); is(pw(t.S, f), 9); t.day(); assert.ok(!t.S.f.includes(f)); },
  'Cuckoo'() { const t = table(), a = t.put(0, 'Buzzer Panel'), b = t.put(0, 'Cuckoo'), c = t.put(0, 'Dumpster'); is(pw(t.S, a, [a, b]), C['Buzzer Panel'].power + 2); void c; },
  'Phone Book'() { const t = table(); const f = t.summon(0, 'Phone Book', { 'Phone Book': (d) => d.from.filter((i) => C[t.S.name[i]].t === 'hex').slice(0, 1) }); assert.ok(f); is(t.r[0].hand.length, 1); is(C[t.S.name[t.r[0].hand[0]]].t, 'hex'); },
  'The City Clerk'() { const t = table(), b = t.put(1, 'Pigeon'), m = t.put(1, 'Moose'), g = t.put(1, 'Dumpster'); t.summon(0, 'The City Clerk', { 'The City Clerk': 'Beast' }); assert.deepEqual([b.up, m.up, g.up], [false, false, true]); },
  'Hedgehog'() { const t = table(), f = t.put(0, 'Hedgehog'); t.ward(0, 'Deadbolt', 0); t.ward(0, 'Deadbolt', 2); is(pw(t.S, f), 7); },
  'Garden Gnome'() { const t = table(); assert.deepEqual(costs(t.S, 1, 'Deadbolt'), [1, 1]); t.put(1, 'Garden Gnome'); assert.deepEqual(costs(t.S, 1, 'Deadbolt'), [0, 0]); },
  'The Old Caretaker'() { const t = table(), a = t.put(0, 'Pigeon'); t.put(1, 'The Old Caretaker'); t.clash([a]); t.flip('Do Not Enter'); is(t.r[1].hand.length, 1); },
  'The Locksmith'() { const t = table(); t.ward(1, 'Deadbolt', 1); t.summon(0, 'The Locksmith'); is(t.r[1].wards[1], null); is(t.r[1].disc.length, 1); },
  'Pigeon'() { const t = table(); is(pw(t.S, t.put(0, 'Pigeon')), 2); }, 'The Intern'() { const t = table(); is(pw(t.S, t.put(0, 'The Intern')), 2); }, 'Moose'() { const t = table(); is(pw(t.S, t.put(0, 'Moose')), 9); },
  'The Understudy'() { const t = table(), a = t.put(0, 'Pigeon'), u = t.put(1, 'The Understudy', { up: false }), m = t.put(1, 'Moose', { up: false }); t.go({ do: 'clash', f: [a.id], sin: 'Love' }); is(t.g.d.k, 'block'); is(t.g.d.who, 1); assert.deepEqual(t.g.d.from, [u.id]); void m; t.go({ f: [u.id] }); is(total(t.S, 1), 2); },
  'Old Roommate'() { const t = table(), a = t.put(0, 'Old Roommate'), b = t.put(0, 'Pigeon'); is(pw(t.S, a, [a, b]), 5); assert.ok(company(a)); },
  'School Bus'() { const t = table(), a = t.put(0, 'Pigeon'), u = t.put(1, 'School Bus', { up: false }); t.clash([a], [u]); is(total(t.S, 1), 7); },
  // ----- generics that help each other
  'Goldfish'() { const t = table(), g = t.put(0, 'Goldfish'), l = [t.put(0, 'Pigeon'), t.put(0, 'Moose'), t.put(0, 'Porch Moth')]; is(pw(t.S, g), 2); is(pw(t.S, g, [g, ...l]), 4); is(pw(t.S, g, [g, l[2]]), 2); assert.ok(company(g)); const m = [t.put(0, 'Pigeon'), t.put(0, 'Pigeon')]; is(pw(t.S, g, [g, ...l, ...m]), 5); },
  'Folding Chair'() { const t = table(), a = t.put(0, 'Pigeon'), c = t.put(1, 'Folding Chair', { up: false }); t.clash([a], [c]); is(total(t.S, 1), 6); is(pw(t.S, c), 4); },
  'Night Guard'() { const t = table(), f = t.summon(0, 'Night Guard'); is(t.r[0].hand.length, 1); assert.ok(company(f)); },
  'Soup Kitchen Cook'() { const t = table(), l = [t.put(0, 'Pigeon'), t.put(0, 'Moose'), t.put(0, 'Porch Moth')]; const f = t.summon(0, 'Soup Kitchen Cook', { 'Soup Kitchen Cook': (d) => { assert.deepEqual(d.from, [l[0].id, l[1].id]); return d.from; } }); assert.deepEqual([...l, f].map((x) => x.bind.length), [1, 1, 0, 0]); },
  'Group Photo'() { const t = table(), f = t.put(0, 'Group Photo'); is(pw(t.S, f), 6); t.put(0, 'Pigeon'); is(pw(t.S, f), 7); t.put(0, 'Moose'); is(pw(t.S, f), 7); t.put(0, 'Dumpster'); is(pw(t.S, f), 8); t.put(1, 'The Intern'); is(pw(t.S, f), 8); },
  'Funeral Band'() { const t = table(), b = t.put(0, 'Funeral Band'), p = t.put(0, 'Pigeon'), m = t.put(0, 'Porch Moth'), s = [b, p, m]; assert.deepEqual(s.map((f) => pw(t.S, f, s)), [4, 3, 2]); assert.ok(company(b)); },
  'And Another Thing'() { const t = table(), a = t.put(0, 'Pigeon'), b = t.put(1, 'Porch Moth'); t.clash([a], [b]); is(t.hex(0, 'And Another Thing'), 3); is(t.hex(1, 'And Another Thing'), 1); },
  'We All Think So'() { const t = table(), l = [1, 2, 3, 4, 5].map(() => t.put(0, 'Pigeon')), m = t.put(1, 'Porch Moth'), x = t.put(1, 'Moose'); t.clash(l, [m, x]); is(t.hex(0, 'We All Think So'), 5); is(t.hex(1, 'We All Think So'), 2); },
  'Ask Anybody'() { const t = table(), a = t.put(0, 'Dumpster'), b = t.put(0, 'Porch Moth'); t.clash([a, b]); t.hex(0, 'Ask Anybody'); is(a.tok, 1); is(b.tok, 0); },
  'Same Time Tomorrow'() { const t = table(), a = t.put(0, 'Moose'), b = t.put(0, 'Porch Moth'); t.clash([a, b]); t.hex(0, 'Same Time Tomorrow'); t.end(); is(a.up, true); is(b.up, false); },
  'I Can Wait'() { const t = table(), a = t.put(0, 'Moose'), b = t.put(0, 'Porch Moth'); t.bodies(0, 1, 'hand'); const c = t.r[0].hand[0]; t.clash([b]); t.hex(0, 'I Can Wait'); assert.deepEqual(a.bind, [c]); assert.ok(!t.r[0].gr.includes(c)); is(t.r[0].hand.length, 1); },
  'Moss’s Jacket'() { const t = table(), f = t.put(0, 'Moose'); t.put(0, 'Pigeon'); t.put(0, 'Porch Moth'); t.put(0, 'Pigeon'); t.charm('Moss’s Jacket', f); is(pw(t.S, f), 12); for (let i = 0; i < 4; i++) t.put(0, 'Pigeon'); is(pw(t.S, f), 13); },
  'Packed Lunch'() { const t = table(), a = t.put(0, 'Moose'), b = t.put(0, 'Porch Moth'); t.charm('Packed Lunch', a); is(a.bind.length, 2); t.go({ do: 'pass' }); t.charm('Packed Lunch', b); is(b.bind.length, 1); },
  'Neighbourhood Watch'() { const t = table(), a = t.put(0, 'Moose'); t.put(1, 'Pigeon'); t.put(1, 'Moose', { up: false }); t.put(1, 'Porch Moth'); t.put(1, 'Pigeon'); t.clash([a]); is(t.flip('Neighbourhood Watch'), 4); },
  // ----- hexes
  'Right Now'() { const t = table(), a = t.put(0, 'Pigeon'); t.clash([a]); is(t.hex(0, 'Right Now'), 3); is(t.hex(1, 'Right Now'), 1); },
  'Say That Again'() { const t = table(), a = t.put(0, 'Pigeon'); t.clash([a]); is(t.hex(0, 'Say That Again'), 1); is(t.hex(0, 'Say That Again'), 4); },
  'Burned Bridges'() { const t = table(), a = t.put(0, 'Pigeon', { bind: ['pip'] }), b = t.put(1, 'Moose', { bind: ['pip', 'pip'] }); t.clash([a], [b]); t.hex(0, 'Burned Bridges'); is(a.bind.length, 0); is(b.bind.length, 1); },
  'I’m Not Even Mad'() { const t = table(), a = t.put(0, 'Pigeon'); t.clash([a]); is(t.hex(1, 'I’m Not Even Mad'), 1); t.S.p[1].lost = true; is(t.hex(1, 'I’m Not Even Mad'), 4); },
  'Pinky Swear'() { const t = table(), a = t.put(0, 'Pigeon', { bind: ['pip', 'pip'] }); t.clash([a]); is(t.hex(0, 'Pinky Swear'), 3); },
  'You and Me, Outside'() { const t = table(), a = t.put(0, 'Moose'), b = t.put(1, 'Pigeon'); t.clash([a], [b]); is(t.hex(0, 'You and Me, Outside'), 4); is(t.hex(1, 'You and Me, Outside'), 1); },
  'We Had a Deal'() { const t = table(), a = t.put(0, 'Pigeon'); t.clash([a]); t.hex(0, 'We Had a Deal'); const [h, r] = C['Whatever'].cost; assert.deepEqual(costs(t.S, 1, 'Whatever'), [h, r + 1]); t.hex(1, 'Whatever'); assert.deepEqual(costs(t.S, 1, 'Whatever'), [h, r]); },
  'Over My Dead Body'() { const t = table(), a = t.put(0, 'Moose'); t.clash([a]); t.hex(1, 'Over My Dead Body'); const n = t.r[1].hand.length; t.end(); is(t.r[1].hand.length, n + 3); },
  'Make It a Double'() { const t = table(), a = t.put(0, 'Pigeon'); t.clash([a]); is(t.hex(0, 'Make It a Double'), 1); t.hex(1, 'Whatever'); is(t.hex(0, 'Make It a Double'), 2); },
  'Acquired Taste'() { const t = table(), a = t.put(0, 'Pigeon'); t.clash([a]); t.bodies(0, 4, 'hand'); is(t.hex(0, 'Acquired Taste', { 'Acquired Taste': (d) => d.from.slice(0, 3) }), 5); is(t.r[0].gr.length, 3); },
  'Trial and Error'() { const t = table(), a = t.put(0, 'Pigeon'); t.clash([a]); const d = t.r[0].deck.length; t.hex(0, 'Trial and Error'); is(t.r[0].hand.length, 1); is(t.r[0].deck.length, d - 1); },
  'Gone Off'() { const t = table(), a = t.put(0, 'Pigeon'), b = t.put(1, 'Moose', { tok: -1 }); t.clash([a], [b]); is(t.hex(0, 'Gone Off'), 4); },
  'You Owe Me'() { const t = table(), a = t.put(0, 'Pigeon'); t.put(1, 'Moose'); t.put(1, 'Moose', { bind: ['pip'] }); t.clash([a]); is(t.hex(0, 'You Owe Me'), 2); },
  'Cry About It'() { const t = table(), a = t.put(0, 'Pigeon'); t.bodies(1, 2, 'hand'); t.clash([a]); t.hex(0, 'Cry About It'); is(t.r[1].hand.length, 1); },
  'Running on Empty'() { const t = table(), a = t.put(0, 'Pigeon'); t.clash([a]); is(t.hex(0, 'Running on Empty'), 4); t.bodies(1, 3); is(t.hex(0, 'Running on Empty'), 1); },
  'You Can Leave Now'() { const t = table(), a = t.put(0, 'Pigeon'), b = t.put(1, 'Moose'); t.clash([a], [b]); t.hex(0, 'You Can Leave Now'); assert.ok(!t.S.f.includes(b)); is(total(t.S, 1), 0); is(t.r[1].fdeck.at(-1), b.id); },
  'Cut in Line'() { const t = table(), a = t.put(0, 'Pigeon'), b = t.put(0, 'Moose'); t.put(0, 'Moose', { up: false }); t.clash([a]); is(t.hex(0, 'Cut in Line'), 11); assert.deepEqual(t.S.clash.atk, [a.id, b.id]); },
  'Keep Moving'() { const t = table(), b = t.put(0, 'Moose'); t.summon(0, 'Pigeon'); t.go({ do: 'pass' }); t.clash([b]); is(t.hex(0, 'Keep Moving'), 3); is(t.hex(1, 'Keep Moving'), 1); },
  'Take a Walk'() { const t = table(), a = t.put(0, 'Pigeon'), b = t.put(1, 'Moose'); t.clash([a], [b]); t.hex(0, 'Take a Walk'); assert.ok(!b.up && !t.S.clash.def.length); is(total(t.S, 1), 0); },
  'Tag, You’re It'() { const t = table(), old = t.put(0, 'Moose'), a = t.summon(0, 'Pigeon'); t.go({ do: 'pass' }); t.clash([old]); t.hex(0, 'Tag, You’re It', { 'Tag, You’re It': (d) => { assert.deepEqual(d.from, [a.id]); return d.from; } }); is(a.tok, 1); },
  'Finders Keepers'() { const t = table(), a = t.put(0, 'Pigeon'); t.clash([a]); t.hex(0, 'Finders Keepers'); is(t.r[0].hand.length, 1); },
  'I Had It First'() { const t = table(), a = t.put(0, 'Pigeon'); t.clash([a]); is(t.hex(0, 'I Had It First'), 1); t.bodies(0, 1); is(t.hex(0, 'I Had It First'), 3); },
  'It Might Be Useful'() { const t = table(), a = t.put(0, 'Pigeon'); t.bodies(0, 5, 'disc'); t.clash([a]); t.hex(0, 'It Might Be Useful', { 'It Might Be Useful': (d) => d.from.slice(0, 3) }); is(t.r[0].gr.length, 3); is(t.r[0].disc.length, 3); },
  'Everything Must Go'() { const t = table(), a = t.put(0, 'Pigeon'); t.bodies(0, 9); t.clash([a]); is(t.hex(0, 'Everything Must Go'), 5); is(t.r[0].gr.length, 0); },
  'Shh'() { const t = table(), a = t.put(0, 'Pigeon'); t.clash([a]); t.hex(0, 'Shh'); const c = t.give(1, 'Spit'); is(t.g.d.who, 1); assert.ok(t.g.submit({ do: 'hex', c, pay: [], pip: 1 }).error); },
  'It Was Just a Dream'() { const t = table(), a = t.put(0, 'Pigeon'); t.clash([a]); t.hex(1, 'Everything I Never Said'); is(total(t.S, 1), 4); t.hex(0, 'It Was Just a Dream'); is(total(t.S, 1), 0); },
  'Heavy Eyelids'() { const t = table(), a = t.put(0, 'Pigeon'); for (let i = 0; i < 4; i++) t.put(1, 'Moose', { up: false }); t.clash([a]); is(t.hex(0, 'Heavy Eyelids'), 4); },
  'Sleep on It'() { const t = table(), a = t.put(0, 'Moose'), b = t.put(1, 'Pigeon'); t.clash([a], [b]); t.hex(1, 'Sleep on It'); t.end(); assert.ok(b.up && !a.up); },
  'I Know What You Did'() { const t = table(), a = t.put(0, 'Pigeon'); t.bodies(1, 2, 'hand'); t.give(1, 'Beast Rune'); t.clash([a]); is(t.hex(0, 'I Know What You Did', { 'I Know What You Did': (d) => (d.type === 'look' ? [] : [0]) }), 3); is(t.r[1].hand.length, 3); },
  'Don’t Call Me That'() { const t = table(), a = t.put(0, 'Pigeon'), l = [t.put(1, 'Moose'), t.put(1, 'Pigeon'), t.put(1, 'Dumpster')]; t.clash([a], l); t.hex(0, 'Don’t Call Me That', { 'Don’t Call Me That': 'Beast' }); assert.deepEqual(l.map((f) => f.tok), [-1, -1, 0]); },
  'Runs in the Family'() { const t = table(), l = [t.put(0, 'Moose'), t.put(0, 'Pigeon'), t.put(0, 'Moss’s Dog')]; t.clash(l); is(t.hex(0, 'Runs in the Family'), 5); },
  'I’d Know It Anywhere'() { const t = table(), a = t.put(0, 'Pigeon'); t.clash([a]); t.hex(0, 'I’d Know It Anywhere', { 'I’d Know It Anywhere': (d) => d.from.filter((i) => C[t.S.name[i]].t === 'rune').slice(0, 1) }); is(C[t.S.name[t.r[0].hand[0]]].t, 'rune'); },
  'Plan B'() { const t = table(), a = t.put(0, 'Pigeon'); t.clash([a]); is(t.hex(0, 'Plan B'), 1); t.ward(0, 'Deadbolt'); is(t.hex(0, 'Plan B'), 6); is(t.r[0].wards[0], null); },
  'Peel It Off'() { const t = table(), a = t.put(0, 'Pigeon'); t.ward(1, 'Deadbolt'); t.clash([a]); t.hex(0, 'Peel It Off'); is(t.r[1].wards[0], null); },
  'Good as New'() { const t = table(), a = t.put(0, 'Pigeon'); t.give(0, 'Deadbolt', 'disc'); t.clash([a]); t.hex(0, 'Good as New'); is(t.S.name[t.r[0].wards[0]], 'Deadbolt'); },
  'Measure Twice'() { const t = table(), a = t.put(0, 'Pigeon'); t.clash([a]); is(t.hex(0, 'Measure Twice'), 1); is(t.hex(0, 'Whatever'), 4); is(t.hex(0, 'Whatever'), 1); },
  'Fire Drill'() { const t = table(), a = t.put(0, 'Moose'), b = t.put(0, 'Pigeon', { up: false }); t.clash([a]); t.hex(0, 'Fire Drill'); is(b.up, false); t.end({ 'Fire Drill': (d) => { assert.deepEqual(d.from, [a.id, b.id]); return [b.id]; } }); assert.ok(b.up && !a.up); },
  'Back Me Up'() { const t = table(), a = t.put(0, 'Pigeon'); t.put(0, 'Moose', { up: false }); const b = t.put(0, 'Dumpster', { up: false, bind: ['pip'] }); t.clash([a]); t.hex(0, 'Back Me Up'); assert.deepEqual(t.S.clash.atk, [a.id, b.id]); },
  'Blood in the Water'() { for (const bind of [[], ['pip']]) { const t = table(), a = t.put(0, 'Pigeon'), b = t.put(0, 'Moose', { up: false }), d = t.put(1, 'Dumpster', { bind }); t.clash([a], [d]); t.hex(0, 'Blood in the Water'); is(t.S.clash.atk.includes(b.id), !bind.length); } },
  'Rude Awakening'() { const t = table(), a = t.put(0, 'Moose'); t.clash([a]); t.hex(0, 'Rude Awakening'); t.end(); assert.ok(a.up); },
  'Speak of the Devil'() { const t = table(), a = t.put(0, 'Pigeon'), b = t.put(0, 'Moose', { up: false }); t.put(0, 'Dumpster', { up: false }); t.clash([a]); t.hex(0, 'Speak of the Devil'); assert.deepEqual(t.S.clash.atk, [a.id, b.id]); },
  'Whatever'() { const t = table(), a = t.put(0, 'Pigeon'); t.clash([a]); t.hex(0, 'Whatever'); is(t.r[0].hand.length, 1); },
  'Make Me'() { const t = table(), a = t.put(0, 'Pigeon'); t.clash([a]); is(t.hex(1, 'Make Me'), 4); is(t.hex(0, 'Make Me'), 2); },
  'The Last Word'() { const t = table(), a = t.put(0, 'Pigeon'); t.clash([a]); is(t.hex(0, 'The Last Word'), 4); t.bodies(0, 1, 'hand'); is(t.hex(0, 'The Last Word'), 1); },
  'Double Dare'() { const t = table(), a = t.put(0, 'Moose'); t.clash([a]); t.hex(1, 'Double Dare'); t.end(); is(t.r[1].prize.length, 3); const u = table(), b = u.put(0, 'Moose'); u.r[1].prize.length = 1; u.clash([b]); u.hex(0, 'Double Dare'); u.end(); is(u.S.win, 0); },
  // ----- charms
  'Matchbook'() { const t = table(), f = t.put(0, 'Moose'); t.charm('Matchbook', f); is(f.tok, 1); },
  'Lit Fuse'() { const t = table(), f = t.put(0, 'Moose', { bind: ['pip', 'pip'] }); t.charm('Lit Fuse', f); is(pw(t.S, f), 13); t.day(); assert.ok(!t.S.f.includes(f)); },
  'Friendship Bracelet'() { const t = table(), a = t.put(0, 'Moose'), b = t.put(0, 'Pigeon'); t.charm('Friendship Bracelet', a); t.go({ do: 'pass' }); t.clash([a, b]); t.end(); assert.ok(a.up && !b.up); },
  'Heavy Locket'() { const t = table(), f = t.put(0, 'Moose', { bind: ['pip', 'pip', 'pip', 'pip'] }); t.charm('Heavy Locket', f); is(pw(t.S, f), 12); },
  'Side Effects'() { const t = table(), f = t.put(0, 'Moose', { bind: ['pip'] }); t.charm('Side Effects', f); is(pw(t.S, f), 12); t.day(); assert.ok(!t.S.f.includes(f)); },
  'Snake Oil'() { const t = table(), f = t.put(1, 'Moose'); t.charm('Snake Oil', f); is(pw(t.S, f), 7); is(t.r[0].hand.length, 1); },
  'Price on Your Head'() { const t = table(), f = t.put(1, 'Moose'), n = t.r[0].deck.length; t.charm('Price on Your Head', f); is(pw(t.S, f), 8); t.go({ do: 'pass' }); while (t.S.day === 1) t.go({ do: 'pass' }); assert.ok(t.S.log.some((l) => l.t.startsWith('Price on Your Head'))); void n; },
  'Baby Tooth'() { const t = table(), f = t.put(0, 'Moose'), b = t.put(1, 'Pigeon', { bind: ['pip'] }); t.charm('Baby Tooth', f); t.go({ do: 'pass' }); t.clash([f]); t.end(); is(b.bind.length, 0); },
  'Bus Pass'() { const t = table(), f = t.put(0, 'Moose'); t.charm('Bus Pass', f); t.go({ do: 'pass' }); t.clash([f]); t.end(); assert.ok(f.up); },
  'Walkie-Talkie'() { const t = table(), f = t.put(0, 'Moose'), o = [1, 2, 3, 4].map(() => t.put(0, 'Pigeon')); t.charm('Walkie-Talkie', f); is(pw(t.S, f), 10); is(pw(t.S, f, [f], false), 13); is(pw(t.S, f, [f, o[0], o[1]], false), 12); },
  'Tote Bag'() { const t = table(), f = t.put(0, 'Moose'); t.bodies(0, 2); t.charm('Tote Bag', f); is(f.bind.length, 2); is(t.r[0].gr.length, 0); },
  'Fat Wallet'() { const t = table(), f = t.put(0, 'Moose'); t.charm('Fat Wallet', f); t.go({ do: 'pass' }); const n = t.r[0].hand.length; t.clash([f]); t.end(); is(t.r[0].hand.length, n + 3 + 1); },
  'Strong Coffee'() { const t = table(), f = t.put(0, 'Moose', { up: false }); t.charm('Strong Coffee', f); assert.ok(f.up); },
  'Weighted Blanket'() { const t = table(), f = t.put(1, 'Moose', { up: false, bind: ['pip'] }); t.charm('Weighted Blanket', f); t.day(); is(f.up, false); },
  'Employee of the Month'() { for (const n of ['Pigeon', 'Dumpster']) { const t = table(), f = t.put(0, 'Moose'); t.put(0, n); t.charm('Employee of the Month', f); is(f.tok, n === 'Pigeon' ? 0 : 1); } },
  'Monogram'() { const t = table(), f = t.put(0, 'Moose'); t.put(0, 'Pigeon'); t.put(0, 'Dumpster'); t.charm('Monogram', f); is(pw(t.S, f), 11); },
  'House Key'() { const t = table(), f = t.put(0, 'Moose'); t.ward(0, 'Deadbolt'); t.charm('House Key', f); is(pw(t.S, f), 11); },
  'Carpool'() { const t = table(), f = t.put(0, 'Moose', { up: false }); t.charm('Carpool', f); is(f.up, false); t.summon(0, 'Pigeon'); is(f.up, true); },
  'Energy Drink'() { const t = table(), f = t.put(0, 'Moose', { up: false }); t.charm('Energy Drink', f); assert.ok(f.up); },
  'Tool Belt'() { const t = table(), f = t.put(0, 'Moose'); t.give(0, 'Deadbolt'); t.charm('Tool Belt', f, { 'Tool Belt': (d) => (d.type === 'ward' ? d.from.filter((i) => C[t.S.name[i]].t === 'ward').slice(0, 1) : [0]) }); is(t.r[0].wards.filter((w) => w !== null).length, 1); },
  'Wool Scarf'() { const t = table(), f = t.put(0, 'Moose'), c = t.charm('Wool Scarf', f); t.day(); assert.ok(t.r[0].hand.includes(c)); },
  'Spare Key'() { const t = table(), a = t.put(0, 'Pigeon'), m = t.wear(t.put(1, 'Moose', { up: false }), 'Spare Key'); done.add('Spare Key'); t.clash([a], [m]); is(total(t.S, 1), 10); },
  'Kick Me Sign'() { const t = table(), a = t.put(0, 'Moose'), b = t.put(1, 'Pigeon'); t.charm('Kick Me Sign', b); t.go({ do: 'pass' }); t.clash([a], [b]); t.end(); assert.ok(t.S.log.some((l) => l.p === 0 && l.t.startsWith('Kick Me Sign'))); },
  // ----- wards: p1 flips them
  'Hot Doorknob'() { const t = table(), a = t.put(0, 'Moose'); t.clash([a]); t.flip('Hot Doorknob'); is(a.tok, -1); },
  'Smoke Alarm'() { const t = table(), a = t.put(0, 'Moose'), b = t.put(1, 'Pigeon'); t.clash([a], [b]); is(t.flip('Smoke Alarm'), 3); },
  'Chaperone'() { const t = table(), a = t.put(0, 'Moose'), l = [t.put(1, 'Pigeon'), t.put(1, 'Pigeon')]; t.clash([a], l); is(t.flip('Chaperone'), 4); },
  'Deadbolt'() { const t = table(), a = t.put(0, 'Moose'); t.clash([a]); is(t.flip('Deadbolt'), 5); },
  'Spiked Punch'() { const t = table(), l = [t.put(0, 'Moose'), t.put(0, 'Pigeon')]; t.clash(l); t.flip('Spiked Punch'); assert.deepEqual(l.map((f) => f.tok), [-1, -1]); },
  'Shake Well'() { const t = table(), a = t.put(0, 'Moose'); t.clash([a]); t.hex(0, 'Everything I Never Said'); is(t.flip('Shake Well'), 5); },
  'Flypaper'() { const t = table(), a = t.put(0, 'Moose', { bind: ['pip', 'pip'] }); t.clash([a]); t.flip('Flypaper'); t.end(); t.day(); is(a.up, false); },
  'Final Notice'() { const t = table(), a = t.put(0, 'Moose'); t.bodies(0, 4); t.clash([a]); t.flip('Final Notice', { 'Final Notice': (d) => d.from.slice(0, 3) }); is(t.r[0].gr.length, 1); },
  'Revolving Door'() { const t = table(), a = t.put(0, 'Moose'); t.put(1, 'Pigeon', { up: false }); t.clash([a]); is(t.flip('Revolving Door'), 2); },
  'Road Closed'() { const t = table(), a = t.put(0, 'Moose'); t.clash([a]); t.flip('Road Closed'); t.end(); assert.ok(t.S.result.tie && t.S.sins.Love.up); is(t.S.sins.Love.n, 1); is(t.r[1].prize.length, 5); },
  'Swear Jar'() { const t = table(), a = t.put(0, 'Moose', { bind: Array(9).fill('pip') }); t.ward(1, 'Swear Jar'); t.day(); t.day(); while (t.g.d.who !== 0) t.go({ do: 'pass' }); t.clash([a]); while (t.g.d.who !== 1) t.pass(); const n = t.r[1].hand.length; is(t.flip('Swear Jar'), 3); is(t.r[1].hand.length, n + 2); },
  'Packing Peanuts'() { const t = table(), a = t.put(0, 'Moose'); t.bodies(1, 3); t.clash([a]); t.flip('Packing Peanuts', { 'Packing Peanuts': (d) => d.from.slice(0, 2) }); is(t.r[1].hand.length, 2); },
  'Lullaby'() { const t = table(), a = t.put(0, 'Moose'), b = t.put(0, 'Pigeon'); t.clash([a, b]); t.flip('Lullaby', { Lullaby: a.id }); is(total(t.S, 0), 2); },
  'Bad Dream'() { const t = table(), a = t.put(0, 'Moose'), b = t.put(0, 'Pigeon'); t.clash([a]); t.flip('Bad Dream'); is(b.up, false); is(a.up, true); },
  'Restraining Order'() { const t = table(), l = [t.put(0, 'Moose'), t.put(0, 'Pigeon'), t.put(0, 'Dumpster')]; t.clash(l); t.flip('Restraining Order', { 'Restraining Order': 'Beast' }); is(total(t.S, 0), pw(t.S, l[2])); },
  'Doorbell Camera'() { const t = table(), a = t.put(0, 'Moose'); t.give(0, 'Beast Rune'); t.give(0, 'Spit'); t.clash([a]); t.flip('Doorbell Camera'); is(t.r[0].hand.length, 1); is(t.S.name[t.r[0].hand[0]], 'Beast Rune'); },
  'Wet Paint'() { const t = table(), a = t.put(0, 'Moose'); t.clash([a]); is(t.flip('Wet Paint', {}, 0), 2); is(t.flip('Wet Paint', {}, 1), 5); },
  'Yard Sale'() { const t = table(), a = t.put(0, 'Moose'); t.put(1, 'Pigeon', { up: false }); t.bodies(1, 1); t.clash([a]); is(t.flip('Yard Sale'), 2); is(t.r[1].hand.length, 1); },
  'Welcome Mat'() { const t = table(), a = t.put(0, 'Moose'), b = t.put(1, 'Pigeon', { up: false }); t.clash([a]); t.flip('Welcome Mat'); t.end(); assert.ok(b.up); },
  'Tripwire'() { const t = table(), a = t.put(0, 'Moose'); t.ward(1, 'Deadbolt', 2); t.clash([a]); is(t.flip('Tripwire'), 7); assert.ok(t.r[1].wards.every((w) => w === null)); },
  'Who’s There?'() { const t = table(), a = t.put(0, 'Moose'); t.put(1, 'Dumpster', { up: false }); t.clash([a]); is(t.flip('Who’s There?'), C.Dumpster.power); },
  'Crossed Fingers'() { const t = table(), a = t.put(0, 'Moose'); t.clash([a]); assert.deepEqual(costs(t.S, 1, 'Crossed Fingers'), [0, 0]); is(t.flip('Crossed Fingers'), 1); },
  'Do Not Enter'() { const t = table(), a = t.put(0, 'Moose'); t.clash([a]); is(t.flip('Do Not Enter'), 4); },
  // ----- v0.17: four more familiars a school
  'Toaster'() { const t = table(), f = t.put(0, 'Toaster'); t.clash([f]); is(f.tok, 1); is(total(t.S, 0), 5); },
  'Fireflies'() { const t = table(), f = t.put(0, 'Fireflies'), k = t.r[0].hand.length; t.charm('Matchbook', f); is(f.tok, 1); is(t.r[0].hand.length, k + 1); },
  'Smoke Break'() { const t = table(), f = t.put(0, 'Smoke Break'), m = t.put(0, 'Moose'); is(pw(t.S, f), 4); f.tok = 1; is(pw(t.S, f), 6); m.tok = 1; is(pw(t.S, f), 8); assert.ok(guards(f)); },
  'The Line Cook'() { const t = table(), f = t.put(0, 'The Line Cook', B(3)), m = t.put(0, 'Moose', B(3)); t.day(); is(m.tok, 1); is(f.tok, 0); },
  'Ring Bear'() { const t = table(), f = t.put(0, 'Ring Bear', B(2)); is(pw(t.S, f), 5); f.bind.push('pip', 'pip'); is(pw(t.S, f), 6); },
  'Something Borrowed'() { for (const yes of [0, 1]) { const t = table(), f = t.put(0, 'Something Borrowed', B(2)); t.clash([f], [], { 'Something Borrowed': (d) => (yes ? d.from : []) }); is(total(t.S, 0), 5 + 4 * yes); is(f.bind.length, 2 - yes); } const t = table(), f = t.put(0, 'Something Borrowed'); t.clash([f]); is(total(t.S, 0), 5); },
  'The Best Man'() { const t = table(), m = t.put(0, 'Moose'); t.bodies(0, 2); t.summon(0, 'The Best Man'); is(m.bind.length, 1); is(t.r[0].gr.length, 1); },
  'Ball and Chain'() { const t = table(), f = t.summon(0, 'Ball and Chain'); is(f.bind.length, 2); },
  'Old Kettle'() { const t = table(), f = t.put(0, 'Old Kettle'), b = t.put(1, 'Moose'); is(pw(t.S, f), 3); b.tok = -1; is(pw(t.S, f), 5); },
  'Guinea Pig'() { const t = table(), f = t.put(0, 'Guinea Pig'); t.clash([f]); is(t.r[0].hand.length, 1); },
  'The Night Pharmacist'() { const t = table(), f = t.put(0, 'The Night Pharmacist'); t.bodies(0, 5, 'hand'); is(pw(t.S, f), 6); t.bodies(0, 5, 'hand'); is(pw(t.S, f), 7); },
  'Fumes'() { const t = table(); t.put(0, 'Fumes', B(3)); const b = t.put(1, 'Moose', B(3)); t.day(); is(b.tok, -1); },
  'Bedbug'() { const t = table(), f = t.put(0, 'Bedbug'), b = t.put(1, 'Moose', B(1)); is(pw(t.S, f), 5); b.bind = []; is(pw(t.S, f), 7); },
  'Toll Booth'() { const t = table(); t.put(0, 'Toll Booth', B(3)); t.bodies(1, 3); t.day(); is(t.r[1].gr.length, 1); },
  'Cold Spot'() { const t = table(), f = t.put(0, 'Cold Spot'), b = t.put(1, 'Moose', B(1)); t.clash([f]); is(b.bind.length, 0); },
  'The Debt Collector'() { const t = table(); for (let i = 0; i < 4; i++) t.put(1, 'Pigeon'); t.put(1, 'Moose', B(1)); t.summon(0, 'The Debt Collector'); is(t.r[0].hand.length, 3); },
  'Stray Cat'() { const t = table(), f = t.put(0, 'Stray Cat'); is(pw(t.S, f), 5); const g = t.summon(0, 'Stray Cat'); is(pw(t.S, g), 7); },
  'Escalator'() { const t = table(), e = t.put(0, 'Escalator', { up: false, bind: ['pip', 'pip'] }), m = t.put(0, 'Moose', { up: false }); t.summon(0, 'Pigeon', { Escalator: (d) => { assert.deepEqual(d.from, [e.id, m.id]); return []; } }); is(m.up, false); t.summon(0, 'Pigeon', { Escalator: () => [m.id] }); is(m.up, true); t.summon(0, 'Pigeon', { Escalator: () => assert.fail('twice in a round') }); is(e.up, false); },
  'Tailgater'() { const t = table(), f = t.put(0, 'Tailgater', { up: false }); t.summon(0, 'Pigeon'); is(f.up, true); },
  'The Bouncer'() { const t = table(), f = t.put(0, 'The Bouncer'), b = t.put(1, 'Moose'); t.clash([f]); is(b.up, false); is(t.g.d.k, 'act'); },
  'Junk Drawer'() { const t = table(); t.put(0, 'Junk Drawer', B(3)); t.day(); is(t.r[0].gr.length, 2); },
  'Dust'() { const t = table(), f = t.put(0, 'Dust'); t.bodies(0, 5); is(pw(t.S, f), 6); t.bodies(0, 9); is(pw(t.S, f), 8); },
  'The Estate Lawyer'() { const t = table(); t.bodies(0, 3, 'hand'); t.summon(0, 'The Estate Lawyer', { 'The Estate Lawyer': (d) => d.from.slice(0, 2) }); is(t.r[0].gr.length, 2); is(t.r[0].hand.length, 3); },
  'Pack Mule'() { const t = table(), f = t.put(0, 'Pack Mule'); t.clash([f]); is(t.r[0].gr.length, 2); },
  'The Babysitter'() { const t = table(), f = t.put(0, 'The Babysitter'), b = t.put(1, 'Moose'), c = t.put(1, 'Pigeon', { tok: 1 }); t.clash([f]); is(b.up, true); is(c.up, false); },
  'House Cat'() { const t = table(), f = t.put(0, 'House Cat'), b = t.put(1, 'Moose'); is(pw(t.S, f), 5); b.up = false; is(pw(t.S, f), 7); },
  'Music Box'() { const t = table(); t.put(0, 'Music Box', B(3)); const a = t.put(1, 'Moose', B(3)), b = t.put(1, 'Pigeon', B(3)); t.day(); is(a.up, true); is(b.up, false); },
  'The Graveyard Shift'() { const t = table(), f = t.put(0, 'The Graveyard Shift'); t.clash([f]); t.end(); is(f.up, true); const u = table(), a = u.put(0, 'Pigeon'), g = u.put(1, 'The Graveyard Shift'); u.clash([a], [g]); u.end(); is(g.up, false); },
  'Alley Cats'() { const t = table(), f = t.put(0, 'Alley Cats'); is(pw(t.S, f), 4); for (let i = 0; i < 2; i++) t.put(0, 'Moose'); t.put(0, 'Dumpster'); is(pw(t.S, f), 6); t.put(0, 'Alley Cats'); t.put(0, 'Alley Cats'); is(pw(t.S, f), 7); },
  'Echo'() { const t = table(); t.summon(0, 'Echo'); is(t.r[0].hand.length, 0); t.summon(0, 'Echo'); assert.ok(t.S.log.some((l) => l.t === 'Echo: {P} drew 2 cards.')); },
  'The Census Taker'() { const t = table(); t.put(0, 'Moose'); t.put(0, 'Dumpster'); t.summon(0, 'The Census Taker'); is(t.r[0].hand.length, 3); },
  'Filing Cabinet'() { const t = table(), f = t.put(0, 'Filing Cabinet'); is(pw(t.S, f), 6); t.put(0, 'Moose'); is(pw(t.S, f), 7); },
  'Rat in the Walls'() { const t = table(), id = t.give(0, 'Deadbolt', 'top'); t.summon(0, 'Rat in the Walls', { 'Rat in the Walls': id }); is(t.S.name[t.r[0].hand[0]], 'Deadbolt'); is(t.S.pub[t.r[0].hand[0]], false); },
  'Ghost Sign'() { const t = table(), a = t.put(0, 'Moose'), g = t.put(1, 'Ghost Sign'); t.clash([a]); t.flip('Deadbolt'); is(g.tok, 1); },
  'The Doorman'() { const t = table(), a = t.put(0, 'Moose'); t.put(1, 'The Doorman'); t.clash([a]); is(t.flip('Deadbolt'), 8); },
  'Billboard'() { const t = table(); t.put(0, 'Billboard', B(3)); const id = t.give(0, 'Deadbolt', 'disc'); t.day(); assert.ok(t.r[0].hand.includes(id)); },
};
for (const n of NEW) test(n, () => { assert.ok(T[n], 'nobody has checked ' + n); T[n](); });
const CHANGED = ['Moss’s Dog', 'Mailbox', 'The Dog Walker', 'Corner Spider', 'Undertow', 'Tow Truck', 'Counted Sheep', 'Reel It In', 'Snap Back', 'Short Leash', 'Slippers', 'Clothesline'];      // from the first hundred, changed later
for (const n of CHANGED) test(n, () => T[n]());
for (const n in T) if (!NEW.includes(n) && !CHANGED.includes(n)) test('gone: ' + n, () => assert.fail(n + ' isn’t a card any more'));
// ----- heroes
const H = {
  Wick(t) { const f = t.put(0, 'Moose'), g = t.put(0, 'Pigeon'); t.charm('Matchbook', f); is(t.r[0].hand.length, 2); t.go({ do: 'pass' }); t.charm('Matchbook', g); is(t.r[0].hand.length, 2); t.day(); is(t.r[0].hu, false); const u = table(); u.r[0].hero = 'Wick'; u.summon(0, 'Moose', {}, true); is(u.r[0].hand.length, 2); },
  Vesper(t) { t.r[0].circ.push({ id: 0, k: 'Beast', up: true }, { id: 0, k: 'Shade', up: true }); const f = t.give(0, 'Moose', 'fdeck'), g = t.give(0, 'Attic Ghost', 'fdeck'); t.go({ do: 'use', i: 0, f, pay: [], pip: costs(t.S, 0, 'Moose'), bind: [] }); is(t.r[0].hand.length, 0); t.go({ do: 'pass' }); t.go({ do: 'use', i: 1, f: g, pay: [], pip: costs(t.S, 0, 'Attic Ghost'), bind: [t.give(0, 'Spit')] }); is(t.r[0].hand.length, 1); },
  Sorrel(t) { const m = t.put(0, 'Moose'), a = t.put(1, 'Moose', { tok: 1 }); t.clash([m], [a]); t.pass(); const n = t.r[0].hand.length; t.hex(0, 'Water It Down'); is(a.tok, 0); is(t.r[0].hand.length, n + 2); t.hex(0, 'Water It Down'); is(a.tok, -1); is(t.r[0].hand.length, n + 2); },
  'Dr. Pell'(t) { const m = t.put(0, 'Moose'), l = [t.put(1, 'Pigeon'), t.put(1, 'Pigeon'), t.put(1, 'Pigeon', B(1))]; t.clash([m], [l[2]]); is(total(t.S, 0), 10); l[2].bind.push('pip'); is(total(t.S, 0), 9); const u = table(); u.r[0].hero = 'Dr. Pell'; const a = u.put(0, 'Moose'), k = [0, 1, 2].map(() => u.put(1, 'Pigeon')); u.clash([a], k); is(total(u.S, 0), 11); is(total(u.S, 1), 6); },
  Marlo(t) { const l = [t.put(0, 'Moose'), t.put(0, 'Pigeon'), t.put(0, 'Dumpster')]; t.clash([l[2]]); is(t.r[0].hand.length, 0); t.end(); while (t.g.d.who !== 0 || t.g.d.k !== 'ritual') t.go({ do: 'pass' }); const n = t.r[0].hand.length; t.go({ do: 'clash', f: [l[0].id, l[1].id], sin: 'Money' }); is(t.r[0].hand.length, n + 2); }, 
  'Aunt Dot'(t) { const m = t.put(0, 'Moose'); t.bodies(0, 5); t.clash([m]); is(total(t.S, 0), 10); t.bodies(0, 9); is(total(t.S, 0), 11); },
  Lull(t) { const f = t.put(0, 'Pigeon'), b = t.put(1, 'Moose'); t.clash([f], [b]); t.end({ Lull: (d) => d.from }); is(f.up, true); is(t.r[0].hu, true); const u = table(); u.r[0].hero = 'Lull'; const m = u.put(0, 'Moose'); u.clash([m]); u.end(); is(m.up, false); },
  Abbot(t) { const l = [t.put(0, 'Moose'), t.put(0, 'Pigeon'), t.put(0, 'Dumpster')]; t.clash(l); is(total(t.S, 0), l.reduce((a, f) => a + pw(t.S, f, l, false), 0) + 2); },
  Stencil(t) { t.bodies(0, 5, 'hand'); const w = t.give(0, 'Deadbolt'); t.day({ Stencil: (d) => (d.type === 'ward' ? [w] : d.from.slice(0, 1)) }); assert.ok(t.r[0].wards.includes(w)); const x = t.give(0, 'Deadbolt'); t.day({ Stencil: () => assert.fail('asked with a card already set') }); assert.ok(t.r[0].hand.includes(x)); },
  Gil(t) { is(t.summon(0, 'Moose').bind.length, 1); assert.deepEqual(costs(t.S, 0, 'Dumpster'), C.Dumpster.cost); },
};
for (const h of HEROES) test('hero: ' + h, () => { const t = table(); t.r[0].hero = h; H[h](t); });
test('Fear stands up one of yours, or rests a rival one', () => { for (const mine of [0, 1]) { const t = table(), a = t.put(0, 'Moose'), b = t.put(0, 'Pigeon', { up: false }), c = t.put(1, 'Pigeon'), g = t.put(1, 'Jilted Groom', B(1)); t.go({ do: 'clash', f: [a.id], sin: 'Fear' }); t.go({ f: [] }); t.end({ Fear: (d) => { assert.deepEqual(d.from, [a.id, b.id, c.id]); return [mine ? b.id : c.id]; } }); void g; is(b.up, !!mine); is(c.up, !!mine); } });
test('any number of wards, and a new one fills the first gap', () => { const t = table(), set = () => { const c = t.give(0, 'Deadbolt'); while (t.g.d.who !== 0) t.go({ do: 'pass' }); t.go({ do: 'ward', c }); return c; }; for (let i = 0; i < 6; i++) { const c = set(); is(t.r[0].wards[i], c); } t.r[0].wards[2] = null; const c = set(); is(t.r[0].wards[2], c); is(t.r[0].wards.filter((w) => w !== null).length, 6); });
test('a defender who wins gets no prize, and a boosted motive gives the attacker 1 more card', () => { let t = table(), a = t.put(0, 'Pigeon'), b = t.put(1, 'Moose'); t.S.sins.Love.n = 2; let n = t.r[1].hand.length; t.clash([a], [b]); t.end(); is(t.r[1].hand.length, n); is(t.S.sins.Love.up, false); assert.deepEqual(t.S.mdisc, ['Love', 'Love']); t = table(); a = t.put(0, 'Moose'); t.S.sins.Love.n = 2; n = t.r[0].hand.length; t.clash([a]); t.end(); is(t.r[0].hand.length, n + 4); });

// ----- setting hexes, wards and charms. p0 attacks, and uses something it set earlier
const using = (n, { on, say, prep } = {}) => { const t = table(), a = t.put(0, 'Moose'), b = t.put(1, 'Pigeon', B(2)), x = { t, a, b }; prep?.(x); t.ward(0, n, 1); t.clash([a], [b]); t.pass(); const q = t.r[0], had = { a: pw(t.S, a), me: total(t.S, 0), hand: q.hand.length, theirs: t.r[1].hand.length, fav: a.bind.length, bfav: b.bind.length };
  t.go({ do: 'set', h: 1, ...(C[n].t === 'charm' && { f: (on ? x[on] : a).id }), pay: [...t.bodies(0, costs(t.S, 0, n)[0], 'hand'), ...t.bodies(0, costs(t.S, 0, n)[1])] }); t.settle(say); is(q.wards[1], null); return { ...x, had, add: total(t.S, 0) - had.me, drew: q.hand.length - had.hand, tired: a.up }; };
for (const n of ['Fire Drill', 'Cross My Heart', 'Trial and Error', 'Snap Back', 'It Might Be Useful', 'Sleep on It', 'Tip of My Tongue', 'Measure Twice']) test('set: ' + n + ' adds 2 more Power', () => { const t = table(), a = t.put(0, 'Moose'); t.clash([a]); is(t.hex(0, n), 1); is(using(n).add, 3); });
test('set: Whatever draws 2, and 1 from the hand', () => { is(using('Whatever').drew, 2); const t = table(), a = t.put(0, 'Moose'); t.clash([a]); t.hex(0, 'Whatever'); is(t.r[0].hand.length, 1); });
test('set: Cry About It discards 2', () => { const { t, had } = using('Cry About It', { prep: ({ t }) => t.bodies(1, 4, 'hand') }); is(had.theirs - t.r[1].hand.length, 2); });
test('set: charms go on a familiar in the clash, and some do more', () => {
  let x = using('Road Flare'); is(x.a.charmName, 'Road Flare'); is(x.a.tok, 1); is(x.add, 4); is(x.t.r[0].gr.length, 1);      // 2 from the charm, 2 for the boost
  for (const n of ['Hard Hat', 'Spare Key', 'Lucky Penny']) { x = using(n); is(x.drew, 1, n); is(x.a.charmName, n); }
  x = using('Friendship Bracelet'); is(x.a.bind.length, 1); x = using('Fat Leech', { on: 'b' }); is(x.b.bind.length, 1); is(x.b.charmName, 'Fat Leech'); is(pw(x.t.S, x.b), 0); });
test('a card from the hand doesn’t get its set bonus', () => { const t = table(), f = t.put(0, 'Moose'); t.charm('Road Flare', f); is(f.tok, 0); const u = table(), g = u.put(0, 'Moose'); u.charm('Hard Hat', g); is(u.r[0].hand.length, 0); });
test('what you can set, and what you can do with it in a clash', () => {
  const t = table(), { g } = t, a = t.put(0, 'Moose'), out = t.put(0, 'Dumpster'), b = t.put(1, 'Pigeon'); for (const n of ['Spit', 'Road Flare', 'Deadbolt', 'Beast Rune']) { const c = t.give(0, n), bad = g.d.check({ do: 'ward', c }); if (n === 'Beast Rune') assert.match(bad, /only set/); else is(bad, null); } t.r[0].hand = [];
  for (const o of ['draw', 'brood']) assert.ok(g.d.check({ do: o, take: 1, bury: null })); is(g.d.check({ do: 'pass' }), null);
  t.ward(0, 'Deadbolt', 0); t.ward(0, 'Road Flare', 1); t.ward(0, 'Fat Leech', 2); t.ward(0, 'Spit', 3); const pay = [t.give(0, 'Spit')], res = t.bodies(0, 1); t.clash([a], [b]); t.pass(); const ck = (x) => g.d.check(x);
  assert.match(ck({ do: 'ward', h: 0, pay: [] }), /defender/); assert.ok(ck({ do: 'set', h: 0, pay: [] })); assert.ok(ck({ do: 'set', h: 9, pay: [] })); assert.match(ck({ do: 'set', h: 1, f: out.id, pay }), /in this clash/); assert.match(ck({ do: 'set', h: 1, f: b.id, pay }), /your own/); assert.match(ck({ do: 'set', h: 2, f: a.id, pay }), /rival/); assert.ok(ck({ do: 'set', h: 1, f: a.id, pay: [] }));
  is(ck({ do: 'set', h: 1, f: a.id, pay }), null); is(ck({ do: 'set', h: 2, f: b.id, pay: res }), null); assert.ok(ck({ do: 'set', h: 2, f: b.id, pay })); assert.ok(ck({ do: 'set', h: 1, f: a.id, pay: res })); t.S.clash.shut[0] = true; assert.match(ck({ do: 'set', h: 3, pay: [] }), /hexes/); is(ck({ do: 'set', h: 1, f: a.id, pay }), null); });
test('cards that count set cards count any kind, but not themselves', () => { const t = table(), h = t.put(0, 'Hedgehog'), s = t.put(0, 'The Sign Painter'); t.ward(0, 'Spit', 0); t.ward(0, 'Road Flare', 1); is(pw(t.S, h), 7); is(pw(t.S, s), 6); is(using('Read the Sign').add, 2); is(using('Plan B').add, 1); is(using('Read the Sign', { prep: ({ t }) => t.ward(0, 'Spit', 0) }).add, 4); });
test('Tripwire only uses wards, and says nothing about the rest', () => { const t = table(), a = t.put(0, 'Moose'); t.ward(1, 'Spit', 1); t.clash([a]); is(t.flip('Tripwire', { Tripwire: (d) => { assert.deepEqual(d.from.filter(d.ok), []); return []; } }), 2); is(t.r[1].wards.filter((w) => w !== null).length, 1); });
test('with the deck and the discard pile both empty, the reserve becomes the new deck', () => { const t = table(), q = t.r[0]; q.deck = []; q.disc = []; t.bodies(0, 7); while (t.S.day === 1) t.go({ do: 'pass' }); is(q.hand.length, 4); is(q.deck.length, 3); is(q.gr.length, 0); });
