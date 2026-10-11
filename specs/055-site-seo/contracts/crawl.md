# Crawl contract: what redzoneboss.com serves to search engines

## `/robots.txt` (200)

```text
User-Agent: *
Allow: /
Disallow: /jogar
Disallow: /api/

Sitemap: https://redzoneboss.com/sitemap.xml
```

## `/sitemap.xml` (200)

One `<url>`: `https://redzoneboss.com`, without `lastmod`: a date that changes on every build would tell crawlers nothing.

## Status codes

| Address                                       | Status | Body                         |
| --------------------------------------------- | ------ | ---------------------------- |
| `/`                                           | 200    | the home page, in Portuguese |
| `/jogar`, `/jogar/*` while the game is closed | 404    | the not-found page           |
| any unknown address                           | 404    | the not-found page           |

## `/` head

- `<html lang="pt-BR">`.
- `<title>`: Redzone Boss - O Simulador de Estratégia do Futebol Americano.
- `<meta name="description">`: the design's Portuguese lede.
- `<link rel="canonical" href="https://redzoneboss.com">`.
- `<meta name="robots" content="index, follow">`, plus the existing googleBot rules and the Google
  verification tag.
- Open Graph:
  - `og:type` website, `og:locale` pt_BR, `og:url` https://redzoneboss.com, `og:site_name`
    Redzone Boss, title and description as above;
  - `og:image` once the Claude Design share image exists (R10).
- Twitter: `summary_large_image` with the same title, description and image.
- Two `<script type="application/ld+json">` in the served HTML: `Organization` (name, url, email,
  sameAs Instagram, contactPoint) and `WebSite` (name, url, the Portuguese description).
- Icons: `icon` and `apple-touch-icon` from the new brand (R10); no link to `/logo.png`.
