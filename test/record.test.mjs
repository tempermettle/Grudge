import test from 'node:test'; import assert from 'node:assert/strict';
import { recorder } from '../docs/record.js'; import { Match } from '../docs/match.js'; import { Lesson } from '../docs/lessons.js'; import { pair, practice } from '../docs/pipes.js'; import { STARTERS } from '../docs/decks.js'; import { botMove } from '../docs/bot.js';
import { merge, replay, report, show } from '../t/games.mjs';
const tick = (n = 0) => new Promise((r) => setTimeout(r, n));
globalThis.GRUDGE_DB = { project: 'p', key: 'k' };
const shelf = (o = {}) => { const s = { told: true, ...o }; return { s, get: (k, d) => (s[k] === undefined || s[k] === null ? d : JSON.parse(JSON.stringify(s[k]))), set: (k, v) => { s[k] = v === null ? null : JSON.parse(JSON.stringify(v)); } }; };
// A stand-in for the database, which keeps the newest copy of each game like the rules do.
function desk() { const d = new Map(), o = { d, down: false, sent: 0, all: () => [...d.values()].map((x) => x.r), post: async (u, q) => { if (o.down) throw new Error('offline'); o.sent++; const w = JSON.parse(q.body).writes[0].update, id = w.name.split('/').pop(), n = +w.fields.n.integerValue; if (d.has(id) && d.get(id).n >= n) return { ok: false, status: 403 }; d.set(id, { n, r: { ...JSON.parse(w.fields.data.stringValue), id } }); return { ok: true, status: 200 }; } }; return o; }

async function bot(rec, { undoAt = 0, stopAt = 0, reload } = {}) {
  let [a, b] = pair(), rival = practice(a, { name: 'Bot', deck: STARTERS[1].deck, wait: () => 0 }), me = new Match({ seat: 1, name: 'Zebedee', deck: STARTERS[0].deck, call: 'heads', pipe: b, start: true }), n = 0; const marks = [];
  for (let i = 0; i < 20000 && !me.over; i++) {
    await tick(); rec.game(me, 'bot', rival.m); if (!me.myTurn) continue;
    if (stopAt && n === stopAt) break;
    if (undoAt && n === undoAt) {      // the way ui.js does it: cut both lists and build both sides again
      undoAt = 0; const [x, y] = marks[marks.length - 2], s = JSON.parse(JSON.stringify([me.save(), rival.m.save()])); s[0].mine.length = x; s[1].mine.length = y; me.close(); rival.close();
      [a, b] = pair(); rival = practice(a, { saved: s[1], wait: () => 0 }); me = new Match({ saved: s[0], pipe: b }); if (reload) { rec.flush(); rec = reload(); } continue;
    }
    marks.push([me.mine.length, rival.m.mine.length]); assert.equal(me.play(botMove(me.g)), null); n++;
  }
  rec.game(me, 'bot', rival.m); rec.flush(); rival.close(); await tick(20); return me;
}
test('a game against the computer is recorded, and the recording plays out the same, undo and reload included', async () => {
  const db = desk(), store = shelf(), make = () => recorder({ store, post: db.post, facts: () => ({ hard: 'Hard' }) }), me = await bot(make(), { undoAt: 9, reload: make });
  assert.equal(db.d.size, 1); const [r] = db.all(), g = await replay(r);
  assert.deepEqual([g.S.win, g.S.day, g.S.n], [me.g.S.win, me.g.S.day, me.g.S.n]); assert.equal(r.undone.length, 1); assert.ok(r.undone[0].h.length); assert.equal(r.h.length, r.t.length);
  assert.ok(!JSON.stringify(r).includes('Zebedee')); assert.ok(db.sent < 25, db.sent + ' sends'); assert.deepEqual(store.s.unsent, []);
  assert.match(await report(db.all()), /1 played to the end/); assert.ok((await show(r)).includes('took back'));
});
test('a game somebody walks away from is still there', async () => { const db = desk(); await bot(recorder({ store: shelf(), post: db.post, facts: () => ({ hard: 'Easy' }) }), { stopAt: 6 }); const [r] = db.all(); assert.equal(r.end, null); await replay(r); assert.match(await report([r]), /1 left unfinished/); });
test('nothing is recorded before the notice, or once it’s off', async () => { for (const o of [{ told: false }, { record: false }]) { const db = desk(); await bot(recorder({ store: shelf(o), post: db.post }), { stopAt: 4 }); assert.equal(db.sent, 0); } });
test('offline: it goes the next time', async () => { const db = desk(), store = shelf(); db.down = true; await bot(recorder({ store, post: db.post }), { stopAt: 4 }); assert.equal(store.s.unsent.length, 1); db.down = false; recorder({ store, post: db.post }).start(); await tick(20); assert.equal(db.d.size, 1); assert.deepEqual(store.s.unsent, []); });

async function people(recs, yes, stop) {
  const db = desk(), pipes = pair(), rs = [0, 1].map(() => recorder({ store: shelf(), post: db.post })), m = [0, 1].map((i) => new Match({ seat: i, name: 'Zebedee' + i, deck: STARTERS[i].deck, call: 'heads', pipe: pipes[i], rec: yes[i] })); let n = 0;
  for (let i = 0; i < 20000 && m.some((x) => x.checked === null) && !(stop && n > stop); i++) { await tick(); for (const x of m) { assert.equal(x.stuck, null); recs[x.seat] && rs[x.seat].game(x, 'peer'); if (x.myTurn) { assert.equal(x.play(botMove(x.g)), null); n++; } } }
  m.forEach((x, i) => { if (recs[i]) { rs[i].game(x, 'peer'); rs[i].flush(); } }); await tick(20); return { db, m };
}
test('two people: both halves come together as one game', async () => {
  for (const stop of [0, 20]) { const { db, m } = await people([1, 1], [true, true], stop); assert.equal(db.d.size, 2); assert.ok(!JSON.stringify(db.all()).includes('Zebedee')); const l = merge(db.all()); assert.equal(l.length, 1); const g = await replay(l[0]); assert.ok(l[0].setup.players.every((q) => q.deck)); if (!stop) assert.equal(g.S.win, m[0].g.S.win); }
  const { db } = await people([1, 0], [true, true], 20); assert.equal(db.d.size, 1); await replay(db.all()[0]);      // only one side got out, and it still replays
});
test('two people: if either has it off, neither side records', async () => { const { db } = await people([1, 1], [true, false], 20); assert.equal(db.sent, 0); });
test('lessons: steps, wrong taps and where they stopped', async () => {
  const db = desk(), rec = recorder({ store: shelf(), post: db.post }), m = new Lesson('fundamentals'); rec.lesson(m); m.next(); rec.lesson(m); rec.miss(m); rec.help(m); rec.flush(); await tick(20);
  const [r] = db.all(); assert.equal(r.lesson, 'fundamentals'); assert.equal(r.step, m.i); assert.equal(r.miss[m.i], 1); assert.match(await report([r]), /1 started, 0 finished/);
});
