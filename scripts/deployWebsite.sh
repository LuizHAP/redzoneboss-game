#!/usr/bin/env bash
# Publishes redzoneboss.com: uploads a clean copy of a main commit to the site's Vercel project, which
# builds it with its own settings and variables.
#
# The project is not connected to Git, so this is how the site goes out.
# The "Publish site" job in ci.yml runs it after a green main; a maintainer runs it as the fallback.
# While GitHub Actions does not run for the repository (the account's billing), a maintainer runs it
# after the merge, and a green `local-ci` from `yarn ci:local` stands in for the Actions jobs.
#
# Usage: yarn deploy:website [--dry-run]
set -euo pipefail

VERCEL_CLI="vercel@60.1.3"
# The machine's default Vercel login can belong to another account; the account that holds the site
# logs in to this folder, as Supabase keeps one login per account.
VERCEL_CONFIG="${REDZONE_VERCEL_CONFIG:-$HOME/.vercel-pessoal}"
ROOT="$(git rev-parse --show-toplevel)"
LINK="$ROOT/packages/website/.vercel/project.json"
DRY_RUN=false
[[ "${1:-}" == "--dry-run" ]] && DRY_RUN=true
IN_CI=false
[[ "${GITHUB_ACTIONS:-}" == "true" ]] && IN_CI=true

