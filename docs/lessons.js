// Learn by playing, in stages: short guided games on the real table, with the real rules. Each teaches two or three ideas,
// then has you use them again without being told how. Every move is set up ahead of time, and only the right ones count, so nobody can lose.
//
// A step is one of these:
//   { say, next }     the guide talks, and waits for the button
//   { say, keys, a }  your move. keys(x) lists what works right now (by data-k), and a(x) is one right answer
//   { rival, say }    the rival's move, which waits for Next so there's time to read
//   { auto }          the rival's move, by itself
//   own: true         you've done this before, so nothing glows. hint(x) is what to do, said after a wrong tap or a long wait
//   look, at          what the words are about: look outlines it, at only stands beside it
//   part              which line of the lesson's parts this belongs to
// x has S (the game), u (what you've picked so far) and the finders below.
import { Game, total, ifSet, PRIZES, DRAW, PAIR } from './engine.js';
import { CARDS } from './cards.js';
import { starter } from './decks.js';

const FILL = ['Chalk Dust', 'Road Flare', 'Add Fuel', 'Fan the Flames', 'Promise Kept', 'I Gave My Word', 'Cross My Heart', 'Evil Eye'];

const passed = { auto: () => ({ do: 'pass' }) };
const nobody = { auto: (x) => (x.d?.k === 'block' ? { f: [] } : null) };
const strikes = (n, sin) => ({ auto: (x) => ({ do: 'clash', f: [x.up(n, 1).id], sin }) });
const own = (part, say, keys, hint, a, at) => ({ own: true, part, say, keys, hint, a, at });

// ----- moves that come up again and again: what to tap next, and what to say about it
// What a card costs is [cards from your hand, cards from your reserve]. Paying: the hand first, then the reserve.
const owe = (x, id) => { const q = x.S.p[0], [h, r] = x.price(id), k = x.u.pay.filter((i) => q.hand.includes(i)).length; return [h - k, r - (x.u.pay.length - k)]; };
const payKeys = (x, id, keep) => { const [h, r] = owe(x, id); return h > 0 ? x.spare(keep, id) : r > 0 ? x.res() : null; };
const payHint = (x, id) => { const [h, r] = owe(x, id); return h > 0 ? `Tap ${h === 1 ? 'a card' : h + ' cards'} in your hand to pay.` : r > 0 ? `Tap ${r === 1 ? 'a card' : r + ' cards'} in your reserve to pay.` : ''; };
const payWith = (x, id, keep = []) => { const [h, r] = x.price(id); return [...x.pay(99, keep).filter((i) => i !== id).slice(0, h), ...x.S.p[0].gr.slice(0, r)]; };
const summon = { keys: (k, l, keep = [], fav, up) => (x) => (x.u.i === undefined ? ['c' + k] : x.u.f === undefined ? l.map((n) => 'summon:' + x.home(n)) : payKeys(x, x.u.f, keep) || (up && x.u.up.length < PAIR ? x.res() : fav && !x.u.bind.length ? x.spare(keep) : ['go'])),
  hint: (k, fav, up) => (x) => (x.u.i === undefined ? `Tap your ${k} Rune.` : x.u.f === undefined ? `Tap the ${k} you want.` : payHint(x, x.u.f) || (up && x.u.up.length < PAIR ? `Now tap ${PAIR} cards in your reserve to boost it.` : fav && !x.u.bind.length ? 'Tap 1 more card, to put it under as a favour.' : 'You’ve paid. Now summon it.')),
  a: (k, n, keep = [], fav, up) => (x) => { const f = x.u.f ?? x.home(n), pay = payWith(x, f, keep), [, r] = x.price(f); return { do: 'use', i: x.S.p[0].circ.findIndex((c) => c.k === k && c.up), f, pay, bind: fav ? x.pay(99, keep).filter((i) => !pay.includes(i)).slice(0, 1) : [], ...(up && { boost: x.S.p[0].gr.slice(r, r + PAIR) }) }; } };
const attack = { keys: (l, only) => (x) => { const f = l.map((n) => x.up(n)).filter(Boolean).map((q) => q.id), left = f.filter((i) => !x.u.fs.includes(i)).map((i) => 'fam' + i), sins = Object.keys(x.S.sins).filter((k) => x.S.sins[k].up && (!only || k === only)).map((k) => 's' + k);
    return x.u.mode !== 'clash' ? [...left, ...(x.free ? sins : [])] : left.length && l.length > 1 && !l.any ? left : x.u.fs.length ? (x.u.sin ? ['go'] : sins) : left; },
  hint: (what) => (x) => (!x.u.fs.length ? what : !x.u.sin ? 'Now tap a motive. That’s your prize if you win.' : 'Now tap Attack.'),
  a: (l, only) => (x) => ({ do: 'clash', f: l.map((n) => x.up(n)?.id).filter((i) => i !== undefined), sin: only || Object.keys(x.S.sins).find((k) => x.S.sins[k].up) }) };
