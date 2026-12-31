import test from 'node:test'; import assert from 'node:assert/strict';
import { Game } from '../docs/engine.js'; import { STARTERS } from '../docs/decks.js'; import { CARDS as C } from '../docs/cards.js'; import { botMove } from '../docs/bot.js'; import { pair, practice } from '../docs/pipes.js'; import { Match } from '../docs/match.js';
const deal = (d, i, start) => new Game({ seed: 'n' + i, first: 1, players: [STARTERS[0], d].map((x, k) => ({ name: 'p' + k, hero: x.deck.hero, haunts: x.deck.haunts, deck: x.deck, secret: 's' + k + i, start: k === 1 && start })) });
test('a newcomer always opens with a rune that fits a familiar in their deck', () => {
  let without = 0;
  for (const d of STARTERS) for (let i = 0; i < 60; i++) {
    const kinds = new Set(d.deck.familiars.map((n) => C[n].kind)), ok = (g) => g.S.p[1].hand.some((c) => kinds.has(C[g.S.name[c]].kind) && C[g.S.name[c]].t === 'rune'), g = deal(d, i, true), h = deal(d, i, false);
    assert.ok(ok(g)); assert.equal(g.S.p[1].hand.length, h.S.p[1].hand.length); if (!ok(h)) without++;
    const all = (x) => x.S.name.slice().sort().join(); assert.equal(all(g), all(h));      // the same cards, only in another order
  }
  assert.ok(without > 5, 'the normal deal is left alone');
});
test('a whole newcomer game plays out, and saves and opens again', async () => {
  const [a, b] = pair(), d = STARTERS[0].deck, wait = (n) => new Promise((r) => setTimeout(r, n));
  const bot = practice(a, { name: 'Bot', deck: STARTERS[2].deck, wait: () => 0 }); let m = new Match({ seat: 1, name: 'You', deck: d, call: 'heads', pipe: b, start: true });
  for (let i = 0; i < 4000 && !m.over; i++) { if (m.myTurn) assert.equal(m.play(botMove(m.g)), null); else await wait(0); assert.equal(m.stuck, null); assert.equal(bot.m.stuck, null); }
  for (let i = 0; i < 50 && m.checked === null; i++) await wait(2); assert.ok(m.over); assert.equal(m.checked, ''); const t = m.g.S.tally; assert.ok(t[0].atk >= t[0].won && t[0].atk + t[1].atk > 0);
  const again = new Match({ saved: JSON.parse(JSON.stringify(m.save())), pipe: { send() {}, listen(f) { f(bot.m.mine); return () => {}; } } }); assert.deepEqual(again.g.S.name.slice(0, 90), m.g.S.name.slice(0, 90));
});
