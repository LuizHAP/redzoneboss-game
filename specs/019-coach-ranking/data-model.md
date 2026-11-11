# Data Model: Coach ranking

## career_game_points (new)

| Column      | Type             | Notes                                                   |
| ----------- | ---------------- | ------------------------------------------------------- |
| id          | text, PK         | uuid                                                    |
| career_id   | text, FK careers |                                                         |
| user_id     | uuid, FK users   | kept beside the career for the boards                   |
| season_id   | text, FK seasons |                                                         |
| team_id     | text, FK teams   | the team coached in the game                            |
| game_id     | text, FK games   | unique with career_id: once per game                    |
| season_week | integer          | the season's week, for display                          |
| playoff     | boolean          |                                                         |
| base, bonus | integer          |                                                         |
| multiplier  | integer          | 1 or 2                                                  |
| rating_gap  | integer          | the opponent's rating minus the team's, may be negative |
| points      | integer          | (base + bonus) times multiplier                         |
| recorded_at | text (ISO UTC)   | when the game was recorded: the boards' week            |

Indexes: unique (career_id, game_id); (recorded_at); (user_id).

## users.show_in_ranking (new column)

`boolean not null default true`. The previous release does not know it and inserts without it.

## State

None: a row is final once written.