const block = { keys: (n) => (x) => (x.u.fs.length ? ['go'] : ['fam' + x.fam(n)]), a: (n) => (x) => ({ f: [x.fam(n)] }) };
const cast = { keys: (n) => (x) => (x.u.mode !== 'cast' ? x.all(n).map((i) => 'hd' + i) : payKeys(x, x.u.c, [n]) || ['go']), a: (n) => (x) => ({ do: 'hex', c: x.hand(n), pay: payWith(x, x.hand(n), [n]) }) };
const trap = { id: (x) => x.S.p[0].wards[x.wi], keys: (keep) => (x) => (x.u.mode !== 'flip' ? ['w' + x.wi] : payKeys(x, trap.id(x), keep) || ['go']), a: (keep) => (x) => ({ do: CARDS[x.S.name[trap.id(x)]].t === 'ward' ? 'ward' : 'set', h: x.wi, pay: payWith(x, trap.id(x), keep) }) };
const set = (n) => ({ keys: (x) => (x.u.mode !== 'ward' ? ['hd' + x.hand(n)] : ['w-1']), a: (x) => ({ do: 'ward', c: x.hand(n) }) });
const charm = { keys: (l) => (x) => (x.u.mode !== 'charm' ? x.all('Road Flare').map((i) => 'hd' + i) : x.u.f === undefined ? l.map((n) => 'fam' + x.fam(n)) : payKeys(x, x.u.c, ['Beast Rune']) || ['go']),
  a: (n) => (x) => { const c = x.hand('Road Flare'); return { do: 'charm', c, f: x.fam(n), pay: payWith(x, c, ['Beast Rune']) }; } };
const finish = (part, say = 'You’re ahead. End the clash.') => own(part, say, () => ['pass'], () => 'You have the most Power, so pass.', () => ({ do: 'pass' }), () => '.strip');
const score = (x) => `You have ${x.sum(0)}, and Sorrel has ${x.sum(1)}.`;
const beasts = ['Furnace Hound', 'House Cat'], pair = ['Furnace Hound', 'Moss’s Dog'];

