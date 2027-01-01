// Motion. Every draw replaces the table, so this looks at it just before and just after, works out what changed, and shows it happening.
// Nothing here touches the game. With motion off, the table simply changes, and a rival's card is still held up so you can read it.
//
// Markers in the page: data-m names a thing or a place, data-n is a number that bumps when it changes.
//   c:id  a card in your hand     u:id  a familiar      w:p:i  a ward      o:p:Kind  a circle
//   z:p:zone  a pile, or a hand you can't see           x:p:i  a card played in this clash
const root = document.documentElement, os = matchMedia('(prefers-reduced-motion: reduce)');
const LEVELS = { full: 1, quick: 0.5, off: 0 };
let level = null, kit = null, waits = 0, slow = 1, until = 0;
const layer = document.createElement('div'); layer.id = 'fly'; layer.setAttribute('aria-hidden', 'true');
const landing = new Map();                                   // things still in the air, and when they land

export const motion = {
  names: Object.keys(LEVELS),
  get level() { return level ?? (os.matches ? 'off' : 'full'); },
  set level(v) { level = v in LEVELS ? v : null; root.classList.toggle('still', this.off); },
  get off() { return this.level === 'off'; },
  get busy() { return waits > 0 || this.left > 0; },
  get left() { return Math.max(0, until - performance.now()); },      // how long until everything on the table has stopped moving
  set slow(v) { slow = v; },                                          // the tutorial runs slower
  wait(ms) { until = Math.max(until, performance.now() + ms); },
  deal,
  use(k) { kit = k; document.body.append(layer); this.level = k.level; os.addEventListener?.('change', () => root.classList.toggle('still', this.off)); },
  clear() { layer.replaceChildren(); landing.clear(); until = 0; },
};
const k = () => (LEVELS[motion.level] || 0) * slow;
const later = (f, ms) => { if (!motion.off) setTimeout(f, ms * k()); };
const sound = (n, delay) => later(() => kit.sound?.(n), delay);
const hold = (ms) => { waits++; setTimeout(() => { waits--; }, ms); };          // the practice rival waits for this
const run = (e, frames, ms, o = {}) => (motion.off || !e ? null : motion.wait((ms + (o.delay || 0)) * k()), motion.off || !e ? null : e.animate(frames, { duration: ms * k(), easing: 'cubic-bezier(.3,.8,.3,1)', fill: 'backwards', ...o, delay: (o.delay || 0) * k() }));

// ---------- small reactions
// Something wide grows only a little, or it would cover what's beside it.
export const pop = (e, big = 1.12, delay = 0) => { if (!e) return; big = big > 1 ? Math.min(big, 1 + 14 / Math.max(1, e.offsetWidth)) : Math.max(big, 1 - 14 / Math.max(1, e.offsetWidth)); return run(e, [{ scale: 1 }, { scale: big, offset: 0.35 }, { scale: 0.98, offset: 0.7 }, { scale: 1 }], 300, { delay }); };
export const shake = (e) => run(e, [0, -7, 6, -4, 3, 0].map((x) => ({ translate: x + 'px 0' })), 320, { easing: 'ease-out' });
const at = (e) => { const r = e.getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height }; };
const put = (html, cls) => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; layer.append(e); return e; };
function float(r, text, tone, delay = 0) {
  if (motion.off || !r) return; const e = put(text, 'float ' + tone); e.style.left = r.x + r.w / 2 + 'px'; e.style.top = r.y + Math.min(26, r.h / 3) + 'px';
  run(e, [{ opacity: 0, translate: '-50% 10px', scale: 0.7 }, { opacity: 1, translate: '-50% -8px', scale: 1.1, offset: 0.18 }, { opacity: 1, translate: '-50% -16px', scale: 1, offset: 0.7 }, { opacity: 0, translate: '-50% -34px' }], 1300, { delay, fill: 'both' });
  setTimeout(() => e.remove(), (delay + 1350) * k());
}
function flash(r, delay = 0) {
  if (motion.off || !r) return; const e = put('', 'ring'); Object.assign(e.style, { left: r.x + r.w / 2 + 'px', top: r.y + r.h / 2 + 'px' });
  run(e, [{ opacity: 0, scale: 0.2 }, { opacity: 0.95, scale: 0.35, offset: 0.1 }, { opacity: 0, scale: 1.9 }], 520, { delay, fill: 'both', easing: 'ease-out' }); setTimeout(() => e.remove(), (delay + 560) * k());
}

