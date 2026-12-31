// The practice rival. It scores what it could do and takes the best one. It only looks at what a player in its seat could see.
import { CARDS as C, MOTIVES, KINDS } from './cards.js';
import { card, fam, fams, cost, power, kinds, company, sideOf, total, spellPower, base, forRival, hasKind, sameKind, canBlock, generic, heroPower, findType } from './engine.js';

const top = (l, f) => l.reduce((b, x) => (b === undefined || f(x) > f(b) ? x : b), undefined);
const EXTRA = { 'Crossing Guard': 1.5, 'Short Fuse': 0.8, 'Quicksilver': 0.8, 'Mosquito': 1, 'Corner Spider': 1.5, 'Bin Raccoon': 1.2, 'Sleepwalker': 2.5, 'Furnace Hound': 0.5, 'Fire Inspector': 1, 'Monster Under the Bed': 1.5, 'Slot Machine': 1 };
const ARRIVE = { 'Night Guard': 0.9, 'Soup Kitchen Cook': 0.8, 'Group Photo': 0.8, 'Goldfish': 0.3, 'Vending Machine': 1.5, 'Piggy Bank': 0.8, 'The Previous Owner': 1.2, 'The Matchmaker': 1, 'Escalator': 1.5, 'Shopping Cart': 1.2, 'Homing Pigeon': 0.9, 'Undertow': 0.8, 'Tow Truck': 0.8, 'Fumes': 1, 'The Line Cook': 1, 'Toll Booth': 0.8, 'Music Box': 0.8, 'Billboard': 0.8, 'Junk Drawer': 0.4, 'The Census Taker': 1, 'Ball and Chain': 2, 'The Best Man': 0.8, 'The Debt Collector': 1, 'Rat in the Walls': 0.6, 'Filing Cabinet': 1.5, 'Dust': 1.2, 'Alley Cats': 0.8, 'Ring Bear': 0.8, 'The Night Pharmacist': 0.6, 'Bedbug': 0.6, 'Stray Cat': 0.5, 'Fireflies': 0.5, 'Smoke Break': 0.5, 'Ghost Sign': 0.5, 'The Doorman': 0.8, 'Guinea Pig': 0.4 };      // what a familiar is worth on top of its Power
const CHARMS = { 'Packed Lunch': 1.2, 'Promise Ring': 1, 'Snake Oil': 1, 'Employee of the Month': 1, 'Matchbook': 2, 'Carpool': 0.8, 'Bus Pass': 1, 'Slippers': 0.4 };
const rush = (f) => (f.n === 'Toaster' && f.tok < 1 ? 2 : f.n === 'Something Borrowed' && f.bind.length > 1 ? 4 : 0);      // Power it gets by attacking
const val = (f) => base(f) + 2 * f.tok + (f.charm !== null ? C[f.charmName].power : 0) + 3.75 * (1 - 0.6 ** f.bind.length);

