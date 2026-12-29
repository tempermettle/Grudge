// The in-Claude pipe, over a small stand-in for the page database.
import test from 'node:test'; import assert from 'node:assert/strict';
import { findTable } from '../docs/pipes.js'; import { Match } from '../docs/match.js'; import { STARTERS } from '../docs/decks.js'; import { botMove } from '../docs/bot.js';
function store() {
  const docs = new Map(), subs = new Map(), lease = new Map();
  const snap = (p) => ({ exists: docs.has(p), data: () => (docs.has(p) ? Object.freeze(JSON.parse(docs.get(p))) : undefined), metadata: { fromCache: false } });
  let flaky = 0;
  return { flake: (n) => { flaky = n; }, db: { doc(p) { assert.equal(p.split('/').length % 2, 0); return {
    async get() { return snap(p); }, async set(d) { await null; if (flaky > 0) { flaky--; throw { code: 'unavailable' }; } docs.set(p, JSON.stringify(d)); for (const f of subs.get(p) || []) setTimeout(() => f(snap(p)), Math.random() * 3); },
    async acquire({ holder }) { const l = lease.get(p); if (l && l !== holder) return { acquired: false }; lease.set(p, holder); setTimeout(() => lease.delete(p), 5); return { acquired: true }; },
    onSnapshot(f) { if (!subs.has(p)) subs.set(p, new Set()); subs.get(p).add(f); setTimeout(() => f(snap(p)), 0); return () => subs.get(p).delete(f); } }; } } };
}
const wait = (n) => new Promise((r) => setTimeout(r, n));
test('two people play a whole game through the page database', async () => {
  const s = store(), T = []; for (const id of ['ann', 'bo', 'cy']) { globalThis.window = { claude: { use: async (n) => (n === 'db' ? s.db : { id: async () => id }) } }; T.push(await findTable()); }
  assert.equal(T[0].kind, 'claude'); assert.match(await T[1].claim('abcdef', 1), /no game/); assert.equal(await T[0].claim('abcdef', 0), ''); assert.equal(await T[1].claim('abcdef', 1), ''); await wait(20); assert.match(await T[2].claim('abcdef', 1), /two players/);
  const m = [0, 1].map((i) => new Match({ seat: i, name: 'n' + i, deck: STARTERS[i].deck, call: 'heads', pipe: T[i].pipe('abcdef', i, () => {}) }));
  for (let i = 0; i < 6000 && m.some((x) => x.checked === null); i++) { for (const x of m) { assert.equal(x.stuck, null); if (x.myTurn) x.play(botMove(x.g)); } if (i === 30) s.flake(1); await wait(1); }
  assert.deepEqual(m.map((x) => x.checked), ['', '']); assert.equal(m[0].g.S.win, m[1].g.S.win); m.forEach((x) => x.close());
});
