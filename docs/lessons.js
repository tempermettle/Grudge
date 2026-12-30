// Learn by playing: three short guided games on the real table, with the real rules. Every move is set up ahead of time.
//
// A step is one of these:
// who is speaking stays the same until a step names somebody else. Sorrel only speaks on their own moves.
//   { say, next }     the coach talks, and waits for the button
//   { say, keys, a }  your move. keys(x) lists the buttons that glow (by data-k), and a(x) is the answer they add up to
//   { rival, say }    the rival's move, which waits for Next so there's time to read
// x has S (the game), u (what you've picked so far), hand(name), fam(name), out(name) and pay(n, keep).
import { Game } from './engine.js';
import { CARDS } from './cards.js';
import { starter } from './decks.js';

const FILL = ['Chalk Dust', 'Road Flare', 'Add Fuel', 'Fan the Flames', 'Promise Kept', 'I Gave My Word', 'Cross My Heart', 'Evil Eye'];
const ritual = (x, k) => (x.u.mode ? null : ['act:' + k]);

export const LESSONS = [
{ id: 'fundamental', hero: 'Wick', name: 'Your first clash', line: 'Wick shows you how to call a familiar and win a fight.',
  you: { hand: ['Beast Rune', 'Chalk Dust', 'Road Flare', 'Road Flare', 'Fan the Flames', 'Promise Kept'], fdeck: ['Furnace Hound', 'Moss’s Dog'], haunts: ['The Ringing Payphone', 'The Burn Barrel', 'The Last Bus Stop'] },
  rival: { hand: ['Beast Rune', 'Evil Eye', 'Spit', 'Spit', 'Water It Down', 'Bleed Dry'], fdeck: ['Moss’s Dog'], haunts: ['The Pet Cemetery', 'The Laundromat', 'The Ringing Payphone'] },
  steps: [
    { who: 'wick', say: 'Keep your eyes on the street. The bottom half’s ours and the top half’s Sorrel’s. Tonight you play as me, and we win one fight. We call it a **clash**.', next: 'Show me' },
    { say: 'We don’t throw the punches. **Familiars** do, and you call them with a **rune**. This is the bit that ends the truce. Tap your **Beast Rune**, then play it.', keys: (x) => (x.u.mode === 'chalk' ? ['go'] : ['hd' + x.hand('Beast Rune')]), a: (x) => ({ do: 'chalk', c: x.hand('Beast Rune') }) },
    { say: 'That was one **action**. You each get three a night, and you take turns. Sorrel already has a rune in hand.', rival: (x) => ({ do: 'chalk', c: x.hand('Beast Rune', 1) }) },
    { who: 'vesper', say: (x) => (x.u.at === undefined ? 'That rune calls Beasts. Tap it, pick the **Furnace Hound**, then pick a **hideout** for it. Those three are ours, and nobody’s found them yet.' : x.u.pay.length < 3 ? `The Hound shows three symbols, so it costs 3 cards. Tap any that glow. ${3 - x.u.pay.length} to go.` : !x.u.bind.length ? 'It’s paid. Now tap one more card to slide under it. That’s a **binding**, and it keeps the Hound here past dawn. Without one, it goes home.' : 'That’s everything. Summon it.'),
      keys: (x) => (x.u.i === undefined ? ['cBeast'] : x.u.f === undefined ? ['summon:' + x.home('Furnace Hound')] : x.u.at === undefined ? ['ph0', 'ph1', 'ph2'] : x.u.pay.length < 3 || !x.u.bind.length ? x.spare(['Chalk Dust']) : ['go']),
      a: (x) => { const l = x.pay(4, ['Chalk Dust']); return { do: 'use', i: 0, f: x.home('Furnace Hound'), at: 0, pay: l.slice(0, 3), pip: 0, bind: l.slice(3), bpip: 0 }; } },
    { who: 'wick', say: 'What you paid with goes in your **Grudge**, the pile beside your hand. Nothing in there is forgotten. You’ll spend it soon. And that’s Sorrel’s… oh. That’s Moss’s dog.', rival: (x) => { const l = x.pay(3, ['Evil Eye', 'Bleed Dry'], 1); return { do: 'use', i: 0, f: x.home('Moss’s Dog', 1), at: 1, pay: l.slice(0, 2), pip: 0, bind: l.slice(2), bpip: 0 }; } },
    { who: 'wick', say: (x) => (x.u.mode ? 'The Hound’s picked already. Off it goes.' : 'It can’t fight from a hideout. **Send it into the street.**'), keys: (x) => ritual(x, 'send') || ['go'], a: (x) => ({ do: 'send', f: [x.fam('Furnace Hound')] }) },
    { who: 'sorrel', say: 'It followed me home. What was I going to do? That’s three actions each, by the way. The sun’s nearly up.', rival: (x) => ({ do: 'send', f: [x.fam('Moss’s Dog')] }) },
    { who: 'vesper', say: 'Dusk again. Everybody lost a binding at dawn. The Hound had one, so it stayed. With none, it goes home. You’ve also drawn back up to 6 cards.', next: 'Got it' },
    { who: 'vesper', say: 'You take turns going first, so Sorrel opens tonight. A card. Very restrained.', rival: () => ({ do: 'draw' }) },
    { who: 'wick', say: (x) => (!x.u.mode ? 'Now we fight. **Start a clash.**' : !x.u.sin ? 'The Hound’s in, for 7 Power. Now pick a **sin** from the middle row. Each one pays the winner something different. Tonight we’re fighting for **Greed**.' : 'Win this and you draw 3 cards. Go.'), keys: (x) => ritual(x, 'clash') || (x.u.sin ? ['go'] : ['sGreed']), a: (x) => ({ do: 'clash', f: [x.fam('Furnace Hound')], sin: 'Greed' }) },
    { who: 'sorrel', say: 'Go on, then. I’ve got the dog.', rival: (x) => ({ f: [x.fam('Moss’s Dog')] }) },
    { who: 'wick', say: 'It’s your 7 against the Dog’s 4. Sorrel gets the first go, though, and that look means a **hex**.', rival: (x) => ({ do: 'hex', c: x.hand('Evil Eye', 1), pay: x.S.p[1].gr.slice(0, 2), pip: 0 }) },
    { say: (x) => (x.u.mode !== 'cast' ? 'Evil Eye adds 4, so you’re behind, 7 to 8. You’ve got a hex too. Tap **Chalk Dust**.' : !x.u.pay.length ? 'It costs 1, and hexes are paid from your **Grudge**. Pick any card. It goes to the bottom of your deck.' : 'That’s 2 more Power. Cast it.'),
      keys: (x) => (x.u.mode !== 'cast' ? ['hd' + x.hand('Chalk Dust')] : x.u.pay.length ? ['go'] : x.S.p[0].gr.map((i) => 'pay:' + i)), a: (x) => ({ do: 'hex', c: x.hand('Chalk Dust'), pay: x.S.p[0].gr.slice(0, 1), pip: 0 }) },
    { say: 'Now it’s 9 to 8, your way! Sorrel’s got nothing left to pay with.', rival: () => ({ do: 'pass' }) },
    { say: 'That was a pass. If you pass too, it’s over and more Power wins. That’s us. **Pass.**', keys: () => ['pass'], a: () => ({ do: 'pass' }) },
    { say: 'The gold marker is the **track**, and it moved one spot our way. Three spots wins the game. You drew 3 cards for Greed, and Sorrel lost a **life**. It becomes a card in their hand. If they lose a clash with none left, you win that way too.', next: 'What was that noise?' },
  ], by: 'wick', done: 'You called a familiar, kept it past dawn and won a clash with it. That’s most of the job. The rest is paperwork, and Vesper loves paperwork.' },

{ id: 'basic', hero: 'Vesper', name: 'Fight smarter', line: 'Vesper on wards, backup, coins, blocking and charms.',
  you: { hand: ['Spit', 'The Small Print', 'Promise Ring', 'Road Flare'], gr: ['Add Fuel', 'Road Flare', 'Fan the Flames'], circ: ['Devil', 'Golem', 'Shade'], fdeck: ['Dumpster', 'The Notary'], haunts: ['The Ringing Payphone', 'The Laundromat', 'The Burn Barrel'], fams: [['Short Fuse', 'a', 1], ['Load-Bearing Promise', 'a', 1], ['Pilot Light', 0, 2]], prizes: 5 },
  rival: { hand: ['Everything I Never Said', 'Chalk Dust', 'Bleed Dry', 'Water It Down'], gr: ['Spit', 'Spit', 'Bleed Dry', 'Water It Down', 'Evil Eye', 'Evil Eye'], circ: ['Devil', 'Beast'], fdeck: ['Lab Rat'], haunts: ['The Pet Cemetery', 'The Last Bus Stop', 'The Burn Barrel'], fams: [['The Landlord', 'a', 1], ['Moss’s Dog', 'a', 2]], wards: [null, null, 'The Small Print'], prizes: 5 }, sins: { Envy: 1 }, track: 1, day: 3,
  steps: [
    { who: 'vesper', say: 'It’s night three, and you’re playing as me. We have two familiars in the street and one at a hideout. Sorrel has two in the street, and a face-down card they keep not looking at.', next: 'Let’s go' },
    { say: (x) => (x.u.c === undefined ? 'Sorrel will attack tonight, so we prepare. Tap **The Small Print**. It’s a **ward**, and I wrote it.' : 'Hide it at any of our hideouts. It’s free now, and you pay when you flip it. Sorrel can see it’s a ward, but not which one.'), keys: (x) => (x.u.c === undefined ? ['hd' + x.hand('The Small Print')] : ['ph0', 'ph1', 'ph2']), a: (x) => ({ do: 'ward', c: x.hand('The Small Print'), at: 1 }) },
    { say: 'That face-down card on Sorrel’s side is a ward too. Remember it.', rival: () => ({ do: 'draw' }) },
    { say: (x) => (!x.u.mode ? 'My turn. We attack. **Start a clash.**' : x.u.fs.length < 2 ? 'Tap both of your familiars in the street. They each have a line that starts **With backup**. It counts when they fight beside somebody.' : !x.u.sin ? 'That’s 16 Power between them, up from 12 printed. Look at **Envy**. The gold number is a **coin**, left there because nobody fought for it. Tap it.' : 'Whoever wins the clash takes the coin too, even the defender. Go.'),
      keys: (x) => ritual(x, 'clash') || (x.u.fs.length < 2 ? ['Short Fuse', 'Load-Bearing Promise'].map((n) => x.fam(n)).filter((i) => !x.u.fs.includes(i)).map((i) => 'fam' + i) : x.u.sin ? ['go'] : ['sEnvy']), a: (x) => ({ do: 'clash', f: [x.fam('Short Fuse'), x.fam('Load-Bearing Promise')], sin: 'Envy' }) },
    { who: 'sorrel', say: 'Everybody, somebody or nobody? I do like a choice.', rival: (x) => ({ f: [x.fam('The Landlord')] }) },
    { say: 'Just The Landlord, for 7. Defenders go first, so hold still.', rival: (x) => ({ do: 'hex', c: x.hand('Everything I Never Said', 1), pay: x.S.p[1].gr.slice(0, 3), pip: 0 }) },
    { say: 'Ow. It’s 16 to 13 now, and you’re still ahead. **Pass**, and save your hex.', keys: () => ['pass'], a: () => ({ do: 'pass' }) },
    { who: 'sorrel', say: 'Passing only ends it if I pass too. I’m not going to. You did see the ward?', rival: (x) => ({ do: 'ward', h: 2, pay: x.S.p[1].gr.slice(0, 2), pip: 0 }) },
    { say: (x) => (x.u.mode === 'cast' ? 'It’s undignified, but it’s free. Cast it.' : 'There it is. It’s 16 each, and a tie wins us nothing. It’s a good thing you kept **Spit**.'), keys: (x) => (x.u.mode === 'cast' ? ['go'] : ['hd' + x.hand('Spit')]), a: (x) => ({ do: 'hex', c: x.hand('Spit'), pay: [], pip: 0 }) },
    { say: '17 to 16. Sorrel’s out of answers.', rival: () => ({ do: 'pass' }) },
    { say: '**Pass**, and it’s done.', keys: () => ['pass'], a: () => ({ do: 'pass' }) },
    { say: 'We won, so Envy pays. Take a binding off **The Landlord**. It’s the only one they have, so they’ll go home at dawn.', keys: (x) => ['pick:' + x.fam('The Landlord')], a: (x) => ({ v: [x.fam('The Landlord')] }) },
    { say: 'Short Fuse has a bonus for winning with backup: it **boosts** one of the others. That’s 2 more Power for as long as they’re here. Pick the Promise.', keys: (x) => ['pick:' + x.fam('Load-Bearing Promise')], a: (x) => ({ v: [x.fam('Load-Bearing Promise')] }) },
    { say: 'Look at our side of the street. A clash normally tires everyone out, but ours had backup, so they’re still standing. The Landlord is resting.', next: 'And now?' },
    { who: 'sorrel', say: 'My turn. The dog sat that last one out, so it’s still fresh. Sorry, dog.', rival: (x) => ({ do: 'clash', f: [x.fam('Moss’s Dog')], sin: 'Wrath' }) },
    { who: 'vesper', say: '**Moss’s Dog** looks at one of our wards when it attacks, and we only have the one. It stays where it is, but Sorrel will know what it says.', keys: () => ['pick:0'], a: () => ({ v: [0] }) },
    { who: 'sorrel', say: 'The Small Print. Good dog. Terrible news, but good dog.', rival: () => ({ v: [] }) },
    { who: 'vesper', say: '**Pilot Light** can **Butt in**. When you’re attacked, it may leave its hideout for the street, free. We don’t need it tonight, and it pays us at dusk if it stays put. Skip it.', keys: () => ['go'], a: () => ({ v: [] }) },
    { say: (x) => (x.u.fs.length ? 'Alone, it’s 5 against the Dog’s 4. Block.' : 'Now we defend. Whoever blocks will rest after, so send just one. Tap **Short Fuse**.'), keys: (x) => (x.u.fs.length ? ['go'] : ['fam' + x.fam('Short Fuse')]), a: (x) => ({ f: [x.fam('Short Fuse')] }) },
    { say: 'We’re ahead, 5 to 4, and defenders go first. **Pass**, and let Sorrel show us.', keys: () => ['pass'], a: () => ({ do: 'pass' }) },
    { who: 'sorrel', say: 'It’s only a little something.', rival: (x) => ({ do: 'hex', c: x.hand('Chalk Dust', 1), pay: x.S.p[1].gr.slice(0, 1), pip: 0 }) },
    { say: (x) => (x.u.mode !== 'flip' ? 'They’re at 6, and we’re at 5. This is what the ward was for. Tap it.' : !x.u.pay.length ? 'It costs 1 from your Grudge. Pick any card you’re done with.' : 'That’s 3 more Power. Flip it.'), keys: (x) => (x.u.mode !== 'flip' ? ['w' + x.S.p[0].wards.findIndex((w) => w !== null)] : x.u.pay.length ? ['go'] : x.S.p[0].gr.map((i) => 'pay:' + i)), a: (x) => ({ do: 'ward', h: x.S.p[0].wards.findIndex((w) => w !== null), pay: x.S.p[0].gr.slice(0, 1), pip: 0 }) },
    { who: 'sorrel', say: '8 to 6. The dog told me it was there, and I walked into it anyway.', rival: () => ({ do: 'pass' }) },
    { say: '**Pass**, and we’ve held the street.', keys: () => ['pass'], a: () => ({ do: 'pass' }) },
    { say: (x) => (x.u.c === undefined ? 'Sorrel lost their own attack, so that’s another life. The track only moves when the attacker wins. You’ve one action left. Tap the **Promise Ring**, a **charm**.' : x.u.f === undefined ? 'Put it on **Load-Bearing Promise**.' : !x.u.pip ? 'It costs 1. You could pay with a card, but you have a coin from Envy. Spend that.' : 'Play it.'),
      keys: (x) => (x.u.c === undefined ? ['hd' + x.hand('Promise Ring')] : x.u.f === undefined ? ['fam' + x.fam('Load-Bearing Promise')] : x.u.pip ? ['go'] : ['pip:1']), a: (x) => ({ do: 'charm', c: x.hand('Promise Ring'), f: x.fam('Load-Bearing Promise'), pay: [], pip: 1 }) },
    { say: 'It’s stronger now, and it got another binding. Sorrel draws, and that ends the night.', rival: () => ({ do: 'draw' }) },
    { say: 'The Landlord went home at dawn. Every sin nobody fought for got a coin. And Pilot Light answered the Ringing Payphone at dusk, so you drew a card. That’s why we leave somebody at a **hideout**.', next: 'Good to know' },
  ], by: 'vesper', done: 'You attacked together, kept a ward for the right moment and paid with a coin. Those are the everyday rules. I’d marry you to them, if there were a form.' },

{ id: 'advanced', hero: 'Wick', name: 'Finish it', line: 'Wick and Vesper on boosts, borrowed magic and winning in one night.',
  you: { hand: ['Devil Rune', 'Evil Eye', 'Road Flare', 'Cross My Heart', 'Promise Kept', 'Spit'], gr: ['Add Fuel', 'Road Flare'], circ: ['Beast', 'Devil'], fdeck: ['The Dog Walker', 'Minor Duke', 'The Notary'], haunts: ['The Burn Barrel', 'The Ringing Payphone', 'The Last Bus Stop'], fams: [['Furnace Hound', 1, 1]], prizes: 2 },
  rival: { hand: ['Water It Down', 'Bleed Dry', 'Shade Rune', 'Beast Rune'], gr: ['Spit', 'Bleed Dry'], circ: ['Golem'], fdeck: ['Lab Rat'], haunts: ['The Pet Cemetery', 'The Laundromat', 'The Ringing Payphone'], fams: [['Dumpster', 'a', 1]], prizes: 3 }, track: 2, day: 5,
  steps: [
    { who: 'wick', say: 'You’re me again, and one more win takes the track. But the Dumpster’s standing guard, and all we’ve got is the Hound, still at a hideout. Three actions. We can do it tonight.', next: 'How?' },
    { say: (x) => (x.u.mode === 'chalk' ? 'With two out, any Devil you summon arrives **boosted**. Play it.' : 'You’ve already got one Devil Rune out. Tap the **second one** in your hand.'), keys: (x) => (x.u.mode === 'chalk' ? ['go'] : ['hd' + x.hand('Devil Rune')]), a: (x) => ({ do: 'chalk', c: x.hand('Devil Rune') }) },
    { who: 'sorrel', say: 'I’ll just have a card. I’m not going anywhere, and nor’s the Dumpster.', rival: () => ({ do: 'draw' }) },
    { who: 'vesper', say: (x) => (x.u.i === undefined ? 'Now use a **Devil Rune**.' : x.u.f === undefined ? 'Read **The Dog Walker**. When summoned, it moves one of your others into the street. When boosted, it rests a rival. Ours will do both.' : x.u.at === undefined ? 'Pick a hideout for it.' : x.u.pay.length < 2 ? `The symbol’s Tethering, and Wick is Kindling. You can use any school’s cards, but a symbol that isn’t your hero’s costs 1 extra, so pay 2. ${2 - x.u.pay.length} to go.` : 'We won’t need it tomorrow night, so skip the bindings. Summon it.'),
      keys: (x) => (x.u.i === undefined ? ['cDevil'] : x.u.f === undefined ? ['summon:' + x.home('The Dog Walker')] : x.u.at === undefined ? ['ph0', 'ph2'] : x.u.pay.length < 2 ? x.spare(['Evil Eye']) : ['go']), a: (x) => ({ do: 'use', i: 1, f: x.home('The Dog Walker'), at: 0, pay: x.pay(2, ['Evil Eye']), pip: 0, bind: [], bpip: 0 }) },
    { who: 'wick', say: 'See that extra card? That’s **my ability**. Once a night, when one of ours is boosted, we draw 1. Every hero has one. Now, When summoned: walk the **Furnace Hound** into the street, and save us a whole action.', keys: (x) => ['pick:' + x.fam('Furnace Hound')], a: (x) => ({ v: [x.fam('Furnace Hound')] }) },
    { say: 'Then, When boosted. Rest the **Dumpster**. If it’s resting, it can’t block.', keys: (x) => ['pick:' + x.fam('Dumpster')], a: (x) => ({ v: [x.fam('Dumpster')] }) },
    { who: 'sorrel', say: 'What did you do to my Dumpster? Fine. A card.', rival: () => ({ do: 'draw' }) },
    { say: (x) => (!x.u.mode ? 'One action left. **Start a clash.**' : !x.u.sin ? 'Any sin will do. It ends here either way. Pick one.' : 'Go.'), keys: (x) => ritual(x, 'clash') || (x.u.sin ? ['go'] : Object.keys(x.S.sins).map((s) => 's' + s)), a: (x) => ({ do: 'clash', f: [x.fam('Furnace Hound')], sin: 'Lust' }) },
    { who: 'sorrel', say: 'I can’t block that. I can still cast.', rival: (x) => ({ do: 'hex', c: x.hand('Water It Down', 1), pay: x.S.p[1].gr.slice(0, 1), pip: 0 }) },
    { who: 'sorrel', say: 'And it does more than add Power.', rival: (x) => ({ v: [x.fam('Furnace Hound')] }) },
    { say: 'The Hound’s **weakened**, so it’s down 2, and Sorrel drew 2 cards for it. That’s their ability. It’s still 5 to 1. **Pass.**', keys: () => ['pass'], a: () => ({ do: 'pass' }) },
    { who: 'sorrel', say: 'That’s all I had.', rival: () => ({ do: 'pass' }) },
    { say: 'That’s three spots, and that’s the track. The street’s yours.', next: 'What now?' },
  ], by: 'wick', done: 'You turned one summon into two moves, took Sorrel’s blocker away and won the track. We’ve got nothing left to teach you. Sorrel wants a word, though.' },
];

