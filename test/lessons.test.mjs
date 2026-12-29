import test from 'node:test'; import assert from 'node:assert/strict';
import { LESSONS, Lesson } from '../docs/lessons.js'; import { LEVELS } from '../docs/rules.js';
// The coach quotes scores out loud. If a card changes, this says which line went stale.
const score = { 'your 7 against the Dog’s 4': [7, 4], 'behind, 7 to 8': [7, 8], 'Now it’s 9 to 8': [9, 8], 'It’s 16 to 13': [16, 13], 'It’s 16 each': [16, 16], '17 to 16': [17, 16], 'ahead, 5 to 4': [5, 4], 'They’re at 6': [5, 6], '8 to 6': [8, 6], 'still 5 to 1': [5, 1] };
import { total } from '../docs/engine.js';
LESSONS.forEach((L, n) => test(`lesson ${n + 1} plays to the end, and the coach has the scores right`, async () => {
  const m = new Lesson(n, { wait: () => 0, u: () => ({ v: [], fs: [], pay: [], bind: [], pip: 0, bpip: 0 }) }), heard = new Set();
  for (let k = 0; !m.done; k++) {
    assert.ok(k < 200); assert.equal(m.stuck, null); const s = m.say; for (const q in score) if (s.includes(q)) { heard.add(q); assert.deepEqual([total(m.g.S, 0), total(m.g.S, 1)], score[q], q); }
    if (m.talking) m.next(); else if (m.step.keys) { assert.equal(m.g.d.who, 0, s); assert.ok(m.keys.length, s); assert.equal(m.play(m.step.a(m.x)), null, s); } else { assert.equal(m.g.d.who, 1, s); await new Promise((r) => setTimeout(r, 2)); }
  }
  const S = m.g.S; if (n === 0) { assert.equal(S.track, 1); assert.equal(S.p[1].prize.length, 5); } if (n === 1) { assert.ok(!S.f.some((f) => f.n === 'The Landlord')); assert.equal(S.day, 4); assert.equal(S.p[1].prize.length, 4); assert.ok(S.log.some((l) => /Payphone: \{P\} drew/.test(l.t))); } if (n === 2) { assert.equal(S.win, 0); assert.equal(S.how, 'track'); }
  assert.ok(heard.size > 0);
}));
test('there’s a lesson for each level', () => assert.deepEqual(LESSONS.map((l) => l.id), LEVELS.map((l) => l.id)));