export const LESSONS = [
{ id: 'fundamentals', level: 1, name: 'Fundamentals', line: 'Play a rune, summon a familiar and attack.', hero: 'Wick', parts: ['Play a rune', 'Summon a familiar', 'Attack', 'Do it on your own'],
  done: 'Sorrel lost a clash with no lives left, so you win. It works the same in a full game, but you both start with more lives.',
  you: { hand: ['Beast Rune', 'Road Flare', 'Road Flare', 'Fan the Flames'], fdeck: [...beasts, 'Pilot Light', 'Toaster', 'The Intern'] },
  rival: { hand: ['Evil Eye', 'Spit', 'Water It Down'], fdeck: ['Lab Rat'], fams: [['Moss’s Dog', 3]], prizes: 1 },
  steps: [
    { part: 0, hello: 'Welcome to Grudge', say: 'Somebody killed Moss. You and Sorrel blame each other, so you’ll fight it out here.\nYour side is at the bottom. Take your time. You can’t lose this game.', next: 'Show me how' },
    { part: 0, look: () => '[data-k="plfdeck"]', say: '**Familiars** fight for you. You draw **runes** from your spell deck, and a rune brings a familiar out of this one, your **familiar deck**.', next: 'Next' },
    { part: 0, say: (x) => (x.u.mode === 'chalk' ? '' : 'Tap your **Beast Rune**.'), keys: (x) => (x.u.mode === 'chalk' ? ['go'] : ['hd' + x.hand('Beast Rune')]), a: (x) => ({ do: 'chalk', c: x.hand('Beast Rune') }) },
    passed,
    { also: '[data-k="plgr"]', part: 1, say: (x) => (x.u.i === undefined ? 'Tap the rune to choose a Beast.' : x.u.f === undefined ? 'Tap the Beast you want.' : owe(x, x.u.f)[0] ? `The top right corner is the cost. ${x.price(x.u.f)[0] === 1 ? 'Tap any card' : `Tap any ${x.price(x.u.f)[0]} cards`} in your hand to pay.` : ''), keys: summon.keys('Beast', beasts), a: summon.a('Beast', 'Furnace Hound') },
    passed,
    { part: 1, card: (x) => x.mine.n, look: () => '.show .pw', say: (x) => `Every familiar has **Power**: the number in the bottom right corner of its card. ${x.mine.n} has ${CARDS[x.mine.n].power}. In a fight, the most Power wins.`, next: 'Next' },
    { part: 2, say: (x) => (!x.u.mode ? 'Time to attack. Tap your familiar.' : !x.u.sin ? 'Now pick a **motive**. If you win, you get its prize. Tap **Love**.' : ''), keys: (x) => (!x.u.mode ? ['fam' + x.mine.id] : x.u.sin ? ['go'] : ['sLove']), a: (x) => ({ do: 'clash', f: [x.mine.id], sin: 'Love' }) },
    { part: 2, look: (x) => `[data-k="fam${x.fam('Moss’s Dog')}"]`, say: 'Your rival, Sorrel, can block.', rival: (x) => ({ f: [x.fam('Moss’s Dog')] }) },
    { part: 2, look: () => '.strip', say: (x) => `Compare the **Power**. ${score(x)}`, rival: () => ({ do: 'pass' }) },
    { part: 2, say: 'You’re ahead. **Pass** to end the clash and win.', keys: () => ['pass'], a: () => ({ do: 'pass' }) },
    { part: 2, look: () => '.who.rv .lives', say: 'You won, so Sorrel lost a **life**. That was their last one. Beat them once more and you win the game.', next: 'Next' },
    passed, passed,
    own(3, 'It’s a new round. Your familiar went back to its deck, but your rune stays. **You try:** summon a Beast.', summon.keys('Beast', beasts), summon.hint('Beast'), summon.a('Beast', 'Furnace Hound'), () => '.line.me .runes'),
    passed,
    own(3, 'Now attack. Tap your familiar, then tap the motive you want to win.', attack.keys(beasts.length ? Object.assign([...beasts], { any: true }) : []), attack.hint('Tap your familiar.'), attack.a(beasts), () => '.arena.me'),
    { auto: (x) => ({ f: [x.fam('Moss’s Dog')] }) }, passed,
    finish(3),
  ] },
{ id: 'basics', level: 2, name: 'Basics', line: 'Keep a familiar, block an attack and cast a hex.', hero: 'Wick', parts: ['Keep a familiar', 'Block an attack', 'Cast a hex', 'Do it on your own'],
  done: 'You kept a familiar, blocked two attacks and cast a hex. That’s enough to play a full game.',
  you: { hand: ['Evil Eye', 'Evil Eye', 'Road Flare', 'Matchbook', 'Devil Rune', 'Golem Rune', 'Lit Fuse', 'Road Flare', 'Add Fuel', 'Fan the Flames'], fdeck: ['Furnace Hound', 'The Old Caretaker', 'Toaster', 'The Intern'], circ: ['Beast', 'Shade'] },
  rival: { hand: ['Evil Eye', 'Spit', 'Water It Down'], fdeck: ['Lab Rat'], fams: [['Golden Goose', 3], ['Golden Goose', 3]], prizes: 1 },
  steps: [
    { part: 0, look: () => '.hand', say: 'A familiar leaves when the round ends, unless it has a **favour**: a card from your hand, face down under it.', next: 'Next' },
    { part: 0, say: (x) => (x.u.i === undefined ? 'Tap your Beast Rune.' : x.u.f === undefined ? 'Tap Furnace Hound.' : owe(x, x.u.f)[0] ? 'Tap 2 cards in your hand to pay for it.' : !x.u.bind.length ? 'Paid. Now tap 1 more card to put under it as a **favour**, so it stays for another round.' : ''), keys: summon.keys('Beast', ['Furnace Hound'], ['Evil Eye'], true), a: summon.a('Beast', 'Furnace Hound', ['Evil Eye'], true) },
    strikes('Golden Goose', 'Money'),
    { part: 1, say: (x) => (x.u.fs.length ? '' : `Sorrel is attacking you with ${x.sum(1)} Power. Tap your familiar to **block**.`), keys: block.keys('Furnace Hound'), a: block.a('Furnace Hound') },
    { part: 2, also: '[data-k="plgr"]', say: (x) => (x.u.mode !== 'cast' ? `${score(x)} A **hex** adds Power. Tap this one.` : owe(x, x.u.c)[0] ? 'This one has two costs. {hand} means 1 card from your hand. Tap one.' : owe(x, x.u.c)[1] ? '{reserve} means 1 card from your **reserve**: the cards you already used. Tap one.' : ''), keys: cast.keys('Evil Eye'), a: cast.a('Evil Eye') },
    passed,
    { part: 2, say: (x) => `${score(x)} **Pass** to finish.`, keys: () => ['pass'], a: () => ({ do: 'pass' }) },
    { part: 2, look: () => '.who.rv .lives', say: 'You stopped the attack, so Sorrel lost a **life**. That was the last one, so beat them once more and you win.', next: 'Next' },
    own(3, '**You try:** summon your Shade, and put a favour under it so it stays.', summon.keys('Shade', ['The Old Caretaker'], ['Evil Eye'], true), summon.hint('Shade', true), summon.a('Shade', 'The Old Caretaker', ['Evil Eye'], true), () => '.line.me .runes'),
    strikes('Golden Goose', 'Jealousy'),
    own(3, 'Sorrel is attacking again. Block it.', block.keys('The Old Caretaker'), (x) => (x.u.fs.length ? 'Now block with it.' : 'Tap The Old Caretaker to block.'), block.a('The Old Caretaker'), () => '.arena.me'),
    own(3, (x) => `${score(x)} You need more Power.`, cast.keys('Evil Eye'), (x) => (x.u.mode !== 'cast' ? 'Tap Evil Eye, your hex.' : payHint(x, x.u.c) || 'Now cast it.'), cast.a('Evil Eye'), () => '.strip'),
    passed,
    finish(3),
  ] },
{ id: 'wards', level: 3, name: 'Set cards', line: 'Hide a card face down, then use it in a clash.', hero: 'Vesper', parts: ['Set a ward', 'Use it when you’re attacked', 'Set a hex on your own'],
  done: 'You stopped both attacks without a single familiar. Your rival can see how many cards you’ve set, but not what they are. You can set charms too.',
  you: { hand: ['Do Not Enter', 'Sleep on It', 'Beast Rune', 'Road Flare', 'Matchbook'], gr: ['Chalk Dust', 'Road Flare', 'Evil Eye', 'Cross My Heart', 'Shade Rune', 'Add Fuel'], fdeck: ['Pigeon'] },
  rival: { hand: ['Evil Eye', 'Spit', 'Water It Down'], fdeck: ['Lab Rat'], fams: [['Old Roommate', 3], ['Pigeon', 3]], prizes: 1 },
  steps: [
    { part: 0, say: (x) => (x.u.mode !== 'ward' ? 'A **ward** is a trap for your rival. Setting it is free. Tap Do Not Enter.' : 'Now tap your **Set cards** zone to put it there, face down.'), ...set('Do Not Enter') },
    strikes('Old Roommate', 'Money'),
    { part: 1, say: (x) => (x.u.mode !== 'flip' ? `Sorrel is attacking with ${x.sum(1)} Power, and you have nobody to block. Tap your ward to use it.` : owe(x, trap.id(x))[0] ? 'Now pay for it. {hand} means a card in your hand. Tap one.' : owe(x, trap.id(x))[1] ? '{reserve} means a card in your **reserve**. Tap one.' : ''), keys: trap.keys(['Sleep on It']), a: trap.a(['Sleep on It']) },
    passed,
    { part: 1, say: (x) => `${score(x)} **Pass** to finish.`, keys: () => ['pass'], a: () => ({ do: 'pass' }) },
    { part: 2, look: () => '.line.me .wards', say: 'You can set **hexes** here too. Sorrel only sees the back of the card, so they have to guess what it is.', next: 'Next' },
    own(2, 'Sorrel has no lives left. Your hex adds 2 more Power if you set it first. **You try:** set it.', set('Sleep on It').keys, (x) => (x.u.mode !== 'ward' ? 'Tap Sleep on It, your hex.' : 'Now tap your Set cards zone.'), set('Sleep on It').a, () => '.line.me .wards'),
    strikes('Pigeon', 'Love'),
    own(2, (x) => `Sorrel is attacking with ${x.sum(1)} Power. Use the card you set.`, trap.keys([]), (x) => (x.u.mode !== 'flip' ? 'Tap your set card.' : payHint(x, trap.id(x)) || 'Now use it.'), trap.a([]), () => '.strip'),
    passed,
    finish(2),
  ] },
{ id: 'boosts', level: 3, name: 'Charms and boosts', line: 'Two ways to make a familiar stronger.', hero: 'Wick', parts: ['Play a charm', 'Pair up two runes', 'Do it on your own'],
  done: 'A charm stays until its familiar leaves. A boosted familiar has +2 Power. A boosted motive also draws you 1 card.',
  you: { hand: ['Road Flare', 'Road Flare', 'Beast Rune', 'Evil Eye'], gr: ['Chalk Dust', 'Add Fuel', 'Evil Eye'], fdeck: ['Furnace Hound', 'House Cat', 'Toaster'], circ: ['Beast'], fams: [['Somebody’s Bear', 3]] },
  rival: { hand: ['Evil Eye', 'Spit', 'Water It Down'], fdeck: ['Lab Rat'], fams: [['Golden Goose', 3]], prizes: 1 }, double: 'Love',
  steps: [
    { part: 0, say: (x) => (x.u.mode !== 'charm' ? 'A **charm** goes on a familiar and stays there. Tap Road Flare.' : x.u.f === undefined ? 'Tap your familiar to put it on.' : owe(x, x.u.c)[0] ? 'It costs 1 card from your hand. Tap one.' : ''), keys: charm.keys(['Somebody’s Bear']), a: charm.a('Somebody’s Bear') },
    passed,
    { part: 0, say: (x) => (!x.u.fs.length ? 'That’s 2 more Power. Tap your familiar to attack.' : !x.u.sin ? 'There are two Love cards, so Love is **boosted**. Win it and you also draw 1 more card. Tap it.' : ''), keys: attack.keys(['Somebody’s Bear'], 'Love'), a: attack.a(['Somebody’s Bear'], 'Love') },
    { auto: (x) => ({ f: [x.fam('Golden Goose')] }) }, passed,
    { part: 0, say: (x) => `${score(x)} The charm made the difference. **Pass** to win.`, keys: () => ['pass'], a: () => ({ do: 'pass' }) },
    passed,
    { part: 1, say: (x) => (x.u.mode !== 'chalk' ? 'You drew 3 cards for Love, and 1 more because it was boosted. Now play your second Beast Rune.' : ''), keys: (x) => (x.u.mode === 'chalk' ? ['go'] : x.all('Beast Rune').map((i) => 'hd' + i)), a: (x) => ({ do: 'chalk', c: x.hand('Beast Rune') }) },
    { part: 1, look: () => '.line.me .circle', say: 'Now you have two Beast Runes. Each time you summon a Beast, you can also pay 2 cards from your **reserve** to **boost** it. That’s 2 more Power.', next: 'Next' },
    passed, passed,
    own(2, 'It’s a new round, and one more win ends it. **You try:** summon a boosted Beast.', summon.keys('Beast', ['Furnace Hound', 'House Cat'], ['Road Flare', 'Beast Rune'], false, true), summon.hint('Beast', false, true), summon.a('Beast', 'Furnace Hound', ['Road Flare', 'Beast Rune'], false, true), () => '.line.me .runes'),
    passed,
    own(2, 'Make it even stronger.', (x) => charm.keys([x.new.n])(x), (x) => (x.u.mode !== 'charm' ? 'Tap Road Flare, your charm.' : x.u.f === undefined ? `Tap ${x.new.n}.` : payHint(x, x.u.c) || 'Now play it.'), (x) => charm.a(x.new.n)(x), () => '.arena.me'),
    passed,
    own(2, 'Now attack and win. Tap your familiar, then tap a motive.', (x) => attack.keys(Object.assign([x.new.n], { any: true }))(x), attack.hint('Tap the familiar you made stronger.'), (x) => attack.a([x.new.n])(x), () => '.arena.me'),
    { auto: (x) => ({ f: [x.fam('Golden Goose')] }) }, passed,
    finish(2),
  ] },
{ id: 'backup', level: 3, name: 'Backup and guard', line: 'Attack again and again, and still have a blocker.', hero: 'Wick', parts: ['Attack with backup', 'Block with guard', 'Do it on your own'],
  done: 'Backup keeps your attackers standing. Guard blocks even while it’s resting. Look for those words on your cards.',
  you: { hand: ['Beast Rune', 'Shade Rune'], fdeck: ['Toaster'], circ: ['Beast', 'Shade'], fams: [['Furnace Hound', 3], ['Moss’s Dog', 3], ['Nosy Neighbour', 3, 'rest']] },
  rival: { hand: ['Evil Eye', 'Spit', 'Water It Down'], fdeck: ['Lab Rat'], fams: [['Golden Goose', 3], ['Old Roommate', 3], ['The Intern', 3]], prizes: 4 },
  steps: [
    { part: 0, say: (x) => (x.u.fs.length < 2 ? 'Two of your familiars say **With backup**. It works when they fight together. Tap both to attack.' : !x.u.sin ? 'Now pick your prize. Tap any **motive**.' : ''), keys: attack.keys(pair), a: attack.a(pair) },
    { auto: (x) => ({ f: [x.fam('Golden Goose')] }) }, passed,
    { part: 0, say: (x) => `${score(x)} **Pass** to win.`, keys: () => ['pass'], a: () => ({ do: 'pass' }) },
    { part: 0, look: (x) => pair.map((n) => `[data-k="fam${x.fam(n)}"]`).join(), say: 'Most familiars rest after a fight. With backup, these two are still standing, so they can fight again.', next: 'Next' },
    strikes('Old Roommate', 'Money'),
    { part: 1, say: (x) => (x.u.fs.length ? '' : 'Sorrel is attacking. Nosy Neighbour is resting, but it has **guard**, so it can still block. Tap it.'), keys: block.keys('Nosy Neighbour'), a: block.a('Nosy Neighbour') },
    { part: 1, say: (x) => `${score(x)} **Pass** to finish.`, keys: () => ['pass'], a: () => ({ do: 'pass' }) }, passed,
    own(2, '**You try:** attack with backup again. Tap both familiars, then a motive.', attack.keys(pair), (x) => (x.u.fs.length < 2 ? 'Tap Furnace Hound and Moss’s Dog.' : !x.u.sin ? 'Now tap a motive.' : 'Now attack.'), attack.a(pair), () => '.arena.me'),
    nobody, passed,
    finish(2),
    strikes('The Intern', 'any'),
    own(2, 'Sorrel is attacking. Block without using your attackers.', block.keys('Nosy Neighbour'), (x) => (x.u.fs.length ? 'Now block with it.' : 'Tap Nosy Neighbour. It has guard.'), block.a('Nosy Neighbour'), () => '.arena.me'),
    finish(2), passed,
    own(2, 'One more win takes it. Attack with both, then tap a motive.', attack.keys(pair), (x) => (x.u.fs.length < 2 ? 'Tap Furnace Hound and Moss’s Dog.' : !x.u.sin ? 'Now tap a motive.' : 'Now attack.'), attack.a(pair), () => '.arena.me'),
    nobody, passed,
    finish(2),
  ] },
];

