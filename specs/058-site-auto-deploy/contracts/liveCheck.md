# Contract: the live check

`node packages/website/scripts/checkLiveSite/checkLiveSite.ts <baseUrl>`, for example
`https://redzoneboss.com`.

## Addresses and expected answers

From RED-55's crawl contract (`specs/055-site-seo/contracts/crawl.md`):

| Address        | Expected |
| -------------- | -------- |
| `/`            | 200      |
| `/robots.txt`  | 200      |
| `/sitemap.xml` | 200      |
| `/nao-existe`  | 404      |

`/jogar` is not checked: its answer follows the game's release flag.

## Behavior

- One `GET` per address, without following redirects (a 3xx is a wrong answer).
- Each address is tried up to 3 times, 5 seconds apart, while it answers wrong or fails to
  connect.
- The addresses are checked independently; one failing does not stop the others.

## Output and exit code

- One line per address: `ok   200 /robots.txt`, or
  `FAIL 308 /robots.txt (expected 200)` / `FAIL error /sitemap.xml (expected 200): <reason>`.
- Exit 0 when all four match, 1 otherwise, 2 when the base URL argument is missing or invalid.

## Module interface (for the test)

`checkLiveSite(baseUrl, options?)` resolves to the list of results (`path`, `expected`, `status`
or `error`, `ok`). `options` accepts `fetch`, `wait` and `attempts`, so the test runs without the
network or real delays.
