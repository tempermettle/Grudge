import { Game, audit, costs, canPay, PAIR, deckProblems, canSet, forRival } from '../docs/engine.js'; import { CARDS as C } from '../docs/cards.js'; import { mixed, STARTERS } from '../docs/decks.js'; import { botMove } from '../docs/bot.js';
const odd = { hero: 'Abbot', spells: [...['Beast','Shade','Golem','Devil'].flatMap(k=>Array(4).fill(k+' Rune')), ...['I Know What You Did','I’d Know It Anywhere','Plan B','Tripwire','Doorbell Camera','Restraining Order','Good as New','Full Name','Tool Belt','Who’s There?','Wet Paint'].flatMap(n=>[n,n]),'Don’t Call Me That','Peel It Off'], familiars: ['The City Clerk','Phone Book','The Locksmith','Cuckoo','Hedgehog','The Understudy','Pigeon','The Intern','Mailbox','Moss’s Dog','The Old Caretaker','Imaginary Friend'] };
const R = (n) => Math.floor(Math.random() * n); let bad = 0, looks = 0, mails = 0; const seen = {}, used = {};
for (let s = 0; s < +process.argv[2]; s++) {
  const mk = () => { return R(3) ? mixed(R) : R(4) ? STARTERS[R(10)].deck : odd; }, d = [mk(), mk()];
  const o = (hide) => ({ seed: 'f' + s + process.argv[3], first: R.f ?? 0, players: d.map((deck, i) => ({ name: 'p' + i, hero: deck.hero, deck: hide === i ? null : deck, secret: hide === i ? null : 'z' + i })) });
  const g = [new Game(o(1)), new Game(o(0))]; let n = 0, last = [];
  try { while (g[0].d && n++ < 3000) {
    const w = g[0].d.who, D = g[w].d, S = g[w].S; let a;
    if (D.k === 'pick' && R(2)) { for (let t = 0; t < 60; t++) { const l = D.from.slice().sort(() => Math.random() - 0.5).slice(0, D.min + R(D.max - D.min + 1)); if (!D.check({ v: l })) { a = { v: l }; break; } } }
    if (D.k === 'block' && R(2)) a = { f: D.from.filter(() => R(2)) };
    if (process.env.FORCE && D.k === 'ritual' && R(4)) { const q = S.p[w], T = (c) => C[S.name[c]], dog = S.f.find((f) => f.own === w && f.up && f.n === 'Moss’s Dog'), wd = q.hand.find((c) => T(c).t === 'ward'), at = q.wards.indexOf(null), sin = Object.keys(S.sins).find((s) => S.sins[s].up);
      const us = q.fdeck.find((c) => ['Moss’s Dog', 'Mailbox'].includes(S.name[c]) && q.circ.some((r) => r.up && r.k === T(c).kind));
      if (dog && sin && R(2)) a = { do: 'clash', f: [dog.id], sin }; else if (us !== undefined && q.hand.length > 1) a = { do: 'use', i: q.circ.findIndex((r) => r.up && r.k === T(us).kind), f: us, pay: [...q.hand.slice(0, costs(S, w, S.name[us])[0]), ...q.gr.slice(0, costs(S, w, S.name[us])[1])], bind: [] }; else if (wd !== undefined && at >= 0) a = { do: 'ward', c: wd }; }
    // now and then, set anything, or use anything that's set whether or not it helps
    if (!a && D.k === 'ritual' && !R(5)) { const l = S.p[w].hand.filter((c) => canSet(S.name[c])); if (l.length) a = { do: 'ward', c: l[R(l.length)] }; }
    if (!a && D.k === 'act' && R(2)) { const q = S.p[w], l = q.wards.flatMap((c, h) => (c === null ? [] : [[c, h]])), [c, h] = l[R(l.length || 1)] || []; if (c !== undefined) { const n = S.name[c], t = C[n].t, [kh, kr] = costs(S, w, n), side = [S.clash.by === (forRival(n) ? 1 - w : w) ? S.clash.atk : S.clash.def][0], f = side.find((i) => S.f.some((x) => x.id === i && x.charm === null));
      const b = { do: t === 'ward' ? 'ward' : 'set', h, pay: [...q.hand.slice(0, kh), ...q.gr.slice(0, kr)], ...(t === 'charm' ? { f } : {}) }; if (!D.check(b)) { a = b; used[n] = (used[n] || 0) + 1; } } }
    a ??= R(12) || D.k !== 'ritual' ? botMove(g[w]) : { do: 'pass' };
    last.push([w, D.k, D.why, JSON.stringify(a)].join(' ')); const x = g[w].submit(a); if (x.error) throw new Error('mine ' + x.error);
    for (const k of g[w].S.log.slice(-6)) seen[k.t.split(/[ :]/)[0]] = 1;
    const y = g[1 - w].submit(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(x.reveal))); if (y.error) throw new Error('theirs ' + y.error);
    if (JSON.stringify(g[0].S.log) !== JSON.stringify(g[1].S.log) || g[0].d?.k !== g[1].d?.k || g[0].d?.who !== g[1].d?.who) throw new Error('drift');
  } for (const l of g[0].S.log) { looks += /looked at a set card/.test(l.t); mails += /^Mailbox: /.test(l.t); } const r = audit(o(), g[0].history); if (r) throw new Error('audit ' + r + d.map((x) => deckProblems(x).join())); if (n >= 3000) throw new Error('endless'); } catch (e) { if (bad++ < 4) console.log(s, e.message, e.stack.split('\n').slice(1, 5).join('|').replace(/file:\S*docs/g, ''), last.slice(-4), g.map((x) => x.S.log.at(-1).t)); }
}
console.log('bad', bad); if (process.env.USED) console.log(Object.keys(used).length, 'set cards used', Object.entries(used).filter(([n]) => C[n].text.includes('If this was set'))); if (process.env.FORCE) console.log('dog looked', looks, 'mailbox drew', mails);
