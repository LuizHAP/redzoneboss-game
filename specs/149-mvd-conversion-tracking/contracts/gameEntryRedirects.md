# Contract: what `/play` carries and when

## The entry page

`app/play/page.tsx` (`GameEntryPage`) reads `searchParams` as `{ returnUrl?, mvd_cid? }`, each
`string | string[]`.

```ts
// game/server/mvd/mvdCidToCarry.ts
export async function mvdCidToCarry(raw: string | string[] | undefined): Promise<string | null>;

// lib/mvd/appendMvdCid.ts
export function appendMvdCid(path: string, cid: string): string;
```

`mvdCidToCarry` answers the id only when all hold: `mvdKey() !== null`, the request does not send
`Sec-GPC: 1`, and `raw` is a single string that `isMvdCid` accepts. Otherwise `null`. An array (the
parameter twice) is `null`.

`appendMvdCid(path, cid)` resolves `path` against a fixed base, sets `mvd_cid` (replacing one the path
had), and returns `pathname + search + hash`. Other query values and the hash are kept.

## Redirects

With `cid !== null`, every target below gets `mvd_cid=<cid>` appended; with `null`, the targets are
today's, byte for byte.

| Case                                               | Target today                     | With a carried id                                   |
| -------------------------------------------------- | -------------------------------- | --------------------------------------------------- |
| no session                                         | `/play/login`                    | `/play/login?mvd_cid=<cid>`                         |
| may not play (closed game, not invited, not admin) | `/maintenance`                   | `/maintenance?mvd_cid=<cid>`                        |
| username not chosen, no `returnUrl`                | `/play/username`                 | `/play/username?mvd_cid=<cid>`                      |
| username not chosen, valid `returnUrl`             | `/play/username?returnUrl=<url>` | `/play/username?returnUrl=<url>&mvd_cid=<cid>`      |
| valid `returnUrl`                                  | `<returnUrl>`                    | `<returnUrl>` with `mvd_cid` added to its own query |
| no career                                          | `/play/franchise`                | `/play/franchise?mvd_cid=<cid>`                     |
| career                                             | `/play/dashboard`                | `/play/dashboard?mvd_cid=<cid>`                     |

Not carried: any value other than a valid `mvd_cid`; the id when the key is unset; the id when GPC is
on. The closed game's rewrite in `proxy.ts` is not touched: it keeps the address as it came.

## Server decisions for the conversion

```ts
// game/server/mvd/newAccountWindow.ts
export const MVD_CONVERSION_WINDOW_MS: number; // 24 hours
export function isWithinNewAccountWindow(signupCountedAt: Date, now?: Date): boolean;

// game/server/mvd/isMvdConversionDue.ts
export async function isMvdConversionDue(
  player: Pick<VerifiedPlayer, 'signupCountedAt'>
): Promise<boolean>;
```

`isMvdConversionDue` is true only when `mvdKey() !== null`, the request does not send `Sec-GPC: 1`,
and `isWithinNewAccountWindow(player.signupCountedAt)`.

`PlayerGameShell` renders, in order: `AccountOriginCapture`, `GameShell`, and `MvdConversion` only
when `player !== null` and `isMvdConversionDue(player)`.

## `VerifiedPlayer`

`signupCountedAt: Date` is added (`data-model.md`). No other contract of the session changes.
