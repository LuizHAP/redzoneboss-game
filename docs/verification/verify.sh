#!/usr/bin/env bash
# verify.sh <package> <source-file-relative-to-repo-root> <test-file-relative-to-package>
#
# Protocol:
#   1. stash the NEW source file
#   2. restore the OLD (HEAD) source file
#   3. run the test  -> OLD result
#   4. restore the NEW source file
#   5. run the test  -> NEW result
#
# The test file itself is NEVER reverted: the same test runs against both versions.
set -uo pipefail

REPO=/Users/luizpansarini/Documents/Projetos/Pessoal/touchdown-foot/endzone-simulator
SP=/private/tmp/claude-501/-Users-luizpansarini-Documents-Projetos-Pessoal-touchdown-foot-endzone-simulator/df0443a0-bdef-4084-8433-972c2f875cbe/scratchpad
export PATH="$HOME/.nvm/versions/node/v22.19.0/bin:$PATH"

PKG="$1"; SRC="$2"; TEST="$3"
SLUG=$(echo "$SRC" | tr '/.' '__')
NEW="$SP/newsrc/$SLUG"
mkdir -p "$SP/newsrc" "$SP/runs"

cd "$REPO" || exit 1
cp "$SRC" "$NEW" || exit 1

# ---- OLD ----
git show "HEAD:$SRC" > "$SRC" 2>/dev/null || { echo "NO_HEAD_VERSION"; cp "$NEW" "$SRC"; exit 1; }
( cd "$REPO/packages/$PKG" && npx vitest run "$TEST" ) > "$SP/runs/$SLUG.old.log" 2>&1
OLD_EXIT=$?
OLD_LINE=$(grep -E "^\s*Tests  " "$SP/runs/$SLUG.old.log" | tail -1)

# ---- restore NEW ----
cp "$NEW" "$SRC"
( cd "$REPO/packages/$PKG" && npx vitest run "$TEST" ) > "$SP/runs/$SLUG.new.log" 2>&1
NEW_EXIT=$?
NEW_LINE=$(grep -E "^\s*Tests  " "$SP/runs/$SLUG.new.log" | tail -1)

# ---- safety: confirm working tree file matches the new version ----
if ! diff -q "$NEW" "$SRC" >/dev/null; then echo "!! RESTORE FAILED for $SRC"; exit 2; fi

echo "=== $SRC"
echo "OLD exit=$OLD_EXIT $OLD_LINE"
echo "NEW exit=$NEW_EXIT $NEW_LINE"
echo "logs: $SP/runs/$SLUG.{old,new}.log"
