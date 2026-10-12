# Contract: the real-mark check

`findRealMarks(demoLeague, realMarks): RealMark[]` in
`packages/backend/src/db/demoLeague/findRealMarks.ts`. It is a pure function, with no database and
no network.

## Inputs

- **`demoLeague`**:
  - the 32 demo teams (city, name, abbreviation, stadium name);
  - the generated player names, keyed by player id.
- **`realMarks`**:
  - from `seeds/data/teams.ts`: nicknames, full names and abbreviations;
  - stadium names from `seeds/data/stadiums.ts` and `formerStadiumNames.txt`;
  - the athlete blocklist (`athleteNames.txt` and `formerAthleteNames.txt`).

## Rules (one `RealMark` per hit, with its kind, the demo value and the real value)

| Kind           | A hit when                                                                                             |
| -------------- | ------------------------------------------------------------------------------------------------------ |
| `teamName`     | the demo city, name or full name equals, case-insensitively, a real nickname or full name              |
| `abbreviation` | the demo abbreviation equals a real one                                                                |
| `stadium`      | the normalized demo name equals a real one, or contains a real stadium's distinctive word              |
| `athlete`      | the normalized full name is blocklisted, or the first and last names' Soundex codes match an athlete's |
| `duplicate`    | two demo players share a full name, or two demo teams share an abbreviation                            |

**Normalized** means lowercase, without accents or punctuation, without the suffixes Jr, Sr and II
to V, and with spaces collapsed.

## Tests (`findRealMarks.test.ts`)

- **The demo league**: `findRealMarks` finds 0 hits (SC-001).
- **Injected marks**: "Patrick Mahomes" and "Patrik Mahomez" as player names, and "Arrowhead
  Field". Each is reported with its kind (SC-006).
- **The real league**: the real league itself is reported, so the check is known to bite.
