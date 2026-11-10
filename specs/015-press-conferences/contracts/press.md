# Contract: Press conferences

## Shared types (`@endzone/shared/types/press`)

- `PressTone`: `'confident' | 'humble' | 'demanding' | 'evasive'`, shown as Confident, Humble,
  Demanding, Evasive.
- `PressKind`: the seven kinds, labelled "Before the first game", "After a win", "After a loss",
  "After a blowout win", "After a blowout loss", "On a winning streak", "On a losing streak".
- `PressView`: `{ id, status: 'pending' | 'answered', kind, week, question, answers: { tone, text }[],
answered: { tone, text, effect: JobTrust, repeats, factor } | null }`. A pending view has four answers
  and no effect; an answered one has the chosen answer and its effect.
- `HubSnapshot.press: PressView | null` (null before the first question exists).

## Server action `answerPress({ questionId, tone })`

- A signed-in player with a team and a pending question of their career; refuses `not_allowed` for an
  unknown, expired, answered or foreign question, `invalid_input` for another tone.
- Answers `{ ok: true, data: PressView }` (the answered view). A second answer of the same question is
  refused, so two tabs apply the effect once.
- Sends `press_answered` after the response.

## Events (`eventProperties.ts`)

- `press_question_viewed` (browser): `{ kind }`, once per question per page view.
- `press_answered` (server): `{ kind, tone, repeats, total_change }`.
- `press_question_expired` (server): `{ kind }`, sent after the week advances when a pending question
  expired.
- `feature_used` gets `press_conference`.
