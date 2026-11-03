# Tasks: PostHog error tracking for the site and the game

- [x] T001 [US1] Provider turns on exception autocapture; test that `posthog.init` gets
      `capture_exceptions: true` and that nothing loads without the key.
- [x] T002 [US2] `postHogServerClient.ts`; `captureServerEvent.ts` uses it (its tests unchanged).
- [x] T003 [US2] `postHogCookieDistinctId.ts` with tests: valid cookie, other key's cookie, broken
      JSON, array header, no header.
- [x] T004 [US2] `captureServerException.ts` with tests: sent with the person and request
      properties, no person without cookie, no send without key, a PostHog failure is logged and
      never thrown, the hook returns before the send.
- [x] T005 [US2] `instrumentation.ts` `onRequestError` calls the sender on the Node runtime only;
      test.
- [x] T006 [US2] `noRawCapture.test.ts` counts `captureException(` as a PostHog call.
- [x] T007 [US3] `@posthog/nextjs-config@1.11.1`; `next.config.ts` wrapped, enabled only with
      `POSTHOG_PERSONAL_API_KEY`, `symbol-set` release mode, release name and version.
- [x] T008 [US3] `deployWebsite.sh` passes `POSTHOG_RELEASE_VERSION=<sha>` as a build variable.
- [x] T009 Gates: `yarn test`, `yarn typecheck`, `yarn lint`, `yarn prettier --check .`, and a
      production build of the site without the key (no upload, no `.map` under `.next/static`).
- [x] T010 Quickstart for the owner: the API key, the deploy, the checks in production.
