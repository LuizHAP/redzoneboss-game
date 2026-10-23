# Implementation Plan: The Game Opens by Invite, Measured, With a Way Back In

**Branch**: `lpansarini/red-83-acesso-por-convite-ao-jogo-e-posthog-no-play` | **Date**: 2026-10-23 |
**Spec**: [spec.md](spec.md)

## Summary

- **Database** (`packages/database`, `supabase/migrations`): `game_invites` (Drizzle schema,
  generated migration `20261023154849_game_invites`: email primary key with a lowercase check, RLS on,
  no policy). Custom migration `20261023154954_signup_needs_invite`: a `before insert` trigger on
  `auth.users` calling `public.require_game_invite()` (security definer, empty search path), which
  raises when the session user is `supabase_auth_admin`, the `game` flag is off and the email is not
  invited.
- **Access** (`packages/website`):
  - `verifyPlayer` left-joins `game_invites` on `lower(users.email)` in its one query and returns
    `invited`; no new round trip.
  - `mayPlay(player)` is `invited || isGameOpen()`. `requirePlayer` and the `/play` entry answer
    `notFound()` when it is false. `playerAction` reads the flag and the player together and answers
    `game_closed` unless the flag is on or the player is invited.
  - `proxy.ts` asks `opensWhileClosed(request)` first: the account screens and any `sb-*-auth-token`
    cookie pass without reading the flag; the rest reads it as before.
- **Sign-up**: `signUpErrorText` turns Supabase's database refusal into the no-invite message.
- **Password**: `passwordReset.ts` (`resetPasswordForEmail` with `redirectTo` the reset screen,
  `updateUser`); `ForgotPasswordScreen` and `ResetPasswordScreen` under `/play/forgot-password` and
  `/play/reset-password`; a "Forgot password?" link on the login screen. `supabase/config.toml`
  already allows `http://localhost:3000/play/**`.
- **Analytics**: the play layout wraps the game in the site's `PostHogProvider` and
  `PostHogPageView`; `gameAnalytics.ts` sends events and identifies only once PostHog is loaded;
  `GameAnalyticsIdentity` (inside `AuthProvider`) identifies by the account id and resets on
  sign-out; events at the login screen, `selectFranchise`, the served kickoff, `useGameFinishedEvent`
  (in `useLiveGameBroadcast`) and `advanceSeasonWeek`.
- **Privacy**: `privacySections.ts` covers the game's accounts, its events and Resend.
- **Local account**: `createLocalAccount` invites the email (service role upsert) before creating it.

## Constitution Check

- Migrations: one generated, one custom, both new and newer than main; nothing that cannot run in a
  transaction; no data (no emails) in either.
- Tests on PGlite for the trigger (the test creates `supabase_auth_admin` and signs up as it).
- Files within the limits; `useLiveGameBroadcast` was already over the hook limit before this change.
