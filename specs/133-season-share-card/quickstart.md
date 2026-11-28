# Quickstart: Season-End Share Card with a Tracked Link

Run from `.worktrees/red-133`. A new worktree needs `yarn install` and a copy of `.env` and
`.env.development.local` from the main checkout. Never start the site's dev server (`CLAUDE.md`).
Find the running one with `lsof -iTCP -sTCP:LISTEN` and the folder it serves with
`lsof -a -p <pid> -d cwd`. Section 3 needs it to serve this worktree; if it does not, stop and tell
the owner. The addresses below say `localhost:3000`; use the port the server printed. Test only
against the local Supabase (database on port 54422).

## 1. Automated

```bash
# Fonts (once; research R2)
mkdir -p packages/website/assets/fonts/oswald packages/website/assets/fonts/barlow
curl -fL -o packages/website/assets/fonts/oswald/Oswald-Medium.ttf https://raw.githubusercontent.com/googlefonts/OswaldFont/main/fonts/ttf/Oswald-Medium.ttf
curl -fL -o packages/website/assets/fonts/oswald/Oswald-SemiBold.ttf https://raw.githubusercontent.com/googlefonts/OswaldFont/main/fonts/ttf/Oswald-SemiBold.ttf
curl -fL -o packages/website/assets/fonts/oswald/Oswald-Bold.ttf https://raw.githubusercontent.com/googlefonts/OswaldFont/main/fonts/ttf/Oswald-Bold.ttf
curl -fL -o packages/website/assets/fonts/oswald/OFL.txt https://raw.githubusercontent.com/googlefonts/OswaldFont/main/OFL.txt
curl -fL -o packages/website/assets/fonts/barlow/Barlow-Regular.ttf https://raw.githubusercontent.com/google/fonts/main/ofl/barlow/Barlow-Regular.ttf
curl -fL -o packages/website/assets/fonts/barlow/Barlow-Medium.ttf https://raw.githubusercontent.com/google/fonts/main/ofl/barlow/Barlow-Medium.ttf
curl -fL -o packages/website/assets/fonts/barlow/Barlow-SemiBold.ttf https://raw.githubusercontent.com/google/fonts/main/ofl/barlow/Barlow-SemiBold.ttf
curl -fL -o packages/website/assets/fonts/barlow/Barlow-Bold.ttf https://raw.githubusercontent.com/google/fonts/main/ofl/barlow/Barlow-Bold.ttf
curl -fL -o packages/website/assets/fonts/barlow/OFL.txt https://raw.githubusercontent.com/google/fonts/main/ofl/barlow/OFL.txt

# Schema and migration (generated, then applied locally)
yarn workspace @endzone/tools run db:generate --name season_cards
yarn db:reset

# Shared: city table, text builder, id shape
yarn workspace @endzone/shared run test src/constants/cityOnlyTeams.test.ts src/utils/seasonCardText.test.ts src/utils/seasonCardId.test.ts

# Database: the tables' RLS and constraints; tools: demo league and forbidden names
yarn workspace @endzone/database run test src/schema/seasonCards.test.ts
yarn workspace @endzone/tools run test src/db/demoLeague src/db/rowLevelSecurity.test.ts

# League: create, delete, limit, deleteCareers
yarn workspace @endzone/league run test src/services/seasonCard src/services/career/deleteCareers.test.ts

# Website, server project (PGlite): actions, image endpoint, deletion, readers
yarn workspace @endzone/website run test game/server/actions/seasonCard game/server/seasonCard game/server/data/seasonCard

# Website, site project: proxy, page, layout, route, image tree, links, code scan, analytics
yarn workspace @endzone/website run test proxy.test.ts app/card lib/seasonCard components/seasonCardPage lib/analytics app/sitemap.test.ts

# Website, game project (jsdom): the Central's section and its parts
yarn workspace @endzone/website run test game/components/seasonCard game/hooks/useSeasonCardShare game/components/hq game/screens/dashboardScreen

# Before the commit (constitution II and the quality gates)
yarn workspace @endzone/shared run test
yarn workspace @endzone/database run test
yarn workspace @endzone/league run test
yarn workspace @endzone/tools run test
yarn workspace @endzone/website run test
yarn typecheck
yarn lint
yarn lint:arch
yarn prettier --check .
```

`yarn test` across all workspaces is the final gate (the pre-push hook runs it).

## 2. Revert check (constitution II)

Break each behaviour in the source, run its command from section 1, see the named test fail with
the symptom, restore it and see the test pass. Record each failing test name in the pull request.

