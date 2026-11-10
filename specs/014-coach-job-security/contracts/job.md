# Contract: Coach job security

## Shared types (`@endzone/shared/types/job`)

- `JobGoal`: `'contend' | 'playoffs' | 'above_500' | 'rebuild'`, labelled "Contend for the title",
  "Make the playoffs", "Finish above .500", "Rebuild".
- `JobStatus`: `'secure' | 'stable' | 'pressure' | 'hot_seat'`.
- `JobStanding`: `{ owner, fans, lockerRoom, score, status, goal, goalPosition: 'ahead' | 'on_track' |
'behind', wins, expectedWins, deltas: { owner, fans, lockerRoom }, factors: JobFactor[] }`.
- `JobFactor`: `{ week, meter: 'owner' | 'fans' | 'lockerRoom', delta, code }`; `code` is one of
  `home_win`, `road_win`, `upset_win`, `big_win`, `close_win`, `home_loss`, `road_loss`,
  `upset_loss`, `blowout_loss`, `ahead_of_goal`, `behind_goal`, `streak`; the screen words it.
- `JobHistoryRow`: `{ week, gameLabel, deltas, score, code }` for the job page.
- `HubSnapshot.job`: a `JobStanding`. A career without rows gets the starting values and its goal, so
  it is never null.
- `DismissalView`: `{ id, teamName, week, reason, season: record, owner, fans, lockerRoom, score, offers: JobOffer[] }`.
- `JobOffer`: `{ id, team: HubTeamSummary & { conference, division }, strengthRank, record, goal }`.

## Server action `acceptJobOffer({ offerId })`

- Needs a signed-in player with a dismissed career, and an offer of that dismissal that is unresolved.
- Answers `{ ok: true, data: { teamId } }`; refusals: `not_allowed` (no open dismissal or another
  career's offer), `invalid_input`.
- Idempotent for the same offer once accepted: a repeat returns `not_allowed`, not a second move.
- Sends `job_offer_accepted` after the response.

## Pages

- `/play/job`: the job page; needs a team and a career not dismissed.
- `/play/fired`: the dismissal and offers; redirects to the Central when nothing is open. Every other
  `/play` page for a dismissed career redirects here.

## Events (`eventProperties.ts`)

- `job_status_viewed` (browser): `{ source: 'central' | 'job_page', status }`.
- `coach_dismissed` (server): `{ reason, week, job_score, goal }`.
- `job_offer_accepted` (server): `{ position, strength_rank_gap, week }`.
- `feature_used` gets `job_security`.
