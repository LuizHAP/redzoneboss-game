# Page contract: `/`

The anatomy the build must match, from the design (R1, R2). "Wide" is a viewport of 760 px or more;
"narrow" is below it. Text keys refer to [copy.md](copy.md).

## Order and anchors

| #   | Section   | Anchor      | Background                                           | Padding (wide / narrow)        |
| --- | --------- | ----------- | ---------------------------------------------------- | ------------------------------ |
| 1   | Header    | none        | `rgba(10,3,3,0.94)`, sticky, bottom rule `#2a1313`   | height 68 px                   |
| 2   | Top       | `#top`      | 120 px stripes + red glow from the bottom, `#0f0505` | 96/112 px / 56/64 px, sides 20 |
| 3   | Preview   | `#preview`  | `#0f0505`                                            | 104 px / 64 px                 |
| 4   | Vision    | none        | `#140707`                                            | 104 px / 64 px                 |
| 5   | Features  | `#features` | `#0f0505`                                            | 104 px / 64 px                 |
| 6   | FAQ       | `#faq`      | `#0f0505`                                            | 104 px / 64 px                 |
| 7   | Community | none        | red glow from the top, `#0f0505`                     | 104 px / 64 px                 |
| 8   | Footer    | none        | `#0a0303`, top rule `#2a1313`                        | 28 px 20 px                    |

Sections 2–6 end with a `#2a1313` rule. The signup card carries `#signup`. Anchored sections clear
the sticky header when scrolled to.

## Header

- Wordmark (links to `#top`): "REDZONE" white, then "BOSS" in a `#dc2626` block with 4 px radius
  and a 4 px amber band at the bottom; Oswald 700, 22 px, letter spacing 0.06em, 34 px tall.
- Wide only: links `navPreview` → `#preview`, `navFeatures` → `#features`, FAQ → `#faq`; Oswald
  14 px, letter spacing 0.1em, `#d6c6c6`, white on hover.
- PT/EN switch, always: two 32 px buttons in a `#3a1c1c` bordered box. The current one is red with
  white text; the other is transparent with `#a89494` text.
- Wide only: `navCta` → `#signup`, red, 38 px tall, 8 px radius.
- **Build addition** (R5): while the game is open, the game button sits beside `navCta`, wide only,
  in the outline style.

## Top

- Two columns that wrap below 400 px each (gap 48 px): text, then the signup card.
- Eyebrow with a 28×2 px amber rule; `h1` = `h1a` (white), line break, `h1b` (red); `lede`
  (max 520 px).
- Buttons, 52 px tall:
  - `ctaJoin` → `#signup`, red;
  - `ctaSee` → `#preview`, outline `#4a2a2a`, amber border on hover.
- **Build addition** (R5): while the game is open, the game button replaces `ctaSee`, in its style.
- **Card** (`#signup`): `#1a0a0a`, `#3a1c1c` border, 3 px amber top border, 8 px radius, 28 px
  padding, deep shadow.
  - Form: `suTitle` (Oswald 28 px, uppercase), `suSub`, a name field, an email field, the error
    line, `suBtn` (red, 52 px) and `suLegal`.
  - Fields: labels 12 px `#a89494` with letter spacing 0.1em; inputs 48 px, `#120707`, `#3a1c1c`
    border, amber when focused, `#ef4444` while the email is invalid.
  - Confirmation, which replaces the form and stays: `okEyebrow` (amber), `okTitle` (Oswald 32 px),
    `okBody`, centered.

## Preview

- Eyebrow, `pvTitle`, `pvBody` (max 640 px).
- A frame: full width, ratio 1440:1180, `#3a1c1c` border, 8 px radius, deep shadow. Inside, the
  Central screenshot with `pvAlt` (R8).
- `pvNote` below the frame, 14 px `#a89494`.

## Vision

- Two columns that wrap below 360 px each (gap 40/64 px): eyebrow and `viTitle`; then `vi1` (18 px
  `#d6c6c6`) and `vi2` (Oswald 24 px, white, uppercase, a `#2e1717` rule above).

## Features

- Eyebrow and `ftTitle`.
- Four tiles in a grid that wraps below 260 px each, separated by 1 px `#2e1717` rules, inside an
  8 px rounded `#2e1717` border.
- Each tile is `#1a0a0a` with 28/24 px padding: the number `01`–`04` (Oswald 40 px, red), the title
  (Oswald 22 px, uppercase) and the text (15 px `#c4b2b2`).

## FAQ

- Max 880 px. Title "FAQ".
- Five items, each with a `#2e1717` rule. The question is Barlow 600, 18 px, at least 60 px tall,
  with a 28 px bordered sign box on the right: `+` closed, `–` open in amber.
- The answer is 16 px `#c4b2b2`, with 44 px right padding.
- Only one item is open at a time; the first one starts open (R7).

## Community

- Max 760 px, centered. Eyebrow, `joTitle`, `joBody`.
- Two 52 px buttons: the email address (red) → `mailto:`, and `joInstagram` (outline) → the
  Instagram profile.

## Footer

- A smaller wordmark (Oswald 18 px, 28 px tall, 3 px amber band) and `foot`, 13 px `#a89494`,
  spread apart, wrapping on narrow screens.

## Narrow (below 760 px)

- The header shows the wordmark and the PT/EN switch only.
- `h1` 52 px, `h2` 36 px; padding as in the table.
- The grids stack to one column on their own.
