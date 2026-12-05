# Contract: the demo page, its screen and the live game's new prop

`W/` is `packages/website/`, `G/` is `packages/website/game/`.

## Addresses

| Address                        | Who                                                          | Answer                                                        |
| ------------------------------ | ------------------------------------------------------------ | ------------------------------------------------------------- |
| `/demo`                        | anyone while the `demo` flag is on; an admin while it is off | the demo page                                                 |
| `/demo`                        | anyone else while the flag is off                            | the not-found page (a `404` from `notFound()`)                |
| `/demo?utm_source=<source>`    | the addresses to share                                       | the same page; the source is the visit's entry for the funnel |
| `/play/signup?utm_source=demo` | the invite's button                                          | the existing sign-up page (open while the `game` flag is on)  |

`gamePaths.demo` is `'/demo'` and `gamePaths.demoSignup` is `` `${gamePaths.signup}?utm_source=demo` ``
(`G/navigation/gamePaths.ts`). The proxy's matcher is unchanged (`/play`, `/admin`, `/card`), so the
page is outside the `game` flag; `proxy.test.ts` pins it.

## The route

`W/app/demo/layout.tsx`: the `game-shell` div with Barlow and Oswald, `AccountOriginCapture`,
`PostHogProvider`, `PostHogPageView`, `DemoHeader`, the children in a `Suspense`. It mounts no
`GameShell`, `AuthProvider`, `PlaySessionTracker` or `GameLeagueIdentity`. `viewport.themeColor` is
`#dc2626`.

`W/app/demo/page.tsx`: a Server Component.

```ts
export const metadata: Metadata; // Portuguese title and description, openGraph, canonical '/demo'
export default async function DemoPage(): Promise<JSX.Element>;
//   gate closed -> notFound()
//   else        -> <DemoScreen teams={await readDemoTeams()} />
```

It does not read the session unless the flag is off (inside `demoGate()`).

## `DemoScreen` (`G/screens/demoScreen/demoScreen.tsx`, client)

```ts
interface DemoScreenProps {
  teams: DemoTeamsFile; // data-model section 3
}
```

States, from `useDemoStart` (`G/hooks/useDemoStart/useDemoStart.ts`):

| State      | Shows                                                                  |
| ---------- | ---------------------------------------------------------------------- |
| `starting` | "Preparando a demo..." (`copy.md`), no live game                       |
| `refused`  | `DemoNotice` with the server's message and "Tentar de novo" (a reload) |
| `ready`    | `DemoBanner` and `LiveGameBroadcast`                                   |

On `ready` the screen renders `LiveGameBroadcast` like `WatchScreen` does, with:
`gameId` from `startDemo`, `homeTeam`, `awayTeam`, `stadium` from `teams`, `userTeamId` the home
team's id, `initialization` `{ weekGames: [], currentWeek: 1, finishedGame: null, liveGame: null }`,
`guidedGame="done"`, `backUrl={gamePaths.site}` and `demo={{ finalActions }}`. It enters demo mode
(`enterDemoMode`) while mounted. It renders only in the browser, after `startDemo` answered.

`useDemoStart` calls `startDemo()` once on mount (a ref guards React's development double mount),
calls `beginDemoGame` in the answer's handler, sends `demo_started` on an ok answer, and returns the
state above.

## `LiveGameBroadcast`'s new prop

```ts
// G/components/liveGameUi/types.ts
interface LiveGameBroadcastProps {
  // ...existing props
  /** A demo: the final shows these actions in place of "Continue to Next Week". Sim to End stays. */
  demo?: { finalActions: (score: { home: number; away: number }) => React.ReactNode };
}
```

`LiveGameBroadcast` passes `finalActions` to `BroadcastOverlays` (`finalActions?`) which passes it to
`GameFinalModal` (`actions?: ReactNode`); the modal renders `actions` where the Continue button is
and renders no button of its own when `actions` is set. Without `demo` nothing changes.

## `DemoInvite` (`G/screens/demoScreen/components/demoInvite/demoInvite.tsx`)

The `finalActions` of the demo screen, `(score) => <DemoInvite gameId score />`:

- the invite text and the button "Criar conta para continuar" as a `next/link` `Link` to
  `gamePaths.demoSignup`; its click sends `demo_signup_clicked` with `sendInstantly`;
- the secondary button "Jogar de novo": `window.location.assign(gamePaths.demo)`;
- on mount, once per game (`markDemoFinishedSent`), sends `demo_finished` with the score and
  `how` from the registry.

## `DemoBanner` and `DemoHeader`

`DemoBanner`: the label "Demo · 1 quarto contra a IA" and the note that nothing is saved, above the
live game. `DemoHeader` (`G/components/demoHeader/demoHeader.tsx`): the wordmark linking to
`gamePaths.site`, in the ranking header's sticky bar, with no "Play" button.

## `trackEvent`'s demo mode

`W/lib/analytics/demoMode.ts`: `enterDemoMode(): () => void` and `isSilencedByDemo(event): boolean`.
`trackEvent` returns before capturing when `isSilencedByDemo(event)` is true. In demo mode the only
events that pass are `$pageview`, `demo_started`, `demo_finished` and `demo_signup_clicked`.
