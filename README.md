# Grudge

A two-player card game you can play in the browser. You both learned from the same teacher, who died without saying which of you was the favourite.

**Play it:** https://tempermettle.github.io/Grudge/

**Learn it by playing:** https://tempermettle.github.io/Grudge/#learn starts the first of three short guided games.

**Read the rules:** https://tempermettle.github.io/Grudge/#how-to-play has three levels: fundamentals, basics and advanced.

## Playing a person

One of you starts a game and sends the link. The other opens it, calls the coin and sits down. Both pages have to stay open while you play, but either of you can reload.

The two browsers connect straight to each other. [PeerJS](https://peerjs.com)'s free service introduces them by game code, and it never sees a move. Connecting this way can show each player the other's internet address.

Your hand, wards and deck stay in your own browser until the game ends. Then both decks open, and each side checks that every card was real.

## What's in here

- `docs/` is the whole site, in plain JavaScript with no build step. Change the date in `build.js` with every update, so open copies refresh themselves. `engine.js` has the rules, `rules.js` has the How to play text, `lessons.js` has the guided games, `motion.js` animates whatever changed, and `bot.js` is the practice rival. `cards.js` is made from the print-and-play's card list, so change the card there first.
- `test/` has the tests. Run them with `node --test`.
- `server.mjs` is optional. It runs the game on a server of your own, for networks that block direct connections: `node server.mjs`.

This plays the v0.10 rules. They're new, so the numbers may still move.

## Credits

Card drawings are built from icons by Lorc, Delapouite and contributors at [game-icons.net](https://game-icons.net), used under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). They've been recoloured and combined for this game. PeerJS is used under the MIT licence, in `docs/peerjs-licence.txt`.
