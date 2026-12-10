# Contract: the `conv.js` tag and the one module that assumes it

The panel's snippet is the contract; `conv.js` itself is unpublished. What follows is its behaviour as
read on 2026-12-07 (824 bytes), re-read by T002 before the build.

## The two tags

Plain, added when the address of a page has a valid `mvd_cid`:

```html
<script
  src="https://mamaevireidev.com.br/conv.js"
  data-k="<NEXT_PUBLIC_OLIMPO_CONVERSION_TOKEN>"
  async
></script>
```

Conversion, added in the game for a new account (inside the 24 hours) with a kept id or an id in the
address:

```html
<script
  src="https://mamaevireidev.com.br/conv.js"
  data-k="<NEXT_PUBLIC_OLIMPO_CONVERSION_TOKEN>"
  data-evento="cadastro"
  async
></script>
```

Both are real `script` elements appended to `document.head` by `loadMvdScript`, because `conv.js`
reads `document.currentScript`. Never `data-valor`; never another `data-evento`.

## What `conv.js` does (observed)

| Situation                                     | Behaviour                                                                                                                 |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| address has `mvd_cid` of 16 letters or digits | saves it in `localStorage` `mvd_cid` and in cookie `mvd_cid` (`Path=/`, 30 days, `SameSite=Lax`)                          |
| tag has `data-evento` and `data-k`            | takes the id from the address, then `localStorage`, then the cookie                                                       |
| conversion with no id                         | nothing                                                                                                                   |
| conversion with an id                         | no-cors `GET https://mamaevireidev.com.br/api/conv?k=<key>&cid=<id>&evento=cadastro&valor=0&via=js`, issued while it runs |
| the same (cid, event) twice                   | Hermes counts it once                                                                                                     |

## `lib/mvd/loadMvdScript.ts`

```ts
// lib/mvd/types.ts
export interface MvdScriptOptions {
  key: string;
  event?: 'cadastro'; // absent: the plain tag
  onLoad?: () => void; // the script's `load` event only; `error` is ignored
}

// lib/mvd/loadMvdScript.ts
export function loadMvdScript(options: MvdScriptOptions): void;
```

- Returns without adding anything when a script with the same `src` and the same presence of
  `data-evento` is already in the document.
- The plain tag already in the page does not stop the conversion tag (FR-006).
- Adds `src`, `async = true`, `data-k`, and `data-evento` only when `event` is given.
- No retry, no timeout, no throw when the network or an ad blocker stops the script (FR-011).

## `lib/mvd/mvdConfig.ts`

```ts
export const MVD_SCRIPT_SRC = 'https://mamaevireidev.com.br/conv.js';
export const MVD_CID_PARAM = 'mvd_cid';
export const MVD_CONVERSION_EVENT = 'cadastro';
export function mvdKey(): string | null; // NEXT_PUBLIC_OLIMPO_CONVERSION_TOKEN, null when unset or empty
```

## `lib/mvd/keptMvdId.ts` (the assumption, isolated)

```ts
export function hasKeptMvdId(): boolean; // localStorage or cookie `mvd_cid` holds a valid id
export function forgetKeptMvdId(): void; // removes both; never throws
export function wasMvdConversionSent(): boolean; // localStorage `rzb_mvd_conversion_sent` is set
export function rememberMvdConversionSent(): void; // sets it to '1'; never throws
```

| Case                                        | `hasKeptMvdId()` |
| ------------------------------------------- | ---------------- |
| cookie `mvd_cid=AbCd1234EfGh5678`           | `true`           |
| `localStorage.mvd_cid = 'AbCd1234EfGh5678'` | `true`           |
| a value that is not 16 letters or digits    | `false`          |
| neither present                             | `false`          |
| `localStorage` throws (blocked)             | cookie decides   |

`forgetKeptMvdId()` calls `localStorage.removeItem('mvd_cid')` and sets
`mvd_cid=; Path=/; Max-Age=0; SameSite=Lax`, each in its own `try`.

## `lib/mvd/readMvdCidFromSearch.ts` and `isMvdCid.ts`

```ts
export function isMvdCid(value: unknown): value is string; // /^[A-Za-z0-9]{16}$/
export function readMvdCidFromSearch(search: string): string | null;
```

| `search`                                             | Result             |
| ---------------------------------------------------- | ------------------ |
| `?mvd_cid=AbCd1234EfGh5678&utm_source=mvd`           | `AbCd1234EfGh5678` |
| `?mvd_cid=abc`                                       | `null`             |
| `?mvd_cid=AbCd1234EfGh5678X` (17), 15 characters     | `null`             |
| `?mvd_cid=AbCd1234EfGh567%3C`, with a space          | `null`             |
| `?mvd_cid=AbCd1234EfGh5678&mvd_cid=ZzZz9999YyYy0000` | `null` (twice)     |
| ``(empty),`?code=x&returnUrl=%2Fplay`                | `null`             |

## `components/mvdIdCapture/mvdIdCapture.tsx`

```tsx
export function MvdIdCapture(): null; // client, no props, mounted once in app/layout.tsx
```

On mount, in order: `mvdKey() === null` returns, touching nothing; GPC on removes a kept id and
returns; `readMvdCidFromSearch(window.location.search) === null` returns; else
`loadMvdScript({ key })`.

## `game/components/mvdConversion/mvdConversion.tsx`

```tsx
export function MvdConversion(): null; // client, no props, mounted by PlayerGameShell when due
```

On mount, in order: no key returns; GPC on removes a kept id and returns; no kept id and none in the
address returns; a conversion already sent from this browser removes the kept id and returns (an
address that carries the id again, and the plain tag that keeps it again, must not send it twice);
else
`loadMvdScript({ key, event: 'cadastro', onLoad: () => { forgetKeptMvdId(); rememberMvdConversionSent(); trackEvent('mvd_conversion_sent'); } })`.
