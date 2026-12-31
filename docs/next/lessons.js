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
    { who: 'wick', say: 'This is the street we’re fighting over. The bottom half is our side, and the top half is Sorrel’s. You’ll play as me tonight, so the cards at the bottom are yours. Our goal is to win one fight, which is called a **clash**.', next: 'Show me how' },
    { say: 'The creatures that fight for us are called **familiars**, and you need a **rune** to call one. Playing this rune is what ends the truce. When you’re ready, tap your **Beast Rune**, then play it.', keys: (x) => (x.u.mode === 'chalk' ? ['go'] : ['hd' + x.hand('Beast Rune')]), a: (x) => ({ do: 'chalk', c: x.hand('Beast Rune') }) },
    { say: 'Playing that rune used one **action**. You and Sorrel each get three actions a night, and you take turns using them. It’s Sorrel’s turn now, and Sorrel is going to play a rune too.', rival: (x) => ({ do: 'chalk', c: x.hand('Beast Rune', 1) }) },
    { who: 'vesper', say: (x) => (x.u.at === undefined ? 'Your rune can call one Beast a night. Tap the rune, pick the **Furnace Hound**, then pick one of the three **hideouts** on our side. The Hound will wait there until you need it.' : x.u.pay.length < 3 ? `The number at the top of the Hound’s card is its cost. It costs 3, so you pay with 3 cards from your hand. Tap any cards that glow. You have ${3 - x.u.pay.length} left to pay.` : !x.u.bind.length ? 'The Hound is paid for. Now tap one more card to trade it for a coin that sits on the Hound. That coin is called a **binding**, and it keeps the Hound here for one more night. A familiar without a binding goes home.' : 'That’s everything the Hound needs. Now summon it.'),
      keys: (x) => (x.u.i === undefined ? ['cBeast'] : x.u.f === undefined ? ['summon:' + x.home('Furnace Hound')] : x.u.at === undefined ? ['ph0', 'ph1', 'ph2'] : x.u.pay.length < 3 || !x.u.bind.length ? x.spare(['Chalk Dust']) : ['go']),
      a: (x) => { const l = x.pay(4, ['Chalk Dust']); return { do: 'use', i: 0, f: x.home('Furnace Hound'), at: 0, pay: l.slice(0, 3), pip: 0, bind: l.slice(3), bpip: 0 }; } },
    { who: 'wick', say: 'The 4 cards you gave up went into a pile called your **Grudge**. They aren’t gone. You’ll use them to pay for spells later. Now Sorrel is summoning a familiar too. Wait, I know that dog. It belonged to Moss.', rival: (x) => { const l = x.pay(3, ['Evil Eye', 'Bleed Dry'], 1); return { do: 'use', i: 0, f: x.home('Moss’s Dog', 1), at: 1, pay: l.slice(0, 2), pip: 0, bind: l.slice(2), bpip: 0 }; } },
    { who: 'wick', say: (x) => (x.u.mode ? 'The Hound is already picked, because it’s the only familiar you have. Press the button to send it.' : 'A familiar can’t attack from a hideout, so the Hound has to move first. Use your last action tonight to **send it into the street.**'), keys: (x) => ritual(x, 'send') || ['go'], a: (x) => ({ do: 'send', f: [x.fam('Furnace Hound')] }) },
    { who: 'sorrel', say: 'Moss’s dog followed me home after Moss died, and I couldn’t leave it outside. I’m sending it into the street now. We’ve both used all three actions, so the night is over.', rival: (x) => ({ do: 'send', f: [x.fam('Moss’s Dog')] }) },
    { who: 'vesper', say: 'A new night is starting. When the last one ended, every familiar lost one binding. The Hound had one, so it stayed. It has none left, so it will go home after tonight. You also drew cards until you had 6 in your hand.', next: 'Got it' },
    { who: 'vesper', say: 'You went first last night, so Sorrel goes first tonight. Sorrel is using an action to draw a card.', rival: () => ({ do: 'draw' }) },
    { who: 'wick', say: (x) => (!x.u.mode ? 'The Hound is in the street, so now you can attack. Tap **Start a clash.**' : !x.u.sin ? 'The Hound will attack with 5 Power. Next, choose what you’re fighting for. The **motives** in the middle row each give the winner a different prize. Pick **Love**.' : 'If you win this clash, Love lets you draw 3 cards. Press the button to attack.'), keys: (x) => ritual(x, 'clash') || (x.u.sin ? ['go'] : ['sLove']), a: (x) => ({ do: 'clash', f: [x.fam('Furnace Hound')], sin: 'Love' }) },
    { who: 'sorrel', say: 'I’m not going to let you walk in here. Moss’s dog will block your Hound.', rival: (x) => ({ f: [x.fam('Moss’s Dog')] }) },
    { who: 'wick', say: 'The side with more Power wins. Your Hound has 5 and the dog has 3, so you’re ahead. But the defender gets to act first, and Sorrel is about to cast a **hex**. That’s a spell you use during a clash.', rival: (x) => ({ do: 'hex', c: x.hand('Evil Eye', 1), pay: x.S.p[1].gr.slice(0, 3), pip: 0 }) },
    { say: (x) => (x.u.mode !== 'cast' ? 'Sorrel’s hex is called Evil Eye, and it added 3 Power. Now you’re losing, 5 to 6. You have a hex that can fix that. Tap **Chalk Dust**.' : x.u.pay.length < 2 ? `Chalk Dust costs 2. You pay for a hex with cards from your **Grudge**, not from your hand. ${x.u.pay.length ? 'Pick one more card' : 'Pick any 2 cards in it'}. Cards you spend this way go to the bottom of your deck.` : 'Chalk Dust will add 2 Power to your side. Cast it.'),
      keys: (x) => (x.u.mode !== 'cast' ? ['hd' + x.hand('Chalk Dust')] : x.u.pay.length > 1 ? ['go'] : x.S.p[0].gr.filter((i) => !x.u.pay.includes(i)).map((i) => 'pay:' + i)), a: (x) => ({ do: 'hex', c: x.hand('Chalk Dust'), pay: x.S.p[0].gr.slice(0, 2), pip: 0 }) },
    { say: 'You’re ahead again, 7 to 6! Sorrel’s Grudge is empty, so there’s nothing left to pay for another hex with. Sorrel is going to pass.', rival: () => ({ do: 'pass' }) },
    { say: 'Passing means you don’t want to add anything else. When both sides pass in a row, the clash ends and the side with more Power wins. That’s you, so tap **Pass.**', keys: () => ['pass'], a: () => ({ do: 'pass' }) },
    { say: 'You won the clash, so you drew 3 cards for Love. Now look at the row of circles with the gold marker. That’s the **track**, and it shows who’s winning the street. You attacked and won, so it moved one spot our way. If it moves three spots, you win the game.', next: 'What else?' },
    { say: 'Sorrel also lost a **life**. Lives are the ropes that hold up a grudge, and you each start with 6. A lost life turns into a card in that player’s hand, which helps them catch up. If you lose a clash with no lives left, you lose the game.', next: 'What was that noise?' },
  ], by: 'wick', done: 'You called a familiar, kept it for a second night and won a clash with it. That’s most of what you’ll do in this game. Next, Vesper will show you how to win the harder fights.' },

