import test from 'node:test'; import assert from 'node:assert/strict';
import { Lesson } from '../docs/lessons.js';
import { total } from '../docs/engine.js';
import { SCENES, frame } from '../docs/story.js'; import { CAST, PLACES, person } from '../docs/cast.js'; import { SCHOOLS, CARDS } from '../docs/cards.js';
test('every line of the story can be shown, whichever school you saw', () => {
  for (const id in SCENES) for (const saw of Object.keys(SCHOOLS)) SCENES[id].lines.forEach((_, i) => { const f = frame(id, i, saw); assert.ok(f.t && !/undefined|\u2014/.test(f.t)); assert.ok(PLACES[f.at](saw)); if (f.who) { assert.ok(CAST[f.who]); assert.ok(f.at === 'tape' || f.on.includes(f.who), id + ' ' + i); } if (f.sprite) assert.ok(CARDS[f.sprite]); f.on.forEach((k) => assert.ok(person(k, f.mood))); });
  assert.deepEqual(Object.values(CAST).map((c) => c.school).filter(Boolean).sort(), Object.keys(SCHOOLS).sort());
});
import { STARTERS } from '../docs/decks.js'; import { deckProblems, limitOf, Game } from '../docs/engine.js'; import { botMove } from '../docs/bot.js';
test('the deck rules: a hero, any number of schools, each card’s own limit, 8 runes', () => {
  const d = STARTERS[0].deck, bad = (o) => deckProblems({ ...d, ...o }).join(' '), nine = Object.keys(SCHOOLS).map((s) => Object.keys(CARDS).find((n) => CARDS[n].school === s && CARDS[n].t === 'familiar' && CARDS[n].limit > 2));
  assert.equal(bad({}), ''); assert.equal(bad({ familiars: [...nine, ...nine.slice(0, 3)] }), ''); assert.match(bad({ hero: 'Moss' }), /hero/);
  const runes = d.spells.filter((n) => CARDS[n].t === 'rune'), rest = Object.keys(CARDS).filter((n) => CARDS[n].t === 'hex' && limitOf(n, 'Wick') > 0);
  assert.match(bad({ spells: [...runes.slice(0, 7), ...rest.slice(0, 33)] }), /at least 8/); assert.equal(bad({ spells: [...runes.slice(0, 8), ...rest.slice(0, 32)] }), '');
  assert.match(bad({ familiars: Array(12).fill('Pigeon') }), /Take out 8 Pigeon/); assert.match(bad({ spells: [...runes.slice(0, 8), ...Array(5).fill('Spit'), ...rest.filter((n) => n !== 'Spit').slice(0, 27)] }), /Too many copies for Wick\. Take out 1 Spit\./); assert.match(bad({ spells: [...d.spells.slice(1), 'Gil'] }), /belong/);
  // Fair Trade has a limit of 3: Alchemy gets all 3, everybody else 2. Take a Walk has a limit of 1, so only Tethering gets it.
  assert.deepEqual(['Sorrel', 'Wick', 'Gil'].map((h) => limitOf('Fair Trade', h)), [3, 2, 2]); assert.deepEqual(['Marlo', 'Wick'].map((h) => limitOf('Take a Walk', h)), [1, 0]); assert.equal(limitOf('Evil Eye', 'Wick'), 1);
  for (const s of STARTERS) assert.deepEqual(deckProblems(s.deck), [], s.name);
});

import { TIPS, PARTS, BASICS } from '../docs/lessons.js';
test('the basics game plays to a win, and its numbers are right', () => {
  const u = { v: [], fs: [], pay: [], bind: [], pip: 0, bpip: 0 }, m = new Lesson('basics', { u: () => u }), at = { 'You have 5, and Sorrel has 3': [5, 3] }; let heard = 0, i = -1;
  for (let k = 0; !m.done; k++) {
    assert.ok(k < 60); assert.equal(m.stuck, null); assert.ok(m.say.length < 200, m.say); assert.ok(m.part < PARTS.length); if (m.i !== i) for (const q in at) if (m.say.includes(q)) { heard++; assert.deepEqual([total(m.g.S, 0), total(m.g.S, 1)], at[q]); } i = m.i;
    if (m.talking) m.next(); else { assert.ok(m.keys.length); assert.equal(m.play(m.step.a(m.x)), null); }
  }
  assert.equal(heard, 1); assert.equal(m.g.S.win, 0); assert.equal(m.g.S.how, 'track'); m.undo(); assert.ok(!m.done); assert.ok(BASICS.done);
});
test('each tip has its own name and fits on a phone', () => { assert.equal(new Set(TIPS.map((t) => t.id)).size, TIPS.length); TIPS.forEach((t) => { const s = typeof t.say === 'function' ? t.say({ p: [{ hero: 'Marlo' }] }, 0) : t.say; assert.ok(s.length < 215, t.id + s.length); }); });
test('the other Beast works too', () => {
  const u = { v: [], fs: [], pay: [], bind: [], pip: 0, bpip: 0 }, m = new Lesson('basics', { u: () => u }), said = [];
  for (let k = 0; !m.done; k++) { assert.ok(k < 60); assert.equal(m.stuck, null); said.push(m.say); if (m.talking) { m.next(); continue; } u.f = m.g.S.p[0].fdeck.find((i) => m.g.S.name[i] === 'Somebody’s Bear'); assert.equal(m.play(m.step.a(m.x)), null); }
  assert.ok(said.some((s) => s.includes('You have 6, and Sorrel has 3'))); assert.equal(m.g.S.how, 'track');
});

import { LEVELS, W0 } from '../docs/bot.js';
test('an easier rival plays by the same rules, and never attacks in round 1', () => {
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 12; k++) { const [a, b] = [STARTERS[k % 10], STARTERS[(k * 3 + 1) % 10]], g = new Game({ seed: 'easy' + k, first: k & 1, players: [a, b].map((d, i) => ({ name: d.name, hero: d.deck.hero, deck: d.deck, secret: 's' + i })) });
    for (let n = 0; g.d && n < 4000; n++) { const easy = g.d.who === 0, x = botMove(g, rnd, W0, easy ? LEVELS.Easy : LEVELS.Medium); assert.ok(!(easy && g.S.day === 1 && x.do === 'clash')); assert.equal(g.submit(x).error ?? null, null); }
    assert.notEqual(g.S.win, null); }
});