// Things a real game brings up that the short version leaves out. Each is said once, the first time it matters.
// taught: the lesson that covers it, so nobody hears it twice.
const mine = (S, p) => S.f.filter((f) => f.own === p), held = (S, p, t) => S.p[p].hand.filter((i) => CARDS[S.name[i]].t === t);
export const TIPS = [
  { id: 'start', on: 'ritual', at: () => '.who.rv .lives', say: 'These are your rival’s **lives**. Whoever loses a clash loses one, even if they attacked. Beat your rival when they have none left and you win.' },
  { id: 'block', taught: 'basics', on: 'block', at: () => '.arena.me', say: 'You’re being attacked. Tap the familiars you want to block with, or don’t block. A familiar that blocks can’t fight again until the next round.' },
  { id: 'hex', taught: 'basics', on: 'act', if: (S, p, can) => held(S, p, 'hex').some(can), at: () => '.hand .card.lit', say: 'The cards that are lit up are **hexes**. You can use them now to add Power. The top right corner is the cost. Pale cards are paid from your hand, and a dark pile is paid from your **reserve**.' },
  { id: 'life', taught: 'basics', on: 'ritual', if: (S, p) => S.p[p].prize.length < PRIZES, at: () => '.who.me .lives', say: 'You lost a **life**, so it’s now a card in your hand. Everybody draws the same number each round, so it’s an extra card to help you catch up. But if you lose a clash with no lives left, you lose the game.' },
  { id: 'draw', on: 'ritual', if: (S) => S.day === 2, at: () => '.hand', say: `You both draw ${DRAW} cards every round, however many you’re holding. Cards you keep are still yours.` },
  { id: 'leaving', taught: 'basics', on: 'ritual', if: (S, p) => mine(S, p).some((f) => !f.bind.length), at: (S, p) => `[data-k="fam${mine(S, p).find((f) => !f.bind.length).id}"]`, say: 'This familiar has no favours, so it leaves when this round ends. Attack with it first. Next time you summon, tap an extra card to put it under the familiar. That’s a favour, and it keeps them one more round.' },
  { id: 'rest', on: 'ritual', if: (S, p) => mine(S, p).some((f) => !f.up), at: (S, p) => `[data-k="fam${mine(S, p).find((f) => !f.up).id}"]`, say: 'This familiar is **resting**, because it was in a clash. It can’t attack or block again until the next round starts.' },
  { id: 'ward', taught: 'wards', on: 'ritual', if: (S, p) => held(S, p, 'ward').length > 0, at: (S, p) => `[data-k="hd${held(S, p, 'ward')[0]}"]`, say: 'This card is a **ward**. Set it face down beside your hero for free. When you’re attacked, you can pay its cost to use it.' },
  { id: 'theirset', taught: 'wards', on: 'ritual', if: (S, p) => S.p[1 - p].wards.some((w) => w !== null), at: () => '.line.rv .wards', say: 'Your rival **set** a card face down. You can’t see what it is. It could be a ward, a hex or a charm, and they can use it in a clash.' },
  { id: 'set', on: 'ritual', if: (S, p) => S.day > 1 && S.p[p].hand.some((i) => ifSet(S.name[i])), at: (S, p) => `[data-k="hd${S.p[p].hand.find((i) => ifSet(S.name[i]))}"]`, say: 'This card does more **if it was set**. Set it face down for free, then use it in a clash and pay its cost then. Your rival can’t see what it is.' },
  { id: 'charm', taught: 'boosts', on: 'ritual', if: (S, p) => held(S, p, 'charm').length && mine(S, p).length, at: (S, p) => `[data-k="hd${held(S, p, 'charm')[0]}"]`, say: 'This card is a **charm**. You put it on a familiar, and it stays there until that familiar leaves.' },
  { id: 'motive', on: 'ritual', if: (S, p) => S.day > 1 && mine(S, p).some((f) => f.up), at: () => '.sins', say: 'These are the **motives** you can fight for. Attack for one and win, and you get its prize. Used ones go away, and new ones come out until there are five different ones again.' },
  { id: 'boost', taught: 'boosts', on: 'ritual', if: (S, p) => S.day > 1 && Object.values(S.sins).some((x) => x.up && x.n > 1), at: (S) => `[data-k="s${Object.keys(S.sins).find((s) => S.sins[s].up && S.sins[s].n > 1)}"]`, say: 'This motive is **boosted**, because both copies of it came out. Attack for it and win, and you get its prize, then draw 1 more card.' },
  { id: 'pair', taught: 'boosts', on: 'ritual', if: (S, p) => S.p[p].circ.some((c, i, l) => l.findIndex((o) => o.k === c.k) !== i), at: () => '.line.me .circle.pair', say: 'You have two runes of the same kind. When you summon that kind, you can also pay 2 cards from your **reserve** to **boost** it, for 2 more Power.' },
];