{ id: 'basic', hero: 'Vesper', name: 'Fight smarter', line: 'Vesper shows you wards, backup, coins, blocking and charms.',
  you: { hand: ['Spit', 'The Small Print', 'Promise Ring', 'Road Flare'], gr: ['Add Fuel', 'Road Flare', 'Fan the Flames'], circ: ['Devil', 'Golem', 'Shade'], fdeck: ['Dumpster', 'The Notary'], haunts: ['The Ringing Payphone', 'The Laundromat', 'The Burn Barrel'], fams: [['Short Fuse', 'a', 1], ['Load-Bearing Promise', 'a', 1], ['Pilot Light', 0, 2]], prizes: 5 },
  rival: { hand: ['Chalk Dust', 'Chalk Dust', 'Bleed Dry', 'Water It Down'], gr: ['Spit', 'Spit', 'Bleed Dry', 'Water It Down', 'Evil Eye', 'Evil Eye'], circ: ['Devil', 'Beast'], fdeck: ['Lab Rat'], haunts: ['The Pet Cemetery', 'The Last Bus Stop', 'The Burn Barrel'], fams: [['The Landlord', 'a', 1], ['Moss’s Dog', 'a', 2]], wards: [null, null, 'The Small Print'], prizes: 5 }, sins: { Jealousy: 1 }, track: 1, day: 3,
  steps: [
    { who: 'vesper', say: 'It’s the third night, and you’re playing as me. We have two familiars in the street and one waiting at a hideout. Sorrel has two in the street, and a face-down card at one of the hideouts. That card is a trap.', next: 'Let’s go' },
    { say: (x) => (x.u.c === undefined ? 'Sorrel is going to attack us tonight, so let’s set a trap of our own first. Tap **The Small Print**. It’s a **ward**, a card you hide now and flip over when you’re attacked.' : 'Pick any of our hideouts to hide it at. Hiding a ward is free, and you pay its cost when you flip it. Sorrel can see that you hid a ward, but not which one it is.'), keys: (x) => (x.u.c === undefined ? ['hd' + x.hand('The Small Print')] : ['ph0', 'ph1', 'ph2']), a: (x) => ({ do: 'ward', c: x.hand('The Small Print'), at: 1 }) },
    { say: 'The face-down card on Sorrel’s side is a ward too, so expect it when we attack. Sorrel is using this action to draw a card.', rival: () => ({ do: 'draw' }) },
    { say: (x) => (!x.u.mode ? 'It’s our turn again, and we’re going to attack. Tap **Start a clash.**' : x.u.fs.length < 2 ? 'Tap both of our familiars in the street. Each one has a line on its card that starts **With backup**. That line only works when it fights beside another familiar.' : !x.u.sin ? 'Backup raises them from 8 Power to 12. Now look at **Jealousy**. Nobody fought for it last night, so there’s a **coin** on it, and a coin pays for 1 of any cost. Tap Jealousy.' : 'Whoever wins this clash gets the coin, even if it’s the defender. Press the button to attack.'),
      keys: (x) => ritual(x, 'clash') || (x.u.fs.length < 2 ? ['Short Fuse', 'Load-Bearing Promise'].map((n) => x.fam(n)).filter((i) => !x.u.fs.includes(i)).map((i) => 'fam' + i) : x.u.sin ? ['go'] : ['sJealousy']), a: (x) => ({ do: 'clash', f: [x.fam('Short Fuse'), x.fam('Load-Bearing Promise')], sin: 'Jealousy' }) },
    { who: 'sorrel', say: 'I can block with both of my familiars, with one of them, or with nobody. I’m going to send The Landlord.', rival: (x) => ({ f: [x.fam('The Landlord')] }) },
    { say: 'The Landlord has 7 Power, and we have 12. But the defender acts first, so we have to wait and see what Sorrel does.', rival: (x) => ({ do: 'hex', c: x.hand('Chalk Dust', 1), pay: x.S.p[1].gr.slice(0, 2), pip: 0 }) },
    { say: 'That hex added 2 Power, so now it’s 12 to 9. We’re still ahead, so we don’t need to add anything yet. Tap **Pass**, and save your hex for later.', keys: () => ['pass'], a: () => ({ do: 'pass' }) },
    { who: 'sorrel', say: 'You passed, but the clash doesn’t end until I pass too, and I’m not finished. This is what my face-down card was for.', rival: (x) => ({ do: 'ward', h: 2, pay: x.S.p[1].gr.slice(0, 2), pip: 0 }) },
    { say: (x) => (x.u.mode === 'cast' ? 'Spit costs 0, so you don’t have to pay anything. It isn’t dignified, but it adds 1 Power. Cast it.' : 'Sorrel’s ward added 3 Power, so now it’s 12 to 12. Nobody wins a tie. This is why we saved a hex. Tap **Spit**.'), keys: (x) => (x.u.mode === 'cast' ? ['go'] : ['hd' + x.hand('Spit')]), a: (x) => ({ do: 'hex', c: x.hand('Spit'), pay: [], pip: 0 }) },
    { say: 'Now we’re ahead, 13 to 12. Sorrel has nothing left to add and is going to pass.', rival: () => ({ do: 'pass' }) },
    { say: 'If you pass too, the clash ends and we win. Tap **Pass**.', keys: () => ['pass'], a: () => ({ do: 'pass' }) },
    { say: 'We won, so we get the prize for Jealousy. You can bind one of ours, or take a binding off one of theirs. Pick **The Landlord**. That’s the only binding they have, so they’ll go home when the night ends.', keys: (x) => ['pick:' + x.fam('The Landlord')], a: (x) => ({ v: [x.fam('The Landlord')] }) },
    { say: 'Short Fuse has a bonus for winning with backup. It **boosts** another one of our familiars, which gives it 2 more Power until it goes home. Pick Load-Bearing Promise.', keys: (x) => ['pick:' + x.fam('Load-Bearing Promise')], a: (x) => ({ v: [x.fam('Load-Bearing Promise')] }) },
    { say: 'After a clash, the familiars who fought usually have to rest, and a resting familiar can’t fight again that night. Ours had backup, so they’re still standing. The Landlord is resting.', next: 'What happens now?' },
    { who: 'sorrel', say: 'It’s my turn to attack. Moss’s dog didn’t fight in that last clash, so it isn’t resting. I’m sending the dog.', rival: (x) => ({ do: 'clash', f: [x.fam('Moss’s Dog')], sin: 'Revenge' }) },
    { who: 'vesper', say: 'When **Moss’s Dog** attacks, Sorrel gets to look at one of our wards. We only have one, so pick that one. It stays where it is, but Sorrel will know which card it is.', keys: () => ['pick:0'], a: () => ({ v: [0] }) },
    { who: 'sorrel', say: 'Your ward is The Small Print. That’s bad news for me, but the dog did a good job of finding it.', rival: () => ({ v: [] }) },
    { who: 'vesper', say: 'Our **Pilot Light** can **Butt in**. That means it can move from its hideout into the street for free when we’re attacked. We don’t need it this time, and it will earn us a card if it stays at the hideout. Skip it.', keys: () => ['go'], a: () => ({ v: [] }) },
    { say: (x) => (x.u.fs.length ? 'Short Fuse has 4 Power when it fights alone, and the dog has 3. Press the button to block.' : 'Now we choose who blocks. A familiar that blocks alone has to rest afterward, so let’s only send one. Tap **Short Fuse**.'), keys: (x) => (x.u.fs.length ? ['go'] : ['fam' + x.fam('Short Fuse')]), a: (x) => ({ f: [x.fam('Short Fuse')] }) },
    { say: 'We’re ahead, 4 to 3. The defender acts first, and this time that’s us. Tap **Pass**, and we’ll see what Sorrel does.', keys: () => ['pass'], a: () => ({ do: 'pass' }) },
    { who: 'sorrel', say: 'I have a hex left. It’s a small one, but it’s enough to put me ahead.', rival: (x) => ({ do: 'hex', c: x.hand('Chalk Dust', 1), pay: x.S.p[1].gr.slice(0, 2), pip: 0 }) },
    { say: (x) => (x.u.mode !== 'flip' ? 'Sorrel’s hex added 2 Power, so now we’re losing, 4 to 5. This is why we hid a ward. Tap it.' : x.u.pay.length < 2 ? `The ward costs 2 cards from your Grudge. ${x.u.pay.length ? 'Pick one more.' : 'Pick any 2 you don’t need.'}` : 'The Small Print will add 3 Power to our side. Flip it over.'), keys: (x) => (x.u.mode !== 'flip' ? ['w' + x.S.p[0].wards.findIndex((w) => w !== null)] : x.u.pay.length > 1 ? ['go'] : x.S.p[0].gr.filter((i) => !x.u.pay.includes(i)).map((i) => 'pay:' + i)), a: (x) => ({ do: 'ward', h: x.S.p[0].wards.findIndex((w) => w !== null), pay: x.S.p[0].gr.slice(0, 2), pip: 0 }) },
    { who: 'sorrel', say: 'Now you’re ahead, 7 to 5. I knew that ward was there, and I attacked anyway. I’ll pass.', rival: () => ({ do: 'pass' }) },
    { say: 'Tap **Pass** too, and the clash is over. We’ve defended our side of the street.', keys: () => ['pass'], a: () => ({ do: 'pass' }) },
    { say: (x) => (x.u.c === undefined ? 'Sorrel lost that clash, so Sorrel lost a life. The track didn’t move, because it only moves when the attacker wins. You have one action left. Tap the **Promise Ring**. It’s a **charm**, a card you attach to a familiar.' : x.u.f === undefined ? 'Attach the ring to **Load-Bearing Promise**.' : !x.u.pip ? 'The ring costs 1. You could pay with a card from your hand, but you won a coin from Jealousy. Spend the coin instead.' : 'The ring is paid for. Now play it.'),
      keys: (x) => (x.u.c === undefined ? ['hd' + x.hand('Promise Ring')] : x.u.f === undefined ? ['fam' + x.fam('Load-Bearing Promise')] : x.u.pip ? ['go'] : ['pip:1']), a: (x) => ({ do: 'charm', c: x.hand('Promise Ring'), f: x.fam('Load-Bearing Promise'), pay: [], pip: 1 }) },
    { say: 'Load-Bearing Promise is stronger now, and the ring gave it another binding too. Sorrel is going to draw a card, and that’s the last action of the night.', rival: () => ({ do: 'draw' }) },
    { say: 'A new night is starting. The Landlord went home, and every motive nobody fought for got a coin. Pilot Light was waiting at the Ringing Payphone, so you drew a card. Each **hideout** gives you something at dusk if you leave a familiar there.', next: 'Good to know' },
  ], by: 'vesper', done: 'You attacked with two familiars at once, saved a ward for the right moment and paid with a coin. That’s everything you need for a normal game. One more night should finish this fight, and Wick has a plan for it.' },

