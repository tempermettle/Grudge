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

import { TIPS, LESSONS } from '../docs/lessons.js';
const blank = () => ({ mode: null, v: [], fs: [], pay: [], bind: [], pip: 0, bpip: 0 });
const play = (id, choose = (m) => m.step.a(m.x)) => {
  const u = blank(), m = new Lesson(id, { u: () => u }), said = [], own = new Set();
  for (let k = 0; !m.done; k++) { assert.ok(k < 60, id); assert.equal(m.stuck, null, id); assert.ok(m.say.length < 160, m.say); assert.ok(m.part < m.L.parts.length); assert.notEqual(m.g.S.win, 1);
    said.push(m.say); if (m.talking) { m.next(); continue; } assert.ok(m.keys.length); if (m.own) { own.add(m.i); assert.ok(m.at); m.help(); assert.ok(m.say && !m.own); } assert.equal(m.play(choose(m)), null, `${id} step ${m.i}`); }
  assert.equal(m.stuck, null); assert.equal(m.g.S.win, 0, id); return { m, said, own };
};
test('every stage plays to a win, uses its ideas a second time unaided, and can be undone', () => { for (const L of LESSONS) { const { m, own, said } = play(L.id); assert.ok(own.size >= 3, L.id); assert.ok(L.done && said.join(' ').split(' ').length < 220, L.id); m.undo(); assert.ok(!m.done); } });
test('any motive and either familiar works, so no choice can lose a stage', () => {
  const alt = { 'Furnace Hound': ['Somebody’s Bear', 'House Cat'] };
  for (const L of LESSONS) for (const sin of ['Revenge', 'Love', 'Money', 'Jealousy', 'Fear']) for (const swap of [0, 1]) play(L.id, (m) => { const a = m.step.a(m.x), S = m.g.S; if (a.do === 'clash' && !(L.id === 'fundamentals' && !m.step.own) && S.sins[sin].up) a.sin = sin; if (swap && a.do === 'use') { const o = S.p[0].fdeck.find((i) => alt[S.name[a.f]]?.includes(S.name[i])); if (o) { a.f = o; a.pay = S.p[0].hand.filter((i) => !['Road Flare', 'Beast Rune'].includes(S.name[i])).slice(0, CARDS[S.name[o]].cost); if (a.pay.length < CARDS[S.name[o]].cost) a.pay = S.p[0].hand.slice(0, CARDS[S.name[o]].cost); } } return a; });
});
test('each tip has its own name and fits on a phone', () => { assert.equal(new Set(TIPS.map((t) => t.id)).size, TIPS.length); TIPS.forEach((t) => { const s = typeof t.say === 'function' ? t.say({ p: [{ hero: 'Marlo' }] }, 0) : t.say; assert.ok(s.length < 215, t.id + s.length); }); });
import { LEVELS, W0 } from '../docs/bot.js';
test('an easier rival plays by the same rules, and never attacks in round 1', () => {
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 12; k++) { const [a, b] = [STARTERS[k % 10], STARTERS[(k * 3 + 1) % 10]], g = new Game({ seed: 'easy' + k, first: k & 1, players: [a, b].map((d, i) => ({ name: d.name, hero: d.deck.hero, deck: d.deck, secret: 's' + i })) });
    for (let n = 0; g.d && n < 4000; n++) { const easy = g.d.who === 0, x = botMove(g, rnd, W0, easy ? LEVELS.Easy : LEVELS.Medium); assert.ok(!(easy && g.S.day === 1 && x.do === 'clash')); assert.equal(g.submit(x).error ?? null, null); }
    assert.notEqual(g.S.win, null); }
});
import { readFileSync } from 'node:fs'; import { POS, SYM } from '../docs/cards.js';
test('the picture sheets are as big as the style sheet thinks, so no picture shows a piece of its neighbour', () => {
  const css = readFileSync(new URL('../docs/style.css', import.meta.url), 'utf8'), webp = (f) => { const b = readFileSync(new URL('../docs/' + f, import.meta.url)), k = b.toString('latin1', 12, 16); return k === 'VP8X' ? [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)] : [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff]; };
  const [, a, b] = /thumbs\.webp[^)]*\) 0 0\/(\d+)00% (\d+)00%/.exec(css), [w, h] = webp('thumbs.webp'), [, n] = /symbols\.webp[^)]*\) 0 0\/(\d+)00% 100%/.exec(css), [sw, sh] = webp('symbols.webp');
  assert.deepEqual([w / 160, h / 160], [+a, +b]); assert.equal(sw / sh, +n); assert.equal(Object.keys(POS).length, Object.keys(CARDS).length); assert.equal(new Set(Object.values(SYM)).size, +n);
});
