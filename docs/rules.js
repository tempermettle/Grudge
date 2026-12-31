// How to play, in three levels. {{Name}} becomes that card's or symbol's drawing. The page fills in <!--sins--> and <!--haunts-->.
export const LEVELS = [
{ id: 'fundamental', name: 'Fundamentals', line: 'Enough to play your first game.', html: `
<p>Moss got along with every school in the city. Three nights ago, somebody killed Moss. You think your rival did it. They think you did.</p>
<h2>How to win</h2>
<p>You and your rival attack each other in fights called <b>clashes</b>. There are two ways to win the game:</p>
<ul><li><b>Win the track.</b> The track shows who the city believes. The marker starts in the middle. It moves one spot toward your end each time you attack and win. Three spots from the middle wins the game.</li>
<li><b>Run your rival out of lives.</b> You each start with 6. Whoever loses a clash loses a life, and it goes into their hand as a card. A player who loses a clash with no lives left loses the game.</li></ul>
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
<li><b>Summon a familiar</b> of that kind from your familiar deck. Put it in the <b>street</b>, where it can attack or block right away. You pay with cards from your hand, as many as the number at the top right of its card.</li>
<li><b>Attack with it</b>, or save it to block. You can also summon to a <b>hideout</b>, one of the three places in front of you. A familiar there can’t attack, but it can earn a reward when the next round starts.</li></ol>
<h2>A clash</h2>
<ol><li>Choose which of your familiars in the street will attack. Then choose a <b>motive</b> from the row in the middle. That’s your prize if you win, and each motive gives a different one.</li>
<li>Your rival chooses which of their familiars will block.</li>
<li>Take turns casting a hex or passing. Your rival goes first. When you both pass in a row, the clash ends.</li>
<li>The side with more Power wins.</li></ol>
<p>Every familiar that fought <b>rests</b> until the next round starts. A resting familiar can’t attack or block.</p>
<h2>Keeping a familiar for another round</h2>
<p>A familiar <b>leaves</b> the table when the round ends and goes back to your familiar deck, unless it has a <b>favour</b> on it. Each favour keeps it here for one more round.</p>
<p>You add favours when you summon a familiar, as many as you like. For each one, put a card from your hand into your <b>reserve</b>, the face-up pile beside your deck, and put a favour on the familiar. If you have favours of your own, you can use those too.</p>
<p>That’s enough to play your first game.</p>` },
{ id: 'basic', name: 'Basics', line: 'All the everyday rules.', html: `
<h2>A round has three phases</h2>
<ol><li><b>Start phase.</b> This is the start of the round. Every resting familiar and used rune is ready again, and all five motives turn face up. You both draw until you have 6 cards. Then each of your hideouts with a familiar on it gives you its reward, and anything else that says <b>Start phase</b> happens.</li>
<li><b>Action phase.</b> You take turns doing one action each, until you’ve both used three.</li>
<li><b>End phase.</b> This is the end of the round. Every motive nobody fought over gets a <b>favour</b>. Each familiar loses a favour. A familiar with no favour to lose <b>leaves</b> and goes back to your familiar deck. The other player goes first next round.</li></ol>
<h2>The eight actions</h2>
<ul><li><b>Play a rune.</b> It’s free, and you can use it straight away.</li>
<li><b>Summon a familiar</b> with a rune of its kind. Put it in the street or at an empty hideout, and put as many favours on it as you like. Each rune works once a round.</li>
<li><b>Send into the street.</b> Move any of your familiars there from your hideouts, together.</li>
<li><b>Attack</b> with standing familiars in the street.</li>
<li><b>Set a ward</b> face down at a hideout. Each hideout holds one.</li>
<li><b>Play a charm</b> on a familiar. Each familiar holds one.</li>
<li><b>Draw</b> a card.</li>
<li><b>Take back.</b> Take a card from your reserve into your hand, then put another one from it on the bottom of your spell deck.</li></ul>
<h2>Paying</h2>
<p>The symbols at the top right of a card are its cost. The picture says which pile pays, the number says how many cards, and a 0 means it’s free.</p>
<ul><li><!--ball--> <b>A pale fan is paid from your hand.</b> The number is how many cards. Any cards will do. Put them into your <b>reserve</b>, the face-up pile beside your deck. Familiars and charms cost these.</li>
<li><!--take--> <b>A dark pile is paid from your reserve.</b> Put that many cards from it on the bottom of your spell deck. Hexes and wards cost these.</li>
</ul>
<p><b>Favours</b> don’t pay costs. They keep familiars on the table. When you summon a familiar, you can put any of your favours on it. Favours you haven’t used are yours to keep all game.</p>
<p>So the cards that pay for a familiar are the ones that pay for your hexes later.</p>
<h2>Your hero</h2>
<p>Your hero has one school, or none, and an ability that works all game. You can use cards from any school. Cards from other schools cost the same, but you get 1 fewer copy of each in your deck. A card with no school is <b>generic</b>, and any hero can have all its copies.</p>
<!--heroes-->
<p>The bottom left of a card says how many copies you can have, from 1 to 4. Say your hero is Wick, from Kindling. Right Now is a Kindling card that says 3 copies max, so you can have 3. Fair Trade says 3 too, but it’s from Alchemy, so you can have 2.</p>
<h2>A clash, step by step</h2>
<ol><li><b>Start it.</b> Pick standing familiars in the street and a motive that’s face up. The motive turns over, and nobody can pick it again this round. Then do anything that says <b>When it attacks</b>.</li>
<li><b>Guard.</b> The defender may move standing familiars with <b>Guard</b> from their hideouts into the street, free.</li>
<li><b>Block.</b> The defender picks from their standing familiars in the street. All, some or none. Guarding doesn’t mean you have to block.</li>
<li><b>Fight.</b> Starting with the defender, take turns casting a hex, using a ward (defender only) or passing. Two passes in a row end it.</li>
<li><b>Finish.</b> Everyone in the clash rests. More Power wins, and the loser loses a life. <b>The winner takes any favours on the motive,</b> attacker or defender. If the attack won, the attacker moves the track one spot and takes the motive’s reward.</li></ol>
<p>A <b>tie</b> costs nobody anything. The motive turns face up again. Its favours stay, and it gets one more.</p>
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
<h2>What each motive pays</h2><!--sins-->
<h2>Wards and charms</h2>
<ul class="pics"><li>{{The Small Print}}<span><b>A ward</b> is a card you use when you’re attacked. It’s free to put face down. You pay its cost from your reserve when you turn it over and use it. It works in any clash you’re defending, even if nobody blocks. Your rival can see you have one, but not which.</span></li>
<li>{{Promise Ring}}<span><b>A charm</b> changes a familiar’s Power, and most do something else too. It stays on until that familiar leaves.</span></li></ul>
<h2>With backup</h2>
<p>A line that starts <b>With backup</b> counts when that familiar is in a clash beside another of yours. <b>It stays standing</b> means it doesn’t rest after, win or lose.</p>
<h2>Favours</h2>
<p>Each favour on a familiar keeps it here one more round, and a familiar can have any number. When a favour comes off a familiar, nobody gets it.</p>
<p>Some cards ask for a card first. Jealousy and Cross My Heart, for example, have you put a card from your reserve on the bottom of your spell deck before you add the favour.</p>
<h2>Boosted and weakened</h2>
<p>These are the two sides of one token. <b>Boosted</b> is +2 Power. <b>Weakened</b> is −2, but never below 0. The token stays until the familiar leaves.</p>` },
{ id: 'advanced', name: 'Advanced', line: 'Boosts, timing, odd questions and building a deck.', html: `
<h2>When boosted</h2>
<p>Every familiar has a <b>When boosted</b> line. It happens once, each time that familiar becomes boosted. Six have their own, and the rest go by kind:</p>
<ul class="pics"><li>{{Beast Rune}}<span><b>Beast.</b> You may move it into the street.</span></li>
<li>{{Shade Rune}}<span><b>Shade.</b> Move a rival familiar out of the street to an empty hideout, unless it’s in the clash.</span></li>
<li>{{Golem Rune}}<span><b>Golem.</b> Put a favour on it.</span></li>
<li>{{Devil Rune}}<span><b>Devil.</b> Rest a rival familiar in the street.</span></li></ul>
<ul><li><b>The two sides cancel.</b> Boost a weakened familiar and its token comes off. It isn’t boosted yet, so its line doesn’t happen. It works the same the other way around.</li>
<li><b>A familiar never holds two tokens.</b> Boosting one that’s already boosted does nothing.</li>
<li><b>Two runes of a kind</b> make that kind arrive boosted, even if one of the runes is resting. In this version, its When summoned line goes first and its When boosted line goes second.</li></ul>
<h2>What your hideouts pay</h2>
<p>A hideout pays you in the start phase, if you have a familiar there. You bring five of these, and the game deals you three. The ones with a school beside them only pay for a familiar from that school.</p><!--haunts-->
<h2>Timing in a clash</h2>
<ul><li><b>A familiar made to rest in the middle of a clash</b> keeps fighting. If it’s moved to a hideout, it’s out.</li>
<li><b>You can defend with nobody.</b> You can still cast hexes and use wards.</li>
<li><b>A failed attack counts as a loss.</b> The attacker loses a life, and the defender takes the motive’s favours.</li>
<li><b>Passing doesn’t lock you out.</b> If your rival casts something after you pass, you get another go.</li>
<li><b>The attacker’s reward comes first.</b> Then anything that happens when the clash ends or when a side wins, attacker’s side first. Everyone’s already resting by then, so a card that stands somebody up works.</li></ul>
<h2>Words on the cards</h2>
<ul><li><b>When it attacks</b> happens as soon as you choose your attackers and motive, before anyone blocks.</li>
<li><b>Leaves</b> means back to its owner’s familiar deck. Moving to a hideout isn’t leaving.</li>
<li><b>End phase</b> happens after the motives get their favours and before anyone loses one.</li>
<li><b>Printed Power</b> is the number on the card. Tokens, charms and bonuses don’t count.</li>
<li><b>Join the clash</b> means it fights on your side from now on, and its Power counts.</li>
<li><b>Doesn’t stand up in the next start phase</b> means it sits out one more round.</li></ul>
<h2>If it comes up</h2>
<ul><li><b>Can a familiar attack on the round I summon it?</b> Yes, if you summon it into the street.</li>
<li><b>Can a familiar go back from the street to a hideout?</b> Only when a card or Fear moves it.</li>
<li><b>Does a ward only guard its own hideout?</b> No. Use any of your wards when you’re attacked.</li>
<li><b>Does a familiar’s school have to match the motive?</b> No. Schools and motives have nothing to do with each other.</li>
<li><b>I lost my last life. Is it over?</b> Not yet. You lose the game the next time you lose a clash.</li>
<li><b>My spell deck ran out.</b> Your discard pile gets shuffled into a new one.</li></ul>
<h2>Things to think about</h2>
<ul><li><b>Attacking rests your fighters.</b> Look at who’s left to block before you send everybody.</li>
<li><b>Watch the motives nobody picks.</b> They gain a favour every round, and whoever wins the clash takes them all.</li>
<li><b>Your reserve pays for your hexes.</b> Summoning fills it and hexes empty it. Your rival can see it, so they know what you can afford.</li>
<li><b>Losing a clash gives you a card.</b> You can lose a few on purpose. Count your lives first.</li>
<li><b>Hideout or street?</b> A familiar at a hideout gets paid in the start phase. One in the street can fight.</li></ul>
<h2>Building a deck</h2>
<ul><li>Pick a hero. Use as many schools as you like, from none to all nine, and remember that you get 1 fewer copy of any card that isn’t from your hero’s school. If its limit is 1, you can’t have it.</li>
<li>40 spells. Each card says how many copies you can have. At least 8 must be runes, and about 12 works best.</li>
<li>12 familiars, with the same kind of limits.</li>
<li>5 different hideouts. Each game deals you 3 of them.</li>
<li>Check your runes match your familiars. A Golem is no use without a Golem Rune.</li></ul>
<h2>Playing a person online</h2>
<p>A coin decides who goes first, and the one who joined calls it. Your hand, wards and deck stay on your own computer until the game’s over. Then both decks open, and each side checks that every card was real.</p>
<p>You can ask to undo your last move. Your rival sees what it would take back, and decides.</p>` },
];
