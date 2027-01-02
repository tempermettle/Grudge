// The recorded games (docs/record.js): download them, sum them up, or read one.
// GRUDGE_READER=email:password node t/games.mjs fetch DIR | node t/games.mjs report DIR | node t/games.mjs show DIR ID
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'; import { execFileSync } from 'node:child_process'; import { join } from 'node:path'; import { tmpdir } from 'node:os'; import { pathToFileURL } from 'node:url';
const ROOT = new URL('..', import.meta.url).pathname, git = (...a) => execFileSync('git', ['-C', ROOT, ...a], { encoding: 'utf8', maxBuffer: 1e8 });

// ---------- downloading
export async function fetchAll(dir) {
  const { DB } = await import('../docs/record.js'), [email, ...pw] = (process.env.GRUDGE_READER || '').split(':'); if (!DB.project) throw new Error('docs/record.js has no database yet.'); if (!pw.length) throw new Error('Set GRUDGE_READER to email:password.');
  const json = async (u, o) => { const r = await fetch(u, o), j = await r.json(); if (!r.ok) throw new Error(j.error?.message || r.status); return j; };
  const { idToken } = await json(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${DB.key}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password: pw.join(':'), returnSecureToken: true }) });
  mkdirSync(dir, { recursive: true }); let page = '', n = 0;
  do {
    const j = await json(`https://firestore.googleapis.com/v1/projects/${DB.project}/databases/(default)/documents/games?pageSize=100&pageToken=${encodeURIComponent(page)}`, { headers: { authorization: 'Bearer ' + idToken } });
    for (const d of j.documents || []) { const id = d.name.split('/').pop(); if (!/^[0-9a-f]{24}$/.test(id)) continue; try { writeFileSync(join(dir, id + '.json'), JSON.stringify({ ...JSON.parse(d.fields.data.stringValue), id, saved: d.updateTime })); n++; } catch { console.log('Could not read', id); } }
    page = j.nextPageToken || '';
  } while (page);
  return n;
}

// ---------- replaying
const engines = {};
async function engineFor(build) {
  if (engines[build]) return engines[build];
  const has = (s) => s.includes(`'${build}'`); let at = join(ROOT, 'docs');
  if (!has(readFileSync(join(at, 'build.js'), 'utf8'))) {
    const c = git('log', '--all', '--format=%H', '--', 'docs/build.js').split('\n').filter(Boolean).find((x) => { try { return has(git('show', x + ':docs/build.js')); } catch { return false; } }); if (!c) throw new Error('No version ' + build + ' in the history');
    at = mkdtempSync(join(tmpdir(), 'grudge-')); writeFileSync(join(at, 'package.json'), '{"type":"module"}'); for (const f of ['engine.js', 'cards.js', 'rand.js']) writeFileSync(join(at, f), git('show', `${c}:docs/${f}`));
  }
  const load = (f) => import(pathToFileURL(join(at, f)).href); return (engines[build] = { ...(await load('engine.js')), ...(await load('cards.js')) });
}
// Plays a recording again. see(g, move, i) is called before each move.
export async function replay(r, see = () => {}) {
  const { Game } = await engineFor(r.build), full = r.setup.players.every((q) => q.deck), g = new Game({ ...r.setup, players: r.setup.players.map((q) => ({ ...q, name: q.hero })) });
  r.h.forEach((x, i) => { see(g, x, i); const e = g.submit(x.ans, full || x.who === r.seat ? undefined : x.r); if (e.error) throw new Error(`move ${i}: ${e.error}`); });
  if (r.end?.how === 'concede' && g.S.win === null) g.concede(1 - r.end.win); return g;
}
const OPENED = Date.parse('2027-01-02T01:05:00Z');      // what came before this was only me trying the database out
export const load = (dir) => merge(readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(join(dir, f), 'utf8'))).filter((r) => r.at > OPENED));
// A game between two people arrives twice, once from each side. Keep the longer one and fill in the other's cards.
export function merge(all) {
  const by = new Map(), out = [];
  for (const r of all) {
    if (r.kind === 'lesson') { out.push(r); continue; } if (!r.setup || !Array.isArray(r.h)) continue;
    const o = by.get(r.seed); if (!o) { by.set(r.seed, r); continue; }
    const [a, b] = r.h.length > o.h.length || (r.h.length === o.h.length && r.done && !o.done) ? [r, o] : [o, r];
    a.setup.players = a.setup.players.map((q, i) => (q.deck ? q : b.setup.players[i])); a.end ||= b.end; a.both = true; by.set(r.seed, a);
  }
  return [...out, ...by.values()];
}

