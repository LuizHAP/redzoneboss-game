# Quickstart: AI Teams Stay Under the Salary Cap After the Draft

How to check this fix by hand. Everything runs in the league package's test suite; no dev server, no local Supabase.

## 1. The rule's unit test

```bash
yarn workspace @endzone/league run test src/testing/capOveragesForTest.test.ts
```

Expected: every case passes. A carried veteran-minimum overage and an own player re-signed at the minimum are accepted. A non-minimum overage is flagged. A raise or a trade ends the exception.

## 2. The carried overage, reproduced

```bash
yarn workspace @endzone/league run test src/services/draft/capCarryOver.test.ts
```

Expected: it passes, and at least one AI team entered the second draft over the cap (the test asserts it).

## 3. The multi-career test and its replay

```bash
yarn workspace @endzone/league run test src/services/draft/requiredPositionsAfterDraft.test.ts
```

Expected: it passes, as before, in roughly the same time (SC-004).

To check the replay (User Story 2), lower the cap check on purpose in a scratch copy, for example by passing `cap - 50_000_000` to `capOverages`. Run the test and copy the `replay: CAREER_SEED=<n> ...` line it prints. Run that command twice. Both runs must list the same teams and amounts. Then undo the change.

## 4. Revert check (constitution II)

Make `minimumSigningsAfterDraft` return only the current draft's newcomers: ignore `previous`, and ignore salary changes. Then run steps 1 and 2.

Expected: both fail. Step 1 fails on the carried and own re-sign cases, and step 2 reports the AI teams over the cap. Restore the helper, and both pass again.

## 5. Stress replay (SC-002, throwaway)

The research probe (R0) sets every AI payroll to the cap before each draft. Run 8 seeded careers × 5 drafts with the new rule: 0 overages. The probe is not committed. Its result is recorded in `tasks.md`.
