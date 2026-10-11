# Feature Specification: The Site, Found by Search Engines

**Linear**: RED-55 (https://linear.app/redzonegame/issue/RED-55/seo-do-site-redzonebosscom-skills-de-seo-no-projeto-e-correcoes)

**Feature Branch**: `lpansarini/red-55-seo-do-site-redzonebosscom-skills-de-seo-no-projeto-e`

**Created**: 2026-10-10

**Status**: Draft

**Input**: User description: "Linear RED-55, SEO do site (redzoneboss.com), started with
/start-issue on 2026-10-10. The user asked to prioritize SEO (priority High), to bring the synchr
website's SEO skill pack into this project, and, in a comment the same day, to recreate the logo or
prepare a Claude Design prompt for it."

## Original Issue

**RED-55: SEO do site (redzoneboss.com): skills de SEO no projeto e correções técnicas**

Team RedzoneGame · no project · no milestone · label Improvement · priority High · related to
RED-54 and RED-46

> ## Contexto
>
> Com o novo design no ar (RED-54, deploy de 2026-10-10), o próximo passo do site é ser
> encontrado. O repositório do site da synchr (`~/Documents/Projetos/synchr/website/.claude/skills`)
> tem um pacote de 14 skills de SEO genéricas (não citam a synchr):
>
> - `site-audit-orchestrator` (entrada) e `seo-growth-stage-strategy`;
> - `technical-seo-audit`, `indexing-crawl-health-audit`, `site-migration-safety`;
> - `page-quality-audit`, `duplicate-intent-audit`, `internal-linking-audit`,
>   `ctr-snippet-optimization`;
> - `content-creation-standards`, `content-opportunity-discovery`;
> - `measurement-discipline`, `seo-health-monitoring`, `traffic-drop-diagnosis`.
>
> ## Escopo
>
> 1. Trazer essas 14 skills para `.claude/skills/` deste repositório, versionadas.
> 2. Rodar a auditoria (`site-audit-orchestrator`, começando por `seo-growth-stage-strategy`) em
>    redzoneboss.com e guardar o relatório na spec.
> 3. Corrigir o que a auditoria apontar no site. Achados de uma checagem em 2026-10-10:
>    - `robots.txt` e `sitemap.xml` respondem 404;
>    - `/jogar` mostra a página de não encontrado mas responde **200** (soft 404): o `proxy.ts` da
>      RED-46 reescreve para `/404` sem status 404;
>    - sem `<link rel="canonical">`;
>    - o JSON-LD (Organization e WebSite) vem por `next/script` e não está no HTML do servidor, só
>      no payload do cliente;
>    - uma URL com dois idiomas, escolhidos por `Accept-Language`/cookie: o Googlebot em geral não
>      manda `Accept-Language`, então tende a indexar só o inglês; o `<html lang>` é sempre
>      `pt-BR`;
>    - sem `og:image`/`twitter:image` (o cartão de compartilhamento sai sem imagem);
>    - a `description` ainda é o texto antigo (`SITE_CONFIG.description`), não o do novo design;
>    - o padrão de `SITE_CONFIG.url` é `https://redzonebossgame.com`, domínio que não responde (em
>      produção a variável `NEXT_PUBLIC_SITE_URL` cobre).
>
> ## Perguntas em aberto (resposta proposta entre parênteses)
>
> 1. **Idioma por URL**: separar as línguas em endereços próprios? (Sim: `/` em português e `/en`
>    em inglês, com `hreflang` e `x-default`; o seletor PT/EN vira link entre as duas.)
> 2. **Imagem de compartilhamento**: qual? (Gerada com `next/og` a partir da logo e do título, uma
>    por idioma.)
> 3. **Search Console e Bing Webmaster**: quem envia o sitemap? (Você, depois do deploy; a
>    verificação do Google já está no `<head>`.)
>
> ## Pronto quando
>
> - As 14 skills estão em `.claude/skills/` e o relatório da auditoria está na spec.
> - `robots.txt` e `sitemap.xml` respondem 200; `/jogar` fechado responde 404.
> - A home tem `canonical`, JSON-LD no HTML, `og:image` e o idioma certo em `<html lang>` e
>   `hreflang`, conforme a decisão da pergunta 1.
> - Testes, typecheck, lint e build passam; o site no ar é conferido depois do deploy.

Comment that changed the scope (2026-10-10, verbatim):

> Escopo ampliado em 2026-10-10, a pedido: o logo entra nesta issue.
>
> O logo de hoje (`public/logo.png`, capacete com gráficos de barras e letras com efeito de falha)
> é o antigo e não combina com o design novo. Ele ainda é o favicon do site (`app/favicon.ico`) e o
> ícone e a imagem de compartilhamento de `/jogar`. O design do Claude Design só tem o wordmark em
> texto (REDZONE em branco e BOSS num bloco vermelho com faixa âmbar), sem um ícone quadrado.
>
> - Recriar o wordmark em SVG, fiel ao design, para usar na imagem de compartilhamento e onde
>   precisar de arquivo.
> - Pedir ao Claude Design um ícone quadrado (favicon de 16 a 48 px, ícone de 180 e 512 px, avatar
>   das redes) e as variações do logo, com o prompt preparado nesta issue. Enquanto ele não existir,
>   decidir se entra um ícone provisório derivado do wordmark.
> - Trocar o favicon, os ícones e a imagem de compartilhamento do site pelos novos. O logo no
>   header do jogo fica com a RED-43.

Second comment that changed the scope (2026-10-10, verbatim):

> Escopo ampliado em 2026-10-10, a pedido: o print da Central na prévia do site (no ar desde a
> RED-54) mostra marcas da NFL, com Green Bay Packers, Lambeau Field, NFC North, as siglas e as
> cores de times reais, além do jogador "S. Vea". Até a liga fictícia (RED-57), o print fica no
> site com essas marcas cobertas: nomes, siglas e cores de times, estádio, conferência e divisão,
> e nomes de jogadores.

Third comment that changed the scope (2026-10-10, verbatim):

> Escopo ampliado em 2026-10-10, a pedido, a partir da auditoria (`specs/055-site-seo/audit.md`):
>
> - uma página de não encontrado em português, no visual do site e com link para a home, para
>   qualquer endereço inexistente e para o `/jogar` fechado (hoje é a padrão do Next, em inglês);
> - a home sai pronta do build, e só o botão do jogo espera a flag (hoje a página inteira espera a
>   leitura da flag no Supabase, e o Lighthouse mobile dá LCP de 7,1 s);
> - o logo nos dados estruturados (Organization), quando o ícone do Claude Design existir.

## Clarifications

### Session 2026-10-10

Decided by the user when the issue was started:

- Q: Should each language get its own address? → A: no; the site is in Portuguese only. The
  English text and the PT/EN switch leave the site (the RED-54 language cookie with them).
- Q: The square icon: wait for an icon designed in Claude Design, or ship an interim one? → A:
  wait for Claude Design. The user runs the prompt in `logo-prompt.md` and approves an icon; if it
  is not ready by the pull request, an interim icon made from the BOSS block goes in.
- Q: The share image? → A: the one Claude Design exports from the same prompt (1200 × 630), not
  one generated by the site.
- Q: The preview screenshot shows NFL marks (found by the RED-56 research). What now? → A: cover
  the marks in the screenshot until the fictional league (RED-57) allows a clean one.
- Q: Which audit findings join this issue? → A: a Portuguese not-found page, a home page served
  ready from the build with only the game button waiting, and the logo in the Organization data;
  the keywords meta stays as it is, and the rest goes to later issues (audit.md).
- Q: Which of Claude Design's icons goes on the site (2026-10-11)? → A: the ball chevron (the
  white ball with amber laces on the red square), not the recommended Red Zone stripes. The
  design's lockups carry the Red Zone icon, so they stay out; the site uses the wordmark alone.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - A search engine can crawl and understand the site (Priority: P1)

