# Contract: admin fast-forward actions

Server Actions under `packages/website/admin/server/actions/careers/`, wrapped in `adminAction`
(admin check first; a non-admin gets `not_found`). Answers are `AdminActionResult`.

## startFastForward

Input: `{ careerId: string, target: FastForwardTarget, confirmOwner?: string }`

- Refuses `not_allowed` when the career does not exist or has ended (`not_found` is the answer to a
  non-admin, from `adminAction`).
- Refuses `invalid_input` when the target is already reached (message says where the career is).
- Refuses `confirm_owner` when the owner is not an admin and `confirmOwner` is not the owner's
  username.
- Refuses `not_allowed` when another run holds the career, or when the current week's game is
  `in_progress` (message names which).
- Takes the mark. If it replaced a stale mark, sends `admin_career_fast_forwarded` with outcome
  `abandoned` for the old run.
- Answers `{ year, week, stage }` (where the run starts).

## fastForwardStep

Input: `{ careerId: string }`

- Refuses `not_allowed` when the mark is missing, stale or held by another admin.
- Plays one step (research D1), refreshes `touchedAt`.
- When the target is reached: clears the mark, sends the event with outcome `reached`.
- On a failure: plays out the team's game if the run left it in progress, clears the mark, sends
  the event with outcome `failed`, answers `not_allowed` with the week and the error message; the
  career stays at its last closed week.
- Answers `FastForwardStep` (data-model.md).

## cancelFastForward

Input: `{ careerId: string }`

- Clears the mark when this admin holds it, sends the event with outcome `cancelled`.
- Answers `{ year, week, stage }`.

## Owner side

- Any `playerAction` of a held career answers `{ ok: false, error: 'career_busy' }` and changes
  nothing.
- `requirePlayer` / `requireTeamPlayer` redirect the owner of a held career to `/play/updating`.

## Event `admin_career_fast_forwarded` (server)

`{ career_id, team_id, owner_is_admin, target, target_week, outcome, from_year, from_week, to_year,
to_week }`, sent with the admin as the person. Messages shown on the admin page are in Portuguese.
