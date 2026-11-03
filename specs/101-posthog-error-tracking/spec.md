# Feature Specification: PostHog error tracking for the site and the game

**Linear**: RED-101 (https://linear.app/redzonegame/issue/RED-101/error-tracking-do-posthog-no-site-e-no-jogo)

**Feature Branch**: `lpansarini/red-101-error-tracking-do-posthog-no-site-e-no-jogo`

**Created**: 2026-11-03

**Status**: Draft

**Input**: User description: "RED-101: Error tracking do PostHog no site e no jogo"

## Original Issue

**RED-101: Error tracking do PostHog no site e no jogo**

Team RedzoneGame · no project · no milestone · label Improvement · priority Medium · created
2026-11-03 · no comments. The owner asked for it on 2026-11-03 by pasting
`npx -y @posthog/wizard@latest error-tracking --project-id=289673` and then choosing the hand-made
setup over the wizard ("pode fazer o recomendado").

> Hoje nenhum erro do site ou do jogo chega ao PostHog: quando algo quebra para um jogador em
> redzoneboss.com, ninguém fica sabendo.
>
> O que entra:
>
> - Exceções do navegador (não tratadas, promessas rejeitadas e erros de render que caem no
>   boundary padrão do Next) capturadas pelo `posthog-js` já carregado no site e no `/play`.
> - Exceções do servidor (Server Components, Server Actions, rotas, proxy) capturadas pelo
>   `onRequestError` do Next com `posthog-node`, ligadas à conta do jogador quando o cookie do
>   PostHog existir.
> - O envio passa pelos dois senders de `lib/analytics/` e `game/server/analytics/`, e o
>   `noRawCapture.test.ts` passa a cobrir `captureException` também.
> - Source maps do build de produção enviados ao projeto 289673, para os stack traces apontarem o
>   código original, e removidos do que vai ao ar.
>
> Fora:
>
> - Telas novas de erro (`error.tsx`/`global-error.tsx`): pediriam design primeiro.
> - Alertas e assignment de issues no PostHog.
>
> Passo do dono: criar uma personal API key no PostHog (escopo de error tracking) e pôr
> `POSTHOG_PERSONAL_API_KEY` nas variáveis de build do projeto na Vercel. Sem ela o build segue sem
> upload.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - A crash in a player's browser reaches the owner (Priority: P1)

A player on redzoneboss.com or in `/play` hits a JavaScript error: an exception nobody caught, a
rejected promise, or a screen that fails to render and falls to the framework's default error page.
The owner opens PostHog's Error Tracking and finds the error, with its stack, the page it happened
on, and the player's account when they were signed in.

**Why this priority**: the closed beta runs on what players report by hand; a broken screen today is
invisible unless someone writes in.

**Independent Test**: with the site's PostHog key set, throw an error from a page and see one
exception sent with the error's type, message and stack.

**Acceptance Scenarios**:

1. **Given** a signed-in player in `/play`, **When** an uncaught error is thrown, **Then** one
   exception reaches PostHog under that player's account id.
2. **Given** a visitor on the landing page, **When** a promise rejects with no handler, **Then** one
   exception reaches PostHog under the visitor's anonymous id.
3. **Given** a screen whose render throws, **When** the framework shows its default error page,
   **Then** the render error reaches PostHog.
4. **Given** an environment without the PostHog key (tests, the local stack), **When** an error is
   thrown, **Then** nothing is sent and nothing else changes.

---

### User Story 2 - A server failure reaches the owner, tied to the player (Priority: P1)

A request fails on the server: a page's server render, a Server Action (advancing a week, calling a
play), an API route or the request proxy throws. The owner finds the exception in PostHog with the
route, the kind of request and, when the browser carried PostHog's cookie, the player who made it.

**Why this priority**: the game's state changes on the server; a failed action is the worst kind of
bug for a player and today leaves only a line in the hosting logs.

**Independent Test**: call the server error hook with an error and a request carrying PostHog's
cookie, and see one exception sent under the cookie's id with the route.

**Acceptance Scenarios**:

1. **Given** a request whose browser has PostHog's cookie for the site's key, **When** the server
   fails to answer it, **Then** one exception is sent under the cookie's distinct id, with the path,
   the method and the kind of route.
2. **Given** a request without the cookie, or with a cookie that cannot be read, **When** the server
   fails, **Then** the exception is still sent, under no player.
3. **Given** PostHog is down or slow, **When** the server reports an exception, **Then** the player's
   response is not delayed nor changed, and the failure to send is logged.
4. **Given** an environment without the PostHog key, **When** the server fails, **Then** nothing is
   sent.

