# Contract: `createProspectLink` (Server Action)

File: `packages/website/admin/server/actions/createProspectLink.ts` (`'use server'`).
Database change: `packages/website/admin/server/prospects/assignProspectRef.ts`.
Used by: `ProspectLinkBlock` in the queue card.

## Signature

```ts
export async function createProspectLink(input: {
  id: string;
}): Promise<AdminActionResult<{ ref: string }>>;
```

`AdminActionResult` is the type every admin action returns (`admin/server/actions/types.ts`).

## Input

| Field | Rule       | On failure                              |
| ----- | ---------- | --------------------------------------- |
| `id`  | `z.uuid()` | `{ ok: false, error: 'invalid_input' }` |

## Order of checks (as `adminAction` does for every admin action)

1. `verifyAdmin()`. A player or a visitor gets `{ ok: false, error: 'not_found' }` and nothing is
   read or written. The check comes before the input is parsed.
2. The input is parsed.
3. The prospect is read.

## Answers

| Situation                                        | Answer                                                                                               |
| ------------------------------------------------ | ---------------------------------------------------------------------------------------------------- |
| Approved prospect off X with no `ref`            | `{ ok: true, data: { ref } }`; `ref` stored                                                          |
| Approved prospect off X that already has a `ref` | `{ ok: true, data: { ref } }` with the stored one; nothing written                                   |
| Same call twice, or two admins at once           | both `{ ok: true, data: { ref } }` with the same `ref`; one row written                              |
| Status other than `approved`, or an X prospect   | `{ ok: false, error: 'not_allowed', message: 'Só um prospecto aprovado, fora do X, recebe link.' }`  |
| Unknown id                                       | `{ ok: false, error: 'not_allowed', message: 'Prospecto não encontrado.' }` (as `saveProspectDraft`) |
| Both candidates refused by the unique constraint | `{ ok: false, error: 'failed' }`                                                                     |

On success `adminAction` calls `refresh()`, so the queue and the pipeline read the stored row again.

## Effects

- Writes `partner_prospects.ref` and nothing else. No status change, no history row, no change to
  `dm`.
- Sends no message and posts nothing (FR-005).
- Sends no PostHog event (spec, Measurement).

## Guarantees the tests check

- A stored `ref` never changes.
- The stored `ref` satisfies `refSchema`.
- A `ref` already stored by another prospect, or already carried as a sign-up source, is never
  reused.
