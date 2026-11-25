import type { ExecResult } from '../types';

export function succeeded(file: string, args: string[], result: ExecResult): ExecResult {
  if (result.exitCode === 0) return result;
  const message = result.stderr.trim() || result.stdout.trim();
  throw new Error(message || `${file} ${args.join(' ')} exited with ${result.exitCode}`);
}
