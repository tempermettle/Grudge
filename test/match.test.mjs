import test from 'node:test'; import assert from 'node:assert/strict';
import { Match } from '../docs/match.js'; import { pair, practice } from '../docs/pipes.js'; import { STARTERS } from '../docs/decks.js'; import { botMove } from '../docs/bot.js';
const tick = () => new Promise((r) => setTimeout(r, 0));
async function run({ reload = 0, cheat = false, quitAt = 0 } = {}) {
  const [a, b] = pair(), bot = practice(a, { name: 'Bot', deck: STARTERS[1].deck, wait: () => 0 });
  let me = new Match({ seat: 1, name: 'Me', deck: STARTERS[0].deck, call: 'heads', pipe: b }), n = 0;
  for (let i = 0; i < 20000 && !(me.over && me.checked !== null && bot.m.checked !== null); i++) {
    await tick(); assert.equal(me.stuck, null); assert.equal(bot.m.stuck, null);
    if (me.myTurn) {
      if (quitAt && n === quitAt) { me.leave(); continue; }
      if (cheat && me.g.d.k === 'ritual') { const S = me.g.S, id = S.p[1].hand.find((i) => S.name[i] !== 'Beast Circle' && !S.pub[i]); cheat = false; S.name[id] = 'Beast Circle'; assert.equal(me.play({ do: 'chalk', c: id }), null); n++; continue; }
      assert.equal(me.play(botMove(me.g)), null); n++;
      if (reload && n % reload === 0) { const s = JSON.parse(JSON.stringify(me.save())), was = JSON.stringify(me.g.S); me.close(); me = new Match({ saved: s, pipe: b }); await tick(); assert.equal(me.mine.length, s.mine.length + (me.over && !s.mine.some((m) => m.t === 'open') ? 1 : 0)); if (!me.over && bot.m.g.S.n === me.g.S.n && was.length === JSON.stringify(me.g.S).length) assert.equal(JSON.stringify(me.g.S), was); }
    }
  }
  bot.close(); return { me, bot: bot.m };
}
test('a whole match over a pipe: same coin, same winner, both decks check out', async () => { for (let i = 0; i < 6; i++) { const r = await run(); assert.equal(r.me.coin, r.bot.coin); assert.equal(r.me.first, r.bot.first); assert.equal(r.me.g.S.win, r.bot.g.S.win); assert.equal(r.me.checked, ''); assert.equal(r.bot.checked, ''); } });
test('reloading the page mid-game picks up where it was', async () => { const r = await run({ reload: 5 }); assert.equal(r.me.checked, ''); assert.equal(r.bot.checked, ''); });
test('lying about a card is caught when the decks open', async () => { const r = await run({ cheat: true }); assert.notEqual(r.bot.checked, ''); });
test('leaving gives the rival the win', async () => { const r = await run({ quitAt: 4 }); assert.equal(r.bot.g.S.win, 0); assert.equal(r.bot.checked, ''); assert.equal(r.me.checked, ''); });
test('the coin is fair', async () => { const { coinOf } = await import('../docs/match.js'); let h = 0; for (let i = 0; i < 4000; i++) h += coinOf('s' + i) === 'heads'; assert.ok(Math.abs(h - 2000) < 160, h); });

test('undo between two people: asked, answered, reloaded, asked at the same moment, and the decks still check out', async () => {
  let yes = 0, no = 0, both = 0;
  for (let s = 0; s < 8; s++) {
    const pipes = pair(), rnd = () => Math.random(), look = (m) => JSON.stringify([m.g.S.track, m.g.S.day, m.g.S.f, m.g.S.sins, m.g.S.clash, m.g.S.log, m.g.d?.who, m.g.d?.k, m.g.history.length]);
    let m = [0, 1].map((i) => new Match({ seat: i, name: 'n' + i, deck: STARTERS[i].deck, call: 'heads', pipe: pipes[i] })), snap = {};
    for (let i = 0; i < 30000 && m.some((x) => x.checked === null); i++) {
      if (rnd() < 0.7) await tick();                          // sometimes neither has heard the other yet
      for (const x of m) {
        assert.equal(x.stuck, null);
        if (x.asked) { const a = rnd() < 0.6; x.answer(a); a ? yes++ : no++; continue; }
        if (x.canUndo && rnd() < 0.05) { x.askUndo(); const o = m[1 - x.seat]; if (rnd() < 0.3 && o.canUndo) { o.askUndo(); both++; } continue; }
        if (x.myTurn && !x.asking) assert.equal(x.play(botMove(x.g), rnd() < 0.1), null);
      }
      if (rnd() < 0.02) { const k = i % 2, sv = JSON.parse(JSON.stringify(m[k].save())), was = JSON.stringify(m[k].marks); m[k].close(); await tick(); const n = new Match({ saved: sv, pipe: pipes[k] }); await tick(); await tick(); if (m[k].g && n.g && n.g.history.length === m[k].g.history.length && !n.asking && !m[k].asking) assert.equal(JSON.stringify(n.marks), was); m[k] = n; }
      await tick(); await tick(); if (m[0].g && m[1].g && m[0].mi === m[1].ti && m[1].mi === m[0].ti) assert.equal(look(m[0]), look(m[1]));
      for (const x of m) if (x.g && !x.over) { const S = x.g.S; assert.ok(S.name.every((n, id) => S.owner[id] === x.seat || n === null || S.pub[id]), 'knows a hidden card after an undo'); }
    }
    assert.deepEqual(m.map((x) => x.checked), ['', '']); assert.equal(m[0].g.S.win, m[1].g.S.win); m.forEach((x) => x.close());
  }
  console.log('undos: yes', yes, 'no', no, 'asked together', both); assert.ok(yes > 20 && no > 10 && both > 0);
});
test('a card faked in a move that was taken back is still caught', async () => {
  const pipes = pair(), m = [0, 1].map((i) => new Match({ seat: i, name: 'n' + i, deck: STARTERS[i].deck, call: 'heads', pipe: pipes[i] })); let step = 0;
  for (let i = 0; i < 9000 && m.some((x) => x.checked === null); i++) {
    await tick(); const x = m[0], y = m[1];
    if (step === 0 && x.myTurn && x.g.d.k === 'ritual') { const S = x.g.S, id = S.p[0].hand.find((i) => S.name[i] !== 'Beast Circle' && !S.pub[i]), was = S.name[id]; S.name[id] = 'Beast Circle'; assert.equal(x.play({ do: 'chalk', c: id }), null); S.name[id] = was; step = 1; continue; }
    if (step === 1) { x.askUndo(); step = 2; continue; } if (step === 2) { if (y.asked) { y.answer(true); step = 3; } continue; }
    for (const z of m) if (z.myTurn) z.play(botMove(z.g));
  }
  assert.notEqual(m[1].checked, ''); m.forEach((x) => x.close());
});
