import { CARDS, KINDS, HEROES } from './cards.js';
import { limitOf } from './engine.js';
import { READY } from './readymade.js';
export const heroOf = (school) => HEROES.find((h) => CARDS[h].school === (school || null)) || 'Gil';
// One ready-made deck for each hero.
export const STARTERS = READY.map((d, i) => ({ id: 's' + (i + 1), name: d.name, idea: d.idea, deck: { hero: d.hero, spells: d.spells, familiars: d.familiars } }));
export const starter = (hero) => { const { deck: d } = STARTERS.find((x) => x.deck.hero === hero); return { hero, spells: d.spells.slice(), familiars: d.familiars.slice() }; };
// A different deck every time: a hero, their school, the generic cards and maybe one more school. rnd(n) picks a number under n.
export function mixed(rnd, hero = HEROES[rnd(HEROES.length)]) {
  const mix = (l) => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = rnd(i + 1); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  const main = CARDS[hero].school, other = HEROES.map((h) => CARDS[h].school).filter((s) => s && s !== main)[rnd(8)], own = [null, main, ...(rnd(2) ? [other] : [])];
  const all = (t) => mix(Object.keys(CARDS).filter((n) => CARDS[n].t === t && own.includes(CARDS[n].school)));
  const take = (l, n) => { const o = []; for (const x of l) { for (let k = Math.min(1 + rnd(4), limitOf(x, hero)); k > 0 && o.length < n; k--) o.push(x); if (o.length === n) break; } return o; };
  const few = [...KINDS.flatMap((k) => Array(3).fill(k + ' Rune')), ...take(all('charm'), 5), ...take(all('ward'), 7)];
  const spells = [...few, ...take(all('hex'), 40 - few.length)];
  for (const x of all('hex')) while (spells.length < 40 && spells.filter((y) => y === x).length < limitOf(x, hero)) spells.push(x);      // small copy limits can leave it a card or two short
  return { hero, spells, familiars: take(all('familiar'), 12) };
}
// Decks saved before some things were renamed, while there were hideouts (those are dropped), or before heroes (those get the hero of their first home school).
const NOW = { ...Object.fromEntries(KINDS.map((k) => [k + ' Circle', k + ' Rune'])), 'Go Home': 'Take a Walk', 'Stray Dog': 'Moss’s Dog', 'Varsity Jacket': 'Moss’s Jacket', 'Marching Band': 'Funeral Band', 'School Photo': 'Group Photo', 'Substitute Teacher': 'Nosy Neighbour', 'Teacher’s Pet': 'Somebody’s Bear', 'Hall Monitor': 'Night Guard', 'Lunch Lady': 'Soup Kitchen Cook', 'The Principal': 'The City Clerk', 'Clapped Erasers': 'Chalk Dust', 'Raise Your Hand': 'I’d Know It Anywhere', 'Gold Star': 'Employee of the Month', 'Peephole': 'Doorbell Camera', Present: 'I’d Know It Anywhere', Runework: 'Signwork' }, now = (l) => l.map((n) => NOW[n] || n);
export const upToDate = (deck) => ({ hero: deck.hero || heroOf(now(deck.home || [])[0]), spells: now(deck.spells), familiars: now(deck.familiars) });
