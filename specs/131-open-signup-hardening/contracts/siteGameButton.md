# Contract: the site's game button as the primary action

Boards: "Home · Jogar em destaque (RED-131)" (1440 px) and "Home · Jogar em destaque, celular" (390 px).
Labels from `siteCopyPtBr` (unchanged): `playGame` "Jogar", `continueGame` "Continuar", `navCta`
"RECEBER NOVIDADES", `ctaJoin` "ENTRAR NA LISTA", `ctaSee` "VER O JOGO" (all rendered upper-case).

## `GameButtonSlot({ placement, secondary?, closed? })`

- Game open (`readGameButtonState()` not null): `<GameButton …/>` then `secondary`.
- Game closed: `closed`.

## `GameButton({ hasSession, placement })` (client component)

- `href="/play"`, `siteButtonVariants({ tone: 'red' })`, Oswald upper-case.
- `header`: `inline-flex h-[38px] px-4 font-semibold`, visible at every width.
- `top`: `h-[52px] px-[26px] text-[17px] font-semibold tracking-[0.12em]`.
- On click: `trackEvent('link_clicked', { from_page: pathname, to_page: '/play', link_url: '/play',
link_target: placement, link_text: 'Jogar' | 'Continuar' })`, then the normal link navigation.

## Header (`siteHeader.tsx`)

| State  | ≥ 760 px                                                          | < 760 px             |
| ------ | ----------------------------------------------------------------- | -------------------- |
| open   | red game button, then outline "RECEBER NOVIDADES" (`font-medium`) | red game button only |
| closed | red "RECEBER NOVIDADES" (as today)                                | nothing (as today)   |

Suspense fallback: the closed layout.

## Top section (`topSection.tsx`)

| State  | Buttons, in order                                                                        |
| ------ | ---------------------------------------------------------------------------------------- |
| open   | red game button (`px-[26px]`, semibold), outline "ENTRAR NA LISTA" (`px-[22px]`, medium) |
| closed | red "ENTRAR NA LISTA", outline "VER O JOGO" (as today)                                   |

Suspense fallback: the closed layout. "ENTRAR NA LISTA" keeps `href="#signup"`, "VER O JOGO"
`href="#preview"`.