refuse() {
  if $IN_CI; then echo "::error::$1"; else echo "$1" >&2; fi
  shift
  if [[ $# -gt 0 ]]; then printf '%s\n' "$@" >&2; fi
  exit 1
}

# A slower CI run on an older commit can finish after a newer one; publishing it would roll the
# site back.
skip_unless_newest() {
  local head
  head="$(cd "$ROOT" && gh api "repos/{owner}/{repo}/commits/main" --jq .sha)"
  if [[ "$head" != "$SHA" ]]; then
    echo "::notice::Not publishing ${SHA:0:7}: it is not main's newest commit (${head:0:7}), which publishes itself."
    exit 0
  fi
}

local_ci_state() {
  (cd "$ROOT" && gh api "repos/{owner}/{repo}/commits/$1/status" \
    --jq '[.statuses[] | select(.context == "local-ci")][0].state // empty')
}

tree_of() {
  (cd "$ROOT" && gh api "repos/{owner}/{repo}/git/commits/$1" --jq .tree.sha)
}

# `yarn ci:local` runs on a pull request's head; a squash merge makes a new commit with the same tree.
local_ci_green() {
  local head
  [[ "$(local_ci_state "$SHA")" == "success" ]] && return 0
  head="$(cd "$ROOT" && gh api "repos/{owner}/{repo}/commits/$SHA/pulls" --jq '.[0].head.sha // empty')"
  [[ -n "$head" && "$(local_ci_state "$head")" == "success" && "$(tree_of "$head")" == "$(tree_of "$SHA")" ]]
}

# The Supabase check is the production migration; the site must not go out ahead of its schema.
guard_checks() {
  local deadline=$((SECONDS + 600)) runs failed pending without_actions=false
  if ! $IN_CI && local_ci_green; then
    without_actions=true
    echo "local-ci is green for ${SHA:0:7}: the GitHub Actions jobs are not required."
  fi
  while true; do
    runs="$(cd "$ROOT" && gh api "repos/{owner}/{repo}/commits/$SHA/check-runs?per_page=100" \
      --jq ".check_runs[] | select(.name != \"Publish site\") | select($without_actions == false or .app.slug != \"github-actions\") | [.name, .status, (.conclusion // \"\")] | @tsv")"
    if [[ -z "$runs" ]]; then
      refuse "No CI checks on ${SHA:0:7} yet. Wait for CI, or fix main first."
    fi
    failed="$(awk -F'\t' '$2 == "completed" && $3 != "success" && $3 != "skipped" && $3 != "neutral" { print "  " $1 " (" $3 ")" }' <<<"$runs")"
    if [[ -n "$failed" ]]; then
      refuse "CI on ${SHA:0:7} failed:" "$failed" \
        "If GitHub Actions did not run, \`yarn ci:local\` on the pull request's head stands in for it."
    fi
    if ! grep -q $'^Supabase Preview\t' <<<"$runs"; then
      refuse "Supabase has not reported on ${SHA:0:7}; check the GitHub integration (docs/DATABASE_MIGRATIONS.md)."
    fi
    pending="$(awk -F'\t' '$2 != "completed" { print "  " $1 " (" $2 ")" }' <<<"$runs")"
    if [[ -z "$pending" ]]; then
      echo "CI on ${SHA:0:7} is green: $(wc -l <<<"$runs" | tr -d ' ') checks, Supabase Preview included."
      return
    fi
    if ! $IN_CI; then
      refuse "CI on ${SHA:0:7} is not finished yet. Wait for it:" "$pending"
    fi
    if ((SECONDS >= deadline)); then
      refuse "CI on ${SHA:0:7} was still pending after 10 minutes:" "$pending"
    fi
    echo "Waiting for checks on ${SHA:0:7}:"
    echo "$pending"
    sleep 15
  done
}

if $IN_CI; then
  SHA="$GITHUB_SHA"
  skip_unless_newest
  missing=()
  for name in VERCEL_TOKEN VERCEL_ORG_ID VERCEL_PROJECT_ID; do
    [[ -n "${!name:-}" ]] || missing+=("$name")
  done
  if [[ ${#missing[@]} -gt 0 ]]; then
    refuse "Missing ${missing[*]}. VERCEL_TOKEN is a repository secret (README, Deployment)."
  fi
else
  if [[ ! -f "$LINK" ]]; then
    refuse "The site's Vercel project is not linked on this machine. Link it once:" \
      "  cd packages/website && yarn dlx $VERCEL_CLI --global-config $VERCEL_CONFIG login && yarn dlx $VERCEL_CLI --global-config $VERCEL_CONFIG link"
  fi
  git -C "$ROOT" fetch origin main --quiet
  SHA="$(git -C "$ROOT" rev-parse origin/main)"
fi

guard_checks

WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
git -C "$ROOT" archive "$SHA" | tar -x -C "$WORK"
mkdir -p "$WORK/.vercel"
if $IN_CI; then
  printf '{"orgId":"%s","projectId":"%s"}\n' "$VERCEL_ORG_ID" "$VERCEL_PROJECT_ID" >"$WORK/.vercel/project.json"
else
  cp "$LINK" "$WORK/.vercel/project.json"
fi

# The clean copy has no git history, so the build learns its commit from here (the release of the
# source maps uploaded to PostHog).
DEPLOY=(deploy --prod --yes --cwd "$WORK" --build-env "POSTHOG_RELEASE_VERSION=$SHA")
SHOWN="deploy --prod --yes --cwd <clean copy> --build-env POSTHOG_RELEASE_VERSION=$SHA"
if $IN_CI; then
  skip_unless_newest
  DEPLOY+=(--token "$VERCEL_TOKEN")
  SHOWN+=" --token ***"
elif [[ -d "$VERCEL_CONFIG" ]]; then
  DEPLOY=(--global-config "$VERCEL_CONFIG" "${DEPLOY[@]}")
  SHOWN="--global-config $VERCEL_CONFIG $SHOWN"
fi

echo "Deploying ${SHA:0:7} to production (redzoneboss.com)"
if $DRY_RUN; then
  echo "Dry run: would run 'yarn dlx -q $VERCEL_CLI $SHOWN' from:"
  ls -A "$WORK"
  echo "Project link: $(cat "$WORK/.vercel/project.json")"
  exit 0
fi

DEPLOY_OUTPUT="$(yarn dlx -q "$VERCEL_CLI" "${DEPLOY[@]}")"
# The CLI's output can end in JSON, so the last line is not the address.
URL="$(grep -Eo 'https://[^"[:space:]]+\.vercel\.app' <<<"$DEPLOY_OUTPUT" | tail -n 1 || true)"
if [[ -z "$URL" ]]; then
  refuse "Vercel finished, but its output has no deployment address:" "$DEPLOY_OUTPUT"
fi
echo "Published ${SHA:0:7}: $URL"
if $IN_CI; then
  {
    echo "published=true"
    echo "url=$URL"
  } >>"$GITHUB_OUTPUT"
  echo "Published \`${SHA:0:7}\`: $URL" >>"$GITHUB_STEP_SUMMARY"
fi
if ! $IN_CI; then
  (cd "$ROOT" && yarn release --commit "$SHA" --url "$URL") || exit 3
fi
