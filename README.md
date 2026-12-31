# Phonk Chess Rhythm & Fork Companion Kit

[![License: MIT](https://img.shields.io/badge/License-MIT-lime.svg)](./LICENSE)
[![Node.js >= 18](https://img.shields.io/badge/node-%3E%3D18-brightgreen.svg)](https://nodejs.org/)

An independent, offline-first MIT companion toolkit, CLI, interactive PWA, and player guide collection for **[Phonk Chess](https://phonkchess.org/)** — the free 3D rhythm chess game you can play in any desktop or mobile browser with no download and no account.

- **Play Phonk Chess Online:** [https://phonkchess.org/](https://phonkchess.org/)
- **Standalone Rhythm Board:** [https://phonkchess.org/embed/board](https://phonkchess.org/embed/board)
- **Interactive Offline Web Companion (GitHub Pages):** [https://cydiz.github.io/phonkchess-rhythm-kit/](https://cydiz.github.io/phonkchess-rhythm-kit/)
- **Official How to Play & FAQ:** [How to Play](https://phonkchess.org/#how) · [FAQ](https://phonkchess.org/#faq) · [Contact](https://phonkchess.org/contact)

> **Independence & Scope Notice:** This repository contains original offline companion utilities and guides only. It does **not** include the `phonkchess.org` game source code, artwork, or soundtrack, and it has **no affiliation** with Roblox or `@tonman111`'s separate Roblox experience.

---

## What This Companion Kit Does

1. **120 BPM Beat-Window Evaluator (`±110 ms` tolerance):** Models Phonk Chess's verified 500 ms pulse (`±0.22` beats) so you can practice timing moves, inspect millisecond offsets, and diagnose off-beat streak resets.
2. **Streak & Undo Simulator + Session Comparator:** Replays move logs (including `Undo` streak restoration and Two Players shared streaks), exports RFC-4180 CSV reports, and computes signed `A - B` comparisons between practice runs.
3. **8×8 Chess Fork Geometry Detector:** Deterministically checks Knight (`N`), Bishop (`B`), Rook (`R`), Queen (`Q`), King (`K`), and Pawn (`P`/`p`) forks on any algebraic squares (`a1`–`h8`), including blocked sliding rays.
4. **Curated Phonk Chess Tactical Drills:** Includes the built-in Knight Fork preview (`3. Nxc7+`), the Italian Game streak + Bishop Fork walkthrough (`4. Bxf7+`), Fried Liver (`6. Nxf7`), Center Pawn Fork (`7. d4`), and Scholar's Mate (`4. Qxf7#`).
5. **Zero-Dependency Browser PWA:** An installable offline web app (`docs/`) featuring a live 120 BPM visual/synthesized beat trainer, interactive 8×8 fork board, and CSV session exporter.

---

## Player Guides

Start with the guide that matches what you want to improve:

1. [Getting Started with Phonk Chess](./guides/getting-started.md) — Opponents (Easy, Normal, Hard, Two players), controls, mobile fullscreen, and tab rules.
2. [Beat Timing and Streaks](./guides/beat-timing-and-streaks.md) — Mastering the 120 BPM 4-bar pulse, silent play, and Undo streak recovery.
3. [Forks and Tactical Highlights](./guides/forks-and-highlights.md) — Triggering `FORK`, `CHECK`, and `CHECKMATE` effects plus five verified opening drills.
4. [Troubleshooting and Accessibility](./guides/troubleshooting-and-accessibility.md) — Audio start-off, Reduced Motion support, promotion/draw rules, and support steps.

---

## Installation & Quick Start

*(Note: npm registry publication for `phonkchess-rhythm-kit` is pending CLI login; install directly from GitHub or clone the repository today.)*

```bash
git clone https://github.com/cydiz/phonkchess-rhythm-kit.git
cd phonkchess-rhythm-kit
npm test
```

### CLI Examples

```bash
# Check whether a move completed at 610 ms lands within the 120 BPM ±110 ms window
node bin/phonkchess-kit.js beat 610

# Verify the Phonk Chess Knight Fork preview (3. Nxc7+ attacking e8 and a8)
node bin/phonkchess-kit.js fork N c7 e8,a8

# Simulate the Italian Game x6 beat streak session and export CSV
node bin/phonkchess-kit.js streak examples/italian-streak-session.json --csv

# Compare two practice sessions (signed A - B diff)
node bin/phonkchess-kit.js compare examples/italian-streak-session.json examples/mixed-undo-session.json

# Export the Italian Game drill as Markdown
node bin/phonkchess-kit.js drills italian-game-fork --markdown
```

### JavaScript / ESM Usage

```js
import { evaluateBeatTiming, detectFork, simulateStreak } from "./index.js";

console.log(evaluateBeatTiming(610));
// -> { onBeat: true, offsetMs: 110, label: "On beat!", ... }

console.log(detectFork("B", "f7", ["e8", "g8"]));
// -> { piece: "B", square: "f7", isFork: true, highlight: "FORK", attackedTargets: ["e8", "g8"], missedTargets: [] }

const report = simulateStreak([
  { timeMs: 500, san: "1. e4" },
  { timeMs: 1000, san: "1...e5" }
], { mode: "two-players" });
console.log(report.finalStreak); // 2
```

---

## Offline Limitations

- This kit is an **offline practice and analysis tool**; it does not connect to `phonkchess.org` servers, play against the live 3D board, or bundle the site's music or artwork.
- For the full 3D chess experience with three AI bot levels and live highlights, play directly at [https://phonkchess.org/](https://phonkchess.org/).

## License

MIT License — see [LICENSE](./LICENSE). Covers only the original companion utilities, guides, offline web app, and icons authored in this repository.
