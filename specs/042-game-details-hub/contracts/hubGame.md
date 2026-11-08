# Contract: HubGame in the Central's snapshot

The Central reads games from the snapshot the server builds. After this change every `HubGame`
carries:

```ts
kickoff: { date: string; time: string };          // '2026-09-13', '4:25 PM' (Eastern Time)
live: { quarter: number | 'OT'; clock: string } | null;
matchup: { division: string | null; stadium: string | null };
```

Display, per the approved design:

- week card header and center: `kickoff` (time alone for today's game, day plus time otherwise);
- Around the league: `kickoff` for a scheduled game, `live` ("Q3 9:30") for a game in progress;
- week card of a game in progress: `live`;
- week card, under the strength bar: `matchup.division` as "In division · <division>";
- week card, under the matchup: `matchup.stadium`;
- calendar: `kickoff` on each row.

Existing readers of `scheduledDate` keep working; the field stays.