// ---------- summing up
const pc = (a, b) => (b ? Math.round((100 * a) / b) + '%' : '-'), mid = (l) => (l.length ? l.slice().sort((a, b) => a - b)[l.length >> 1] : 0), rows = (o) => Object.entries(o).sort((a, b) => b[1].n - a[1].n);
export async function report(all) {
  const L = [], say = (s = '') => L.push(s), games = all.filter((r) => r.kind !== 'lesson'), lessons = all.filter((r) => r.kind === 'lesson'), heroes = {}, cards = {}, think = {}, refused = {}, stop = {}, bad = [];
  const add = (o, k, won) => { const x = (o[k] ||= { n: 0, won: 0 }); x.n++; x.won += !!won; };
  for (const r of games) {
    const played = [new Set(), new Set()], people = r.kind === 'bot' ? [r.seat] : [0, 1];
    try {
      await replay(r, (g, x, i) => {
        const S = g.S, a = x.ans, q = S.p[x.who], k = g.d.k; if (!people.includes(x.who)) return;
        if (!r.late && i && x.who === r.seat && ['ritual', 'block', 'act'].includes(k)) (think[k] ||= []).push(r.t[i] - r.t[i - 1]);
        const id = a.do === 'use' ? a.f : ['chalk', 'charm', 'hex'].includes(a.do) || (a.do === 'ward' && k === 'ritual') ? a.c : ['ward', 'set'].includes(a.do) ? q.wards[a.h] : null, n = S.name[id]; if (n) played[x.who].add(n);
      });
    } catch (e) { bad.push(`${r.id} (${r.build}): ${e.message}`); continue; }
    for (const [, why] of r.no) refused[why] = (refused[why] || 0) + 1;
    if (!r.end) { stop[r.round] = (stop[r.round] || 0) + 1; continue; }
    for (const p of people) { add(heroes, r.setup.players[p].hero, r.end.win === p); for (const n of played[p]) add(cards, n, r.end.win === p); }
  }
  say(`${games.length} games and ${lessons.length} lessons`); if (bad.length) say(`Couldn’t replay ${bad.length}, left out below:\n  ${bad.slice(0, 10).join('\n  ')}`);
  for (const [name, l] of [...['Easy', 'Medium', 'Hard'].map((h) => [`Computer, ${h}`, games.filter((r) => r.kind === 'bot' && r.hard === h)]), ['Two people', games.filter((r) => r.kind !== 'bot')]]) {
    if (!l.length) continue; const e = l.filter((r) => r.end), f = e.filter((r) => r.end.how !== 'concede');
    say(`\n${name}: ${l.length} started, ${f.length} played to the end, ${e.length - f.length} given up, ${l.length - e.length} left unfinished`);
    say(`  ${name === 'Two people' ? `first player won ${pc(f.filter((r) => r.end.win === r.setup.first).length, f.length)}` : `the person won ${pc(f.filter((r) => r.end.win === r.seat).length, f.length)}`}, usually ${mid(f.map((r) => r.round))} rounds and ${Math.round(mid(f.map((r) => r.t.at(-1) || 0)) / 60)} minutes`);
  }
  if (Object.keys(stop).length) say('\nRound where unfinished games stopped: ' + Object.entries(stop).map(([k, n]) => `round ${k}: ${n}`).join(', '));
  if (Object.keys(think).length) say('\nSeconds to decide (middle): ' + Object.entries(think).map(([k, l]) => `${{ ritual: 'an action', block: 'a block', act: 'in a clash' }[k]} ${mid(l)}`).join(', '));
  say(`Moves taken back: ${games.reduce((n, r) => n + r.undone.length, 0)}`);
  if (Object.keys(heroes).length) say('\nHeroes people played (finished games, wins)\n' + rows(heroes).map(([k, x]) => `  ${k.padEnd(14)}${String(x.n).padStart(4)}  ${pc(x.won, x.n)}`).join('\n'));
  if (Object.keys(cards).length) say('\nCards people played (games, wins when played)\n' + rows(cards).slice(0, 60).map(([k, x]) => `  ${k.padEnd(28)}${String(x.n).padStart(4)}  ${pc(x.won, x.n)}`).join('\n'));
  if (Object.keys(refused).length) say('\nMoves the rules refused\n' + Object.entries(refused).sort((a, b) => b[1] - a[1]).slice(0, 15).map(([k, n]) => `  ${n}  ${k}`).join('\n'));
  const ls = {}; for (const r of lessons) (ls[r.lesson] ||= []).push(r);
  for (const [k, l] of Object.entries(ls)) {
    const left = {}, miss = {}, help = {}, slow = {}; for (const r of l) { if (!r.done) left[r.step] = (left[r.step] || 0) + 1; for (const i in r.miss) miss[i] = (miss[i] || 0) + r.miss[i]; for (const i of r.help) help[i] = (help[i] || 0) + 1; r.steps.slice(1).forEach(([, t], i) => (slow[r.steps[i][0]] ||= []).push(t - r.steps[i][1])); }
    const top = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([i, n]) => `step ${i} (${n})`).join(', ') || 'none';
    say(`\nLesson ${k}: ${l.length} started, ${l.filter((r) => r.done).length} finished\n  left at: ${top(left)}\n  wrong taps: ${top(miss)}\n  needed the hint: ${top(help)}\n  slowest, in seconds: ${top(Object.fromEntries(Object.entries(slow).map(([i, t]) => [i, mid(t)])))}`);
  }
  return L.join('\n');
}
export async function show(r) {
  if (r.kind === 'lesson') return JSON.stringify(r, null, 1);
  const L = [], who = r.setup.players.map((q) => q.hero), at = (t) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; let n = 0;
  const flush = (S, t) => { for (; n < S.log.length; n++) { const l = S.log[n]; L.push(`${at(t).padStart(6)}  R${l.day}  ${l.t.replaceAll('{P}', who[l.p]).replace(/\{(\w+)\}/g, '$1')}`); } };
  const g = await replay(r, (g, x, i) => { flush(g.S, r.t[i - 1] || 0); for (const u of r.undone) if (u.to === i) L.push(`${at(u.at).padStart(6)}      (took back ${u.h.length} moves)`); }); flush(g.S, r.t.at(-1) || 0);
  return `${who.join(' against ')}, ${r.kind}${r.hard ? ' on ' + r.hard : ''}, ${new Date(r.at).toISOString()}, version ${r.build}\n${L.join('\n')}\n${r.end ? `${who[r.end.win]} won${r.end.how === 'concede' ? ', the other gave up' : ''}` : `Left unfinished in round ${r.round}`}`;
}
if (process.argv[1] === new URL(import.meta.url).pathname) {
  const [, , what, dir, id] = process.argv;
  if (what === 'fetch') console.log(await fetchAll(dir), 'recordings'); else if (what === 'report') console.log(await report(load(dir))); else if (what === 'show') console.log(await show(load(dir).find((r) => r.id.startsWith(id)))); else console.log('fetch DIR, report DIR or show DIR ID');
}
