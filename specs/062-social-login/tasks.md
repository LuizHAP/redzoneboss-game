# Tasks: Sign In With Google, Apple or Discord, Invites Still Required

- [x] T001 `users.username_chosen` and `handle_new_user` writing false for a provider sign-up;
      database tests (provider vs email, invite refusal and acceptance for a provider sign-up).
      Without the function migration the provider test fails (`expected true to be false`). The
      PGlite stub's `auth.users` gained `raw_app_meta_data`, as Supabase has it. Checked on the
      local Supabase too (rolled back): a Google row got `username_chosen = f`, an email row `t`
- [x] T002 `oauthProviders` (enabled list) and `signInWithProvider`, with tests
- [x] T003 `OAuthButtons` with the providers' marks, on login and sign-up, with tests
- [x] T004 `completeOAuthSignIn` and `/play/auth/callback`, open while the game is closed, with
      tests (the proxy test failed for the callback before it was added)
- [x] T005 `oauthErrorText` shown on the login screen, with tests (failed before the wiring)
- [x] T006 `verifyPlayer.usernameChosen`, the entry's username redirect and `returnUrl`, with tests
      (the entry's new tests failed before the change)
- [x] T007 `usernameRules` shared with `updateProfile`; `chooseUsername`; `/play/username` screen,
      with tests
- [x] T008 Privacy section on provider data
- [x] T009 `supabase/config.toml` providers off with env credentials, `.env.example`, `quickstart.md`;
      local Supabase migrated (`supabase migration up --local`, it was five migrations behind)
- [x] T010 Static renders of login, sign-up, the refusal and the username step, dark and light, 1280
      and 390 px (no dev server was running). Moved the login error above the provider buttons
      after seeing it under the "or"
- [x] T011 Gates, OpenQodex (fixed the unpinned `search_path`), push, `yarn ci:local`, PR #65
- [x] T013 Owner, 2026-10-25: the buttons switch in `/admin/flags` instead of an environment
      variable. Data migration with `auth_google`, `auth_apple`, `auth_discord` off; their names in
      the flags page (already in the admin sidebar since RED-91); `readOAuthProviders` on the login
      and sign-up pages, with tests
- [x] T014 Gates, OpenQodex, push, `yarn ci:local` (3597d36f), PR update
- [x] T015 Owner, 2026-10-25: a button also needs its provider connected. `readConnectedProviders`
      (Supabase Auth `/auth/v1/settings`, 60 s), `readOAuthProviders` = flag on ∩ connected, and the
      connection state on each provider flag in `/admin/flags`, with tests
- [x] T016 OpenQodex: `/admin/flags` cleared the shared cache before its fresh read, so a failed
      read there hid every button for a minute. It now asks with `fresh: true`, which keeps the
      last answer on failure, with a test
- [ ] T017 Gates, OpenQodex, push, `yarn ci:local`, PR update
- [ ] T012 After the deploy: the owner's provider setup (quickstart), then US1–US3 in production