---

### User Story 3 - Stack traces point at the original code (Priority: P2)

The owner opens an exception from production and reads file names and lines from the repository,
not from minified bundles. The source maps that make this possible are never served to visitors.

**Why this priority**: without them a production stack is unreadable, but exceptions are already
useful by message and page.

**Independent Test**: a production build with the upload key set uploads the browser source maps
and leaves no `.map` file nor `sourceMappingURL` comment in what is published; a build without the
key finishes as today.

**Acceptance Scenarios**:

1. **Given** the build has the personal API key, **When** the production build runs, **Then** the
   browser source maps are uploaded to project 289673 and removed from the build output.
2. **Given** the build has no personal API key (local builds, `yarn ci:local`, the deploy before the
   owner sets it), **When** the build runs, **Then** it succeeds with no upload and no published
   source maps.

---

### Edge Cases

- An error thrown while PostHog itself has not loaded yet (very early in the page): lost, as for any
  other event; not worth a queue.
- The same error repeated in a loop: PostHog's client limits exception bursts; the code adds no limit.
- Redirects and "not found" thrown by the framework on purpose are not errors and are not sent.
- An error inside the error reporting itself never reaches the player.
- `/admin` pages do not load PostHog in the browser today, so their browser errors stay out; their
  server errors are caught like any other request.
- Development: the local stack has no PostHog key, so nothing is sent from a developer machine.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: Where the site's PostHog key is set, the browser MUST send uncaught exceptions and
  unhandled promise rejections from every page that loads PostHog (the site and `/play`).
- **FR-002**: Render errors that fall to the framework's default error page MUST be sent as
  exceptions, with no new error screen.
- **FR-003**: Browser exceptions MUST be tied to the player's account id when signed in (the id the
  game already identifies them with), never to their email.
- **FR-004**: Where the key is set, every server request that fails (server render, Server Action,
  route handler, proxy) MUST send one exception with the error, the request path and method, and the
  route's kind and path.
- **FR-005**: A server exception MUST be sent under the distinct id stored in PostHog's cookie for
  the site's key when the request carries a readable one, and under no player otherwise.
- **FR-006**: Sending a server exception MUST NOT delay, fail nor change the response; a failed send
  is logged and dropped.
- **FR-007**: Without the PostHog key, neither browser nor server MUST send anything.
- **FR-008**: Only the two senders (`lib/analytics/` in the browser, `game/server/analytics/` on the
  server) MAY call PostHog's capture or exception capture; the existing guard test MUST fail on any
  other caller of either.
- **FR-009**: When the build has the PostHog personal API key, the production build MUST upload the
  browser source maps to project 289673 and publish no source map.
- **FR-010**: Without the personal API key the build MUST succeed as today, uploading nothing.

### Key Entities

- **Exception**: PostHog's `$exception` event: error type, message and stack, the page or request
  it came from, the person (account id or anonymous id).
- **Source map set**: the browser bundles' maps for one build, uploaded to PostHog and absent from
  the published site.

## Measurement _(mandatory)_

- **Events**: `$exception`, PostHog's own exception event, sent by the browser SDK and by the server
  sender. It is not a product event, so it does not enter `eventCatalog.ts` (whose events are sent
  through `trackEvent`/`captureServerEvent` and typed there); it is read in PostHog's Error Tracking.
- **Features**: none.
- **Dashboards**: none. Error Tracking is PostHog's own view of these events; alerts are out of
  scope.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: After the deploy, an error thrown on purpose in production's browser appears in
  PostHog's Error Tracking within a few minutes, under the signed-in account.
- **SC-002**: After the deploy, a server failure in production appears in Error Tracking with its
  route.
- **SC-003**: Once the owner sets the personal API key, a production exception's stack shows the
  repository's file names and lines.
- **SC-004**: No published page or chunk of the site exposes a source map.
- **SC-005**: Player-facing behavior and response times do not change: the full test suite passes
  unchanged, and the server never waits on PostHog to answer.

## Assumptions

- PostHog project 289673 ("Default project", key `phc_2IHH70…`) is Redzone's, the one the live site
  already sends to; no new key is needed for exceptions.
- The build on Vercel reads `POSTHOG_PERSONAL_API_KEY` from the project's variables; creating the key
  and setting it there is the owner's step, and until then source maps are simply not uploaded.
- `posthog-js` stays at the installed version; the source map tooling chosen must work with it.
- Error messages can carry whatever the code put in them; the code does not add emails to errors,
  and no scrubbing beyond PostHog's defaults is added.
- Exception autocapture is turned on in code, so it works whatever the project's remote setting is.