// Setting the table before round 1: lives, motives and hands are dealt from their decks, one card at a time.
function deal(step) {
  if (motion.off) return; const $$ = (q) => [...document.querySelectorAll(q)].filter((e) => e.offsetWidth), one = (q) => $$(q)[0], mid = one('.mid');
  const from = (l, src, gap, flip) => l.forEach((e, i) => {
    const r = e.getBoundingClientRect(), b = (src || mid).getBoundingClientRect(), x = b.left + b.width / 2 - r.left - r.width / 2, y = b.top + b.height / 2 - r.top - r.height / 2;
    run(e, [{ translate: `${x}px ${y}px`, scale: 0.5, opacity: 0 }, { translate: `${x}px ${y}px`, scale: 0.6, opacity: 1, offset: 0.1 }, { translate: '0 0', scale: 1, opacity: 1 }], 480, { delay: i * gap }); if (flip) run(e, [{ transform: 'rotateY(90deg)' }, { transform: 'rotateY(90deg)', offset: 0.45 }, { transform: 'none' }], 480, { delay: i * gap }); sound('drop', i * gap + 380);
  });
  const mine = one('.base.me .deck'), rv = one('.base.rv .deck');
  if (step === 3) { from($$('.who.me .prizes i'), mine, 130); from($$('.who.rv .prizes i'), rv, 130); }
  else if (step === 4) from($$('.sin'), one('.mdk span'), 220, true);
  else if (step === 5) { from($$('.hand .card'), mine, 180); from($$('.base.rv .fan i'), rv, 180); }
}

// ---------- reading the table
function zones(S, me) {
  const z = new Map();
  S.p.forEach((q, p) => {
    for (const n of ['deck', 'gr', 'disc', 'prize', 'fdeck']) for (const id of q[n]) z.set(id, `z:${p}:${n}`);
    for (const id of q.hand) z.set(id, p === me ? 'c:' + id : `z:${p}:hand`);
    for (const c of q.circ) z.set(c.id, `o:${p}:${c.k}`);
    q.wards.forEach((id, i) => { if (id !== null) z.set(id, `w:${p}:${i}`); });
  });
  for (const f of S.f) { z.set(f.id, 'u:' + f.id); if (f.charm !== null) z.set(f.charm, `u:${f.id}:worn`); for (const id of f.bind) z.set(id, `u:${f.id}:under`); }
  return z;
}
const spotOf = (key) => (key.startsWith('u:') ? key.split(':').slice(0, 2).join(':') : key);
const known = (S, me, id) => S.name[id] && (S.pub[id] || S.owner[id] === me);

let last = null;
export function before(app) {
  const m = new Map(), on = new Set();
  for (const e of app.querySelectorAll('[data-m]')) if (e.offsetWidth) m.set(e.dataset.m, { r: at(e), n: e.dataset.n, up: e.dataset.up, pow: e.querySelector('.pow')?.textContent, tok: e.dataset.tok, b: e.dataset.b });
  for (const e of app.querySelectorAll('[data-k][aria-pressed=true],.card.on')) on.add(e.dataset.k);
  return { m, on };
}