// What the bot thinks things are worth. Found by playing sets of numbers against each other.
export const W0 = { draw: 0.9, rune: 2.6, runeB: 0.875, rune2: 0.8, ward: 2.1, wardB: 0.3, chA: -0.2, chP: 0.5, chB: 0.625, chR: 1, brood: 0.8, sP: 0.62, sC: 0.75, sPip: 0.3, sCard: 0.312, sB: 1.12, sQ: 0.6, sTwo: 2.7, cl0: 5, clLose: 3, clBold: 5, clS: 1.172, tired: 0.15, ward0: 1.8, arr: 1, ex: 1, mRevenge: 1, mLove: 1, mMoney: 0.625, mJealousy: 1.6, mFear: 1, noise: 1.2, hx: 0.35, track: 8 };
// How well the rival plays. The rules never change: an easier rival attacks less, brings fewer familiars, adds fewer cards and picks its second-best move more often.
//   shake  how often it picks something other than its best move    atk, crew  attacks a round, and familiars in each
//   wait   the first round it attacks in    off  it never attacks in every third round    cards  hexes and wards in one clash    miss  how often it lets a clash go    favs  favours it adds to a new familiar
export const LEVELS = { Easy: { shake: 2, atk: 1, crew: 1, wait: 2, off: 3, cards: 1, miss: 0.6, favs: 1, wall: 1 }, Medium: { shake: 1.5, atk: 1, crew: 2, wait: 1, cards: 1, miss: 0.45, favs: 1, wall: 2 }, Hard: { shake: 0.3, atk: 9, crew: 9, wait: 1, cards: 99, miss: 0, favs: 99, wall: 9 } };
export function botMove(g, rnd = Math.random, q = W0, lv = LEVELS.Hard) {
  const S = g.S, d = g.d, p = d.who, me = S.p[p], rv = S.p[1 - p];
  const nm = (id) => S.name[id], have = (k) => me.circ.filter((c) => c.k === k).length;
  const keep = (id) => { const c = C[nm(id)]; if (c.t === 'rune') return have(c.kind) === 0 ? 2.5 : have(c.kind) === 1 ? 2 : 0.5; return c.t === 'hex' ? 1 + c.power * 0.35 : 2.2; };
  const cheap = (l) => l.slice().sort((a, b) => keep(a) - keep(b));
  const payWith = (l, n) => { const c = cheap(l); return n > c.length ? null : { pip: 0, pay: c.slice(0, n) }; };

  if (d.k === 'pick') return { v: pick() };
  if (d.k === 'block') return { f: block() };
  if (d.k === 'act') return act();
  return ritual();

  function pick() {
    const n = d.max, from = d.from, F = (id) => fam(S, id), mine = (id) => F(id).own === p;
    if (d.type === 'fam') {
      const score = (id) => {
        const f = F(id), v = val(f);
        if (d.why === 'Jealousy') return mine(id) ? 2.8 + 0.01 * (base(f) - 4 * f.bind.length) : f.bind.length === 1 ? 0.4 * base(f) : 1.2;      // whichever half is worth more, as in worth()
        if (['Cross My Heart', 'Last Witness', 'I Can Wait', 'The Best Man'].includes(d.why)) return base(f) - 4 * f.bind.length;
        if (d.why === 'Soup Kitchen Cook') return Math.max(0.1, base(f) + 9 - 3 * f.bind.length);
        if (d.why === 'Revenge') return (mine(id) ? 0.5 : 0) + base(f) * 0.2 + 2 * f.bind.length;
        if (d.why === 'You and Me, Outside') return mine(id) ? v : -v;
        if (d.why === 'Imaginary Friend') return base(f);
        if (d.why === 'Fear') return (mine(id) ? me.rit > 0 : f.up) ? v : v * 0.3;
        if (d.why === 'Lead into Gold') return (mine(id) ? -f.tok : f.tok) * 100 + v;
        if (/binding from a rival/.test(d.text)) return base(f) + (f.bind.length === 1 ? 10 : 0);
        if (d.why === 'Something Borrowed') return f.bind.length > 1 ? 1 : -1;
        return v;
      };
      const l = from.slice().sort((a, b) => score(b) - score(a));
      return d.may ? l.slice(0, n).filter((id) => score(id) > 0) : l.slice(0, n);
    }
    if (d.type === 'ward') return from.filter((id) => C[nm(id)].t === 'ward').slice(0, 1);
    if (d.type === 'deck') { const l = from.filter((id) => C[nm(id)].t === findType(d)); return l.length ? [top(l, keep)] : []; }
    if (d.type === 'kind') { const l = fams(S, 1 - p).filter((f) => f.up); return [top(from, (k) => l.filter((f) => hasKind(f, k)).reduce((a, f) => a + val(f), 0))]; }
    if (d.type === 'look') { const l = from.filter((id) => C[nm(id)].t === 'hex'); return n && l.length ? [top(l, keep)] : []; }
    if (['grudge', 'peek', 'discard'].includes(d.type)) { const l = cheap(from).reverse(); return ['Jealousy', 'Cross My Heart', 'Tote Bag', 'The Auctioneer', 'The Best Man'].includes(d.why) ? l.slice(-n) : l.slice(0, n); }
    if (d.type === 'hand') return cheap(from).slice(0, n);
    return from.slice(0, n);
  }

  function block() {
    const cl = S.clash, atk = sideOf(S, 1 - p), a0 = total(S, 1 - p) - heroPower(S, 1 - p, atk, []), a = (l) => a0 + heroPower(S, 1 - p, atk, l) - heroPower(S, p, l, atk), l = d.from.map((id) => fam(S, id)).sort((x, y) => val(x) - val(y));
    if (a([]) <= 0 || (lv.miss && rnd() < lv.miss / 2)) return [];
    const one = l.find((f) => power(S, f, [f], true).n >= a([f])); if (one) return [one.id];
    const all = l.reduce((n, f) => n + power(S, f, l, true).n, 0);
    return l.length && l.length <= lv.wall && all + 4 >= a(l) ? l.map((f) => f.id) : [];
  }

  function act() {
    const cl = S.clash, def = cl.by !== p, gap = total(S, 1 - p) - total(S, p), need = def ? gap : gap + 1;
    if (need <= 0 || cl.cards[p].length >= lv.cards || (lv.miss && rnd() < lv.miss)) return { do: 'pass' };
    const o = [], mine = sideOf(S, p), theirs = sideOf(S, 1 - p);
    const add = (id, a) => {
      const n = nm(id), k = cost(S, p, n), pay = payWith(me.gr, k); if (!pay) return;
      let v = spellPower(S, p, n, pay.pay.length, a.h), out = fams(S, p).filter((f) => !f.up && !mine.includes(f)), mx = (l) => Math.max(0, ...l), pw = (f, s) => power(S, f, s, s === mine ? def : !def).n;
      const join = (l) => mx(l.map((f) => power(S, f, [...mine, f], def).n)), gone = (l) => mx(l.map((f) => pw(f, theirs)));
      if (n === 'Fan the Flames') v += 2 * mine.some((f) => f.tok < 1);
      if (n === 'Ask Anybody') v += 2 * mine.some((f) => generic(f) && f.tok < 1);
      if (n === 'Promise Kept') v += 2 * mine.some((f) => f.tok < 1 && f.bind.length);
      if (n === 'Water It Down') v += 2 * theirs.some((f) => f.tok > -1);
      if (n === 'I’ll Take That') v += theirs.some((f) => f.tok === 1) ? 2 + 2 * mine.some((f) => f.tok < 1) : 0;
      if (n === 'Lead into Gold') v += 4 * (theirs.some((f) => f.tok === 1) || mine.some((f) => f.tok === -1));
      if (['Reel It In', 'Revolving Door', 'Who’s There?', 'Yard Sale'].includes(n)) v += join(out);
      if (n === 'Back Me Up') v += join(fams(S, p).filter((f) => f.bind.length && !mine.includes(f)));
      if (n === 'Blood in the Water' && theirs.some((f) => !f.bind.length)) v += join(out);
      if (n === 'Speak of the Devil') v += join(out.filter((f) => mine.some((x) => sameKind(x, f))));
      if (n === 'Cut in Line') v += join(fams(S, p).filter((f) => f.up && !mine.includes(f)));
      if (n === 'You Can Leave Now') v += gone(theirs.filter((f) => !f.bind.length));
      if (n === 'Take a Walk') v += gone(theirs);
      if (n === 'You and Me, Outside' && mine.length && theirs.length) v += 3 * (mx(mine.map((f) => pw(f, mine))) > Math.min(...theirs.map((f) => pw(f, theirs))));
      if (n === 'Acquired Taste') v += Math.min(3, me.hand.length - 1);
      if (n === 'Tag, You’re It') v += 2 * mine.some((f) => f.moved === S.day && f.tok < 1);
      if (n === 'It Was Just a Dream') v += cl.hexes.filter((x) => x.p !== p).at(-1)?.n || 0;
      if (n === 'I Know What You Did') v += Math.min(2, Math.floor(rv.hand.length / 3));
      if (n === 'Don’t Call Me That') v += 2 * mx(KINDS.map((k) => theirs.filter((f) => f.tok > -1 && hasKind(f, k)).length));
      if (n === 'Hot Doorknob') v += 2 * theirs.some((f) => f.tok > -1);
      if (n === 'Smoke Alarm') v += 2 * mine.some((f) => f.tok < 1);
      if (n === 'Spiked Punch') v += 2 * theirs.filter((f) => f.tok > -1).length;
      if (n === 'Lullaby') v += gone(theirs);
      if (n === 'Restraining Order') v += mx(KINDS.map((k) => theirs.filter((f) => hasKind(f, k)).reduce((x, f) => x + pw(f, theirs), 0)));
      if (n === 'Road Closed') v = need;
      if (n === 'Tripwire') v += mx(me.wards.map((w, h) => (w === null || h === a.h ? 0 : spellPower(S, p, nm(w), 0, h))));
      if (n === 'Clothesline') v += Math.max(0, ...theirs.map((f) => power(S, f, theirs, false).n));
      if (me.hero === 'Aunt Dot') v -= Math.min(2, Math.floor(me.gr.length / 4)) - Math.min(2, Math.floor((me.gr.length - pay.pay.length) / 4));      // spending the Grudge costs Dot Power
      if (v > 0) o.push({ v, c: k * q.hx + (a.do === 'hex' ? keep(id) : 1), a: { ...a, ...pay } });
    };
    if (!cl.shut[p]) for (const id of me.hand) if (card(S, id).t === 'hex') add(id, { do: 'hex', c: id });
    if (def) me.wards.forEach((id, h) => { if (id !== null) add(id, { do: 'ward', h }); });
    const ok = o.filter((x) => x.v >= need); if (ok.length) return top(ok, (x) => -x.c).a;
    // a ward somebody looked at is no secret: don't spend cards on a clash it would turn
    const trap = def ? 0 : Math.max(0, ...rv.wards.map((w, h) => (w !== null && rv.wseen[h] && cost(S, 1 - p, nm(w)) <= rv.gr.length ? spellPower(S, 1 - p, nm(w), 0, h) : 0)));
    const reach = o.map((x) => x.v).sort((a, b) => b - a).slice(0, 3).reduce((a, b) => a + b, 0);
    return reach >= need + trap ? top(o, (x) => x.v - x.c).a : { do: 'pass' };
  }

  function worth(s) { return q['m' + s] * worth1(s); }
  function worth1(s) {
    const mine = fams(S, p), rf = fams(S, 1 - p), P = (f) => base(f), mx = (l) => Math.max(0, ...l);
    return { Revenge: () => 2.2 + 0.6 * mx([...mine, ...rf].map((f) => f.bind.length)), Love: () => 2.4,
      Money: () => 0.85 * Math.min(4, me.gr.length), Jealousy: () => mx([me.gr.length && mine.length ? 2.8 : 0, ...rf.filter((f) => f.bind.length === 1).map((f) => 0.4 * P(f)), rf.some((f) => f.bind.length) ? 1.2 : 0]),
      Fear: () => mx([...mine.filter((f) => !f.up && me.rit > 1).map((f) => 0.4 * P(f)), ...rf.filter((f) => f.up).map((f) => 0.4 * P(f))]) }[s]();
  }

  function ritual() {
    const o = [[q.draw, { do: 'draw' }]];
    const mx = (l) => Math.max(0, ...l), tired = me.rit > 1 ? fams(S, p).filter((f) => !f.up) : [], best = mx(tired.map(base));      // standing somebody up is only worth it with an action left
    for (const c of new Set(me.hand)) {
      const x = card(S, c), n = nm(c);
      if (x.t === 'rune') { const h = have(x.kind); o.push([q.rune - q.runeB * h - 0.15 * me.circ.length + (h === 1 ? q.rune2 * me.fdeck.filter((f) => C[nm(f)].kind === x.kind).length / 3 : 0), { do: 'chalk', c }]); }
      if (x.t === 'ward') o.push([q.ward - q.wardB * me.wards.filter((w) => w !== null).length, { do: 'ward', c }]);
      if (x.t === 'charm') {
        const pay = payWith(me.hand.filter((i) => i !== c), cost(S, p, n)), bad = ['Lit Fuse', 'Side Effects'].includes(n), f = top(fams(S, forRival(n) ? 1 - p : p).filter((f) => f.charm === null), (f) => base(f) * 0.2 + (bad ? -2 : 2) * f.bind.length + f.up);
        if (pay && f) o.push([q.chA + q.chP * (forRival(n) ? q.chR : 1) * Math.abs(x.power) * (1 + (bad ? 0 : q.chB * f.bind.length)) + (['Short Leash', 'Strong Coffee', 'Energy Drink', 'Weighted Blanket'].includes(n) && !f.up ? 1.5 : 0) + (n === 'Tote Bag' && me.gr.length > 1 ? 1.5 : 0) + (n === 'Tool Belt' && me.hand.some((i) => card(S, i).t === 'ward') ? 0.8 : 0) + (n === 'Moss’s Jacket' ? 0.6 * Math.min(3, fams(S, p).filter((y) => y !== f && generic(y)).length) : 0) + (n === 'House Key' ? 0.5 * me.wards.filter((w) => w !== null).length : 0) + (n === 'Heavy Locket' ? 0.6 * f.bind.length : 0) + (CHARMS[n] || 0), { do: 'charm', c, f: f.id, ...pay }]);
      }
    }
    if (me.gr.length) { const l = cheap(me.gr); o.push([q.brood + 0.1 * keep(l[l.length - 1]), { do: 'brood', take: l[l.length - 1], bury: l.length > 1 ? l[0] : null }]); }
    me.circ.forEach((c, i) => {
      if (!c.up) return; const two = have(c.k) > 1;
      for (const f of me.fdeck) {
        const x = C[nm(f)]; if (x.kind !== c.k) continue;
        const k = cost(S, p, nm(f)), pip = 0; if (k > me.hand.length) continue; const pay = { pip, pay: cheap(me.hand).slice(0, k) };      // cards first, because they come back as hexes
        const rest = cheap(me.hand.filter((h) => !pay.pay.includes(h)));
        for (let nb = 0; nb <= Math.min(lv.favs, rest.length + me.pips - pip); nb++) {
          const bpip = Math.min(nb, me.pips - pip), bonus = (two ? q.sTwo : 0) + 0.45 * x.power + q.arr * (ARRIVE[nm(f)] || 0) + (['The Dog Walker', 'Getaway Car', 'Night Nurse'].includes(nm(f)) ? 0.35 * best : nm(f) === 'The Bus Driver' ? 0.35 * tired.reduce((a, y) => a + base(y), 0) : 0) + 0.35 * mx(tired.filter((y) => y.n === 'Tailgater' || y.charmName === 'Carpool').map(base)) + (nm(f) === 'Imaginary Friend' ? 0.15 * (Math.max(1, ...fams(S, p).map(base)) - 1) : 0) + (me.hu ? 0 : me.hero === 'Gil' && !x.school ? 0.6 : me.hero === 'Vesper' && nb ? 0.8 : me.hero === 'Wick' && two ? 0.8 : 0);
          o.push([q.sP * x.power - q.sC * (k - pip) - q.sPip * (pip + bpip) - q.sCard * (nb - bpip) + q.sB * x.power * (1 - q.sQ ** nb) + bonus + 0.8, { do: 'use', i, f, ...pay, bpip, bind: rest.slice(0, nb - bpip) }]);
        }
      }
    });
    const up = fams(S, p).filter((f) => f.up).sort((a, b) => val(b) - val(a)).slice(0, 5), sins = Object.keys(MOTIVES).filter((s) => S.sins[s].up);
    const been = S.log.filter((l) => l.day === S.day && l.p === p && l.t.startsWith('{P} attacked for')).length;
    if (up.length && sins.length && S.day >= lv.wait && (!lv.off || S.day % lv.off) && been < lv.atk) {
      const dv = fams(S, 1 - p).filter(canBlock), dn = dv.reduce((a, f) => a + power(S, f, dv, true).n, 0), wards = rv.wards.filter((w) => w !== null).length;
      const hex = me.hand.filter((c) => card(S, c).t === 'hex' && cost(S, p, nm(c)) <= me.gr.length).map((c) => card(S, c).power).sort((a, b) => b - a).slice(0, 2).reduce((a, b) => a + b, 0);
      const theirs = Math.min(5, 0.35 * rv.hand.length) + Math.min(3, 0.3 * rv.gr.length), sin = top(sins, (s) => worth(s) + 0.9 * S.sins[s].pips + rnd() * q.noise);
      const lead = p === 0 ? S.track : -S.track, pips = 0.9 * S.sins[sin].pips;
      for (let m = 1; m < 1 << up.length; m++) {
        const t = up.filter((_, i) => (m >> i) & 1); if (t.length > lv.crew) continue;
        const tot = t.reduce((a, f) => a + power(S, f, t, false).n + rush(f), 0) + heroPower(S, p, t, dv) - heroPower(S, 1 - p, dv, t), chance = 1 / (1 + Math.exp(-(tot + hex - dn - q.ward0 * Math.sqrt(wards) - theirs + q.clBold) / q.clS));
        const win = q.cl0 + worth(sin) + pips + (lead >= 2 ? q.track : 0) + (rv.prize.length ? 0 : 8), lose = q.clLose + pips + (me.prize.length ? 0 : 9);
        const spent = t.slice(1).filter((f) => !company(f)).reduce((a, f) => a + q.tired * base(f), 0), ex = t.length > 1 ? q.ex * t.reduce((a, f) => a + (EXTRA[f.n] || 0), 0) : 0;
        o.push([chance * win - (1 - chance) * lose - spent + ex + (t.length > 1 && me.hero === 'Marlo' && !me.hu ? q.draw : 0) + (t.some((f) => f.n === 'Hitchhiker') ? 0.4 * mx(fams(S, p).filter((f) => !f.up).map(base)) : 0), { do: 'clash', f: t.map((f) => f.id), sin }]);
      }
    }
    return top(o.map((x) => [x[0] + rnd() * lv.shake, x[1]]), (x) => x[0])[1];
  }
}
