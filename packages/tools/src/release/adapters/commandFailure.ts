import type { CommandResult } from '../types';

export function commandFailure(file: string, args: string[], result: CommandResult): never {
  const text = result.stderr.trim() || result.stdout.trim();
  throw new Error(text === '' ? `${file} ${args.join(' ')} exited with ${result.code}` : text);
}
