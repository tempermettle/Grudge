import { CARDS, KINDS, SETS, NEW, HAUNTS } from './cards.js';
import { READY } from './readymade.js';
const two = (l) => l.flatMap((n) => [n, n]), CIRCLES = KINDS.flatMap((k) => Array(4).fill(k + ' Rune')), OLD = HAUNTS.slice(0, 5);
// A plain deck for any two schools, from the first hundred cards: two of everything they teach, and four of each circle.
// With one school, or none, the rest comes from the cards that belong to nobody.
export function starter(a, b, set = 'A') {
  if (!a && !b) { const d = READY.find((x) => !x.home.length); return { home: [], spells: [...CIRCLES, ...two(d.spells)], familiars: d.familiars.slice(), haunts: OLD.slice() }; }
  if (!a || !b) {
    const own = (t) => Object.keys(CARDS).filter((n) => CARDS[n].t === t && a && CARDS[n].school === a), any = (t) => Object.keys(CARDS).filter((n) => CARDS[n].t === t && !CARDS[n].school);
    return { home: a ? [a] : [], spells: [...CIRCLES, ...two([...own('hex'), ...own('charm'), ...own('ward'), ...any('hex'), ...any('charm'), ...any('ward')]).slice(0, 24)], familiars: [...own('familiar'), ...any('familiar')].slice(0, 12), haunts: OLD.slice() };
  }
  const from = (t) => Object.keys(CARDS).filter((n) => CARDS[n].t === t && [a, b].includes(CARDS[n].school) && !NEW.includes(n));
  return { home: [a, b], spells: [...CIRCLES, 'Spit', 'Chalk Dust', 'Evil Eye', 'Everything I Never Said', ...two(from('hex')), ...two(from('charm')), ...two(from('ward'))], familiars: [...from('familiar'), ...SETS[set]], haunts: OLD.slice() };
}
// A different deck every time, from every card those two schools and the generics have. rnd(n) picks a number under n.
export function mixed(a, b, rnd) {
  const mix = (l) => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = rnd(i + 1); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  const all = (t) => mix(Object.keys(CARDS).filter((n) => CARDS[n].t === t && (!CARDS[n].school || [a, b].includes(CARDS[n].school))));
  return { home: [a, b], spells: [...CIRCLES, ...two([...all('hex').slice(0, 7), ...all('charm').slice(0, 2), ...all('ward').slice(0, 3)])], familiars: all('familiar').slice(0, 12), haunts: mix(HAUNTS).slice(0, 5) };
}
const HOMES = {
  'Nobody’s Side': ['The Tattoo Parlour', 'The Rooftop', 'The Burn Barrel', 'The Ringing Payphone', 'The All-Night Diner'],
  'Out of the Car': ['The Rooftop', 'The Last Bus Stop', 'The Burn Barrel', 'The Ringing Payphone', 'The All-Night Diner'],
  'Lights Out': ['The Drained Pool', 'The Pet Cemetery', 'The Laundromat', 'The Ringing Payphone', 'The All-Night Diner'],
  'Gated Community': ['The Tattoo Parlour', 'The Ringing Payphone', 'The Laundromat', 'The Lost and Found', 'The All-Night Diner'],
  'Estate Sale': ['The Lost and Found', 'The Laundromat', 'The Tattoo Parlour', 'The Ringing Payphone', 'The All-Night Diner'],
  'Family Reunion': ['The Tattoo Parlour', 'The Burn Barrel', 'The Last Bus Stop', 'The Rooftop', 'The Ringing Payphone'],
  'Bad Medicine': ['The Drained Pool', 'The Pet Cemetery', 'The Burn Barrel', 'The Ringing Payphone', 'The All-Night Diner'],
};
export const STARTERS = [
  { id: 's1', name: 'Slow burn', idea: 'A gentle start. Get riled and hit hard.', deck: starter('Kindling', 'Oathbinding', 'A') },
  { id: 's2', name: 'Small print', idea: 'A gentle start. Wear your rival down.', deck: starter('Alchemy', 'Leeching', 'B') },
  ...READY.map((d, i) => ({ id: 's' + (i + 3), name: d.name, idea: d.idea, deck: { home: d.home, spells: [...CIRCLES, ...two(d.spells)], familiars: d.familiars, haunts: HOMES[d.name] || OLD } })),
];
// Decks saved before some things were renamed, or before haunts were a choice (those play with the first five).
const NOW = { ...Object.fromEntries(KINDS.map((k) => [k + ' Circle', k + ' Rune'])), 'Go Home': 'Take a Walk', 'Stray Dog': 'Moss’s Dog', 'Varsity Jacket': 'Moss’s Jacket', 'Marching Band': 'Funeral Band', 'School Photo': 'Group Photo', 'Substitute Teacher': 'Nosy Neighbour', 'Teacher’s Pet': 'Somebody’s Bear', 'Hall Monitor': 'Night Guard', 'Lunch Lady': 'Soup Kitchen Cook', 'The Principal': 'The City Clerk', 'Clapped Erasers': 'Chalk Dust', 'Raise Your Hand': 'I’d Know It Anywhere', 'Gold Star': 'Employee of the Month', 'Peephole': 'Doorbell Camera', 'The Empty Classroom': 'The Laundromat', Present: 'I’d Know It Anywhere', Runework: 'Signwork' }, now = (l) => l.map((n) => NOW[n] || n);
export const withHaunts = (deck) => ({ ...deck, home: now(deck.home), spells: now(deck.spells), haunts: Array.isArray(deck.haunts) ? now(deck.haunts) : OLD.slice() });
