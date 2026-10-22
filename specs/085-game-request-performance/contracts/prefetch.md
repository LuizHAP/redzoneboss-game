# Contract: Asking for the Next Snap During the Replay

`useGameEngine` (research D6). The server's API does not change: one `playSnap` per snap, with the
snap number.

## When the screen asks ahead

After an answer for snap N arrives, the screen sends snap N+1 at once only if all hold:

- the game is not paused and not over;
- the answer does not await the player's decision (a 4th down of the player's team, the pause
  modal's choices);
- the next call is the computer's (`auto`), not a play the player picked;
- no other snap request is out.

Otherwise it waits, as today, for the pause to end and the player to act.

## What it shows when

- Snap N+1's answer is held until snap N's replay and pause end; then it is shown exactly as if it
  had been asked for at that moment.
- If the player pauses while N+1 is out or held, the answer stays held and shows when play resumes.
- If N+1 fails, the screen shows the retry when N's replay ends (never earlier, never a made-up
  play).
- A stale-snap answer (another tab moved the game) reloads the state as today.
- Changing the speed applies from the next replay; a held answer is not dropped.
