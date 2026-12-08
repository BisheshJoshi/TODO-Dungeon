<div align="center">

# ⚔ TODO Dungeon

**Your TODOs are monsters now. The older they get, the stronger they grow.**

TODO Dungeon scans your repo for `TODO`, `FIXME`, `HACK`, `XXX` and `BUG` comments, uses `git blame` to find out how long each one has been rotting, and turns them into a levelled-up bestiary with a boss fight. Then it draws a pixel-art board for your README and can fail CI when something gets too ancient.

[![CI](https://github.com/BisheshJoshi/TODO-Dungeon/actions/workflows/ci.yml/badge.svg)](https://github.com/BisheshJoshi/TODO-Dungeon/actions/workflows/ci.yml)
![zero dependencies](https://img.shields.io/badge/dependencies-0-4cc9f0)
![license](https://img.shields.io/badge/license-MIT-f4b942)

<img src="assets/example-board.svg" alt="Example TODO Dungeon board" width="760">

</div>

## Why

Every codebase has a `// TODO: fix later` from 2021 that nobody remembers writing. Linters can count TODOs, but a count of 47 doesn't make anyone move. A **level 23 Troll the Undying, summoned by you, 3.3 years ago** does.

- 🕰️ **Ages every TODO with git blame**, so the scary ones float to the top.
- 👑 **Boss fight**: the oldest, nastiest monster in your repo gets a spotlight.
- 🖼️ **Animated pixel-art SVG board** to drop in a README.
- ⚔️ **Slay tracking**: compare two scans to see what got fixed (and how much XP you earned).
- 🚦 **CI gates**: fail the build when a monster passes a level, or the horde gets too big.
- 📦 **Zero runtime dependencies**, works on any language with `//`, `#`, `/* */`, `--`, `;` or `<!-- -->` comments.

## Quick start

```bash
npx github:BisheshJoshi/TODO-Dungeon
```

```text
  ⚔  TODO DUNGEON  ·  your-awesome-app
  Threat: DAMP CRYPT  Something is breeding down here.
  Monsters: 7   Total levels: 96

  👑 BOSS  Lv.23 Troll the Undying (FIXME, 3.3y old, 250 HP)
     src/auth.ts:2  "token refresh races when two tabs are open"
     summoned by Ada

   LV  MONSTER                AGE    WHERE                              NOTE
   23  🧌 Troll the Undying    3.3y   src/auth.ts:2                      token refresh races when two tabs are open
   21  👾 Snoring Gremlin      1.5y   src/cart.py:3                      rounding to 2dp until decimal lands
   21  👺 Gnarled Goblin       1.5y   src/cart.py:1                      handle currencies other than GBP
   10  🕷️ Twitchy Spider       2w     src/ui.tsx:2                       modal closes on scroll in Safari
   10  👻 Shifty Wraith        2w     src/ui.tsx:4                       remove this before launch
   10  👺 Snoring Goblin       2w     src/ui.tsx:1                       dark mode toggle
    1  👺 Smug Goblin          today  src/new.ts:1                       write the tests lol

  Bestiary: 3 Goblins · 1 Troll · 1 Gremlin · 1 Wraith · 1 Spider

```

## The bestiary

| Comment | Monster | Extra HP | Vibe |
|---|---|---:|---|
| `TODO` | 👺 Goblin | +0 | Small, everywhere, breeds when ignored |
| `FIXME` | 🧌 Troll | +20 | Known broken. Lives under your auth code |
| `HACK` | 👾 Gremlin | +10 | Works, but nobody knows why |
| `XXX` | 👻 Wraith | +15 | A warning from a past developer |
| `BUG` | 🕷️ Spider | +30 | It's literally a bug |

**Levels** come from age: a fresh TODO is level 1, a week old is about 7, a month about 11, a year about 19.
**Tiers**: Whelp (under 2 weeks) → Brute → Elite (3 months) → Champion (1 year) → Ancient (2 years, and they get "the Undying" in their name).

**Threat levels** for the whole dungeon, from the sum of all levels: Cosy Cellar → Damp Crypt → Haunted Keep → Abyssal Pit → The Eternal Backlog.

## CLI

```text
todo-dungeon [dir] [options]

  --top <n>            rows to show (default 15)
  --all                show every monster
  --json [file]        JSON to stdout, or to a file
  --svg <file>         write the pixel-art boss board (SVG)
  --readme <file>      put a board between <!-- TODO-DUNGEON:START/END --> markers
  --markdown <file>    append a markdown board (great with $GITHUB_STEP_SUMMARY)
  --save <file>        save a snapshot of this scan
  --since <file>       compare to an older snapshot: who got slain, what spawned
  --ignore <glob>      skip files (repeatable), e.g. --ignore "docs/**"
  --tags <list>        only these tags, e.g. --tags TODO,FIXME
  --name <name>        dungeon name (default: folder name)
  --max-level <n>      exit 1 if any monster is above level n
  --max-monsters <n>   exit 1 if there are more than n monsters
```

Some recipes:

```bash
# Put the board in your README
npx github:BisheshJoshi/TODO-Dungeon --svg .github/todo-dungeon.svg --readme README.md

# Track your slaying across a sprint
npx github:BisheshJoshi/TODO-Dungeon --save .dungeon.json      # day 1
npx github:BisheshJoshi/TODO-Dungeon --since .dungeon.json     # day 14: "6 slain (+410 XP)"

# No TODO older than a year gets merged
npx github:BisheshJoshi/TODO-Dungeon --max-level 19
```

Files ignored by `.gitignore` are skipped, plus lockfiles, `dist/`, `build/`, `vendor/`, minified files and images. Add your own with `--ignore` or a `.tododungeon.json`:

```json
{ "ignore": ["docs/**", "**/*.snap"], "tags": ["TODO", "FIXME", "HACK"] }
```

## GitHub Action

Keep a live board in your README, refreshed every Monday:

```yaml
# .github/workflows/todo-dungeon.yml
name: TODO Dungeon
on:
  schedule: [{ cron: "0 8 * * 1" }]
  workflow_dispatch:

permissions:
  contents: write

jobs:
  dungeon:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0 # needed so monsters know their true age
      - uses: BisheshJoshi/TODO-Dungeon@main
        with:
          readme: README.md
          commit: true
```

Or gate pull requests:

```yaml
      - uses: BisheshJoshi/TODO-Dungeon@main
        with:
          svg: ""
          max-level: 19       # nothing older than ~a year
          max-monsters: 50
```

| Input | Default | What it does |
|---|---|---|
| `path` | `.` | Folder to scan |
| `svg` | `.github/todo-dungeon.svg` | Where to write the board, empty to skip |
| `readme` | | README to inject the board into |
| `summary` | `true` | Show the board in the job summary |
| `max-level` | | Fail above this level |
| `max-monsters` | | Fail above this many monsters |
| `ignore` | | Globs to skip, one per line |
| `tags` | | e.g. `TODO,FIXME` |
| `commit` | `false` | Commit the SVG/README back |

Outputs: `monsters`, `levels`, `threat`.

## As a library

```ts
import { scan, renderSvg } from "todo-dungeon";

const dungeon = await scan({ cwd: "." });
console.log(dungeon.boss?.name, dungeon.threat.title);
```

## Contributing

PRs welcome, especially new monsters, sprites, and comment styles. `npm install && npm test` runs the suite (Node 18+). Sprites are 12×12 strings in [`src/sprites.ts`](src/sprites.ts), so you can draw one in a text editor.

Ideas on the roadmap: PR comments ("this PR slays 3 Goblins!"), a per-author leaderboard, and a VS Code gutter icon for monsters.

## Licence

MIT © Bishesh Joshi
