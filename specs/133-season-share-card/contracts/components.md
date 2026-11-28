# Contract: Components, hook and copy

`G/` is `packages/website/game/`, `W/` is `packages/website/`.

## Central

### `SeasonShareSection`

`G/components/hq/weekGameCard/components/seasonCompleteView/components/seasonShareSection/seasonShareSection.tsx`
(`'use client'` by its parent tree)

```ts
export interface SeasonShareSectionProps {
  card: OwnSeasonCard | null;
}
```

Rendered by `SeasonCompleteView` between the run line and `StartSeasonAction`, only when the
`seasonCard` prop is not `undefined`. Artboard `CentralSeasonCard` (states before, created,
confirm; desktop 720 px row with a 220 px preview, phone 360 px column with a 326 px preview).

| State   | Shows                                                                                                                                                                                                    |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| before  | heading "Share your season"; "The card shows your username and is public to anyone with its link."; red button "Create card" (busy and disabled while creating)                                          |
| refused | as before, with the action's message under the button (`role="alert"`)                                                                                                                                   |
| created | heading; preview `<img src="/card/<id>/image/square" alt="Your <year> season card">`; the link as text (`<host>/card/<first 5>…<last 4>`); `CardShareControls`; "Delete card" opening `DeleteCardDialog` |

Prop path: `DashboardPage` (`seasonCard`) → `DashboardScreen` → `HqPage` → `HqContent` →
`WeekGameCard` → `SeasonCompleteView` → `SeasonShareSection`. Each type gains
`seasonCard?: OwnSeasonCard | null`.

### `CardShareControls`

`G/components/seasonCard/cardShareControls/cardShareControls.tsx`

```ts
export interface CardShareControlsProps {
  cardId: string;
  year: number;
  place: 'central' | 'card_page';
  labels: {
    downloadSquare: string;
    downloadStory: string;
    copyLink: string;
    copied: string;
    copyFallback: string;
  };
}
```

Two `<a download>` links (square, story) and one button "Copy link". On copy success the button
reads `labels.copied` for 2 seconds; on refusal a read-only `<input>` with the link appears,
focused and selected, labelled `labels.copyFallback`.

### `DeleteCardDialog`

`G/components/seasonCard/deleteCardDialog/deleteCardDialog.tsx` (on `G/components/ui/dialog`)

```ts
export interface DeleteCardDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  isDeleting: boolean;
  failure: string | null;
  labels: { title: string; body: string; cancel: string; confirm: string };
}
```

### `useSeasonCardShare`

`G/hooks/useSeasonCardShare/useSeasonCardShare.ts`

```ts
export function useSeasonCardShare(
  card: { id: string; year: number },
  place: 'central' | 'card_page'
): {
  shareUrl: string; // from window.location.origin
  copyLink: () => Promise<'copied' | 'refused'>; // sends card_shared copy_link on 'copied'
  trackDownload: (format: SeasonCardFormat) => void; // sends card_shared download
  deleteCard: () => Promise<ActionResult<{ deleted: true }>>; // calls deleteSeasonCard({ cardId, place })
  isDeleting: boolean;
};
```

## Public page

### `SeasonCardPage`

`W/components/seasonCardPage/seasonCardPage.tsx` (server component, sync)

```ts
export interface SeasonCardPageProps {
  cardId: string;
  year: number;
  text: SeasonCardText;
  playHref: string;
  isOwner: boolean;
  signedIn: boolean;
}
```

Artboards `SeasonCardPage` (desktop 700 px column, 520 px card) and `SeasonCardPagePhone` (360 px,
card full width, text block padded 20 px). Mounts `CardOpenedEvent` and, when `isOwner`,
`OwnerControls`.

### `OwnerControls`

`W/components/seasonCardPage/components/ownerControls/ownerControls.tsx` (`'use client'`): the
eyebrow "SÓ VOCÊ VÊ ISTO", `CardShareControls` with the Portuguese labels and `place: 'card_page'`,
and "Apagar card" with `DeleteCardDialog` in Portuguese.

### `CardOpenedEvent`

`W/components/seasonCardPage/components/cardOpenedEvent/cardOpenedEvent.tsx` (`'use client'`,
renders `null`): sends `card_link_opened` once on mount.

```ts
export interface CardOpenedEventProps {
  cardId: string;
  isOwner: boolean;
  signedIn: boolean;
}
```

## Copy

English, the game's Central (artboard `CentralSeasonCard`):

| Key            | Text                                                                                                   |
| -------------- | ------------------------------------------------------------------------------------------------------ |
| heading        | Share your season                                                                                      |
| notice         | The card shows your username and is public to anyone with its link.                                    |
| create         | Create card                                                                                            |
| downloadSquare | Download square                                                                                        |
| downloadStory  | Download stories                                                                                       |
| copyLink       | Copy link                                                                                              |
| copied         | Copied                                                                                                 |
| copyFallback   | Copy this link                                                                                         |
| delete         | Delete card                                                                                            |
| deleteTitle    | Delete this card?                                                                                      |
| deleteBody     | The link stops working: anyone who has it sees a page not found. You can create a new card afterwards. |
| cancel         | Cancel                                                                                                 |
| tooMany        | Too many cards today. Try again tomorrow. (the action's message)                                       |
| previewAlt     | Your <year> season card                                                                                |

Portuguese, the public page (artboard `SeasonCardPageView`; the dialog and the copy states have no
artboard and translate the Central's):

| Key            | Text                                                                                                         |
| -------------- | ------------------------------------------------------------------------------------------------------------ |
| signedInAs     | Você entrou como <username>                                                                                  |
| eyebrow        | TEMPORADA <year>                                                                                             |
| lede           | Um card de Redzone Boss, o simulador de futebol americano em que você é GM e head coach.                     |
| play           | Jogar                                                                                                        |
| ownerEyebrow   | SÓ VOCÊ VÊ ISTO                                                                                              |
| downloadSquare | Baixar quadrado                                                                                              |
| downloadStory  | Baixar stories                                                                                               |
| copyLink       | Copiar link                                                                                                  |
| copied         | Link copiado                                                                                                 |
| copyFallback   | Copie este link                                                                                              |
| delete         | Apagar card                                                                                                  |
| deleteTitle    | Apagar este card?                                                                                            |
| deleteBody     | O link para de funcionar: quem tiver o link vê uma página não encontrada. Você pode criar outro card depois. |
| cancel         | Cancelar                                                                                                     |
| footer         | Redzone Boss, jogo independente, sem vínculo com a NFL ou seus times.                                        |
| privacy        | Política de privacidade                                                                                      |
| imageAlt       | Card da temporada <year> de <username>: <result>                                                             |

The game has no Norwegian (or other) locale; nothing else to translate.
