# Grudge

A two-player card game you can play in the browser. Nine schools of magic share one city. Somebody killed Moss, the one person nobody had a grudge with, and each school saw a different face on the tape. Each of you is a hero with a grudge hanging over your head.

**Play it:** https://tempermettle.github.io/Grudge/

**Learn it by playing:** https://tempermettle.github.io/Grudge/#story opens like a visual novel, and its characters teach you through three short guided games.

**Read the rules:** https://tempermettle.github.io/Grudge/#how-to-play has three levels: fundamentals, basics and advanced.

## Playing a person

One of you starts a game and sends the link. The other opens it, calls the coin and sits down. Both pages have to stay open while you play, but either of you can reload.

The two browsers connect straight to each other. [PeerJS](https://peerjs.com)'s free service introduces them by game code, and it never sees a move. Connecting this way can show each player the other's internet address.

Your hand, wards and deck stay in your own browser until the game ends. Then both decks open, and each side checks that every card was real.

## What's in here

- `docs/` is the whole site, in plain JavaScript with no build step. Change the date in `build.js` with every update, so open copies refresh themselves. `engine.js` has the rules, `rules.js` has the How to play text, `story.js` has the scenes, `cast.js` draws the people and places, `lessons.js` has the guided games, `motion.js` animates whatever changed, and `bot.js` is the practice rival. `cards.js` is made from the print-and-play's card list, so change the card there first.
- `test/` has the tests. Run them with `node --test`.
- `server.mjs` is optional. It runs the game on a server of your own, for networks that block direct connections: `node server.mjs`.

This plays the v0.18 rules: 308 cards, ten heroes, and decks with as many schools as you like. Every card has its own copy limit, from 1 to 4. They're new, so the numbers may still move.

## Credits

Card drawings are built from icons by Lorc, Delapouite and contributors at [game-icons.net](https://game-icons.net), used under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). They've been recoloured and combined for this game. PeerJS is used under the MIT licence, in `docs/peerjs-licence.txt`.