{ id: 'advanced', hero: 'Wick', name: 'Finish it', line: 'Wick and Vesper show you boosts, cards from other schools and how to finish a game.',
  you: { hand: ['Devil Rune', 'Evil Eye', 'Road Flare', 'Cross My Heart', 'Promise Kept', 'Spit'], gr: ['Add Fuel', 'Road Flare'], circ: ['Beast', 'Devil'], fdeck: ['The Dog Walker', 'Minor Duke', 'The Notary'], haunts: ['The Burn Barrel', 'The Ringing Payphone', 'The Last Bus Stop'], fams: [['Furnace Hound', 1, 1]], prizes: 2 },
  rival: { hand: ['Water It Down', 'Bleed Dry', 'Shade Rune', 'Beast Rune'], gr: ['Spit', 'Bleed Dry'], circ: ['Golem'], fdeck: ['Lab Rat'], haunts: ['The Pet Cemetery', 'The Laundromat', 'The Ringing Payphone'], fams: [['Dumpster', 'a', 1]], prizes: 3 }, track: 2, day: 5,
  steps: [
    { who: 'wick', say: 'You’re playing as me again, and one more winning attack gets us the street. We have two problems. Our Hound is still at a hideout, and Sorrel’s Dumpster is in the street, ready to block. We have three actions to fix both and attack.', next: 'How do we do that?' },
    { say: (x) => (x.u.mode === 'chalk' ? 'When you have two Devil Runes out, any Devil you summon arrives **boosted**, with 2 more Power. Play it.' : 'You already have one Devil Rune on the table, and there’s another in your hand. Tap the **second one**.'), keys: (x) => (x.u.mode === 'chalk' ? ['go'] : ['hd' + x.hand('Devil Rune')]), a: (x) => ({ do: 'chalk', c: x.hand('Devil Rune') }) },
    { who: 'sorrel', say: 'I’m not in a hurry. You can’t get past me while my Dumpster is standing there. I’ll draw a card.', rival: () => ({ do: 'draw' }) },
    { who: 'vesper', say: (x) => (x.u.i === undefined ? 'Now tap a **Devil Rune** to summon a familiar with it.' : x.u.f === undefined ? '**The Dog Walker** does two things. When it’s summoned, it moves another one of our familiars into the street. When it’s boosted, it makes a rival familiar rest. Tonight we’ll get both. Pick it.' : x.u.at === undefined ? 'Pick a hideout for The Dog Walker to wait at.' : !x.u.pay.length ? 'The Dog Walker costs 1, so tap a card to pay. It comes from another school, Tethering. You can use cards from any school, but you’re allowed 1 fewer copy of each in your deck.' : 'We only need The Dog Walker for tonight, so you can skip the bindings. Summon it.'),
      keys: (x) => (x.u.i === undefined ? ['cDevil'] : x.u.f === undefined ? ['summon:' + x.home('The Dog Walker')] : x.u.at === undefined ? ['ph0', 'ph2'] : !x.u.pay.length ? x.spare(['Evil Eye']) : ['go']), a: (x) => ({ do: 'use', i: 1, f: x.home('The Dog Walker'), at: 0, pay: x.pay(1, ['Evil Eye']), pip: 0, bind: [], bpip: 0 }) },
    { who: 'wick', say: 'You just drew 2 cards because of **my ability**. It works once a night, when one of our familiars is boosted. Every hero has an ability. Now The Dog Walker moves somebody into the street for free. Pick the **Furnace Hound**.', keys: (x) => ['pick:' + x.fam('Furnace Hound')], a: (x) => ({ v: [x.fam('Furnace Hound')] }) },
    { say: 'The Dog Walker also arrived boosted, so it can make a rival familiar rest. A resting familiar can’t block. Pick the **Dumpster**.', keys: (x) => ['pick:' + x.fam('Dumpster')], a: (x) => ({ v: [x.fam('Dumpster')] }) },
    { who: 'sorrel', say: 'You put my Dumpster to sleep. I don’t have anybody else to block with, so I’ll draw a card and hope it helps.', rival: () => ({ do: 'draw' }) },
    { say: (x) => (!x.u.mode ? 'Nobody can block us now, and you have one action left. Tap **Start a clash.**' : !x.u.sin ? 'Pick any motive you like. If we win this clash, we win the game, so the prize doesn’t matter this time.' : 'This is the clash that decides it. Press the button to attack.'), keys: (x) => ritual(x, 'clash') || (x.u.sin ? ['go'] : Object.keys(x.S.sins).map((s) => 's' + s)), a: (x) => ({ do: 'clash', f: [x.fam('Furnace Hound')], sin: 'Fear' }) },
    { who: 'sorrel', say: 'I can’t block your Hound, but I can still cast a hex.', rival: (x) => ({ do: 'hex', c: x.hand('Water It Down', 1), pay: x.S.p[1].gr.slice(0, 2), pip: 0 }) },
    { who: 'sorrel', say: 'This hex doesn’t add any Power to my side, but it weakens your Hound.', rival: (x) => ({ v: [x.fam('Furnace Hound')] }) },
    { say: 'Our Hound is **weakened**, which means it has 2 less Power. Sorrel’s ability also drew them 2 cards for doing that. We’re still ahead, 3 to 0, so tap **Pass.**', keys: () => ['pass'], a: () => ({ do: 'pass' }) },
    { who: 'sorrel', say: 'I have nothing else to play, so I’ll pass.', rival: () => ({ do: 'pass' }) },
    { say: 'We won the clash, and the track has moved three spots our way. The street is ours!', next: 'What happens now?' },
  ], by: 'wick', done: 'You used one summon to solve two problems, and you won the street. You know everything you need to play a full game now. Before you go, Sorrel has something to tell you.' },
];

