#!/usr/bin/env node
/**
 * Cross-platform launcher for Endzone Simulator
 * Works on Windows (CMD, PowerShell, Git Bash) and Unix (macOS, Linux)
 */

import { spawn, spawnSync } from 'child_process';
import { existsSync } from 'fs';
import { platform } from 'os';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const isWindows = platform() === 'win32';
const args = process.argv.slice(2);

function detectBashVariant(bashPath) {
  try {
    const result = spawnSync(bashPath, ['-c', 'echo $OSTYPE'], {
      stdio: 'pipe',
      timeout: 2000,
    });
    if (result.status === 0) {
      const ostype = result.stdout.toString().trim();
      if (ostype === 'linux-gnu' || ostype.startsWith('linux')) return 'WSL';
      if (ostype.startsWith('msys') || ostype.startsWith('mingw')) return 'MSYS';
      if (ostype.startsWith('cygwin')) return 'CYGWIN';
    }
  } catch {
    // Fall through to path-based detection
  }
  const lower = bashPath.toLowerCase();
  if (lower.includes('cygwin')) return 'CYGWIN';
  if (lower.includes('system32')) return 'WSL';
  return 'MSYS';
}

function convertPathForBash(windowsPath, bashCmd) {
  if (!windowsPath || typeof windowsPath !== 'string') {
    throw new Error('convertPathForBash: invalid windowsPath');
  }
  if (!bashCmd || typeof bashCmd !== 'string') {
    throw new Error('convertPathForBash: invalid bashCmd');
  }

  let unixPath = windowsPath.replace(/\\/g, '/');
  if (/^[A-Za-z]:/.test(unixPath)) {
    const drive = unixPath[0].toLowerCase();
    const pathPart = unixPath.slice(2);

    const variant = detectBashVariant(bashCmd);
    switch (variant) {
      case 'CYGWIN':
        return `/cygdrive/${drive}${pathPart}`;
      case 'WSL':
        return `/mnt/${drive}${pathPart}`;
      case 'MSYS':
      default:
        return `/${drive}${pathPart}`;
    }
  }
  return unixPath;
}

function findBashOnWindows() {
  const possiblePaths = [
    'C:\\Program Files\\Git\\bin\\bash.exe',
    'C:\\Program Files (x86)\\Git\\bin\\bash.exe',
    'C:\\msys64\\usr\\bin\\bash.exe',
    'C:\\msys32\\usr\\bin\\bash.exe',
    'C:\\cygwin64\\bin\\bash.exe',
    'C:\\cygwin\\bin\\bash.exe',
    'bash.exe',
  ];

  for (const bashPath of possiblePaths) {
    if (bashPath === 'bash.exe') {
      try {
        const result = spawnSync('where', ['bash.exe'], { stdio: 'pipe' });
        if (result?.status === 0) {
          return 'bash.exe';
        }
      } catch {
        // where command failed, continue checking other paths
      }
    } else if (existsSync(bashPath)) {
      return bashPath;
    }
  }

  return null;
}

function runBashScript() {
  const scriptPath = join(__dirname, 'start-endzone.sh');

  if (!existsSync(scriptPath)) {
    console.error('Error: start-endzone.sh not found');
    process.exit(1);
  }

  let bashCmd;
  let bashArgs;

  if (isWindows) {
    bashCmd = findBashOnWindows();

    if (!bashCmd) {
      console.error('Error: Could not find bash on Windows.');
      console.error('Please install Git for Windows from https://git-scm.com/download/win');
      console.error('');
      console.error('Alternatively, you can run these commands directly:');
      console.error('  npm run dev:web       - Web browser mode');
      console.error('  npm run dev:electron  - Desktop app mode');
      process.exit(1);
    }

    const unixPath = convertPathForBash(scriptPath, bashCmd);
    bashArgs = [unixPath, ...args];
  } else {
    bashCmd = '/bin/bash';
    bashArgs = [scriptPath, ...args];
  }

  const child = spawn(bashCmd, bashArgs, {
    stdio: 'inherit',
    env: {
      ...process.env,
      TERM: process.env.TERM || 'xterm-256color',
    },
    shell: false,
  });

  child.on('error', (err) => {
    if (err.code === 'ENOENT') {
      console.error(`Error: Could not find bash at "${bashCmd}"`);
      console.error('Please ensure Git Bash or another bash shell is installed.');
    } else {
      console.error('Error launching Endzone Simulator:', err.message);
    }
    process.exit(1);
  });

  child.on('exit', (code, signal) => {
    if (signal) {
      process.exit(1);
    }
    process.exit(code ?? 0);
  });

  process.on('SIGINT', () => {
    if (!child.killed) child.kill('SIGINT');
  });
  process.on('SIGTERM', () => {
    if (!child.killed) child.kill('SIGTERM');
  });
}

runBashScript();
