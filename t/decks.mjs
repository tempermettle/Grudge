// How the ten ready-made decks do against each other. node t/decks.mjs GAMES
import { Game } from '../docs/engine.js'; import { STARTERS } from '../docs/decks.js'; import { botMove } from '../docs/bot.js';
const n = +process.argv[2] || 10, w = {}, g0 = {}; let first = 0, all = 0, stuck = 0, days = 0;
for (const a of STARTERS) for (const b of STARTERS) if (a !== b) for (let i = 0; i < n; i++) {
  const g = new Game({ seed: a.id + b.id + i + (process.argv[3] || ''), first: 0, players: [a, b].map((d, k) => ({ name: d.name, hero: d.deck.hero, haunts: d.deck.haunts, deck: d.deck, secret: 's' + k + i })) }); let k = 0;
  while (g.d && k++ < 4000) { const x = g.submit(botMove(g)); if (x.error) throw new Error(x.error); }
  if (g.S.win === null) { stuck++; continue; } all++; days += g.S.day; first += g.S.win === 0; for (const [d, p] of [[a, 0], [b, 1]]) { g0[d.deck.hero] = (g0[d.deck.hero] || 0) + 1; w[d.deck.hero] = (w[d.deck.hero] || 0) + (g.S.win === p); }
}
console.log('games', all, 'stuck', stuck, 'nights', (days / all).toFixed(1), 'first wins', (first / all).toFixed(2), Object.fromEntries(Object.keys(w).map((h) => [h, Math.round(100 * w[h] / g0[h])])));