A search engine visits redzoneboss.com. It finds the crawling rules and a list of the site's public
pages. Each page names its own preferred address, carries the project's structured data in its
HTML, and answers with the right status: the closed game answers "not found", not "OK".

**Why this priority**: nothing else in SEO works while the basics are missing; today `robots.txt`
and the sitemap do not exist and the closed game is a soft 404.

**Independent Test**: request `robots.txt`, the sitemap, the home page and `/jogar` from the live
site and check status codes, contents and the page's head.

**Acceptance Scenarios**:

1. **Given** the live site, **When** a crawler asks for `robots.txt` and the sitemap, **Then** both
   exist, the rules point to the sitemap, and the sitemap lists every public page.
2. **Given** the game is closed, **When** anyone asks for `/jogar` or any address under it,
   **Then** the answer is the not-found page with a "not found" status.
3. **Given** the home page, **When** its HTML is read without running scripts, **Then** it holds a
   canonical address on redzoneboss.com and the Organization and WebSite structured data.

---

### User Story 2 - Searchers and visitors get one site, in Portuguese (Priority: P1)

Everyone who opens redzoneboss.com, people and search engines alike, gets the same page in
Portuguese, declared as Portuguese. There is no second language to split the index or confuse the
crawler.

**Why this priority**: the audience is Brazilian, and today a crawler that sends no language gets
the English text, so the Portuguese page may never be indexed.

