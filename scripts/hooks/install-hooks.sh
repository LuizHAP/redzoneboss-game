#!/bin/bash
#
# Install git hooks for Endzone Simulator
#
# Usage: ./scripts/hooks/install-hooks.sh
# Or:    npm run hooks:install

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
GIT_HOOKS_DIR="$(git rev-parse --git-dir)/hooks"

echo "Installing git hooks..."
echo "Source: $SCRIPT_DIR"
echo "Target: $GIT_HOOKS_DIR"
echo ""

# Install pre-commit hook
if [ -f "$SCRIPT_DIR/pre-commit" ]; then
    cp "$SCRIPT_DIR/pre-commit" "$GIT_HOOKS_DIR/pre-commit"
    chmod +x "$GIT_HOOKS_DIR/pre-commit"
    echo "✓ Installed pre-commit hook"
else
    echo "✗ pre-commit hook not found"
fi

echo ""
echo "Git hooks installed successfully!"
echo ""
echo "To uninstall, run:"
echo "  rm .git/hooks/pre-commit"
