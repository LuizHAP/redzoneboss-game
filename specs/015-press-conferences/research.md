# Research: Press conferences

## When a question is born and dies

- **Decision**: in `advanceSeasonWeek`'s transaction, right after `recordWeekJob`: if a game of the
  career team was recorded, expire the pending question and open one for that game; if the coach was
  dismissed, only expire. A bye week records no game, so nothing changes. `startCareer` opens the
  before-the-first-game question.
- **Why**: the game, its score and the streak are known there, once per game, and the unique pending
  index makes a repeat a no-op.
- **Alternative**: opening the question when the player opens the Central (a write in a read, and it
  would not know the game).

## How the answer reaches the trust

- **Decision**: the answered question keeps its three deltas and an `applied` flag. The next
  `recordWeekJob` adds the unapplied deltas of the career's team to the trust the game starts from and
  marks them applied in the same transaction; `loadJobStanding` adds them too, so the Central shows
  the new values at once.
- **Why**: no timestamp comparison, and the trust history of RED-14 stays one row per game.
- **Alternative**: rewriting the latest standing row (loses what the game itself moved).

## Kinds, effect and repetition

- Kinds: `first_game`, `after_win`, `after_loss`, `blowout_win`, `blowout_loss`, `win_streak`,
  `loss_streak`. A streak is 3 or more in a row; a blowout is a margin of 21 or more; a tie is read as
  a loss.
- Effect: a table of `[kind][tone] -> {owner, fans, lockerRoom}` with values from -4 to +4, built so each
  tone has the largest total in at least one kind (Confident after wins and at the opener, Humble after
  an ordinary win and a loss, Demanding in a loss streak, Evasive after a blowout loss).
- Repetition: of the latest three answers (any kind), the number that used the same tone picks a
  factor: 0 gives 100%, 1 gives 60%, 2 gives 30%, 3 gives 20%; each delta is scaled and rounded.

## Texts

- A data file with, per kind, two wordings of the question and one answer per tone; `{opponent}`,
  `{score}` and `{streak}` are filled from the game. The wording is chosen by a hash of the question id.
  Nothing in the rules reads the text, so a wording changes without touching a rule.

## Left out of this version

- Questions about injuries and trades (the league has no such events).
- A list of past answers; the Central shows the latest one.
- Expiry penalties: an expired question has no effect.
