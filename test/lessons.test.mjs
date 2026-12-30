import test from 'node:test'; import assert from 'node:assert/strict';
import { LESSONS, Lesson } from '../docs/lessons.js'; import { LEVELS } from '../docs/rules.js';
// The coach quotes scores out loud. If a card changes, this says which line went stale.
const score = { 'Hound has 7 and the dog has 4': [7, 4], 'losing, 7 to 8': [7, 8], 'ahead again, 9 to 8': [9, 8], 'it’s 16 to 13': [16, 13], 'it’s 16 to 16': [16, 16], '17 to 16': [17, 16], 'ahead, 5 to 4': [5, 4], 'losing, 5 to 6': [5, 6], '8 to 6': [8, 6], 'still ahead, 5 to 1': [5, 1] };
import { total } from '../docs/engine.js';
LESSONS.forEach((L, n) => test(`lesson ${n + 1} plays to the end, and the coach has the scores right`, async () => {
  const m = new Lesson(n, { u: () => ({ v: [], fs: [], pay: [], bind: [], pip: 0, bpip: 0 }) }), heard = new Set();
  for (let k = 0; !m.done; k++) {
    assert.ok(k < 200); assert.equal(m.stuck, null); const s = m.say; for (const q in score) if (s.includes(q)) { heard.add(q); assert.deepEqual([total(m.g.S, 0), total(m.g.S, 1)], score[q], q); }
    if (m.talking) { if (m.step.rival) assert.equal(m.g.d.who, 1, s); m.next(); } else { assert.equal(m.g.d.who, 0, s); assert.ok(m.keys.length, s); assert.equal(m.play(m.step.a(m.x)), null, s); }
  }
  const S = m.g.S; if (n === 0) { assert.equal(S.track, 1); assert.equal(S.p[1].prize.length, 5); } if (n === 1) { assert.ok(!S.f.some((f) => f.n === 'The Landlord')); assert.equal(S.day, 4); assert.equal(S.p[1].prize.length, 3); assert.equal(S.track, 2); assert.ok(S.log.some((l) => /Payphone: \{P\} drew/.test(l.t))); } if (n === 2) { assert.equal(S.win, 0); assert.equal(S.how, 'track'); }
  assert.equal(heard.size, [3, 6, 1][n]);
}));
test('there’s a lesson for each level', () => assert.deepEqual(LESSONS.map((l) => l.id), LEVELS.map((l) => l.id)));
LESSONS.forEach((L, n) => test(`undo in lesson ${n + 1} goes back to just before your last move, every time`, () => {
  const m = new Lesson(n, { u: () => ({ v: [], fs: [], pay: [], bind: [], pip: 0, bpip: 0 }) }), was = []; let undone = 0; assert.ok(!m.canUndo);
  const look = () => JSON.stringify([m.i, m.g.S, m.g.d]);
  for (let k = 0; !m.done; k++) {
    assert.ok(k < 2000); if (m.talking) { m.next(); continue; }
    if (was[m.i]) assert.equal(look(), was[m.i]); else was[m.i] = look();
    const i = m.i; m.play(m.step.a(m.x)); if (undone < 200 && k % 3) { m.undo(); undone++; assert.equal(m.i, i); assert.equal(look(), was[i]); if (m.canUndo && k % 4 === 0) m.undo(); assert.equal(look(), was[m.i]); m.play(m.step.a(m.x)); }
  }
  assert.ok(undone > 0); m.undo(); assert.ok(!m.done);
}));

import { SCENES, frame } from '../docs/story.js'; import { CAST, PLACES, person } from '../docs/cast.js'; import { SCHOOLS, CARDS } from '../docs/cards.js';
test('every line of the story can be shown, whichever school you saw', () => {
  for (const id in SCENES) for (const saw of Object.keys(SCHOOLS)) SCENES[id].lines.forEach((_, i) => { const f = frame(id, i, saw); assert.ok(f.t && !/undefined|\u2014/.test(f.t)); assert.ok(PLACES[f.at](saw)); if (f.who) { assert.ok(CAST[f.who]); assert.ok(f.at === 'tape' || f.on.includes(f.who), id + ' ' + i); } if (f.sprite) assert.ok(CARDS[f.sprite]); f.on.forEach((k) => assert.ok(person(k, f.mood))); });
  assert.deepEqual(Object.values(CAST).map((c) => c.school).filter(Boolean).sort(), Object.keys(SCHOOLS).sort());
});
test('the lessons pass the talking around, and Sorrel only speaks on their own moves', () => LESSONS.forEach((L) => { assert.ok(CAST[L.by]); L.steps.forEach((s) => { if (s.who) assert.ok(CAST[s.who]); if (s.who === 'sorrel') assert.ok(s.rival); }); }));
import { STARTERS } from '../docs/decks.js'; import { deckProblems, limitOf, Game } from '../docs/engine.js'; import { botMove } from '../docs/bot.js';
test('the deck rules: a hero, any number of schools, each card’s own limit, 8 runes', () => {
  const d = STARTERS[0].deck, bad = (o) => deckProblems({ ...d, ...o }).join(' '), nine = Object.keys(SCHOOLS).map((s) => Object.keys(CARDS).find((n) => CARDS[n].school === s && CARDS[n].t === 'familiar' && CARDS[n].limit > 2));
  assert.equal(bad({}), ''); assert.equal(bad({ familiars: [...nine, ...nine.slice(0, 3)] }), ''); assert.match(bad({ hero: 'Moss' }), /hero/);
  const runes = d.spells.filter((n) => CARDS[n].t === 'rune'), rest = Object.keys(CARDS).filter((n) => CARDS[n].t === 'hex' && limitOf(n, 'Wick') > 0);
  assert.match(bad({ spells: [...runes.slice(0, 7), ...rest.slice(0, 33)] }), /at least 8/); assert.equal(bad({ spells: [...runes.slice(0, 8), ...rest.slice(0, 32)] }), '');
  assert.match(bad({ familiars: Array(12).fill('Pigeon') }), /Take out 8 Pigeon/); assert.match(bad({ spells: [...runes.slice(0, 8), ...Array(5).fill('Spit'), ...rest.filter((n) => n !== 'Spit').slice(0, 27)] }), /Too many copies for Wick\. Take out 2 Spit\./); assert.match(bad({ spells: [...d.spells.slice(1), 'Gil'] }), /belong/);
  // Fair Trade has a limit of 3: Alchemy gets all 3, everybody else 2. Take a Walk has a limit of 1, so only Tethering gets it.
  assert.deepEqual(['Sorrel', 'Wick', 'Gil'].map((h) => limitOf('Fair Trade', h)), [3, 2, 2]); assert.deepEqual(['Marlo', 'Wick'].map((h) => limitOf('Take a Walk', h)), [1, 0]); assert.equal(limitOf('Evil Eye', 'Wick'), 1);
  for (const s of STARTERS) assert.deepEqual(deckProblems(s.deck), [], s.name);
});
