#!/usr/bin/env bash
# Runs the jobs of .github/workflows/ci.yml on this machine, against a clean copy of one commit, and
# reports the result on GitHub as the commit's `local-ci` status.
#
# GitHub Actions does not run for this repository (the account's billing), so this is how a pull
# request is checked before its merge, and `yarn deploy:website` accepts a green `local-ci` in place
# of the Actions jobs that never started.
#
# Usage: yarn ci:local [commit]   (default HEAD; the status is posted when the commit is on GitHub)
set -euo pipefail

ROOT="$(git rev-parse --show-toplevel)"
SHA="$(git -C "$ROOT" rev-parse "${1:-HEAD}^{commit}")"
SHORT="${SHA:0:8}"
# Worktrees live in the main checkout's .worktrees, also when this runs from another worktree.
MAIN_ROOT="$(dirname "$(git -C "$ROOT" rev-parse --path-format=absolute --git-common-dir)")"
WORK="$MAIN_ROOT/.worktrees/ci-$SHORT"
# The repository's local Supabase runs on ports 544xx; the stack that applies the migrations from zero
# runs beside it on 564xx, under its own name.
FRESH="$(mktemp -d)"
FRESH_DB_PORT=56422
STEP="setup"

post_status() {
  local state="$1" description="$2"
  if ! git -C "$ROOT" branch -r --contains "$SHA" | grep -q .; then
    echo "local-ci: $SHORT is not on GitHub; no status posted ($state: $description)."
    return
  fi
  (cd "$ROOT" && gh api --silent -X POST "repos/{owner}/{repo}/statuses/$SHA" \
    -f state="$state" -f context=local-ci -f description="$description")
  echo "local-ci: posted $state on $SHORT ($description)."
}

cleanup() {
  local status=$?
  supabase stop --workdir "$FRESH" --no-backup >/dev/null 2>&1 || true
  rm -rf "$FRESH"
  git -C "$ROOT" worktree remove --force "$WORK" >/dev/null 2>&1 || true
  if [[ $status -ne 0 ]]; then
    post_status failure "Failed at: $STEP"
  fi
}
trap cleanup EXIT

step() {
  STEP="$1"
  shift
  echo
  echo "== $STEP"
  (cd "$WORK" && "$@")
}

migrations_unchanged() {
  yarn db:generate
  local changes
  changes="$(git status --porcelain -- supabase/migrations)"
  if [[ -n "$changes" ]]; then
    echo "The schema changed without its migration. Run \`yarn db:generate\` and commit:" >&2
    echo "$changes" >&2
    return 1
  fi
}

migrations_apply_from_zero() {
  mkdir -p "$FRESH/supabase/migrations"
  sed -E -e 's/^project_id = .*/project_id = "endzone-ci-local"/' \
    -e 's/(port = )544([0-9]{2})/\1564\2/' "$WORK/supabase/config.toml" >"$FRESH/supabase/config.toml"
  # The config names the email templates by path, and the stack won't start without them
  cp -R "$WORK/supabase/templates" "$FRESH/supabase/"
  supabase db start --workdir "$FRESH"
  supabase db push --workdir "$WORK" --yes \
    --db-url "postgresql://postgres:postgres@127.0.0.1:$FRESH_DB_PORT/postgres?sslmode=disable"
}

migrations_touched() {
  ! git -C "$ROOT" diff --quiet "$BASE" "$SHA" -- supabase/migrations supabase/config.toml supabase/templates
}

git -C "$ROOT" fetch origin main --quiet
BASE="$(git -C "$ROOT" merge-base origin/main "$SHA")"
git -C "$ROOT" worktree add --detach "$WORK" "$SHA" >/dev/null
post_status pending "Running lint, tests, build and migrations"

# First, so a broken migration fails in seconds instead of after the whole suite.
if migrations_touched; then
  step "Migrations: apply from zero" migrations_apply_from_zero
else
  echo
  echo "== Migrations: apply from zero (skipped: no change to supabase/ since ${BASE:0:8})"
fi
step "Install" yarn install --immutable
step "Lint & Format: lint" yarn lint
step "Lint & Format: prettier" yarn prettier --check .
for workspace in shared engine database league backend website; do
  step "Run Tests: @endzone/$workspace" yarn workspace "@endzone/$workspace" run test
done
step "Build Workspaces" yarn build
step "Migrations: schema matches its migrations" migrations_unchanged
step "Migrations: rules" yarn workspace @endzone/backend run db:check-migrations "$BASE"

post_status success "Lint, tests, build and migrations passed"