function build(L) {
  const g = new Game({ seed: 'lesson-' + L.id, first: 0, players: [L.hero, 'Sorrel'].map((hero, i) => ({ name: i ? 'Sorrel' : 'You', hero, deck: starter(hero), secret: 'lesson' })) }), S = g.S;
  const mint = (p, n, up) => { if (!CARDS[n]) throw new Error('No card called ' + n); const id = g.mint(p, n); S.pub[id] = !!up; return id; };
  S.f = []; S.log = []; S.day = L.day || 1; S.track = L.track || 0;
  for (const s in L.sins || {}) S.sins[s].pips = L.sins[s];
  [L.you, L.rival].forEach((o, p) => {
    const q = S.p[p], some = (n) => Array.from({ length: n }, (_, i) => mint(p, FILL[i % FILL.length]));
    q.hand = o.hand.map((n) => mint(p, n)); q.gr = (o.gr || []).map((n) => mint(p, n, true)); q.disc = []; q.deck = some(20); q.prize = some(o.prizes || 6);
    q.circ = (o.circ || []).map((k) => ({ id: mint(p, k + ' Rune', true), k, up: true })); q.fdeck = o.fdeck.map((n) => mint(p, n)); q.haunts = o.haunts; q.wards = (o.wards || [null, null, null]).map((n) => (n ? mint(p, n) : null));
    for (const [n, at, b] of o.fams || []) S.f.push({ id: mint(p, n, true), own: p, n, at, up: true, tok: 0, bind: some(b).map((i) => { S.pub[i] = true; return i; }), charm: null, charmName: null });
  });
  return g;
}
const need = (v, n) => { if (v === undefined) throw new Error('The lesson can’t find ' + n); return v; };

