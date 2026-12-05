# ECHO DUEL — outword the rival

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/xiaoxiaobai123123/echo-word-game-v2/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/xiaoxiaobai123123/echo-word-game-v2/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

[Build a Word Game People Want to Play](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) — a make.fun bounty entry. This is v2 of ECHO: the first entry ranked 2149 of 9678 in its first judged round, so this version adds a rival to duel and a reason to bank your points.

## The game

**ECHO DUEL** is a word-chain duel with two twists at its heart. Every answer must start with the **last two letters** of the word before it — and it must belong to the round's category. If the word is TIGER, your word must start with ER, like ERMINE. Each round is one category: Animals, Food, Places, Objects or Actions, from a built-in list of 1,385 common words chosen so chains stay alive.

- **You duel RIV.** You and RIV share one chain: you play a word, then RIV answers on the same chain, and it talks while it plays. RIV sometimes stalls (a free bonus for you) and sometimes gets stuck — then you score and the chain restarts fresh. Outscore RIV to win the duel.
- **Bank it or risk it.** Points you earn sit AT RISK. Press **BANK** any time on your turn to lock them in — banking on a streak of 3+ pays a +15 SAFE STREAK bonus. Lose a life and your at-risk points vanish.
- **Beat the clock.** Every turn gives you seconds (20 at level 1, faster as the duel goes on); a timeout costs a life. Three lives, then the duel ends. The duel runs 24 words in total, or ends early on a 12-word chain.
- **Chain for points.** Longer words and longer streaks score more. End a word on the chain's first two letters for a +25 LOOP bonus.
- **Stuck? Go WILD.** Once per chain, WILD lets your next word start with just the last *one* letter — the escape hatch out of a dead end. A hint (−5 pts, 3 per round) reveals a word that fits; Pass keeps your score and starts a fresh seed word.

## Controls

Type a word and press **Enter** to play it. **B** bank your points · **H** hint · **W** arm WILD · **P** pass for a fresh start · **?** show the rules again. Mouse works too: the BANK, Hint, WILD, Pass and How-to-play buttons are all clickable.

## Run it

Serve `game/` with any static HTTP server and open `index.html` in desktop Chrome — no install, no network, no build step. Or run the hand-in program:

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library.

## Files

- `game/index.html` — the page; `game/style.css` — the look
- `game/src/main.js` — boot, clock, screen transitions, RIV's turns
- `game/src/game.js` — the pure rules: echo, scoring, lives, BANK, WILD, hints
- `game/src/rival.js` — RIV: the rival AI and its taunts
- `game/src/words.js` — the 1,385-word lists in five categories
- `game/src/config.js` — every tuning number in one place
- `game/src/render.js` — DOM updates; `game/src/input.js` — keyboard + mouse
- `game/src/random.js` — seeded RNG; `game/src/shots.js` — the three
  deterministic screenshot states (`?shot=start|play|end&seed=1`)
- `screenshots/` — 1-start, 2-play, 3-end, real renders of the game
- `vendor/makefun-game.ts` — the make.fun dossier library, unchanged from the kit

## License

MIT — see `LICENSE`.