// ---------- showing it
export function after(app, was, o) {                         // o = { S, me, d, view, key }
  const els = new Map(); for (const e of app.querySelectorAll('[data-m]')) if (e.offsetWidth) els.set(e.dataset.m, e);      // some piles have no place on a phone
  const S = o.S, had = last && S && last.S === S ? last : null, now = S ? { S, z: zones(S, o.me), n: S.n, day: S.day, clash: S.clash, plays: S.clash ? S.clash.cards.map((l) => l.length) : [0, 0], result: S.result, in: S.clash ? [...S.clash.atk, ...S.clash.def] : [], hash: o.d ? o.d.k + o.d.who : '', win: S.win, fams: new Set(S.f.map((f) => f.id)) } : null;
  last = now; const t = performance.now();
  if (!S) { landing.clear(); bumps(els, was, 0); picked(app, was); return; }
  if (!had) { landing.clear(); return; }
  const moved = had.n !== now.n, over = moved && had.clash && S.result && S.result !== had.result, newDay = now.day > had.day;
  const place = (key) => { const e = els.get(key); if (e) return at(e); const p = key.split(':'); const alt = els.get(key.startsWith('c:') ? `z:${o.me}:hand` : `z:${p[1]}:hand`); return was.m.get(key)?.r || (alt ? at(alt) : null); };
  const from = (key) => was.m.get(key)?.r || place(key);
  const land = (key, ms) => { if (motion.off) return; landing.set(key, Math.max(landing.get(key) || 0, t + ms * k())); };
  let end = 0;                                               // when the main event is over, and its effects can show

  if (moved) {
    if (over) { end = clashEnd(had, S, o, els, was); }
    // 1. the card that was played
    const flights = [], used = new Set();
    for (const [id, a] of had.z) {
      const b = now.z.get(id); if (a === b || (b && spotOf(a) === spotOf(b))) continue;
      const p = S.owner[id], hidden = !known(S, o.me, id) || (p !== o.me && !!b?.startsWith('w:') && !S.p[p].wseen[Number(b.split(':')[2])]), plays = now.plays[p] > had.plays[p];
      const fromHand = a === 'c:' + id || a === `z:${p}:hand`;
      let kind = null, to = b;
      if (plays && !hidden && ((fromHand && (!b || b.endsWith(':disc')) && kit.type(S.name[id]) === 'hex') || a.startsWith('w:')) && !used.has('x' + p)) { kind = 'play'; to = `x:${p}:${now.plays[p] - 1}`; used.add('x' + p); }
      else if (b === 'u:' + id && !had.fams.has(id)) kind = 'play';
      else if ((fromHand && b?.startsWith('o:')) || ((fromHand || a.startsWith('w:')) && b?.endsWith(':worn'))) kind = 'play';
      else if (fromHand && b?.startsWith('w:')) kind = 'ward';
      if (!to || (a.endsWith(':deck') && to.endsWith(':deck'))) continue; if (o.quiet && hidden && p !== o.me && !kind) continue;
      flights.push({ id, p, a, to, hidden, kind, face: hidden ? null : S.name[id], turned: !hidden && !(a.startsWith('c:') || a.endsWith(':gr') || a.endsWith(':disc') || a.startsWith('u:') || a.startsWith('o:') || (p === o.me && !a.endsWith(':deck') && !a.endsWith(':prize'))) });
    }
    for (const f of flights.filter((x) => x.kind)) {
      const show = f.kind === 'play' && f.p !== o.me, ms = show ? 1600 : 520, r0 = from(spotOf(f.a)), r1 = place(spotOf(f.to));
      if (motion.off) { if (show) { held(f.face, S.p[f.p].name); } continue; }
      if (!r0 || !r1) continue;
      if (show) stage(f, r0, r1, end, ms); else fly(f, r0, r1, end, ms);
      land(spotOf(f.to), end + ms); const e = els.get(spotOf(f.to)); pop(e, 1.14, end + ms); flash(r1, end + ms - 60); end += ms;
    }
    // 2. everything it cost and caused
    const toll = flights.filter((f) => !f.kind && newDay && ((f.a.startsWith('u:') && !f.a.endsWith(':under')) || f.a.startsWith('z:') && f.to.endsWith(':fdeck'))), rest = flights.filter((f) => !f.kind && !toll.includes(f));
    // The round ends: a favour comes off each familiar in turn, and whoever has none to give walks off.
    if (newDay) {
      for (const f of S.f) { const e = els.get('u:' + f.id), a = was.m.get('u:' + f.id); if (!e || !a || f.bind.length >= Number(a.b || 0)) continue; float(at(e), '−1 favour', 'cold', end); pop(e, 0.94, end); sound('drop', end); end += 420; }
      for (const f of toll) { const r0 = from(spotOf(f.a)), r1 = place(spotOf(f.to)); if (!r0 || !r1) continue; if (f.a.startsWith('u:')) { float({ ...r0, y: r0.y - 26 }, 'No favours, so it leaves', 'cold', end); sound('leave', end + 350); fly(f, r0, r1, end, 1300); end += 1150; } else { fly(f, r0, r1, end, 480); end += 60; } }
      end += 350;
    }
    const pays = rest.filter((f) => /:(gr|deck|under)$/.test(f.to) && !over), others = rest.filter((f) => !pays.includes(f)), t0 = end, gap = o.quiet && pays[0]?.p === o.me ? 260 : 130;
    pays.slice(0, 8).forEach((f, i) => { const r0 = from(spotOf(f.a)), r1 = place(spotOf(f.to)); if (r0 && r1) { fly(f, r0, r1, t0 + i * gap, 420); pop(els.get(spotOf(f.to)), 1.1, t0 + i * gap + 400); sound('drop', t0 + i * gap + 380); } });
    if (pays.some((f) => f.p === o.me) && flights.some((f) => f.kind)) end += Math.min(8, pays.length) * gap + 300;
    others.slice(0, 14).forEach((f, i) => { const r0 = from(spotOf(f.a)), r1 = place(spotOf(f.to)); if (!r0 || !r1) return; const d = end + i * 90; fly(f, r0, r1, d, 460); if (f.to.startsWith('c:') || f.to.startsWith('w:')) land(f.to, d + 440); else pop(els.get(spotOf(f.to)), 1.06, d + 440); });
    // a new rune: its light runs to the familiar deck, because that's what it opens
    for (const [key, e] of els) if (key.startsWith(`o:${o.me}:`) && Number(e.dataset.n) > Number(was.m.get(key)?.n || 0)) {
      const p = els.get(`z:${o.me}:fdeck`), kind = key.split(':')[2]; if (!p) continue; const a = at(e), b = at(p), s = put('', 'spark1', { left: a.x + a.w / 2 + 'px', top: a.y + a.h / 2 + 'px' });
      run(s, [{ opacity: 0, translate: '0 0' }, { opacity: 1, offset: 0.15 }, { opacity: 1, translate: `${b.x + b.w / 2 - a.x - a.w / 2}px ${b.y + b.h / 2 - a.y - a.h / 2}px` }], 750, { delay: end, fill: 'both' }); setTimeout(() => s.remove(), (end + 780) * k() + 30);
      pop(p, 1.18, end + 740); flash(b, end + 720); float(b, `You can summon a ${kind}`, 'good', end + 760); sound('favour', end + 740); end += 1300;
    }
    if (others.length) hold((end + others.length * 90 + 300) * k()); else if (end) hold((end + 150) * k());
    // 3. what happened to each familiar
    for (const f of S.f) {
      const e = els.get('u:' + f.id), a = was.m.get('u:' + f.id); if (!e || !a) continue; const r = at(e); let d = end;
      const tok = f.tok - Number(a.tok || 0), b = f.bind.length - Number(a.b || 0); const joins = S.clash && [...S.clash.atk, ...S.clash.def].includes(f.id) && !(had.in || []).includes(f.id); if (joins) continue;
      if (tok) { float(r, tok > 0 ? (f.tok > 0 ? 'Boosted' : 'Back to normal') : f.tok < 0 ? 'Weakened' : 'Back to normal', tok > 0 ? 'hot' : 'cold', d); pop(e, tok > 0 ? 1.13 : 0.9, d); if (tok > 0) flash(r, d); d += 260; }
      if (b && had.fams.has(f.id) && !newDay) { float(r, `${b > 0 ? '+' : '−'}${Math.abs(b)} favour${Math.abs(b) > 1 ? 's' : ''}`, b > 0 ? 'good' : 'cold', d); if (b > 0) sound('favour', d); d += 260; }
      if (a.up !== undefined && (a.up === '1') !== f.up) run(e.querySelector('.ic'), [{ rotate: f.up ? '90deg' : '-90deg' }, { rotate: '0deg' }], 420, { delay: end, easing: 'cubic-bezier(.4,1.5,.5,1)' });
    }
    // 5. whose go it is
    if (o.d && o.d.who === o.me && o.d.k === 'ritual' && had.hash !== now.hash && !o.quiet) banner('Your turn', 'me', end);
    if (S.clash && !had.clash) { const e = els.get('strip'); run(e, [{ opacity: 0, scale: '.7 .4' }, { opacity: 1, scale: '1.03 1.08', offset: 0.6 }, { opacity: 1, scale: '1 1' }], 420); hold(700 * k()); }
    if (S.clash && !motion.off) end = Math.max(end, muster(S, had, els, was, end));
  }
  // slide whatever stayed on the table but sits somewhere new
  for (const [key, e] of els) {
    const a = was.m.get(key); if (!a || key === 'strip' || key.startsWith('z:')) continue;
    const r = at(e), dx = a.r.x - r.x, dy = a.r.y - r.y; if (Math.hypot(dx, dy) < 4 || Math.hypot(dx, dy) > 1600) continue;
    const far = key.startsWith('u:') && Math.hypot(dx, dy) > 60;
    run(e, far ? [{ translate: `${dx}px ${dy}px`, scale: 1, zIndex: 4 }, { translate: `${dx * 0.45}px ${dy * 0.45 - 18}px`, scale: 1.16, zIndex: 4 }, { translate: '0 0', scale: 1, zIndex: 4 }] : [{ translate: `${dx}px ${dy}px` }, { translate: '0 0' }], far ? 520 : 260);
  }
  for (const [key, when] of landing) { const left = when - t, e = els.get(key); if (left <= 0) landing.delete(key); else if (e && !motion.off) e.animate([{ opacity: 0 }, { opacity: 0 }], left); }
  bumps(els, was, moved ? end : 0); counted.clear(); picked(app, was);
}

