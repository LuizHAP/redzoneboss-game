#!/usr/bin/env bash
# Publishes redzoneboss.com: uploads a clean copy of origin/main to the site's Vercel project, which
# builds it with its own settings and variables.
#
# The repository is private and in a GitHub organization, and Vercel's Hobby plan cannot deploy
# such a repository through Git, so the project stays unconnected and this is how the site goes out.
#
# Usage: yarn deploy:website [--dry-run]
set -euo pipefail

VERCEL_CLI="vercel@60.1.3"
ROOT="$(git rev-parse --show-toplevel)"
LINK="$ROOT/packages/website/.vercel/project.json"
DRY_RUN=false
[[ "${1:-}" == "--dry-run" ]] && DRY_RUN=true

if [[ ! -f "$LINK" ]]; then
  echo "The site's Vercel project is not linked on this machine. Link it once:" >&2
  echo "  cd packages/website && yarn dlx $VERCEL_CLI login && yarn dlx $VERCEL_CLI link" >&2
  exit 1
fi

git -C "$ROOT" fetch origin main --quiet
SHA="$(git -C "$ROOT" rev-parse origin/main)"

CHECKS="$(cd "$ROOT" && gh api "repos/{owner}/{repo}/commits/$SHA/check-runs" \
  --jq '([.check_runs[] | select(.conclusion != "success" and .conclusion != "skipped")] | length), (.check_runs | length)')"
NOT_GREEN="$(echo "$CHECKS" | sed -n 1p)"
TOTAL="$(echo "$CHECKS" | sed -n 2p)"
if [[ "$TOTAL" == "0" || "$NOT_GREEN" != "0" ]]; then
  echo "CI on origin/main (${SHA:0:7}) is not green yet ($NOT_GREEN of $TOTAL checks pending or failed)." >&2
  echo "Wait for it, or fix main first." >&2
  exit 1
fi

WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
git -C "$ROOT" archive "$SHA" | tar -x -C "$WORK"
mkdir -p "$WORK/.vercel"
cp "$LINK" "$WORK/.vercel/project.json"

echo "Deploying origin/main ${SHA:0:7} to production (redzoneboss.com)"
if $DRY_RUN; then
  echo "Dry run: would run 'yarn dlx $VERCEL_CLI deploy --prod --yes --cwd <clean copy>' from:"
  ls -A "$WORK"
  exit 0
fi
yarn dlx "$VERCEL_CLI" deploy --prod --yes --cwd "$WORK"
