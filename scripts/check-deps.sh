#!/bin/bash
# Check for circular dependencies and generate dependency graphs

# Check if Graphviz is installed for image generation
if ! command -v dot &> /dev/null; then
  echo "⚠️  Graphviz not found. Installing..."
  if command -v brew &> /dev/null; then
    brew install graphviz
  else
    echo "❌ Cannot install Graphviz automatically. Please install it manually:"
    echo "   - macOS: brew install graphviz"
    echo "   - Ubuntu: sudo apt-get install graphviz"
    echo "   - Or download from: https://graphviz.org/download/"
    echo ""
    echo "Skipping image generation. Will output text-based dependency tree instead."
  fi
fi

echo "Checking for circular dependencies..."
yarn depcruise packages/*/src \
  --config .dependency-cruiser.cjs \
  --output-type err-long

if [ $? -ne 0 ]; then
  echo "❌ Circular dependencies found!"
  exit 1
fi

echo "✅ No circular dependencies"

echo ""
echo "Generating dependency graph for backend..."
if command -v dot &> /dev/null; then
  yarn madge --image .planning/deps-backend.png \
    --extensions ts,tsx \
    --exclude node_modules,dist,\.test\. \
    packages/backend/src
  echo "✅ Graph saved to .planning/deps-backend.png"
else
  yarn madge --extensions ts,tsx \
    --exclude node_modules,dist,\.test\. \
    packages/backend/src | head -50
  echo "✅ Dependency tree shown above (Graphviz not installed for PNG)"
fi

echo ""
echo "Generating dependency graph for frontend..."
if command -v dot &> /dev/null; then
  yarn madge --image .planning/deps-frontend.png \
    --extensions ts,tsx \
    --exclude node_modules,dist,\.test\. \
    packages/frontend/src
  echo "✅ Graph saved to .planning/deps-frontend.png"
else
  yarn madge --extensions ts,tsx \
    --exclude node_modules,dist,\.test\. \
    packages/frontend/src | head -50
  echo "✅ Dependency tree shown above (Graphviz not installed for PNG)"
fi

echo ""
echo "✅ Dependency check complete!"