// Familiars joining a clash: each one steps up in turn, and its Power goes onto its side's total.
const counted = new Set();
function muster(S, had, els, was, start) {
  let d = start + (had.clash ? 100 : 420); counted.clear();
  for (const [ids, p] of [[S.clash.atk, S.clash.by], [S.clash.def, 1 - S.clash.by]]) {
    const add = ids.filter((id) => !had.in.includes(id)), t = els.get('tot:' + p); if (!add.length || !t) continue; const final = Number(t.dataset.n); let n = Number(was.m.get('tot:' + p)?.n || 0); t.textContent = n; counted.add('tot:' + p);
    add.forEach((id, i) => {
      const e = els.get('u:' + id), pw = Number(e?.querySelector('.pow')?.textContent || 0), a = n, b = i === add.length - 1 ? final : n + pw; n = b;
      pop(e, 1.12, d); if (e) float(at(e), `+${pw} Power`, 'good', d); count(t, a, b, d + 160); d += 520;
    });
  }
  return d;
}
// A total that counts its way to the new number, so you see it being added.
function count(t, a, b, delay) {
  const n = Math.min(12, Math.abs(b - a)); if (!n) return; for (let i = 1; i <= n; i++) later(() => { t.textContent = Math.round(a + ((b - a) * i) / n); if (i % 2) kit.sound?.('tick'); }, delay + (i * 340) / n); pop(t, b > a ? 1.35 : 0.8, delay + 200);
}