// The short version: one game, one idea at a time, with the words on the table beside the thing to tap. Preview at #basics.
//   look  what a talking step is about: a selector
//   gate  a pause inside a move, { when, say, next }, so quick tapping can't run past it
//   card  a card to show large while talking about it
//   auto  a rival move that happens by itself
//   part  which line of PARTS this belongs to
export const PARTS = ['Play a rune', 'Summon a familiar', 'Give it a binding', 'Send it into the street', 'Attack', 'Add Power with a hex'];
const drew = { auto: () => ({ do: 'draw' }) };
export const BASICS = { id: 'basics', hero: 'Wick', name: 'The basics', line: 'One short game that shows you how to win.', by: 'wick',
  done: 'You attacked, won, and moved the marker to your end. In a full game it starts in the middle, so you need three wins. You can also win by making your rival lose a clash when they have no lives left. New things get explained the first time they come up.',
  you: { hand: ['Beast Rune', 'Road Flare', 'Road Flare', 'Chalk Dust', 'Fan the Flames', 'Promise Kept'], fdeck: ['Furnace Hound'], haunts: ['The Ringing Payphone', 'The Burn Barrel', 'The Last Bus Stop'] },
  rival: { hand: ['Evil Eye', 'Spit', 'Water It Down'], gr: ['Spit', 'Spit', 'Water It Down'], fdeck: ['Lab Rat'], haunts: ['The Pet Cemetery', 'The Laundromat', 'The Ringing Payphone'], fams: [['Moss’s Dog', 'a', 2]] }, track: 2,
  steps: [
    { who: 'wick', part: 0, look: () => '.track', say: 'This track shows who’s winning. Each time you attack and win, the gold marker moves one spot toward your end. Get it there and you win the game. You need one more win.', next: 'How do I attack?' },
    { part: 0, say: (x) => (x.u.mode === 'chalk' ? 'Runes are free. Tap **Play it**.' : 'You attack with creatures, called **familiars**. You need a rune to summon one. Tap your **Beast Rune**.'), keys: (x) => (x.u.mode === 'chalk' ? ['go'] : ['hd' + x.hand('Beast Rune')]), a: (x) => ({ do: 'chalk', c: x.hand('Beast Rune') }) },
    drew,
    { part: 1, card: 'Furnace Hound', look: () => '.show .cc', say: 'This is the familiar you’ll summon. Every card shows its **cost** at the top right. A number in a circle means you pay with that many cards from your hand.', next: 'Next' },
    { part: 1, card: 'Furnace Hound', look: () => '.show .pw', say: 'The number at the bottom right is its **Power**, which is how strong it is in a fight. The words in the middle are extra abilities. You can ignore them for now.', next: 'Next' },
    { part: (x) => (x.u.at !== undefined && x.u.pay.length > 2 ? 2 : 1), gate: { when: (x) => x.u.pay.length > 2, look: (x) => '.hand', say: 'That’s paid. Now decide how long the Hound stays. With nothing extra, it leaves the table when this night ends.', next: 'How do I keep it longer?' },
      say: (x) => (x.u.i === undefined ? 'Your rune lets you summon one Beast each night. Tap the rune to use it.' : x.u.f === undefined ? 'Tap the **Furnace Hound**.' : x.u.at === undefined ? 'Choose where to put it. These three spots are your **hideouts**. Any of them will do.' : x.u.pay.length < 3 ? (x.u.pay.length ? `Tap ${3 - x.u.pay.length} more.` : 'The Hound costs 3, so give up 3 cards from your hand. It doesn’t matter what’s on them. They go to a pile called your **Grudge**.') : !x.u.bind.length ? 'Tap one more card. It puts a coin on the Hound, called a **binding**. Each binding keeps it on the table for one more night.' : 'The Hound has 1 binding, so it will still be here next night. Tap **Summon it**.'),
      keys: (x) => (x.u.i === undefined ? ['cBeast'] : x.u.f === undefined ? ['summon:' + x.home('Furnace Hound')] : x.u.at === undefined ? ['ph0', 'ph1', 'ph2'] : x.u.pay.length < 3 || !x.u.bind.length ? x.spare(['Chalk Dust']) : ['go']),
      a: (x) => { const l = x.pay(4, ['Chalk Dust']); return { do: 'use', i: 0, f: x.home('Furnace Hound'), at: 0, pay: l.slice(0, 3), pip: 0, bind: l.slice(3), bpip: 0 }; } },
    drew,
    { part: 3, say: (x) => (x.u.mode ? 'Tap **Send Furnace Hound**.' : 'Familiars can’t attack from a hideout. They attack from the **street**, the space above it. Tap **Send into the street**.'), keys: (x) => ritual(x, 'send') || ['go'], a: (x) => ({ do: 'send', f: [x.fam('Furnace Hound')] }) },
    drew, drew,
    { part: 4, look: (x) => `[data-k="fam${x.fam('Furnace Hound')}"]`, say: 'A new night has started. The Hound used up its binding to stay. It has none left, so it leaves when this night ends. Attack with it now.', next: 'Attack' },
    { part: 4, say: (x) => (!x.u.mode ? 'An attack is called a **clash**. Tap **Start a clash**.' : !x.u.sin ? 'Choose a prize for winning. Tap **Love**. If you win, you draw 3 cards.' : 'Tap **Fight for Love** to attack.'), keys: (x) => ritual(x, 'clash') || (x.u.sin ? ['go'] : ['sLove']), a: (x) => ({ do: 'clash', f: [x.fam('Furnace Hound')], sin: 'Love' }) },
    { part: 4, look: (x) => `[data-k="fam${x.fam('Moss’s Dog')}"]`, say: 'Now the other player chooses who blocks. Sorrel, your rival, blocks with Moss’s Dog.', rival: (x) => ({ f: [x.fam('Moss’s Dog')] }) },
    { part: 5, look: () => '.strip', say: 'The side with more Power wins. You have 5 and Sorrel has 3. But both players can add Power before it ends, and Sorrel is about to.', rival: (x) => ({ do: 'hex', c: x.hand('Evil Eye', 1), pay: x.S.p[1].gr.slice(0, 3), pip: 0 }) },
    { part: 5, card: 'Chalk Dust', look: () => '.show .pw', say: 'Sorrel added 3, so you’re losing, 5 to 6. You have this card. It’s a **hex**, a spell for clashes. The number at the bottom right is the Power it adds.', next: 'What does it cost?' },
    { part: 5, card: 'Chalk Dust', look: () => '.show .cc, [data-k="plgr"]', say: 'This symbol is a different cost. Each card with an arrow means you pay with 1 card from your **Grudge**. That’s the pile you paid into earlier, now lit up beside your hand. This hex costs 2 of them.', next: 'Use it' },
    { part: 5, say: (x) => (x.u.mode !== 'cast' ? 'Tap **Chalk Dust** in your hand.' : x.u.pay.length < 2 ? (x.u.pay.length ? 'Choose 1 more.' : 'This is your Grudge. Choose any 2 cards to pay with. They go to the bottom of your deck.') : 'Paid. Tap **Cast it**.'),
      keys: (x) => (x.u.mode !== 'cast' ? ['hd' + x.hand('Chalk Dust')] : x.u.pay.length > 1 ? ['go'] : x.S.p[0].gr.filter((i) => !x.u.pay.includes(i)).map((i) => 'pay:' + i)), a: (x) => ({ do: 'hex', c: x.hand('Chalk Dust'), pay: x.S.p[0].gr.slice(0, 2), pip: 0 }) },
    { auto: () => ({ do: 'pass' }) },
    { part: 5, say: 'Now you’re ahead, 7 to 6. Sorrel passed, which means they won’t add any more. Tap **Pass** too, and the clash ends.', keys: () => ['pass'], a: () => ({ do: 'pass' }) },
  ] };

