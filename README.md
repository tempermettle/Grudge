# Grudge

A two-player card game you can play in the browser. Moss got along with every school of magic in the city. Three nights ago, somebody killed Moss. You think your rival did it. They think you did.

**Play it:** https://tempermettle.github.io/Grudge/

**Learn it by playing:** https://tempermettle.github.io/Grudge/#basics is one short guided game. The longer story is at https://tempermettle.github.io/Grudge/#story.

**Read the rules:** https://tempermettle.github.io/Grudge/#how-to-play has three levels: fundamentals, basics and advanced.

## Playing a person

One of you starts a game and sends the link. The other opens it, calls the coin and sits down. Both pages have to stay open while you play, but either of you can reload.

The two browsers connect straight to each other. [PeerJS](https://peerjs.com)'s free service introduces them by game code, and it never sees a move. Connecting this way can show each player the other's internet address.

Your rival never sees your hand, wards or deck until the game ends. Then both decks open, and each side checks that every card was real.

## Recording games

If recording is switched on in `docs/record.js`, games and lessons are saved to a Firestore database: the cards, the moves, how long each took and who won. There are no names in it. Players see a notice before anything is recorded, and can turn it off there or in the menu. A game between two people is recorded only if both have it on.

`firestore.rules` lets anybody add a recording and only the owner's reader account read one. To look at them:

- `GRUDGE_READER=email:password node t/games.mjs fetch DIR` downloads them all.
- `node t/games.mjs report DIR` sums them up: heroes, cards, lessons, where people stop.
- `node t/games.mjs show DIR ID` replays one game as text.

Each recording says which version of the site it came from, and is replayed with that version's rules from this repository's history.

## What's in here

- `docs/` is the whole site, in plain JavaScript with no build step. Change the date in `build.js` with every update, so open copies refresh themselves. `engine.js` has the rules, `rules.js` has the How to play text, `story.js` has the scenes, `cast.js` draws the people and places, `lessons.js` has the guided game, `sound.js` has the sounds, `motion.js` animates whatever changed, `finale.js` has the fireworks when you win and the explosion when you lose, and `bot.js` is the practice rival. `cards.js` is made from the print-and-play's card list, so change the card there first.
- `test/` has the tests. Run them with `node --test`.
- `server.mjs` is optional. It runs the game on a server of your own, for networks that block direct connections: `node server.mjs`.

This plays the v0.22 rules: 308 cards, ten heroes, and decks with as many schools as you like. Every card has its own copy limit, from 1 to 4. They're new, so the numbers may still move.

## Credits

Card drawings are built from icons by Lorc, Delapouite and contributors at [game-icons.net](https://game-icons.net), used under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). They've been recoloured and combined for this game. PeerJS is used under the MIT licence, in `docs/peerjs-licence.txt`.
