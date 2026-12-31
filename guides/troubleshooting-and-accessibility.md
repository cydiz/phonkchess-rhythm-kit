# Troubleshooting, Chess Rules, and Accessibility

Answers to the most common technical and gameplay questions when playing [Phonk Chess](https://phonkchess.org/) in desktop or mobile browsers.

## Audio Is Silent When the Match Starts

Sound starts muted by design. After pressing **Play now**, tap **Music off** so it switches to **Music on**, and verify your device volume and hardware mute switch. The instrumental loop was created specifically for the browser game and is not released as a separate single.

## Reducing Screen Shake and Motion Effects

Phonk Chess respects your operating system's **Reduce Motion** (`prefers-reduced-motion: reduce`) accessibility preference. When enabled:

- Move labels and bright fork attack lines remain visible.
- Screen shake, sliding strips, and expanding impact rings are disabled automatically.

## Why a Piece Has No Destination Dots

Every legal chess move must leave your own king safe from check:

- If a knight or bishop is pinned to your king along a file, rank, or diagonal, moving it would expose your king, so no destination dots appear.
- Also check the turn indicator to confirm whether it is White's or Black's turn (especially in **Two players** mode).

## Pawn Promotion and Draw Conditions

- **Pawn Promotion:** Advancing a pawn to the last rank opens the **Promote pawn** dialog with **Queen**, **Rook**, **Bishop**, **Knight**, and **Cancel** options.
- **Stalemate:** If a side has no legal move and its king is not in check, the match ends in a draw.
- **Threefold Repetition:** A draw triggers on the third occurrence of the same position with the same side to move and legal rights.
- **Fifty-Move Rule:** Fifty full moves by each side without a capture or pawn move also ends in a draw.

## Board Loading and Bug Reports

If the board takes longer than usual to initialize, wait a few seconds and select **Try again** if shown, verify JavaScript is enabled, and reload the page. To report a disputed chess move, audio problem, or copyright concern for the browser game, use the [Phonk Chess Contact page](https://phonkchess.org/contact) and include your device, browser, and the starting/ending squares.

Note that `phonkchess.org` is independent of Roblox; issues with Roblox accounts, purchases, or online Roblox lobbies must go through Roblox Support. For full details, check the [Phonk Chess FAQ](https://phonkchess.org/#faq).
