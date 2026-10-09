# Design backlog: what the approved design shows beyond RED-9

Source: the Claude Design project linked under T061
(https://claude.ai/design/p/945bf76b-ae80-49a4-b4bf-d69c2558c777). RED-9 built everything the design
shows inside the spec. The items below need data, screens or decisions the spec does not cover.
They are grouped into as few future issues as possible. The user approved both on 2026-10-08,
and they are RED-42 and RED-43 in Linear.

## RED-42 (proposed issue A): game details on HQ

What the design shows, and what each needs:

| Design item                                            | Where                                                    | Needs                                                                                   |
| ------------------------------------------------------ | -------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Kickoff time ("4:25 PM", "SUN 8:20 PM", "MON 8:15 PM") | week card header and center, Around the league, Calendar | a kickoff time per game; `games.scheduled_date` is a date only                          |
| Quarter and clock of live games ("Q3 9:30")            | Around the league, in progress card ("Q3 · 8:42")        | the worker's clock in the HQ snapshot                                                   |
| Score of the user's game in progress ("14 – 17")       | in progress card                                         | RED-36 (true resume); today Resume restarts the game, so the stored score would mislead |
| "In division · NFC North" on a divisional matchup      | week card, under the strength bar                        | a divisional flag per game (both teams share conference and division)                   |
| Home stadium under the matchup ("Lambeau Field")       | week card                                                | the home team's stadium in the snapshot's game                                          |
| "The playoff schedule hasn't been generated yet."      | Around the league, empty                                 | only true at the end of the regular season; the playoff work owns it                    |

Suggested scope: extend the HQ snapshot's game with kickoff time, live clock, divisional flag and
home stadium, and show them where the design does. The score in progress waits for RED-36.

## RED-43 (proposed issue B): the app shell from the design

| Design item                                                                                                   | Needs                                                                                                                                                                |
| ------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| App header: "EZ" mark with "Endzone Simulator", the Career / Quick Game / Leagues navigation, the "GM" avatar | a decision on the app's name and top-level sections; today the header says "Redzone Boss"                                                                            |
| Dark palette (near-black, red, gold)                                                                          | the user kept the app's tokens in both themes on 2026-10-08; a theme change applies to every screen                                                                  |
| Front Office and Market as disabled "SOON" tabs                                                               | FR-005 forbids tabs for screens that do not exist; they come with those screens                                                                                      |
| Theme switch (System / Light / Dark)                                                                          | today's header has it on the right; the design shows none, since it draws dark mode only. Decide where it goes in the new header, or whether the app keeps dark only |
| Account menu behind the "GM" avatar: Profile and Sign Out                                                     | today Profile and Sign Out appear only on the home page (`routes/index.tsx`), so HQ has no way to sign out                                                           |
| Login and sign-up screens                                                                                     | not in the design; they need their own design or follow the new header's style                                                                                       |

Suggested scope: the header and navigation of the whole app, with the palette, the theme switch
and the account menu, since all of them change every screen. Added to RED-43 on 2026-10-09 at
the user's request.

## Covered by existing issues

| Design item                                               | Issue                                                                    |
| --------------------------------------------------------- | ------------------------------------------------------------------------ |
| Week summary dialog (1d, 1k), "Continue" to the next week | RED-10                                                                   |
| "BYE" rows in the calendar                                | RED-37 (schedule byes); once teams have byes, the calendar can list them |