**Independent Test**: fetch the home page with no language header, with an English one and with
the old language cookie, and check its language and text.

**Acceptance Scenarios**:

1. **Given** any visitor or crawler, whatever language their browser asks for, **When** they open
   the home page, **Then** they get the Portuguese text, with the page declared as Portuguese.
2. **Given** the header, **When** a visitor looks for a language switch, **Then** there is none.
3. **Given** a browser that still holds the old language cookie set to English, **When** it opens
   the home page, **Then** it gets Portuguese.

---

### User Story 3 - A shared link shows the brand (Priority: P2)

Someone shares redzoneboss.com on X, WhatsApp or anywhere that previews links. The preview shows a
proper image with the brand and the headline. The browser tab and the
phone's home screen show the new brand's icon, not the old helmet logo.

**Why this priority**: the launch plan (RED-56) relies on shared links; today the preview has no
image and the icon is the old logo.

**Independent Test**: run the home page through a link-preview checker, and look at the tab icon
and the home-screen icon.

**Acceptance Scenarios**:

1. **Given** the home page, **When** a link-preview tool reads it, **Then** it shows the Claude
   Design share image with the wordmark and the headline, plus the title and description.
2. **Given** any page of the site, **When** a browser shows the tab or a phone saves it to the home
   screen, **Then** the icon is the new brand's, legible at 16 px.

The icon and the share image come from Claude Design (Clarifications): the user runs
`logo-prompt.md` and exports them.

---

### User Story 4 - The project keeps SEO skills and an audit to work from (Priority: P2)

The developer can ask for an SEO audit, a monitoring check or a content review inside this
repository, with the same skill pack used on the synchr site, and finds the first audit's report
next to this spec.

**Why this priority**: it makes SEO a repeatable practice instead of a one-off fix, but it does not
change what visitors see.

**Independent Test**: list the repository's skills and open the audit report.

**Acceptance Scenarios**:

1. **Given** the repository, **When** the developer lists its skills, **Then** the 14 SEO skills
   are there, versioned, with the same content as the synchr pack.
2. **Given** this feature's folder, **When** the developer opens the audit report, **Then** each
   finding is marked as fixed here, moved to a later issue, or deliberately left, with the reason.

---

### Edge Cases

- A browser that saved the English choice under RED-54: the cookie is ignored and the page is in
  Portuguese.
- An old address or a mistyped one: a real "not found" status, never a page that pretends to be OK.
- The game opens later: `/jogar` stops answering "not found", and it still never enters the sitemap
  or the index (its pages are marked not for indexing).
- Social networks cache previews: a changed image may need the network's preview tool to refresh.
- The audit finds something large (content, new pages): it becomes a later issue, not scope here.

## Requirements _(mandatory)_

### Functional Requirements

**Skills and audit**

- **FR-001**: The repository MUST hold the 14 SEO skills from the synchr website pack, versioned,
  with their content unchanged.
