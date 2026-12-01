import { assertLocalServices } from '@/config/assertLocalServices';

// assertLocalServices trusts NODE_ENV=production or test; the burst writes accounts, so it checks
// the addresses whatever the mode says.
export function assertBurstIsLocal(env: NodeJS.ProcessEnv = process.env): void {
  assertLocalServices({ ...env, NODE_ENV: 'development' });
}
