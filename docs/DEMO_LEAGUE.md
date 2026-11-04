# Demo League

The game uses the real league: the real teams, AFC and NFC, the Super Bowl and the current player
names. The demo league exists for one thing: the HQ screenshot on the site's home page
(`packages/website/public/hqPreview.webp`), which must not show a real team, stadium or
athlete.

The demo is loaded only into the local database, and never reaches the real project:

- **Teams**: known only by their city (New Jersey and Orange County are the second teams in New
  York and Los Angeles), with their own three-letter abbreviations and stadiums. They keep the
  real colors.
- **Players**: fictional names, checked against an athlete blocklist, and no photo (the real
  photo links are cleared).
- **Conferences**: Red and Blue.

The data is in `packages/tools/src/db/demoLeague/`. Only HQ and the career bar above it are
ready for the demo: they show a city-only team once and take the conference names from the
`league_identity` row. Other screens still say AFC and NFC and repeat the city ("Green Bay Green
Bay"), so they are not captured.

## A capture session

The main checkout and every worktree share the local database. Stop anything that is playing
games on it first.

1. Load the demo: `yarn db:demo-league`. It refuses any database that is not on this machine,
   changes everything in one transaction, and keeps the season as it is, so HQ keeps its results
   and standings. It also turns the game flag on.
2. Restart the site's dev server.
3. Sign in and open `/play/dashboard` at 1440×1180 in dark mode. Hide the Next dev badge and the
   payroll block.
4. Review every visible text: no real nickname, abbreviation, stadium or athlete, and no "NFL",
   "AFC", "NFC" or "Super Bowl". Plays recorded before step 1 keep their real text.
5. Take the screenshot and convert it: `cwebp -q 88 -m 6 capture.png -o <new name>.webp`. Give it
   a new file name and point `components/previewSection/previewSection.tsx` at it: Next's image
   cache, locally and on Vercel, is keyed by the URL and keeps serving the old picture for hours.
6. Bring the real league back: `yarn db:reset`, then restart the site's dev server. The reset rebuilds the
   season from week 1 and turns the game flag off.

Running `yarn db:demo-league` twice gives the same result.

## The real-mark check

`findRealMarks` compares the demo with the real teams (`seeds/data/teams.ts`), the real stadiums
(`seeds/data/stadiums.ts`) and the lists in `demoLeague/data/`. `demoLeague.test.ts` fails when the
demo has any hit, so a name that slips into the data breaks `yarn test`. It reports:

- a city, name or full name equal to a real nickname or full name;
- a real abbreviation;
- a real or former stadium name, or a stadium name holding one of their distinctive words;
- an athlete's name, or a name whose first name and surname sound the same (Soundex), so
  "Patrik Mahomez" counts as Patrick Mahomes;
- two players or two teams with the same name or abbreviation.

## The lists

Each list is a `.txt` file in `packages/tools/src/db/demoLeague/data/`, one name per line. Lines
starting with `#` are comments, and `## <name>` starts a section.

- `athleteNames.txt`: every `display_name` of the nflverse players table.
- `formerAthleteNames.txt`: famous players and coaches from before the 1970s that the table lacks.
- `formerStadiumNames.txt`: former NFL stadiums, and under `## distinctive words` the words that
  identify a real stadium on their own (Arrowhead, Lambeau, sponsors).
- `demoFirstNames.txt` and `demoLastNames.txt`: the common names the demo players are drawn from.
  None may be in the real generator's lists in `seeds/data/players.ts`.

To add a name, add a line to the right file and run `yarn workspace @endzone/tools run test`.

### Refreshing the athlete list

1. Ask before downloading. The file is `players.csv.gz` from the `players` release of
   `nflverse/nflverse-data` (about 2.4 MB):
   `https://github.com/nflverse/nflverse-data/releases/download/players/players.csv.gz`.
2. Keep only the `display_name` column: trimmed, deduplicated and sorted. No ids, birth dates or
   any other column.
3. Rewrite `athleteNames.txt` with its `#` header (source, date, row count, "names only") and the
   names.
4. Run `yarn workspace @endzone/tools run test`. The generator redraws any demo name that now matches an athlete, so the
   next `yarn db:demo-league` gives those players new names.