function build(L) {
  const g = new Game({ seed: 'lesson-' + L.id, first: 0, players: [L.hero, 'Sorrel'].map((hero, i) => ({ name: i ? 'Sorrel' : 'You', hero, deck: starter(hero), secret: 'lesson' })) }), S = g.S; while (g.d.k === 'redraw') g.submit({ yes: false });
  const mint = (p, n, up) => { if (!CARDS[n]) throw new Error('No card called ' + n); const id = g.mint(p, n); S.pub[id] = !!up; return id; };
  S.f = []; S.log = []; S.day = L.day || 1; S.mdisc = [];
  for (const s in S.sins) S.sins[s] = { up: true, n: s === L.double ? 2 : 1 };
  S.mdeck = Object.keys(S.sins).filter((s) => s !== L.double);
  [L.you, L.rival].forEach((o, p) => {
    const q = S.p[p], some = (n) => Array.from({ length: n }, (_, i) => mint(p, FILL[i % FILL.length]));
    q.hand = o.hand.map((n) => mint(p, n)); q.gr = (o.gr || []).map((n) => mint(p, n, true)); q.disc = []; q.deck = some(20); q.prize = some(o.prizes ?? PRIZES);
    q.circ = (o.circ || []).map((k) => ({ id: mint(p, k + ' Rune', true), k, up: true })); q.fdeck = o.fdeck.map((n) => mint(p, n)); q.wards = (o.wards || [null, null, null]).map((n) => (n ? mint(p, n) : null));
    for (const [n, b, rest] of o.fams || []) S.f.push({ id: mint(p, n, true), own: p, n, up: !rest, tok: 0, bind: Array.from({ length: b }, () => mint(p, 'Spit')), charm: null, charmName: null });
  });
  return g;
}
const need = (v, n) => { if (v === undefined) throw new Error('The lesson can’t find ' + n); return v; };