- **FR-002**: An audit of the live site, run with those skills, MUST be stored with this feature;
  each finding MUST be marked fixed here, moved to a named later issue, or left on purpose with a
  reason.

**Crawling and indexing**

- **FR-003**: The site MUST publish crawling rules that allow the public pages, keep the game area
  out of the index, and point to the sitemap.
- **FR-004**: The site MUST publish a sitemap listing every public page.
- **FR-005**: While the game is closed, every address under `/jogar` MUST answer with a "not found"
  status, not only a not-found page.
- **FR-006**: Every public page MUST declare its canonical address on the production domain.
- **FR-007**: The Organization and WebSite structured data MUST be in the page's HTML as served,
  readable without running scripts, and valid.
- **FR-008**: The site's default address MUST be the real domain (redzoneboss.com), so no page or
  data points to a domain that does not answer.

**Language**

- **FR-009**: The site MUST be in Portuguese only, for every visitor and crawler, declared as
  Portuguese; the English text, the PT/EN switch and the language cookie leave the site.
- **FR-010**: The page title and description MUST be in Portuguese and follow the new design's
  copy.

**Brand**

- **FR-011**: The design's wordmark MUST exist as a vector file faithful to the design (letterforms,
  red block, amber band).
- **FR-012**: The site's tab icon, home-screen icons and the game area's icon MUST use the icon the
  user approves from Claude Design (an interim one from the BOSS block if it is not ready by the
  pull request); the old helmet logo leaves the site's icons and share images.
- **FR-013**: The home page MUST use the Claude Design share image, with the matching title and
  description for link previews.
- **FR-014**: A ready-to-use prompt for Claude Design to create the icon and the logo variations
  MUST be stored with this feature.
- **FR-020**: Every "not found" answer, the closed game included, MUST show a Portuguese page in
  the site's look with a link to the home page, and keep the "not found" status.
- **FR-021**: The home page's content MUST be served ready, without waiting for the game's flag or
  the visitor's session; only the game button's two places wait for them, and while they wait the
  page shows what it shows with the game closed.
- **FR-022**: The Organization structured data MUST include the brand's logo once the icon exists.
- **FR-019**: The site's preview screenshot MUST show no NFL mark: team names, abbreviations and
  colors, stadium, conference and division names, and player names are covered until RED-57
  provides a clean screenshot.

**What stays**

- **FR-015**: The page MUST look and behave as after RED-54, apart from the language switch leaving
  the header and the icons.
- **FR-016**: The game under `/jogar` MUST not change apart from the closed-game status (FR-005)
  and its tab icon (FR-012); the game header's logo is RED-43.
- **FR-017**: Install, build, tests, type check, lint and format check MUST pass, with no test
  assertion loosened and no lint exemption added.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: On the live site, the crawling rules and the sitemap answer "OK", and every address
  under `/jogar` answers "not found" while the game is closed.
- **SC-002**: Google's rich-results check reads the home page's structured data with 0 errors.
- **SC-003**: Fetched with no language header, an English one, or the old English cookie, the home
  page returns Portuguese, declared as Portuguese.
- **SC-004**: A link-preview check of the home page shows the image, the title and the description.
- **SC-005**: A standard search-engine audit of the home page scores 95 or more for SEO.
- **SC-006**: The tab icon is recognizable at 16 px, and no page of the site uses the old logo as
  its icon or share image.
- **SC-007**: No team name, abbreviation, stadium, conference or real player's name can be read in
  any image the site serves.

## Assumptions

- The audit follows the skill pack's own order: growth stage first, then the technical and
  indexing checks; for a new, small site the pack advises against heavy optimization, so this
  feature fixes the technical basics and moves content work to later issues.
- The page description uses the design's Portuguese lede (already approved copy in RED-54).
- Submitting the sitemap to Google Search Console and Bing Webmaster Tools is the user's step after
  the deploy; Google's verification tag is already in the page.
- The skills are copied as they are; adapting them to this project is a later choice.
- The marketing plan (X posts, partners, community channel) is RED-56.
- The game header's logo and the game's own design stay with RED-43.
