# Data Model: Press conferences

One new table, so the previous release never reads or writes it.

## career_press_questions

| Column                                     | Type                                         | Notes                                                               |
| ------------------------------------------ | -------------------------------------------- | ------------------------------------------------------------------- |
| id                                         | text, PK                                     | uuid; the wording is a hash of it                                   |
| career_id                                  | text, FK careers                             |                                                                     |
| season_id                                  | text, FK seasons                             |                                                                     |
| team_id                                    | text, FK teams                               | the team coached when it was asked                                  |
| week                                       | integer                                      | the week of the game it is about; 0 for the first-game question     |
| kind                                       | text, check the seven kinds                  |                                                                     |
| facts                                      | jsonb                                        | `{ opponent, pointsFor, pointsAgainst, home, streak }` for the text |
| status                                     | text, check `pending`, `answered`, `expired` |                                                                     |
| tone                                       | text, check the four tones, null             | set when answered                                                   |
| owner_delta, fans_delta, locker_room_delta | integer, null                                | the effect, set when answered                                       |
| repeats                                    | integer, null                                | how many of the latest three answers used the tone                  |
| applied                                    | boolean, default false                       | the effect was added to a standing                                  |
| created_at, answered_at                    | text                                         |                                                                     |

Unique partial index: one `pending` per career. Index (career_id, created_at) for the latest three.

## State

`pending` -> `answered` (the player answers) or `expired` (the next game is recorded, or the coach is
dismissed). An `answered` question is `applied` once the next standing includes it.
