# Forks and Tactical Highlights in Phonk Chess

Tactical highlights are the signature visual feedback in [Phonk Chess](https://phonkchess.org/). Even if you miss the beat window, delivering a **fork**, **check**, or **checkmate** still triggers the on-board highlight animation.

## Built-In Highlight Demo: Knight Fork (`3. Nxc7+`)

Before making your first move on the [Phonk Chess board](https://phonkchess.org/embed/board), click **Preview a highlight**. The board plays out a clean Knight Fork demo and then resets automatically:

1. `1. Nc3 e5`
2. `2. Nb5 Qh4`
3. `3. Nxc7+` — Bright lines trace both threats from `c7` to Black's king on `e8` and rook on `a8`.

You can verify the exact fork geometry offline with this companion tool:

```bash
node bin/phonkchess-kit.js fork N c7 e8,a8
```

## Italian Game Opening Walkthrough (`4. Bxf7+`)

The homepage tutorial on [phonkchess.org](https://phonkchess.org/#how) features an approachable Italian Game drill you can play in **Two players** mode:

1. `1. e4 e5`
2. `2. Nf3 Nc6`
3. `3. Bc4 Bc5` — Time all six moves to the beat to reach a `×6` streak.
4. `4. Bxf7+` — The White bishop attacks Black's king on `e8` and knight on `g8`, flashing **FORK** even if played off-beat.
5. Tap **Undo** once to return to `3...Bc5`, then try kingside castling (`e1` to `g1`) to practice safe development.

## Other High-Value Fork Drills to Practice

- **Two Knights / Fried Liver Fork (`6. Nxf7`):** `1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 d5 5. exd5 Nxd5 6. Nxf7` — forks the queen on `d8` and rook on `h8`.
- **Center Pawn Fork (`7. d4`):** `1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. Nc3 Nf6 5. O-O O-O 6. Nxe5 Nxe5 7. d4` — forks the bishop on `c5` and knight on `e5`.
- **Scholar's Mate (`4. Qxf7#`):** `1. e4 e5 2. Qh5 Nc6 3. Bc4 Nf6 4. Qxf7#` — triggers the checkmate split-screen finish and unlocks the **Replay hit** button in the post-game dialog.

List all offline drills or export any drill to Markdown:

```bash
node bin/phonkchess-kit.js drills
node bin/phonkchess-kit.js drills italian-game-fork --markdown
```

If visuals feel too intense, see [Troubleshooting and Accessibility](./troubleshooting-and-accessibility.md) for Reduced Motion instructions.