// Things a real game brings up that the short version leaves out. Each is said once, the first time it matters.
const mine = (S, p) => S.f.filter((f) => f.own === p), held = (S, p, t) => S.p[p].hand.filter((i) => CARDS[S.name[i]].t === t);
export const TIPS = [
  { id: 'start', on: 'ritual', at: () => '.track', say: 'In a full game the marker starts in the middle. Move it three spots to your end to win. Your rival is trying to move it to theirs.' },
  { id: 'block', on: 'block', at: () => '.arena.me', say: 'You’re being attacked. Tap the familiars you want to block with, or don’t block. A familiar that blocks can’t fight again until the next night.' },
  { id: 'hex', on: 'act', if: (S, p, can) => held(S, p, 'hex').some(can), at: () => '.hand .card.lit', say: 'The cards that are lit up are **hexes**. You can use them now to add Power. You pay for them with cards from your **Grudge**, one for each arrow at the top right.' },
  { id: 'life', on: 'ritual', if: (S, p) => S.p[p].prize.length < 6, at: () => '.who.me', say: 'You lost a **life**, and it turned into a card in your hand. If you lose a clash when you have no lives left, you lose the game.' },
  { id: 'leaving', on: 'ritual', if: (S, p) => mine(S, p).some((f) => !f.bind.length), at: (S, p) => `[data-k="fam${mine(S, p).find((f) => !f.bind.length).id}"]`, say: 'This familiar has no bindings, so it leaves the table when this night ends. Attack with it first if you can.' },
  { id: 'coin', on: 'ritual', if: (S, p) => S.p[p].pips > 0, at: () => '.who.me', say: 'You have a **coin**. It pays for 1 of any cost. You can also put it on a familiar you’re summoning, as a binding.' },
  { id: 'ward', on: 'ritual', if: (S, p) => held(S, p, 'ward').length && S.p[p].circ.length, at: (S, p) => `[data-k="hd${held(S, p, 'ward')[0]}"]`, say: 'This card is a **ward**. Put it face down at one of your hideouts for free. When you’re attacked, you can pay its cost and flip it over.' },
  { id: 'charm', on: 'ritual', if: (S, p) => held(S, p, 'charm').length && mine(S, p).length, at: (S, p) => `[data-k="hd${held(S, p, 'charm')[0]}"]`, say: 'This card is a **charm**. You put it on a familiar, and it stays there until that familiar goes home.' },
  { id: 'motive', on: 'ritual', if: (S, p) => S.day > 1 && mine(S, p).some((f) => f.at === 'a' && f.up), at: () => '.sins', say: 'These are the **motives** you can fight for. Each gives the winner a different prize. The number is how many coins you also get for winning it.' },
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
    for (const [n, at, b] of o.fams || []) S.f.push({ id: mint(p, n, true), own: p, n, at, up: true, tok: 0, bind: Array(b).fill('pip'), charm: null, charmName: null });
  });
  return g;
}
const need = (v, n) => { if (v === undefined) throw new Error('The lesson can’t find ' + n); return v; };

