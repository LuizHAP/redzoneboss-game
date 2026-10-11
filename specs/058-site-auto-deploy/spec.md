# Feature Specification: The Site Goes Live by Itself After a Green Merge

**Linear**: RED-58 (https://linear.app/redzonegame/issue/RED-58/deploy-automatico-do-site-pelo-github-actions-depois-do-ci-verde)

**Feature Branch**: `lpansarini/red-58-deploy-automatico-do-site-pelo-github-actions-depois-do-ci`

**Created**: 2026-10-11

**Status**: Draft

**Input**: User description: "Linear RED-58, started with /start-issue on 2026-10-11. The user
asked: 'pq não ter uma pipe no github que faz o deploy após passar essa lint? automatico no
github? talvez usando algum secret via github, pode ser no próximo spec, antes do marketing'."

## Original Issue

**RED-58: Deploy automático do site pelo GitHub Actions depois do CI verde**

Team RedzoneGame · project Fundação técnica · no milestone · label Improvement · priority High ·
related to RED-44 and RED-56 · no comments

> ## Contexto
>
> Hoje o site (redzoneboss.com, site e jogo em `packages/website`) só vai ao ar quando alguém roda
> `yarn deploy:website` no próprio terminal. O `scripts/deployWebsite.sh` confere se o CI de
> `origin/main` está verde, extrai uma cópia limpa com `git archive` e roda `vercel deploy --prod`
> nela.
>
> O projeto da Vercel continua sem integração Git, por decisão: o repositório é privado, numa
> organização do GitHub, e o plano Hobby não faz deploy por Git desse tipo de repositório. Um job
> do GitHub Actions que roda o Vercel CLI com um token não depende dessa integração. É o mesmo
> caminho do script, só que no runner.
>
> Vem antes da RED-56 (marketing), a pedido, para que cada merge na main chegue ao ar sem passo
> manual.
>
> ## Escopo
>
> - Um job de deploy no `.github/workflows/ci.yml` (ou num workflow próprio disparado pelo CI), só
>   em push na `main`, que espera todos os jobs do CI passarem.
> - O job usa a mesma cópia limpa do `deployWebsite.sh`. O script passa a servir aos dois casos,
>   para o deploy manual e o automático não divergirem.
> - Segredos no GitHub: `VERCEL_TOKEN`, criado pelo dono da conta da Vercel. `VERCEL_ORG_ID` e
>   `VERCEL_PROJECT_ID` vêm de `packages/website/.vercel/project.json`.
> - Depois do deploy, uma checagem rápida no ar: home, `robots.txt` e `sitemap.xml` respondem 200,
>   e `/nao-existe` responde 404.
> - `yarn deploy:website` continua como reserva manual.
> - Docs: README (seção Website), CLAUDE.md e `docs/DATABASE_MIGRATIONS.md`, onde citam o deploy
>   manual.
>
> ## Perguntas em aberto (resposta proposta entre parênteses)
>
> 1. **Gatilho**: todo merge na main vai direto ao ar, ou fica esperando uma aprovação manual no
>    GitHub? (Direto, depois do CI verde, mais um `workflow_dispatch` para republicar à mão. A
>    aprovação por ambiente protegido exige plano pago do GitHub num repositório privado.)
> 2. **Migrations**: a integração do Supabase com o GitHub aplica as migrations no mesmo push. O
>    deploy espera essa aplicação terminar? (Sim, se a integração publicar um check no commit;
>    senão, documentar a ordem e tratar à parte.)
> 3. **Rollback**: só pelo painel da Vercel ou também por um comando? (Pelo painel ou
>    `vercel rollback`, documentado no README; sem automação nesta issue.)
>
> ## Pronto quando
>
> - Um merge na main com o CI verde publica o site sozinho, e o log do job mostra a URL do deploy.
> - Um CI vermelho não publica nada.
> - A checagem pós-deploy passa no ar.
> - O token só existe nos segredos do GitHub e na conta da Vercel, nunca no repositório.

## Clarifications

### Session 2026-10-11

- Q: When `main`'s CI turns green, does the site go live directly? → A: Directly, plus a manual
  "publish now" in GitHub for `main`'s current commit, without a merge.
- Q: On a merge with a migration, does the publish wait for Supabase to apply it? → A: It waits
  for the commit's Supabase check to finish and does not publish if that check fails. The plan
  confirms whether the check reflects the production migration; if it does not, the plan comes
  back to the user with what it found.
- Q: How does a bad release go back? → A: The README documents the dashboard's Instant Rollback
  and `vercel rollback`. Nothing automatic in this issue.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - A green merge reaches the site without a manual step (Priority: P1)

The maintainer merges a pull request into `main`. Once every CI job passes on that commit, the
site and the game at redzoneboss.com are published from exactly that commit, with nobody running
a command. When any CI job fails, nothing is published and the site keeps the version it had.

**Why this priority**: it is the whole request. Today every release waits for the maintainer to
open a terminal, and the marketing work in RED-56 will bring more frequent, smaller changes.

**Independent Test**: merge a small change into `main` and, without touching a terminal, watch
the run publish it; then confirm the live site serves that commit's change.

**Acceptance Scenarios**:

1. **Given** a merge into `main` whose CI jobs all pass, **When** the last job finishes, **Then**
   the site is published from that commit and the run's log shows the deployment's address and
   the commit it came from.
2. **Given** a commit on `main` where any CI job fails or is cancelled, **When** CI ends, **Then**
   nothing is published and the run shows that the publish step did not run.
3. **Given** a pull request or a push to any other branch, **When** its CI runs, **Then** nothing
   is published, whatever the result.
4. **Given** two merges close together, **When** both pass CI, **Then** the site ends on the newer
   commit and never goes back to the older one.

---

### User Story 2 - Each publish is checked on the live site (Priority: P1)

Right after a publish, the run checks the live site the way a search engine and a visitor would:
the home page, `robots.txt` and `sitemap.xml` answer 200 and an unknown address answers 404 with
the not-found page. A failed check fails the run, so a broken release is visible on the commit
instead of being found later.

**Why this priority**: an automatic publish nobody watches needs its own check. RED-55 made the
site findable, and these four answers are what that work depends on.

**Independent Test**: after a publish, read the run's check step; then point the check at an
address that answers wrong and confirm the step fails.

**Acceptance Scenarios**:

1. **Given** a finished publish, **When** the check runs, **Then** it reports each address with
   its status, and the run passes only if all four match.
2. **Given** a publish after which an address answers wrong, **When** the check runs, **Then** the
   run fails and its log says which address and what it answered.

---

### User Story 3 - The maintainer can republish and roll back without the automatic path (Priority: P2)

The automatic publish is the normal path, but the maintainer still has three ways out: start a
publish of `main`'s current commit from GitHub, run `yarn deploy:website` in a terminal as today,
and go back to an earlier deployment when a release is bad.

**Why this priority**: the automatic path can be down (an expired token, a provider outage), and a
bad release needs a way back that does not wait for a new merge.

**Independent Test**: start a publish from GitHub without merging anything and see it go out;
run `yarn deploy:website --dry-run` and see the same clean copy it uploads; follow the rollback
steps in the README.

**Acceptance Scenarios**:

1. **Given** a green `main`, **When** the maintainer starts a publish from GitHub, **Then** the
   current `main` commit is published and checked as in Stories 1 and 2.
2. **Given** a terminal with the Vercel CLI logged in, **When** the maintainer runs
   `yarn deploy:website`, **Then** it uploads the same clean copy the automatic path uploads and
   keeps refusing a `main` whose CI is not green.
3. **Given** a bad release, **When** the maintainer follows the README's rollback steps, **Then**
   the previous deployment serves redzoneboss.com again.

---

### Edge Cases

- A CI job is re-run after a failure and passes: the commit is published then, and only if it is
  still `main`'s newest commit.
- The deploy credential is missing, wrong or expired: the run fails with a message naming the
  credential, and nothing is published.
- The hosting provider is down or the build fails there: the run fails, the site keeps the
  previous deployment, and the next merge or a manual publish tries again.
- The automatic publish checks that CI is green while it is itself part of that CI run: its own
  pending status must not count against it.
- A commit only changes documentation or specs: it is published like any other, since the cost is
  a few minutes and skipping would need a list of paths to keep current.
- The game's release flag opens the game in production: the check does not test `/jogar`, so
  opening the game does not fail every publish.
- A merge carries a database migration: see FR-009.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: A push to `main` MUST publish the site and the game from that commit once every CI
  job on it has succeeded.
- **FR-002**: A commit with any CI job failed, cancelled or skipped MUST NOT be published. Pull
  requests and other branches MUST NOT publish.
- **FR-003**: When newer commits reach `main` before an older publish starts, only the newest
  MUST be published; a publish MUST NOT replace a newer deployment with an older commit.
- **FR-004**: The automatic and the manual publish MUST upload the same thing through one shared
  procedure: a clean copy of the commit's tracked files, built by the hosting project with its own
  settings and variables, as `scripts/deployWebsite.sh` does today.
- **FR-005**: The run's log MUST show the commit published and the deployment's address.
- **FR-006**: After each publish, the run MUST check the live site: the home page, `/robots.txt`
  and `/sitemap.xml` answer 200, and `/nao-existe` answers 404. Any other answer MUST fail the run
  and be named in the log.
- **FR-007**: The deploy credential MUST live only in the repository's encrypted secrets and in
  the hosting account. It MUST NOT appear in the repository, in a log or in a pull request's run.
  The project and team identifiers MAY be stored in plain configuration, since they grant
  nothing on their own.
- **FR-008**: A green `main` MUST go live without an approval step. The maintainer MUST also be
  able to start a publish of `main`'s current commit from GitHub without a merge; it runs the
  same green-CI guard and live check.
- **FR-009**: Before publishing, the run MUST wait for the commit's Supabase check to finish and
  MUST NOT publish if that check fails. The plan MUST confirm that this check reports the
  production migration's result; if it does not, the plan stops and goes back to the user.
- **FR-010**: The README MUST say how to go back to an earlier deployment: the dashboard's Instant
  Rollback and `vercel rollback`. Rollback stays manual.
- **FR-011**: `yarn deploy:website` MUST keep working from a maintainer's terminal, with the same
  green-CI guard, as the fallback.
- **FR-012**: The README (Website and Deployment), `CLAUDE.md` and `docs/DATABASE_MIGRATIONS.md`
  MUST describe the automatic publish, the secrets it needs, who creates them, and the manual
  fallback.
- **FR-013**: The hosting project MUST stay unconnected to Git and the repository MUST stay
  private; the automatic publish MUST NOT depend on either changing.

### Key Entities

- **Deploy credential**: a token from the hosting account, created by its owner, stored as a
  repository secret. With the team and project identifiers it lets a run publish to the site's
  project and nothing else the run can see.
- **Publish run**: one attempt to publish a commit, started by a green `main` or by hand. It
  records the commit, the deployment's address and the live check's result.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: A normal release takes zero terminal commands: the merge is the last manual step.
- **SC-002**: The live site serves a merged change within 10 minutes of the last CI job passing.
- **SC-003**: Over the first five merges after the change, every published commit had all of its
  CI jobs green, and at least one run with a failed job showed nothing published.
- **SC-004**: Searching the repository, its history from this change on, and the publish logs
  finds the deploy credential's value zero times.
- **SC-005**: Every publish run ends with the four live answers in its log, and a wrong answer
  fails the run.

## Assumptions

- The hosting plan (Vercel Hobby) accepts production deploys made with a personal token from a CI
  runner when the project is not connected to Git, as it accepts them from the maintainer's
  terminal today.
- The build keeps running on the hosting side, with the variables already set there, so the
  runner needs only the credential and the two identifiers.
- The repository is on GitHub Free: no branch protection, no required reviewers on environments,
  and a monthly Actions allowance that a few extra minutes per merge fit in.
- The agent never runs a production deploy. The maintainer creates the token, adds the secrets
  and watches the first automatic publish.
- The live check reuses RED-55's quickstart answers; `/jogar` stays out of it because its answer
  depends on the game's release flag.
- Supabase's integration posts a check named "Supabase Preview" on `main` commits, migration
  commits included (2f7d754 passed in about 4 s). Whether that check's result is the production
  migration's result is not verified yet; the commit where production deploys were failing
  (c7a7388) has no such check.
