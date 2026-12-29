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
