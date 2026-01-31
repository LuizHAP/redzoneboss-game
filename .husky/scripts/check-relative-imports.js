#!/usr/bin/env node

/**
 * Git Hook Script: Check for Relative Imports
 * Enforces @ import alias instead of parent folder relative imports
 *
 * This script checks staged files for parent folder relative imports (../)
 * and suggests using @ alias instead. Same-folder imports (./) are allowed.
 */

const { execSync } = require('child_process');
const fs = require('fs');
require('path');
// ANSI color codes
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  green: '\x1b[32m',
  cyan: '\x1b[36m',
  bold: '\x1b[1m',
};

// Patterns to detect parent folder relative imports
// Note: Same-folder imports (./) are allowed, only parent folder imports (../) are blocked
const RELATIVE_IMPORT_PATTERNS = [
  /from\s+["']\.\.\/.*["']/g, // from '../...'
  /import\s+["']\.\.\/.*["']/g, // import '../...'
];

function getStagedFiles() {
  try {
    const output = execSync('git diff --cached --name-only --diff-filter=ACM', {
      encoding: 'utf-8',
    });
    return output
      .split('\n')
      .filter(
        (file) =>
          file.match(/\.(ts|tsx|js|jsx)$/) &&
          !file.includes('node_modules') &&
          !file.includes('.claude') &&
          !file.match(/\.test\.(ts|tsx|js|jsx)$/) &&
          file.startsWith('src/')
      );
  } catch (error) {
    console.error(`${colors.red}Error getting staged files:${colors.reset}`, error.message);
    return [];
  }
}

function checkFileForRelativeImports(filePath) {
  if (!fs.existsSync(filePath)) {
    return null;
  }

  const content = fs.readFileSync(filePath, 'utf-8');
  const lines = content.split('\n');
  const violations = [];

  lines.forEach((line, index) => {
    // Skip CSS module imports
    if (
      line.match(/from\s+["'].*\.module\.css["']/) ||
      line.match(/import\s+.*from\s+["'].*\.module\.css["']/)
    ) {
      return;
    }

    RELATIVE_IMPORT_PATTERNS.forEach((pattern) => {
      if (pattern.test(line)) {
        const match = line.match(pattern)[0];
        violations.push({
          line: index + 1,
          content: line.trim(),
          match: match,
        });
      }
    });
  });

  return violations.length > 0 ? { filePath, violations } : null;
}

function main() {
  console.log(
    `\n${colors.cyan}${colors.bold}🔍 Checking for parent folder relative imports...${colors.reset}\n`
  );

  const stagedFiles = getStagedFiles();

  if (stagedFiles.length === 0) {
    console.log(`${colors.green}✓ No TypeScript/JavaScript files to check${colors.reset}\n`);
    return 0;
  }

  const filesWithViolations = [];

  stagedFiles.forEach((file) => {
    const result = checkFileForRelativeImports(file);
    if (result) {
      filesWithViolations.push(result);
    }
  });

  if (filesWithViolations.length === 0) {
    console.log(
      `${colors.green}✓ All imports use @ alias correctly (same-folder ./ imports are allowed)${colors.reset}\n`
    );
    return 0;
  }

  // Report violations
  console.log(
    `${colors.yellow}${colors.bold}⚠ Warning: Found parent folder relative imports in ${filesWithViolations.length} file(s):${colors.reset}\n`
  );

  filesWithViolations.forEach(({ filePath, violations }) => {
    console.log(`${colors.yellow}${filePath}${colors.reset}`);
    violations.forEach(({ line, content }) => {
      console.log(`  ${colors.cyan}Line ${line}:${colors.reset} ${content}`);
    });
    console.log('');
  });

  console.log(
    `${colors.yellow}${colors.bold}💡 Recommendation:${colors.reset} Replace parent folder relative imports (../) with @ alias`
  );
  console.log(`${colors.yellow}Note:${colors.reset} Same-folder imports (./) are allowed`);
  console.log(`${colors.yellow}Example:${colors.reset}`);
  console.log(
    `  ${colors.yellow}⚠ import { Button } from "../../../components/Button"${colors.reset}`
  );
  console.log(`  ${colors.green}✓ import { Button } from "@/components/Button"${colors.reset}`);
  console.log(
    `  ${colors.green}✓ import Component from "./Component" (same folder - OK)${colors.reset}\n`
  );

  console.log(
    `${colors.yellow}Note: This is a warning only. Your commit will continue.${colors.reset}\n`
  );

  return 0;
}

process.exit(main());