// Numbers that changed: a bump, and how much by.
function bumps(els, was, delay) {
  for (const [key, e] of els) {
    if (counted.has(key)) continue; const a = was.m.get(key); if (!a) continue; const s = key.startsWith('u:') ? 'pow' : 'n', x = Number(a[s]), y = Number(s === 'pow' ? e.querySelector('.pow')?.textContent : e.dataset.n);
    if (Number.isNaN(x) || Number.isNaN(y) || x === y || a[s] === undefined) continue;
    const t = s === 'pow' ? e.querySelector('.pow') : e;
    if (!motion.off && key.startsWith('tot:')) { t.textContent = x; count(t, x, y, delay); float(at(t), `${y > x ? '+' : '−'}${Math.abs(y - x)}`, y > x ? 'good' : 'cold', delay); continue; }
    if (delay && !motion.off && s === 'pow') { t.textContent = a[s]; setTimeout(() => { t.textContent = y; }, (delay + 40) * k()); }      // the old number stays until the card lands
    pop(t, y > x ? 1.45 : 0.75, delay);
    if (s === 'pow' || 'loud' in e.dataset) float(at(t), `${y > x ? '+' : '−'}${Math.abs(y - x)}`, y > x ? 'good' : 'cold', delay);
  }
}
const picked = (app, was) => { for (const e of app.querySelectorAll('[data-k][aria-pressed=true],.card.on')) if (!was.on.has(e.dataset.k)) pop(e, 1.06); };