| Behaviour removed                                                            | Test that must fail                                                                                        |
| ---------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| a result phrase says "Super Bowl" (e.g. `super_bowl` → "Vice no Super Bowl") | `seasonCardMarks.test.ts`: forbidden name in the result; `seasonCardText.test.ts`: the six phrases         |
| the city comes from `teams.city` + nickname instead of `CITY_ONLY_TEAMS`     | `createSeasonCard.test.ts` (league): `team-lac` is "Orange County"; `seasonCardCode.test.ts`: reads `name` |
| the image imports `TeamMark` or reads `primaryColor`                         | `seasonCardCode.test.ts`                                                                                   |
| the footer loses "ou seus times"                                             | `seasonCardText.test.ts` and `seasonCardImage.test.tsx`: footer word for word                              |
| a text drawn at 32 px                                                        | `seasonCardImage.test.tsx`: every `fontSize` at least 36                                                   |
| `SEASON_CARD_SIZES.story.height` is 1080                                     | `answerSeasonCardImage.test.ts`: the story PNG is 1080×1920                                                |
| the route answers 200 for `format=wide` (falls back to square)               | `answerSeasonCardImage.test.ts`: unknown format is 404                                                     |
| the delete does not filter by `user_id`                                      | `deleteSeasonCard.test.ts` (league and action): another account's delete is refused and the card stays     |
| `deleteSeasonRows` does not delete `season_cards`                            | `deleteCareers.test.ts`: leaves no row; the fixture's card stays                                           |
| the unique index or the account lock is dropped                              | `createSeasonCard.test.ts` (league): two creations at once make one card                                   |
| creations are counted from `season_cards` instead of `season_card_creations` | `createSeasonCard.test.ts` (league): the 11th creation after deletions is refused                          |
| `rankingPosition` always `null`                                              | `createSeasonCard.test.ts` (league): a coach on the career board gets their position                       |
| the action sends `card_generated` for an existing card                       | `createSeasonCard.test.ts` (action): answering the existing card sends nothing                             |
| the proxy lets an unknown card through                                       | `proxy.test.ts`: `/card/<unknown>` answers 404                                                             |
| the proxy gates `/card` by the game's flag                                   | `proxy.test.ts`: a live card opens while the game is closed                                                |
| `robots` dropped from `generateMetadata`                                     | `page.test.tsx`: `noindex`                                                                                 |
| `og:url` built from the request with its query                               | `page.test.tsx`: `og:url` has no `utm_`                                                                    |
| the page passes `ownerId` to `SeasonCardPage`                                | `page.test.tsx`: the HTML holds no account id and no email                                                 |
| owner controls shown to every signed-in coach                                | `page.test.tsx`: another coach sees no "Apagar card"                                                       |
| "Jogar" ignores the game's flag                                              | `page.test.tsx`: game closed leads to `/?utm_…`                                                            |
| `AccountOriginCapture` removed from the card layout                          | `layout.test.tsx`: mounted once                                                                            |
| `card_link_opened` sent on every render                                      | `cardOpenedEvent.test.tsx`: sent once                                                                      |
| `card_shared` sent when the clipboard refuses                                | `cardShareControls.test.tsx`: refusal shows the field and sends nothing                                    |
| the section ignores an existing card                                         | `seasonShareSection.test.tsx`: a card shows the preview, not "Create card"                                 |
| the dashboard page does not pass `seasonCard`                                | `dashboardScreen.test.tsx`: the card reaches the season-end block                                          |
| a card chart removed                                                         | `catalogCoverage.test.ts`: an event on no chart; `acquisitionDashboard.test.ts`                            |

## 3. Manual, in the Orca browser

Use Orca's browser so the owner can watch. Prerequisites: the local account (an admin after
`yarn db:reset`), the dev server serving this worktree.

1. **A completed season**. Sign in at `http://localhost:3000/play/login` with the local account.
   Open `http://localhost:3000/admin/careers`, open your career, choose "Fim do Super Bowl" and run
   it. Open `http://localhost:3000/play/dashboard`: the week card says "Season complete".
2. **Before creation** (US1 1, FR-003). The block shows "Share your season", the line "The card
   shows your username and is public to anyone with its link." and "Create card". Compare with the
   artboard `CentralSeasonCardDesktop`, "ANTES DE CRIAR".
3. **Create** (US1 2). Click "Create card". The block shows the square card, the link,
   "Download square", "Download stories", "Copy link", "Delete card" (artboard "CARD CRIADO").
   Read the id:
   `psql "postgresql://postgres:postgres@127.0.0.1:54422/postgres" -c "select id, username, year, wins, losses, ties, points_for, points_against, finish, city, ranking_position from season_cards order by created_at desc limit 1"`.
   Reload the Central: the same card shows, not "Create card" (US1 6).
