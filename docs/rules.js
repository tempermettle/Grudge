// How to play, in three levels. {{Name}} becomes that card's or symbol's drawing. The page fills in <!--sins-->.
import { PRIZES, DRAW, HAND, BOOST, PAIR } from './engine.js';
export const LEVELS = [
{ id: 'fundamental', name: 'Fundamentals', line: 'Enough to play your first game.', html: `
<p>Moss got along with every school in the city. Three nights ago, somebody killed Moss. You think your rival did it. They think you did.</p>
<h2>How to win</h2>
<p>You and your rival attack each other in fights called <b>clashes</b>. Whoever loses a clash loses a life. <b>Run your rival out of lives and you win.</b></p>
<p>You each start with ${PRIZES}, in a face-down stack of cards. When you lose a life, the top card of the stack goes into your hand. If you lose a clash with none left, you lose the game.</p>
<h2>Three cards to know first</h2>
<ul class="pics"><li>{{Beast Rune}}<span><b>A summoning rune</b> lets you summon one familiar each round. It’s free, and it stays on the table all game.</span></li>
<li>{{Furnace Hound}}<span><b>A familiar</b> is a creature that fights for you. The big number is its Power. Each one is a Beast, a Shade, a Golem or a Devil, and it needs a rune of that kind.</span></li>
<li>{{Spit}}<span><b>A hex</b> is a spell that adds Power during a clash.</span></li></ul>
<h2>Your two decks</h2>
<ul><li>You draw from your <b>spell deck</b>. Your runes are in it, with your hexes, wards and charms.</li>
<li>Your <b>familiar deck</b> holds your creatures. You never draw from it. You choose from it.</li>
<li>Runes connect the two. A Beast Rune lets you summon one Beast from your familiar deck each round.</li></ul>
<h2>Your turn</h2>
<p>You take one <b>action</b>, then your rival takes one. You get three each per round. Here’s a good first round:</p>
<ol><li><b>Play a rune</b> from your hand. It opens your familiar deck for one kind of familiar.</li>
<li><b>Summon a familiar</b> of that kind from your familiar deck. It goes in the <b>arena</b>, the space in front of you, and it can attack or block right away. The top right corner of its card is the cost: a pale fan means cards from your hand, and a dark pile means cards from your <b>reserve</b>, the cards you’ve already used.</li>
<li><b>Attack with it</b>, or save it to block.</li></ol>
<p>Instead of a rune, you can play another card. If there’s nothing you want to do, <b>pass</b>. That uses up the action too.</p>
<h2>A clash</h2>
<ol><li>Choose which of your familiars will attack. Then choose a <b>motive</b> from the row in the middle. If you win, you get its prize, and each motive gives a different one.</li>
<li>Your rival chooses which of their familiars will block.</li>
<li>Take turns casting a hex or passing. Your rival goes first. When you both pass in a row, the clash ends.</li>
<li>The side with more Power wins, and the other side loses a life.</li></ol>
<p>Every familiar that fought <b>rests</b> until the next round starts. A resting familiar can’t attack or block.</p>
<h2>Keeping a familiar for another round</h2>
<p>A familiar <b>leaves</b> the table when the round ends and goes back to your familiar deck, unless it has a <b>favour</b>. A favour is a card face down under a familiar. Each one keeps it here for one more round.</p>
<p>You add favours when you summon a familiar. After you pay for it, put any number of cards from your hand face down under it.</p>
<p>That’s enough to play your first game.</p>` },
{ id: 'basic', name: 'Basics', line: 'All the everyday rules.', html: `
<h2>A round has three phases</h2>
<ol><li><b>Start phase.</b> This is the start of the round. Every resting familiar and used rune is ready again. You both draw ${DRAW} cards. (You start the game with ${HAND}, so skip this in round 1.) Then anything that says <b>Start phase</b> happens.</li>
<li><b>Action phase.</b> You take turns doing one action each, until you’ve both used three.</li>
<li><b>End phase.</b> This is the end of the round. One favour comes off each familiar and goes to its owner’s reserve. A familiar with no favour to remove <b>leaves</b> and goes back to your familiar deck. New motives come out until five different ones are on the table. The other player goes first next round.</li></ol>
<p><b>Why a set number?</b> You draw ${DRAW} however many cards you’re holding. So the card you take when you lose a life is an extra card, and it helps you catch up. You start with ${HAND} because you have nothing on the table yet.</p>
<p><b>No rune in your first hand?</b> You can show it to your rival, shuffle it back in and draw ${HAND} again. You can do that once.</p>
<h2>Your actions</h2>
<p>Each action is one of three things.</p>
<ul><li><b>Play a card.</b> There are three ways:
<ul><li>Play a <b>rune</b>. It’s free, and you can use it straight away.</li>
<li>Put a <b>charm</b> on a familiar. Each familiar holds one.</li>
<li><b>Set</b> a hex, ward or charm face down beside your hero. It’s free.</li></ul></li>
<li><b>Summon a familiar</b> with a rune of its kind. It goes in the arena, standing. Put as many cards from your hand under it as favours as you like. Each rune works once a round.</li>
<li><b>Attack</b> with one or more standing familiars.</li></ul>
<p>If there’s nothing you want to do, pass. That uses up the action.</p>
<h2>Set cards</h2>
<p>Your rival can see how many cards you’ve set, but not what they are. It could be a ward, a hex, a charm or a bluff. Set as many as you like.</p>
<ul><li><b>You pay when you use it,</b> in a clash. You can use it in the same round you set it.</li>
<li><b>Hexes and wards</b> add their Power, then go to your discard pile.</li>
<li><b>Charms</b> go on a familiar in the clash.</li>
<li><b>Only the defender can use wards.</b> Either side can use set hexes and charms.</li>
<li><b>If this was set</b> is a line on some cards. It only counts when you use the card from where you set it, not from your hand.</li></ul>
<p><b>Why set a hex when you can cast it from your hand?</b> Your rival has to guess what it is, nothing can make you discard it from your hand, and some hexes do more if they were set.</p>
<h2>Paying</h2>
<p>The symbols at the top right of a card are its cost. The picture says which pile pays, and the number says how many cards. Some cards cost both, and a 0 means it’s free.</p>
<ul><li><!--ball--> <b>A pale fan is paid from your hand.</b> The number is how many cards. Any cards will do. Put them into your <b>reserve</b>, the face-up pile beside your deck.</li>
<li><!--take--> <b>A dark pile is paid from your reserve.</b> Put that many cards from it on the bottom of your spell deck.</li>
</ul>
<p>So the cards you pay from your hand can pay for something else later. Favours end up in your reserve too. If a card costs both, one card can’t pay for both parts.</p>
<h2>Your hero</h2>
<p>Your hero has one school, or none, and an ability that works all game. You can use cards from any school. Cards from other schools cost the same, but you get 1 fewer copy of each in your deck. A card with no school is <b>generic</b>, and any hero can have all its copies.</p>
<!--heroes-->
<p>The bottom left of a card says how many copies you can have, from 1 to 4. Say your hero is Wick, from Kindling. Right Now is a Kindling card that says 3 copies max, so you can have 3. Fair Trade says 3 too, but it’s from Alchemy, so you can have 2.</p>
<h2>A clash, step by step</h2>
<ol><li><b>Start it.</b> Pick standing familiars and one of the motives. Then do anything that says <b>When it attacks</b>.</li>
<li><b>Block.</b> The defender picks from their standing familiars. All, some or none. A familiar with <b>guard</b> can block even while it’s resting.</li>
<li><b>Fight.</b> Starting with the defender, take turns casting a hex from your hand, using a set card or passing. Two passes in a row end it.</li>
<li><b>Finish.</b> Everyone in the clash rests. More Power wins, and the loser loses a life. If the attack won, the attacker gets the motive’s prize. A defender who wins doesn’t get it. Then the motive is used up and goes to its discard pile.</li></ol>
<p>A <b>tie</b> costs nobody anything. The motive stays out, so either of you can fight for it later this round.</p>
<h2>The nine schools</h2>
<p>This part is story. You don’t need it to play.</p>
<ul class="pics"><li>{{Kindling}}<span><b>Kindling.</b> A condemned fire hall. They saw Oathbinding. “They made us swear never to light the big one. It was a cold winter.”</span></li>
<li>{{Oathbinding}}<span><b>Oathbinding.</b> A wedding chapel, open all night. They saw Alchemy. “They signed the truce in ink that faded.”</span></li>
<li>{{Alchemy}}<span><b>Alchemy.</b> The back of a pharmacy. They saw Leeching. “They drank forty years of work in one night.”</span></li>
<li>{{Leeching}}<span><b>Leeching.</b> A free blood clinic. They saw Tethering. “They won’t let us leave.”</span></li>
<li>{{Tethering}}<span><b>Tethering.</b> The bus depot. They saw Hoarding. “They borrowed something. They say it’s theirs now.”</span></li>
<li>{{Hoarding}}<span><b>Hoarding.</b> Six floors of storage units. They saw Dreamwalking. “They took one thing while we slept. We know which one.”</span></li>
<li>{{Dreamwalking}}<span><b>Dreamwalking.</b> A mattress store with no hours. They saw Naming. “They said our real name out loud and woke us all up.”</span></li>
<li>{{Naming}}<span><b>Naming.</b> The basement of city hall. They saw Signwork. “They spelled our name wrong on the biggest wall in the city.”</span></li>
<li>{{Signwork}}<span><b>Signwork.</b> A sign shop with no sign. They saw Kindling. “They burned the wall down.”</span></li></ul>
<h2>What each motive gives you</h2><!--sins-->
<p>You each bring one of every motive, shuffled into one deck of 10. They come out until five different ones are on the table. If a second copy of one turns up, it goes on top of the first and that motive is <b>boosted</b>: an attacker who wins it takes the prize, then draws ${BOOST} card. When the motive deck runs out, the used ones get shuffled back in.</p>
<h2>Wards and charms</h2>
<ul class="pics"><li>{{The Small Print}}<span><b>A ward</b> is a card you use when you’re attacked. You have to set it first. You pay its cost when you use it. It works in any clash you’re defending, even if nobody blocks.</span></li>
<li>{{Promise Ring}}<span><b>A charm</b> changes a familiar’s Power, and most do something else too. It stays on until that familiar leaves. Play it as an action, or set it and use it in a clash.</span></li></ul>
<h2>With backup</h2>
<p>A line that starts <b>With backup</b> counts when that familiar is in a clash beside another of yours. <b>It stays standing</b> means it doesn’t rest after, win or lose.</p>
<h2>Favours</h2>
<p>A favour is a card face down under a familiar. Each one keeps it here one more round, and a familiar can have any number. When a favour comes off, it goes to its owner’s reserve, so it can pay for a card later. If a familiar leaves early, all its favours go there.</p>
<p>When a card says to <b>put a favour on</b> a familiar, use the top card of your spell deck, unless it says to use one from your hand or your reserve. You can look at your own favours any time. Your rival can only count them.</p>
<h2>Boosted and weakened familiars</h2>
<p>These are the two ends of one card, the <b>boost card</b>. A <b>boosted</b> familiar has +2 Power. A <b>weakened</b> one has −2, but never below 0. The card stays until the familiar leaves. (A boosted motive is different: it also draws you ${BOOST} card.)</p>` },
{ id: 'advanced', name: 'Advanced', line: 'Boosts, timing, odd questions and building a deck.', html: `
<h2>When boosted</h2>
<p>Six familiars have a <b>When boosted</b> line. Do it each time that familiar becomes boosted. For the rest, being boosted is just +2 Power.</p>
<ul><li><b>The two sides cancel.</b> Boost a weakened familiar and its boost card comes off. It isn’t boosted yet, so its line doesn’t happen. It works the same the other way around.</li>
<li><b>A familiar never holds two boost cards.</b> Boosting one that’s already boosted does nothing.</li>
<li><b>Two runes of a kind</b> let you boost as you summon. Pay the familiar’s cost, then put ${PAIR} more cards from your reserve on the bottom of your spell deck, and it arrives boosted. It works even if one of the runes is resting. In this version, its When summoned line goes first and its When boosted line goes second.</li></ul>
<h2>Timing in a clash</h2>
<ul><li><b>A familiar made to rest in the middle of a clash</b> keeps fighting, unless a card says it leaves the clash.</li>
<li><b>You can defend with nobody.</b> You can still cast hexes and use set cards.</li>
<li><b>A failed attack counts as a loss.</b> The attacker loses a life, and nobody gets the prize.</li>
<li><b>Passing doesn’t lock you out.</b> If your rival casts something after you pass, you get another go.</li>
<li><b>The attacker’s prize comes first.</b> Then anything that happens when the clash ends or when a side wins, attacker’s side first. Everyone’s already resting by then, so a card that stands somebody up works.</li></ul>
<h2>Words on the cards</h2>
<ul><li><b>When it attacks</b> happens as soon as you choose your attackers and motive, before anyone blocks.</li>
<li><b>Leaves</b> means back to its owner’s familiar deck. Leaving a clash isn’t the same thing.</li>
<li><b>End phase</b> lines happen before any favours come off.</li>
<li><b>Printed Power</b> is the number on the card. Boost cards, charms and bonuses don’t count.</li>
<li><b>Join the clash</b> means it fights on your side from now on, and its Power counts, even if it’s resting.</li>
<li><b>Doesn’t stand up in the next start phase</b> means it sits out one more round.</li></ul>
<h2>If it comes up</h2>
<ul><li><b>Can a familiar attack on the round I summon it?</b> Yes. It arrives standing.</li>
<li><b>How many familiars can I have in the arena?</b> As many as you can keep. There’s no limit.</li>
<li><b>Is there a limit on my hand?</b> No. Keep every card you don’t use.</li>
<li><b>How many cards can I have set?</b> As many as you like. There’s no limit.</li>
<li><b>How many set cards can I use in one clash?</b> As many as you can pay for, one each time it’s your turn to act.</li>
<li><b>Do I have to set a hex before I cast it?</b> No. You can cast it from your hand, whether you’re attacking or defending.</li>
<li><b>Can I set a rune?</b> No. Only hexes, wards and charms.</li>
<li><b>Can I look at my own set cards?</b> Yes, any time.</li>
<li><b>Does a familiar’s school have to match the motive?</b> No. Schools and motives have nothing to do with each other.</li>
<li><b>I lost my last life. Is it over?</b> Not yet. You lose the game the next time you lose a clash.</li>
<li><b>My spell deck ran out.</b> Your discard pile gets shuffled into a new one. If that’s empty too, your reserve does.</li></ul>
<h2>Things to think about</h2>
<ul><li><b>Attacking rests your fighters.</b> Look at who’s left to block before you send everybody.</li>
<li><b>Watch for boosted motives.</b> Your rival wants them too. Tap a motive to see which ones have been used.</li>
<li><b>Watch your reserve.</b> Paying from your hand fills it, and paying from it empties it. Your rival can see it, so they know what you can afford.</li>
<li><b>Don’t lose a clash just for the card.</b> You also give up the motive’s prize, and the card costs you a life.</li></ul>
<h2>Building a deck</h2>
<ul><li>Pick a hero. Use as many schools as you like, from none to all nine, and remember that you get 1 fewer copy of any card that isn’t from your hero’s school. If its limit is 1, you can’t have it.</li>
<li>40 spells. Each card says how many copies you can have. At least 8 must be runes, and about 12 works best.</li>
<li>12 familiars, with the same kind of limits.</li>
<li>Check your runes match your familiars. A Golem is no use without a Golem Rune.</li></ul>
<h2>Playing a person online</h2>
<p>A coin decides who goes first, and the one who joined calls it. Your hand, set cards and deck stay on your own computer until the game’s over. Then both decks open, and each side checks that every card was real.</p>
<p>You can ask to undo your last move. Your rival sees what it would take back, and decides.</p>` },
];
