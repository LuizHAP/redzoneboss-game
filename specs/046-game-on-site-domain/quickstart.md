# Quickstart: Validating the Game Inside the Site

Run from the RED-46 worktree. Judge every command by its exit code: the rtk hook filters test,
Prettier and grep output, so run gates through `rtk proxy` when the output matters.

## 0. References before the change

While the user's stack still runs from `main` (Vite game on :5173), take the references with the
RED-47 method:

- headless `playwright-cli -s=red46` at 1280×1400, signed in with the local account;
- one screenshot per screen after the page settles, plus a dump of every element's classes and the
  page text;
- screens: the Central, franchise selection (`?change=true`), roster, schedule, standings and its
  tabs, the live game with its play-by-play, profile, help, about, sign-in and sign-up;
- a second pass, to confirm the references are deterministic;
- the site at :3000 in both languages.

## 1. Gates (FR-016, SC-006)

```bash
yarn install --immutable
yarn lint && yarn prettier --check . && yarn typecheck && yarn test && yarn build && yarn lint:arch
```

**Expected**:

- every command exits 0;
- `packages/frontend` no longer exists;
- the website's tests are the site's 7 plus the game's, with the game's count matching the
  baseline of 885 apart from cases the parity table maps to more than one new case;
- `eslint-legacy-debt.json` has no more entries than before (73 game entries, now at their new
  paths).

## 2. Test parity (FR-011)

The parity table in `tasks.md` lists every test file that was rewritten (23 files, about 166 cases),
old case name against new case name. Every old case maps to a new one that asserts the same outcome
for the player. The 66 moved files show in git as renames with only import changes:

```bash
git diff main -M --stat -- packages/website/game | grep '=>'
git diff main -M -- 'packages/website/game/**/*.test.ts*'
```

## 3. The game in the browser (FR-009, FR-010, SC-002, SC-003)

The user stops the `main` stack and runs `yarn dev` from this worktree. The game is then at
`http://localhost:3000/jogar`, and agents never start it. Then:

1. **Screens**: open every screen of step 0 at `/jogar/<screen>`. Compare screenshots, class dumps
   and page text with the references. The only accepted differences are the address, the removed
   home page and the sign-out control in the header.
2. **Reload and direct links**: reload every screen and open each address in a new tab: no
   not-found page.
3. **Live game**: play the week's game from the coin toss to "Sim to End". Do not click Continue to
   Next Week.
4. **Console**: no new console errors.

## 4. Entry and account (FR-003…FR-008, SC-001)

1. **Signed out**:
   - the site's header and hero show "Jogar" (pt-BR) and "Play" (en-US);
   - `/jogar` goes to sign-in;
   - `/jogar/roster` goes to sign-in and comes back to the roster after signing in.
2. **Signed in**:
   - the site shows "Continuar"/"Continue";
   - one click lands on the Central;
   - with a test account that has no franchise, `/jogar` lands on franchise selection.
3. **Sign-out**: from any game screen it lands on `/`, which shows "Jogar".
4. **Sign-up**: a new account under `/jogar/signup` works as before. Delete the test user afterwards.
5. **Indexing**: `curl -s http://localhost:3000/jogar/login | grep -i 'noindex'` matches. The site's
   `/` keeps its robots settings.

## 5. The site (FR-012, SC-004)

Compare `/` in both languages with redzoneboss.com: same text and the same screenshot, apart from
the new button.

## 6. Production build and one deploy (FR-001, SC-005)

```bash
yarn workspace @endzone/website run build
cd packages/website && npx next start -p 3100
```

**Expected**:

- the site loads at `/` and the game at `/jogar`;
- every game address reloads without a not-found page (the game's server must be running);
- `bash scripts/deployWebsite.sh --dry-run` lists one project to publish;
- stop the server afterwards.

## 7. After the merge (the user's)

- Restart the local Supabase so `supabase/config.toml` applies the new redirect URLs.
- On the Vercel project of redzoneboss.com, add `NEXT_PUBLIC_API_URL`, and add
  `https://redzoneboss.com/jogar/**` to the real Supabase project's redirect URLs. The game goes
  live with RED-18, which hosts its server.
- `yarn deploy:website` publishes the site and the game together.
