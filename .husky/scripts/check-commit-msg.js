#!/usr/bin/env node

/**
 * Git Hook Script: Check Commit Message
 * Enforces conventional commits format with helpful error messages
 *
 * This script wraps commitlint to provide clearer error messages
 * when commit messages don't follow the conventional commits format.
 */

const { execSync } = require('child_process');
const fs = require('fs');

// ANSI color codes
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  green: '\x1b[32m',
  cyan: '\x1b[36m',
  bold: '\x1b[1m',
};

function getCommitMessage(commitMsgFile) {
  try {
    return fs.readFileSync(commitMsgFile, 'utf-8').trim();
  } catch (error) {
    console.error(`${colors.red}Error reading commit message file${colors.reset}`);
    return null;
  }
}

function runCommitlint(commitMsgFile) {
  try {
    execSync(`npx --no-install commitlint --edit ${commitMsgFile}`, {
      stdio: 'pipe',
      encoding: 'utf-8',
    });
    return { success: true };
  } catch (error) {
    return {
      success: false,
      stdout: error.stdout || '',
      stderr: error.stderr || '',
    };
  }
}

function main() {
  const commitMsgFile = process.argv[2];

  if (!commitMsgFile) {
    console.error(`${colors.red}Error: No commit message file provided${colors.reset}`);
    return 1;
  }

  const commitMessage = getCommitMessage(commitMsgFile);

  if (!commitMessage) {
    return 1;
  }

  console.log(`\n${colors.cyan}${colors.bold}✏️  Validating commit message...${colors.reset}\n`);

  const result = runCommitlint(commitMsgFile);

  if (result.success) {
    console.log(
      `${colors.green}✓ Commit message follows conventional commits format${colors.reset}\n`
    );
    return 0;
  }

  // Commit message validation failed
  console.log(`${colors.red}${colors.bold}✗ Commit message validation failed${colors.reset}\n`);

  console.log(`${colors.cyan}Your commit message:${colors.reset}`);
  console.log(`${colors.yellow}"${commitMessage}"${colors.reset}\n`);

  // Show commitlint output if available
  if (result.stdout || result.stderr) {
    console.log(`${colors.red}Validation errors:${colors.reset}`);
    if (result.stdout) console.log(result.stdout);
    if (result.stderr) console.log(result.stderr);
  }

  console.log(`${colors.yellow}${colors.bold}💡 Conventional Commits Format:${colors.reset}`);
  console.log(`${colors.cyan}  <type>(<scope>): <description>${colors.reset}\n`);

  console.log(`${colors.yellow}Valid types:${colors.reset}`);
  console.log(`  ${colors.green}feat${colors.reset}     - New feature`);
  console.log(`  ${colors.green}fix${colors.reset}      - Bug fix`);
  console.log(`  ${colors.green}docs${colors.reset}     - Documentation changes`);
  console.log(
    `  ${colors.green}style${colors.reset}    - Code style changes (formatting, missing semi-colons, etc.)`
  );
  console.log(
    `  ${colors.green}refactor${colors.reset} - Code refactoring (neither fixes a bug nor adds a feature)`
  );
  console.log(`  ${colors.green}perf${colors.reset}     - Performance improvements`);
  console.log(`  ${colors.green}test${colors.reset}     - Adding or updating tests`);
  console.log(
    `  ${colors.green}build${colors.reset}    - Build system changes (npm, webpack, etc.)`
  );
  console.log(`  ${colors.green}ci${colors.reset}       - CI configuration changes`);
  console.log(
    `  ${colors.green}chore${colors.reset}    - Other changes (doesn't modify src or test files)\n`
  );

  console.log(`${colors.yellow}Examples:${colors.reset}`);
  console.log(`  ${colors.green}✓ feat: add dark mode toggle${colors.reset}`);
  console.log(`  ${colors.green}✓ fix: resolve color contrast issue in Button${colors.reset}`);
  console.log(`  ${colors.green}✓ docs: update git hooks documentation${colors.reset}`);
  console.log(`  ${colors.green}✓ feat(design-system): add new Card component${colors.reset}`);
  console.log(`  ${colors.green}✓ refactor(api): simplify error handling${colors.reset}\n`);

  console.log(`${colors.yellow}Common mistakes:${colors.reset}`);
  console.log(`  ${colors.red}✗ Add new feature${colors.reset} (missing type)`);
  console.log(`  ${colors.red}✗ Feature: add dark mode${colors.reset} (use 'feat' not 'Feature')`);
  console.log(`  ${colors.red}✗ feat:add dark mode${colors.reset} (missing space after colon)`);
  console.log(
    `  ${colors.red}✗ feat: Add dark mode${colors.reset} (description should be lowercase)\n`
  );

  console.log(`${colors.cyan}Tips:${colors.reset}`);
  console.log(`  - Type must be lowercase`);
  console.log(`  - Description must be lowercase and not end with a period`);
  console.log(`  - Scope is optional but must be in parentheses`);
  console.log(`  - Use present tense: "add" not "added" or "adds"\n`);

  console.log(`${colors.yellow}To bypass this check:${colors.reset} git commit --no-verify\n`);

  return 1;
}

process.exit(main());