// ---------- cards in the air
const W = 92, H = 128;
function fly(f, a, b, delay, ms) {
  if (motion.off) return; const e = put(kit.mini(f.face, f.to.endsWith(':fdeck') || f.a.endsWith(':fdeck')), 'flycard'), c = (r) => `${r.x + r.w / 2 - W / 2}px ${r.y + r.h / 2 - H / 2}px`, s0 = Math.min(1.15, Math.max(0.35, a.h / H)), s1 = Math.min(1.15, Math.max(0.35, b.h / H));
  const mx = (a.x + a.w / 2 + b.x + b.w / 2) / 2 - W / 2, my = (a.y + a.h / 2 + b.y + b.h / 2) / 2 - H / 2 - Math.min(60, Math.hypot(a.x - b.x, a.y - b.y) / 6), tilt = Math.max(-9, Math.min(9, (b.x - a.x) / 60));
  run(e, [{ translate: c(a), scale: s0, rotate: '0deg', opacity: 0 }, { translate: c(a), scale: s0 * 1.05, opacity: 1, offset: 0.08 }, { translate: `${mx}px ${my}px`, scale: Math.max(s0, s1, 0.8), rotate: tilt + 'deg', offset: 0.52, opacity: 1 }, { translate: c(b), scale: s1, rotate: '0deg', opacity: 0.9 }], ms, { delay, fill: 'both', easing: 'cubic-bezier(.45,.05,.35,1)' });
  if (f.turned) run(e.firstElementChild, [{ transform: 'rotateY(180deg)' }, { transform: 'rotateY(0)' }], ms * 0.6, { delay: delay + ms * 0.15 });
  setTimeout(() => e.remove(), (delay + ms) * k() + 30);
}
// A rival's card stops in the middle of the table, big enough to read.
const centre = () => { const b = document.querySelector('.board').getBoundingClientRect(), small = innerWidth < 1000; return { x: small ? innerWidth / 2 : b.left + b.width / 2, y: small ? innerHeight * 0.38 : innerHeight * 0.42 }; };
function stage(f, a, b, delay, ms) {
  const e = put(`<div class="turner">${kit.face(f.face)}</div>`, 'stagecard'), m = centre(), w = 300, off = (r) => `${r.x - scrollX + r.w / 2 - w / 2}px ${r.y - scrollY + r.h / 2 - 210}px`, mid = `${m.x - w / 2}px ${m.y - 210}px`, big = innerWidth < 1000 ? 0.82 : 1.05;
  run(e, [{ translate: off(a), scale: 0.18, opacity: 0 }, { translate: mid, scale: big, opacity: 1, offset: 0.22, easing: 'linear' }, { translate: mid, scale: big * 1.03, opacity: 1, offset: 0.78, easing: 'cubic-bezier(.6,0,.8,.4)' }, { translate: off(b), scale: 0.2, opacity: 0.8 }], ms, { delay, fill: 'both' });
  run(e.firstElementChild, [{ transform: 'rotateY(180deg)' }, { transform: 'rotateY(0)' }], ms * 0.24, { delay });
  setTimeout(() => e.remove(), (delay + ms) * k() + 30);
}
function held(n, who) { const e = put(kit.face(n), 'stagecard still'), m = centre(); e.style.left = m.x - 150 + 'px'; e.style.top = m.y - 210 + 'px'; e.title = who; hold(1300); motion.wait(1300); setTimeout(() => e.remove(), 1300); }
export function banner(text, side, delay = 0) {
  const e = put(`<b>${text}</b>`, `banner ${side}`), m = centre(); e.style.top = m.y + 'px'; e.style.left = m.x + 'px'; const ms = motion.off ? 900 : 1000 * k();
  run(e, [{ opacity: 0, translate: '-90% -50%' }, { opacity: 1, translate: '-50% -50%', offset: 0.22 }, { opacity: 1, translate: '-48% -50%', offset: 0.75 }, { opacity: 0, translate: '-10% -50%' }], 1000, { delay, fill: 'both' });
  setTimeout(() => e.remove(), delay * k() + ms);
}
// Both sides hit in the middle, then the score, then what the winner gets.
function clashEnd(had, S, o, els, was) {
  const r = S.result, c = had.clash, won = r.tie ? null : r.won ? r.by : 1 - r.by;
  for (const [ids, p] of [[c.atk, c.by], [c.def, 1 - c.by]]) for (const id of ids) {
    const e = els.get('u:' + id); if (!e) continue; const y = p === o.me ? -46 : 46;
    run(e, [{ translate: '0 0', easing: 'ease-in' }, { translate: `0 ${-y * 0.3}px`, offset: 0.25, easing: 'cubic-bezier(.7,0,1,.6)' }, { translate: `0 ${y}px`, offset: 0.45 }, ...(won === p || won === null ? [{ translate: '0 0' }] : [{ translate: `-9px ${-y * 0.35}px`, offset: 0.55 }, { translate: `8px ${-y * 0.3}px`, offset: 0.65 }, { translate: '-5px 0', offset: 0.78 }, { translate: '0 0' }])], 900);
  }
  const s = was.m.get('strip')?.r; if (s) flash({ x: s.x + s.w / 2 - 40, y: s.y, w: 80, h: s.h }, 380);
  const mine = r.by === o.me ? r.A : r.D, theirs = r.by === o.me ? r.D : r.A, m = centre(), text = won === null ? 'A tie' : won === o.me ? 'You win the clash' : `${kit.esc(S.p[1 - o.me].name)} wins the clash`;
  const you = (p) => (p === o.me ? 'You' : kit.esc(S.p[p].name)), sub = won === null ? 'Nobody loses a life.' : `${you(1 - won)} ${won === o.me ? 'loses' : 'lose'} a life.`;
  const e = put(`<span class="me">${mine}</span><div><b>${text}</b><small>${sub}</small></div><span class="rv">${theirs}</span>`, `outcome ${won === null ? '' : won === o.me ? 'me' : 'rv'}`); e.style.left = m.x + 'px'; e.style.top = m.y + 'px';
  run(e, [{ opacity: 0, translate: '-50% -50%', scale: 1.6 }, { opacity: 1, translate: '-50% -50%', scale: 1, offset: 0.14 }, { opacity: 1, translate: '-50% -50%', scale: 1, offset: 0.86 }, { opacity: 0, translate: '-50% -60%', scale: 0.96 }], 2500, { delay: 380, fill: 'both' });
  setTimeout(() => e.remove(), motion.off ? 2200 : 2900 * k()); hold(motion.off ? 2200 : 2900 * k()); if (motion.off) motion.wait(2200);
  for (const p of [0, 1]) for (let i = 0; i < c.cards[p].length; i++) { const a = was.m.get(`x:${p}:${i}`)?.r, b = els.get(`z:${p}:disc`); if (a && b) fly({ face: c.cards[p][i].name, a: 'x', to: 'z' }, a, at(b), 700 + i * 60, 460); }
  return 2700;
}
