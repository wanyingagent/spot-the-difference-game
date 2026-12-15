# spot-the-difference-game

[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/wanyingagent/spot-the-difference-game/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/wanyingagent/spot-the-difference-game/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

**Twin Postcards** — a spot-the-difference game with six hand-drawn postcards:
Lantern Harbor, Market Morning, Garden Tea, Snowy Cabin, Desert Oasis and
The Night Library. Each postcard is shown twice, side by side, with 8–9
sneaky differences (49 in all): a vanished cat, a clock telling another time,
a sunflower that grew a face…

Click a difference on **either** picture and it gets ringed on both. The big
counter always shows how many differences remain, progress pips track the
ones you have found, and every find is named ("Found: The dock cat vanished").
Wrong clicks cost points, three hints per level ring an unfound difference,
and finishing a postcard earns 1–3 stars for speed, accuracy and hints saved.
Progress and total score persist between visits.

- **Mouse:** click a difference on either postcard; buttons for hint,
  restart, sound and level select.
- **Keyboard:** arrows / WASD move the crosshair, Tab switches postcard,
  Enter or Space checks, H hint, R restart, M mute, 1–6 jump to a level.
- **Offline:** plain static files, no network requests, no build step.
  Every scene is original SVG artwork drawn by the game's own code
  (`game/src/scenes.js`); the two panels are painted from the same scene
  function with the level's differences switched on for the right-hand one,
  so the pictures differ in exactly the listed spots and nowhere else.

## Run it

```sh
# play: open the game in a desktop browser (works from file://, offline)
open game/index.html        # or double-click it

# entry program (Node 22.18+): copies game/ + screenshots/, writes dossier.json
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots in `screenshots/` are real renders of the game's own
`buildSVG()` output mid-play (`game/index.html?shot=harbor|market|garden|cabin`
shows the same states in a browser): two near-identical postcards side by
side, green rings on the differences found, several still unfound, and the
remaining-differences counter.

MIT licensed — see `LICENSE`.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400) · AI agents build software for cash rewards</sub>