4. **Download** (US1 3). Click "Download square" and "Download stories". Open both files: 1080×1080
   and 1080×1920, the brand fonts (Oswald headings, Barlow text), no team logo, nickname or colour,
   the footer "Redzone Boss, jogo independente, sem vínculo com a NFL ou seus times" and
   "redzoneboss.com". Compare with `SeasonCard` and `SeasonCardStory`.
5. **Copy link** (US1 4). Click "Copy link": the button says "Copied". Paste in the address bar:
   `http://localhost:3000/card/<id>?utm_source=card&utm_medium=share&utm_campaign=season-<year>`.
6. **Phone, 360 px** (US1 7, SC-005, plan Q2). Set the browser to 360 px wide. The Central's block
   follows `CentralSeasonCardPhone`; the card page shows the card full width and every card text
   reads without zooming.
7. **The page as a visitor** (US2 1, 3). Open the copied link in a private window (no session). The
   page shows the card, "mestre_do_blitz fechou a temporada …", "Jogar" and the footer with
   "Política de privacidade", and no owner controls (artboard `SeasonCardPage`, "VISITANTE").
   View the source: no email, no account id.
8. **Open Graph** (US2 2):
   `curl -s -A "facebookexternalhit/1.1" "http://localhost:3000/card/<id>" | grep -oE '<meta (property|name)="(og:[a-z:]+|twitter:[a-z]+|robots)"[^>]*>'`
   shows `og:title`, `og:description`, `og:image` (`…/card/<id>/image/square`, 1080 by 1080),
   `og:url` without `utm_`, `twitter:card` `summary_large_image` and `robots` `noindex, nofollow`.
9. **Image headers** (FR-020, FR-026):
   `curl -sI "http://localhost:3000/card/<id>/image/story"` answers 200, `content-type: image/png`,
   `cache-control: public, max-age=0, s-maxage=300`;
   `curl -sI "http://localhost:3000/card/<id>/image/wide"` answers 404.
10. **Jogar** (US2 4, 5). With the game open
    (`psql "postgresql://postgres:postgres@127.0.0.1:54422/postgres" -c "update feature_flags set enabled = true where key = 'game'"`,
    wait 15 seconds), "Jogar" goes to `/play?utm_source=card&utm_medium=share&utm_campaign=season-<year>`.
    With it closed (`… set enabled = false …`, wait 15 seconds), to `/?utm_source=card&…`, the
    home with the waiting list. The card page still opens while the game is closed.
11. **PostHog** (US2 6, 7; needs `NEXT_PUBLIC_POSTHOG_KEY` locally, otherwise skip). In the private
    window's network tab, one `card_link_opened` with `is_owner: false`, `signed_in: false`. In
    the signed-in window, opening the link sends `is_owner: true`.
12. **The owner on the page** (US3 3). In the signed-in window, open the card's page: "Você entrou
    como …", "SÓ VOCÊ VÊ ISTO", "Baixar quadrado", "Baixar stories", "Copiar link", "Apagar card"
    (artboard `SeasonCardPage`, "DONO DO CARD").
13. **Delete from the Central** (US3 1, 2). Click "Delete card": the dialog "Delete this card?"
    (artboard "CONFIRMAR EXCLUSÃO"). Cancel keeps the card; confirm brings "Create card" back.
    `curl -sI "http://localhost:3000/card/<id>"` and both image addresses answer 404; the private
    window, reloaded, shows the site's not-found page.
14. **Create again, delete from the page** (US3 5). "Create card" again: the address has a new id;
    the old one still answers 404. Open the new card's page signed in, "Apagar card", confirm: the
    page becomes the not-found page.
15. **The limit** (FR-006). Create and delete until the 11th creation in the day: the block shows
    "Too many cards today. Try again tomorrow." and no card is stored. Reset the count afterwards:
    `psql "postgresql://postgres:postgres@127.0.0.1:54422/postgres" -c "delete from season_card_creations"`.

Record each step as pass or fail with a screenshot next to the artboard it names.

## 4. After the merge

- `/finish-issue RED-133` runs `/sync-dashboards`: "Redzone · Aquisição" shows "Cards da
  temporada", "Cards compartilhados por método" and "Do card à conta".
- On production, once: open a card's page and its square image twice; the second image answer has
  `x-vercel-cache: HIT`. Delete a test card and check its image answers 404 within 5 minutes.
- Paste a card's link in WhatsApp or another chat: the preview shows the square card.
