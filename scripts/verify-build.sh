#!/bin/bash
# Verify build system integrity

echo "Verifying build system integrity..."
echo ""

# Check TypeScript compilation
echo "1. TypeScript Compilation Check..."
yarn typecheck
if [ $? -ne 0 ]; then
  echo "❌ TypeScript compilation failed"
  exit 1
fi
echo "✅ TypeScript compilation passed"
echo ""

# Check shared package builds
echo "2. Shared Package Build..."
yarn workspace @endzone/shared run build
if [ $? -ne 0 ]; then
  echo "❌ Shared package build failed"
  exit 1
fi
echo "✅ Shared package built successfully"
echo ""

# Check backend builds
echo "3. Backend Package Build..."
yarn workspace @endzone/backend run build
if [ $? -ne 0 ]; then
  echo "❌ Backend package build failed"
  exit 1
fi
echo "✅ Backend package built successfully"
echo ""

# Check the site app (site and game) builds
echo "4. Website Package Build..."
yarn workspace @endzone/website run build
if [ $? -ne 0 ]; then
  echo "❌ Website package build failed"
  exit 1
fi
echo "✅ Website package built successfully"
echo ""

# Verify hot-reload scripts exist
echo "5. Hot-Reload Configuration Check..."
if grep -q "dev:shared" package.json && grep -q "concurrently" package.json; then
  echo "✅ Hot-reload scripts configured"
else
  echo "⚠️  Hot-reload configuration may be incomplete"
fi

echo ""
echo "✨ Build system verification complete!"
echo ""
echo "To start development with hot-reload:"
echo "  yarn dev"
echo ""
echo "Note: User manages servers manually per CLAUDE.md"