// Stands in for a Match, so the table can't tell the difference.
export class Lesson {
  constructor(n, { change = () => {}, u = () => ({}) } = {}) { Object.assign(this, { n, L: n === 'basics' ? BASICS : LESSONS[n], g: build(n === 'basics' ? BASICS : LESSONS[n]), seat: 0, stuck: null, checked: '', i: 0, did: [], read: false, change, u }); }
  get who() { return this.step?.who || this.L.steps.findLast((s, i) => i <= this.i && s.who && !s.rival)?.who || 'wick'; }      // whoever spoke last, unless it was the rival's move
  get mood() { return this.step?.mood || (this.who === 'sorrel' ? 'glad' : 'calm'); }
  get step() { return this.L.steps[this.i]; }
  get done() { return this.i >= this.L.steps.length; }
  get over() { return this.g.S.win !== null; }
  get gated() { return !!this.step?.gate && !this.read && this.step.gate.when(this.x); }
  get talking() { return !!(this.step?.next || this.step?.rival) || this.gated; }
  get button() { return (this.gated ? this.step.gate : this.step).next || 'Next'; }
  get card() { return (!this.gated && this.step?.card) || ''; }
  get look() { const l = (this.gated ? this.step.gate : this.step)?.look; return l ? l(this.x) : ''; }
  get part() { const v = this.step?.part; return typeof v === 'function' ? v(this.x) : v ?? PARTS.length; }
  get x() {
    const S = this.g.S, find = (l, n) => need(l.find((i) => S.name[i] === n), n), rest = (p, keep) => S.p[p].hand.filter((i) => !keep.includes(S.name[i]));
    return { S, u: this.u(), hand: (n, p = 0) => find(S.p[p].hand, n), home: (n, p = 0) => find(S.p[p].fdeck, n), fam: (n) => need(S.f.find((f) => f.n === n), n).id, pay: (k, keep, p = 0) => rest(p, keep).slice(0, k),
      spare: (keep) => { const u = this.u(); return rest(0, keep).filter((i) => !u.pay.includes(i) && !u.bind.includes(i)).map((i) => 'hd' + i); } };
  }
  get say() { const s = this.gated ? this.step.gate.say : this.step?.say; return typeof s === 'function' ? s(this.x) : s || ''; }
  get keys() { const s = this.step; return !s ? [] : this.talking ? ['next'] : s.keys ? s.keys(this.x).flatMap((k) => (/^ph\d$/.test(k) ? [k, k.slice(1)] : /^pick:/.test(k) ? [k, 'fam' + k.slice(5)] : [k])) : []; }      // the table works as well as the panel
  next() { if (!this.talking) return; if (this.gated) { this.read = true; return this.change(); } if (this.step.rival) { const a = this.step.rival(this.x), x = this.g.submit(a); if (x.error) this.stuck = x.error; this.did.push({ i: this.i, a }); } this.forward(); }
  forward() {
    this.i++; this.read = false;
    while (this.step?.auto) { const a = this.step.auto(this.x), x = this.g.submit(a); if (x.error) { this.stuck = x.error; break; } this.did.push({ i: this.i, a }); this.i++; }
    this.change();
  }
  play(ans) { if (!this.step?.keys) return 'Hold on a second.'; const x = this.g.submit(ans); if (x.error) return x.error; this.did.push({ i: this.i, a: ans, me: true }); this.forward(); return null; }
  get canUndo() { return this.did.some((d) => d.me); }
  undo() {      // back to just before your last move
    const n = this.did.findLastIndex((d) => d.me); if (n < 0) return; this.i = this.did[n].i; this.did.length = n; this.read = false;
    this.g = build(this.L); for (const d of this.did) this.g.submit(d.a); this.change();
  }
  leave() {} close() {}
}
