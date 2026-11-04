# Feature Specification: Player photos in the Roster and Player Details

**Linear**: RED-99 (https://linear.app/redzonegame/issue/RED-99/fotos-dos-jogadores-no-roster-e-no-player-details)

**Feature Branch**: `lpansarini/red-99-fotos-dos-jogadores-no-roster-e-no-player-details`

**Created**: 2026-11-04

**Status**: Draft

**Input**: User description: "RED-99: Fotos dos jogadores no Roster e no Player Details"

## Original Issue

**RED-99: Fotos dos jogadores no Roster e no Player Details**

Team RedzoneGame · project Modo Carreira · no milestone · label Feature · created 2026-10-28 · no
comments.

> ## Contexto
>
> O dono quer ver a foto de cada jogador no jogo (2026-10-28). Os elencos reais vêm dos arquivos do
> nflverse importados na RED-60 (`roster_2026.csv.gz`, lido em `packages/backend/src/db/realRosters/`).
> Acredito que esse arquivo traz uma coluna `headshot_url` com o link da foto oficial de cada
> jogador, mas ainda não confirmei: confirmar no arquivo antes da spec. A importação não guarda esse
> dado hoje, e a tabela `players` não tem nenhuma referência externa do jogador.
>
> ## Escopo
>
> - Guardar o link da foto de cada jogador numa coluna nova e anulável de `players`, preenchida pela
>   importação de elencos reais. A carga dos jogadores atuais vai numa migration de dados.
> - Mostrar a foto:
>   - na lista do Roster, ao lado do nome;
>   - no cabeçalho do modal Player Details.
> - Sem foto, ou se a imagem não carregar: o número do jogador no lugar, como hoje.
> - Decidir se a imagem é usada direto do site de origem ou copiada para o nosso armazenamento.
>
> ## Ponto a decidir antes
>
> As fotos são imagens da NFL, com direitos de imagem dos jogadores. É um passo além dos nomes e
> logos reais que o jogo já usa. O dono decide se segue antes do lançamento aberto.
>
> ## Pronto quando
>
> - O Roster e o Player Details mostram a foto dos jogadores que a têm, e o número dos que não têm.
> - Uma carreira nova e uma temporada nova mantêm as fotos.
> - Um teste cobre a foto e a falta dela.
>
> ## Design
>
> Telas na página "Carreira" do canvas de design (https://claude.ai/artifact/8RHuzoLMwmMsGKMcNoQbkz),
> no artboard "Fotos dos jogadores". Elas partem do Roster e do Player Details da RED-26, que vem
> antes desta issue.

## Clarifications

### Session 2026-11-04

- Confirmed in `roster_2026.csv.gz` (nflverse release `rosters`): the column `headshot_url` exists
  and is filled on 2987 of 3063 rows (97.5%), pointing at `static.www.nfl.com` (Cloudinary).
- The original image is 3400×2450 px and 3.8 MB; the same address with a Cloudinary transformation
  (`c_thumb,g_face,w_80,h_80`) answers 4 KB, with no referer check and open CORS.
- Decision: use the link as it is, resized by the CDN, and do not copy 3 thousand images into the
  repository. The photos are NFL images: the owner decides whether to ship them before the open
  launch (the game is closed to the public until then); dropping them is deleting the data
  migration's values or the column's reads.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - The Roster shows each player's photo (Priority: P1)

A player opens the Roster. Each row shows the player's photo, round, beside the name; a player with
no photo shows his number in the same round space.

**Independent Test**: render the table with a player who has a photo and one who has not.

**Acceptance Scenarios**:

1. **Given** a player with a photo, **When** the Roster lists him, **Then** his photo shows in a
   40 px circle before his name.
2. **Given** a player with no photo, **When** the Roster lists him, **Then** a 40 px circle with
   his number shows in its place.
3. **Given** a photo that fails to load, **When** the row shows, **Then** it falls back to the
   number circle.

---

### User Story 2 - Player Details shows the photo in its header (Priority: P1)

The Player Details header shows the photo in a 96 px circle where the big number is today; a player
with no photo, or whose photo fails, keeps the number in that circle.

**Acceptance Scenarios**:

1. **Given** a player with a photo, **When** his details open, **Then** the header shows the photo
   beside his name and rating.
2. **Given** a player with no photo, **When** his details open, **Then** the header shows his
   number as today, in the same circle.

---

### User Story 3 - The photos survive careers and seasons, and the demo hides them (Priority: P2)

A new career and a new season keep every player's photo. With the demo league loaded no real photo
shows.

**Acceptance Scenarios**:

1. **Given** the current players in the database, **When** a career starts or a season turns,
   **Then** the players still carry their photo.
2. **Given** the demo league loaded, **When** the Roster shows, **Then** every player shows his
   number (the demo renames the players, a real face would contradict the new name).

---

### Edge Cases

- A rookie the game generates has no photo: his number shows.
- A free agent or a player on another team has his photo in the table like any other.
- The photo's link is not an image or is gone later: the number shows (the browser's error event).
- The dark theme: the circle's background and border follow the theme's tokens.
- The photo is not requested at full size: the circle asks the CDN for a square a bit larger than
  itself (twice its size, for sharp screens).

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: `players` MUST have a nullable column for the photo's link; the league's rows and the
  career's rows read it from `players`.
- **FR-002**: The real-roster import MUST write the roster file's `headshot_url` to that column
  (empty means null), and a data migration MUST fill it for the players in the database.
- **FR-003**: The Roster's list MUST show each player's photo in a 40 px circle before his name, or
  his number in the same circle.
- **FR-004**: The Player Details header MUST show the photo in a 96 px circle, or the number.
- **FR-005**: A photo that fails to load MUST fall back to the number without a broken image.
- **FR-006**: The image MUST be requested already resized by the CDN to twice the circle's size.
- **FR-007**: `yarn db:demo-league` MUST clear every player's photo.
- **FR-008**: A test MUST cover the photo and its absence in the list and in the header, the
  import's column and the demo's clearing.

### Key Entities _(include if feature involves data)_

- **Player** gains `photoUrl`: the link of the player's official photo, or none.

## Measurement _(mandatory)_

None. A presentation of data the game already shows, with no new behavior to count.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: 100% of the players that have a link show a photo in the Roster and in the header, and
  100% of those that do not show their number.
- **SC-002**: At least 97% of the players on the 32 teams carry a link after the data migration
  (the file has it for 97.5% of its rows).
- **SC-003**: With the demo league loaded, 0 players show a photo.

## Assumptions

- The roster file's `headshot_url` is the NFL's official photo; the link stays valid as long as the
  CDN keeps it (the number covers a gone photo).
- The Roster's grid view and the other screens that name a player are out of scope; the issue asks
  for the list and the header.
- Rookies and generated players have no photo.
