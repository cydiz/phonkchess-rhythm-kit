# Beat Timing and Streaks in Phonk Chess

Unlike blitz chess, [Phonk Chess](https://phonkchess.org/) has **no game clock**. You can think for as many measures as you want, then complete your move on the pulse to grow your beat streak.

## How the 120 BPM Pulse Works

- The game loop runs at **120 BPM** (one beat every **500 ms**), visualized by four beat bars that light up in sequence.
- Only the final click or tap that **completes** a move is graded. Selecting a piece early or tapping it again to cancel does not break your streak.
- A move completed within **±0.22 beats (±110 ms)** of the beat boundary registers as **On beat!** and increments your streak (`×1`, `×2`, `×3`, ...).
- A move completed outside that window registers as **Off beat**: your streak resets to `×0`, while the chess move still plays normally on the board.

## Silent Play vs. Music On

You do not need headphones or speakers to maintain a streak:

1. Open the [Phonk Chess Rhythm Board](https://phonkchess.org/embed/board) (or click **Play now** on the [homepage](https://phonkchess.org/)).
2. Leave `Music off` for silent play and watch the four pulse bars light up in turn.
3. Click your piece first (for example, the White pawn on `e2`), wait for the light transition, and click the destination (`e4`) right as the active bar switches.

## Bot Mode vs. Two Players Shared Streak

- **Against Bots (Easy / Normal / Hard):** Bot replies leave your streak count untouched.
- **Two Players Mode:** Both White and Black contribute to a single shared streak. This makes Two Players ideal for rehearsing opening sequences like the six-ply Italian Game setup (`1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5`) to reach `×6`.

## Using Undo to Recover a Missed Beat

Pressing **Undo** does more than take back the position—it also restores the beat streak you held before the undone move:

- Against a bot, one tap of **Undo** reverts both the bot's reply and your preceding move.
- In **Two players**, each tap reverts one half-move (ply).

## Offline Practice with This Kit

Test your own timing numbers or simulate an Undo recovery offline with the CLI:

```bash
node bin/phonkchess-kit.js beat 610
node bin/phonkchess-kit.js streak examples/mixed-undo-session.json
```

Continue to [Forks and Tactical Highlights](./forks-and-highlights.md) to combine beat streaks with double-attack highlights.