// Stands in for a Match, so the table can't tell the difference.
export class Lesson {
  constructor(n, { change = () => {}, u = () => ({}) } = {}) { const L = LESSONS.find((l) => l.id === n) || LESSONS[0]; Object.assign(this, { n: L.id, L, g: build(L), helped: -1, seat: 0, stuck: null, checked: '', i: 0, did: [], read: false, change, u }); }
  get step() { return this.L.steps[this.i]; }
  get done() { return this.i >= this.L.steps.length; }
  get over() { return this.g.S.win !== null; }
  get gated() { return !!this.step?.gate && !this.read && this.step.gate.when(this.x); }
  get talking() { return !!(this.step?.next || this.step?.rival) || this.gated; }
  get button() { return (this.gated ? this.step.gate : this.step).next || 'Next'; }
  get card() { const c = !this.gated && this.step?.card; return (typeof c === 'function' ? c(this.x) : c) || ''; }
  get look() { const l = (this.gated ? this.step.gate : this.step)?.look; return l ? l(this.x) : ''; }
  get at() { const l = this.step?.at; return l ? l(this.x) : ''; }
  get part() { const v = this.step?.part; return typeof v === 'function' ? v(this.x) : v ?? this.L.parts.length; }
  get own() { return !!this.step?.own && this.helped !== this.i; }      // on your own: nothing glows yet
  help() { if (this.own) { this.helped = this.i; this.change(); } }
  get x() { return { ...this.finders, free: !!this.step?.own }; }
  get finders() {
    const S = this.g.S, find = (l, n) => need(l.find((i) => S.name[i] === n), n), on = S.f.filter((f) => f.own === 0), rest = (p, keep) => S.p[p].hand.filter((i) => !keep.includes(S.name[i]));
    return { S, d: this.g.d, u: this.u(), mine: S.f.find((f) => f.own === 0), sum: (p) => total(S, p), hand: (n, p = 0) => find(S.p[p].hand, n), home: (n, p = 0) => find(S.p[p].fdeck, n), fam: (n) => need(S.f.find((f) => f.n === n && f.up) || S.f.find((f) => f.n === n), n).id, up: (n, p = 0) => S.f.find((f) => f.n === n && f.own === p && f.up), new: on[on.length - 1], wi: S.p[0].wards.findIndex((w) => w !== null),
      all: (n) => S.p[0].hand.filter((i) => S.name[i] === n), price: (id) => CARDS[S.name[id]].cost, res: () => S.p[0].gr.filter((i) => !this.u().pay.includes(i) && !this.u().up?.includes(i)).map((i) => 'pay:' + i), pay: (k, keep, p = 0) => rest(p, keep).slice(0, k),
      spare: (keep, not) => { const u = this.u(); return rest(0, keep).filter((i) => i !== not && !u.pay.includes(i) && !u.bind.includes(i)).map((i) => 'hd' + i); } };
  }
  get begun() { const u = this.u(); return !!(u.mode || u.fs?.length || u.i !== undefined); }      // halfway through a move, so say what comes next
  get say() { const s = this.gated ? this.step.gate.say : this.step?.own && (!this.own || this.begun) ? this.step.hint : this.step?.say; return typeof s === 'function' ? s(this.x) : s || ''; }
  get keys() { const s = this.step; return !s ? [] : this.talking ? ['next'] : s.keys ? s.keys(this.x).flatMap((k) => (/^ph\d$/.test(k) ? [k, k.slice(1)] : /^pick:/.test(k) ? [k, 'fam' + k.slice(5)] : [k])) : []; }      // the table works as well as the panel
  next() { if (!this.talking) return; if (this.gated) { this.read = true; return this.change(); } if (this.step.rival) { const a = this.step.rival(this.x), x = this.g.submit(a); if (x.error) this.stuck = x.error; this.did.push({ i: this.i, a }); } this.forward(); }
  settle() { for (let k = 0; k < 20 && !this.stuck && ['pick', 'ready'].includes(this.g.d?.k); k++) { const d = this.g.d, a = { v: d.k === 'pick' && !d.may ? d.from.slice(0, d.min) : [] }, x = this.g.submit(a); if (x.error) this.stuck = x.error; else this.did.push({ i: this.i, a }); } }      // a prize that asks something answers itself
  forward() {
    this.i++; this.read = false; this.settle();
    while (this.step?.auto && !this.stuck) { const a = this.step.auto(this.x); if (!a) { this.i++; continue; } if (a.sin && !this.g.S.sins[a.sin]?.up) a.sin = Object.keys(this.g.S.sins).find((k) => this.g.S.sins[k].up); const x = this.g.submit(a); if (x.error) { this.stuck = x.error; break; } this.did.push({ i: this.i, a }); this.i++; this.settle(); }
    this.change();
  }
  play(ans) { if (!this.step?.keys) return 'Hold on a second.'; const x = this.g.submit(ans); if (x.error) return x.error; this.did.push({ i: this.i, a: ans, me: true }); this.forward(); return null; }
  get canUndo() { return this.did.some((d) => d.me); }
  undo() {      // back to just before your last move
    const n = this.did.findLastIndex((d) => d.me); if (n < 0) return; this.i = this.did[n].i; this.did.length = n; this.stuck = null; this.read = false; this.helped = -1;
    this.g = build(this.L); for (const d of this.did) this.g.submit(d.a); this.change();
  }
  leave() {} close() {}
}