// Stands in for a Match, so the table can't tell the difference.
export class Lesson {
  constructor(n, { change = () => {}, u = () => ({}) } = {}) { Object.assign(this, { n, L: LESSONS[n], g: build(LESSONS[n]), seat: 0, stuck: null, checked: '', i: 0, did: [], change, u }); }
  get who() { return this.step?.who || this.L.steps.findLast((s, i) => i <= this.i && s.who && !s.rival)?.who || 'wick'; }      // whoever spoke last, unless it was the rival's move
  get mood() { return this.step?.mood || (this.who === 'sorrel' ? 'glad' : 'calm'); }
  get step() { return this.L.steps[this.i]; }
  get done() { return this.i >= this.L.steps.length; }
  get over() { return this.g.S.win !== null; }
  get talking() { return !!(this.step?.next || this.step?.rival); }
  get x() {
    const S = this.g.S, find = (l, n) => need(l.find((i) => S.name[i] === n), n), rest = (p, keep) => S.p[p].hand.filter((i) => !keep.includes(S.name[i]));
    return { S, u: this.u(), hand: (n, p = 0) => find(S.p[p].hand, n), home: (n, p = 0) => find(S.p[p].fdeck, n), fam: (n) => need(S.f.find((f) => f.n === n), n).id, pay: (k, keep, p = 0) => rest(p, keep).slice(0, k),
      spare: (keep) => { const u = this.u(); return rest(0, keep).filter((i) => !u.pay.includes(i) && !u.bind.includes(i)).map((i) => 'hd' + i); } };
  }
  get say() { const s = this.step?.say; return typeof s === 'function' ? s(this.x) : s || ''; }
  get keys() { const s = this.step; return !s ? [] : this.talking ? ['next'] : s.keys ? s.keys(this.x).flatMap((k) => (/^ph\d$/.test(k) ? [k, k.slice(1)] : /^pick:/.test(k) ? [k, 'fam' + k.slice(5)] : [k])) : []; }      // the table works as well as the panel
  next() { if (!this.talking) return; if (this.step.rival) { const a = this.step.rival(this.x), x = this.g.submit(a); if (x.error) this.stuck = x.error; this.did.push({ i: this.i, a }); } this.forward(); }
  forward() { this.i++; this.change(); }
  play(ans) { if (!this.step?.keys) return 'Hold on a second.'; const x = this.g.submit(ans); if (x.error) return x.error; this.did.push({ i: this.i, a: ans, me: true }); this.forward(); return null; }
  get canUndo() { return this.did.some((d) => d.me); }
  undo() {      // back to just before your last move
    const n = this.did.findLastIndex((d) => d.me); if (n < 0) return; this.i = this.did[n].i; this.did.length = n;
    this.g = build(this.L); for (const d of this.did) this.g.submit(d.a); this.change();
  }
  leave() {} close() {}
}
