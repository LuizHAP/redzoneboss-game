import { spawn } from 'node:child_process';

import type { Exec } from '../types';

export const runCommand: Exec = (file, args, { cwd, output }) =>
  new Promise((resolve, reject) => {
    const child = spawn(file, args, {
      cwd,
      stdio: output === 'inherited' ? 'inherit' : ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    let combined = '';
    const collect = (kind: 'stdout' | 'stderr') => (chunk: Buffer) => {
      const text = chunk.toString();
      if (kind === 'stdout') stdout += text;
      else stderr += text;
      combined += text;
      if (output === 'teed') (kind === 'stdout' ? process.stdout : process.stderr).write(chunk);
    };
    child.stdout?.on('data', collect('stdout'));
    child.stderr?.on('data', collect('stderr'));
    child.on('error', reject);
    child.on('close', (code) => resolve({ exitCode: code ?? 1, stdout, stderr, output: combined }));
  });
