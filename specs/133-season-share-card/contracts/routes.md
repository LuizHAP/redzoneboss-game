# Contract: Routes, the proxy and the page's metadata

`<id>` is a card id: 22 characters of `[A-Za-z0-9_-]` (`isSeasonCardId`). `<site>` is
`SITE_CONFIG.url` (`https://redzoneboss.com` in production).

## `GET /card/<id>/image/<format>`

File: `packages/website/app/card/[cardId]/image/[format]/route.ts` (Node runtime).

```ts
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ cardId: string; format: string }> }
): Promise<Response>; // → answerSeasonCardImage(cardId, format)
```

`answerSeasonCardImage(cardId: string, format: string): Promise<Response>` in
`packages/website/game/server/seasonCard/answerSeasonCardImage.ts`.

| Request                                                  | Status | Body          | Headers                                                                                              |
| -------------------------------------------------------- | ------ | ------------- | ---------------------------------------------------------------------------------------------------- |
| live card, `format=square`                               | 200    | PNG 1080×1080 | `content-type: image/png`, `cache-control: public, max-age=0, s-maxage=300`, `x-robots-tag: noindex` |
| live card, `format=story`                                | 200    | PNG 1080×1920 | same                                                                                                 |
| malformed id, unknown id, deleted id, any other `format` | 404    | empty         | `cache-control: no-store`                                                                            |

Byte ceiling: under 1 MB for either size (FR-026). No session is read; the image is public to
anyone with the id. A request with a query string answers `308` to the same address without it, so
the CDN keeps one copy per id and format.

## `GET /card/<id>`

Files: `packages/website/app/card/layout.tsx`, `packages/website/app/card/[cardId]/page.tsx`.

**Before the page (proxy)**: `proxy.ts` matcher gains `'/card/:cardId'`:

```ts
export const config = {
  matcher: ['/play', '/play/:path*', '/admin', '/admin/:path*', '/card/:cardId'],
};
```

| Request to `/card/<x>`                        | Proxy answer                                                                                           |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `isSeasonCardId(x)` and `seasonCardExists(x)` | `NextResponse.next()` with `X-Robots-Tag: noindex, nofollow`, whatever the game's flag and the session |
| the existence read takes over 2 s or fails    | `NextResponse.next()`: the page reads the card and answers not-found itself                            |
| otherwise (malformed, unknown, deleted)       | `NextResponse.rewrite(new URL('/404', request.url), { status: 404 })`                                  |
| a Server Action POST to a card that exists    | `next()` (the owner's delete)                                                                          |

**The page** (200), in Portuguese, the visitor's view:

- header: the site's `Wordmark` linking to `/`; for the owner also "Você entrou como <username>";
- the square card: `<img src="/card/<id>/image/square" width="1080" height="1080" alt="Card da temporada <year> de <username>: <result>">`, scaled to the column;
- eyebrow "TEMPORADA <year>"; `h1` = `text.headline`; the line "Um card de Redzone Boss, o
  simulador de futebol americano em que você é GM e head coach.";
- "Jogar": `href` = `/play?utm_source=card&utm_medium=share&utm_campaign=season-<year>` when
  `isGameOpen()`, else `/?utm_source=card&utm_medium=share&utm_campaign=season-<year>`;
- owner only: "SÓ VOCÊ VÊ ISTO", "Baixar quadrado", "Baixar stories", "Copiar link", "Apagar card"
  (contracts/components.md);
- footer: "Redzone Boss, jogo independente, sem vínculo com a NFL ou seus times." and the link
  "Política de privacidade" → `/privacy`.

Never in the HTML: the owner's account id, any email, any name but the username, a team nickname,
logo or official colour.

**Mounted by the layout**: `AccountOriginCapture` (once), `PostHogProvider` with
`PostHogPageView`, `SiteShell`, `Suspense` around the children. The page mounts `CardOpenedEvent`
(contracts/events.md).

**`generateMetadata({ params })`** for a live card:

```ts
{
  title: text.metaTitle,                         // "mestre_do_blitz · Temporada 2027 · Redzone Boss"
  description: text.metaDescription,             // "Campeão, campanha 12-4-1. Um card de Redzone Boss."
  alternates: { canonical: `/card/${id}` },
  robots: { index: false, follow: false },
  openGraph: {
    type: 'website',
    locale: 'pt_BR',
    siteName: 'Redzone Boss',
    url: `${SITE_CONFIG.url}/card/${id}`,          // no UTM values
    title: text.metaTitle,
    description: text.metaDescription,
    images: [{ url: `/card/${id}/image/square`, width: 1080, height: 1080, type: 'image/png', alt }],
  },
  twitter: {
    card: 'summary_large_image',
    title: text.metaTitle,
    description: text.metaDescription,
    images: [`/card/${id}/image/square`],
  },
}
```

`metadataBase` (root layout) makes the image URLs absolute. For a card deleted after the proxy
passed, `generateMetadata` and the page call `notFound()`.

## The shared link (FR-014)

```text
<origin>/card/<id>?utm_source=card&utm_medium=share&utm_campaign=season-<year>
```

`<origin>` is `window.location.origin` where "Copy link" is clicked (research R17).

## Unchanged

`/robots.txt` (no disallow for `/card`), `/sitemap.xml` (no `/card` entry), the `/play` and
`/admin` gates.
