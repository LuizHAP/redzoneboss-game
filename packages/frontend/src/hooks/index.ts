/**
 * Hooks barrel export
 *
 * This file provides clean imports for all custom hooks.
 * Import from '@/hooks' for convenient access to hooks.
 *
 * @module hooks
 *
 * @example
 * import { useAuth, useElectronAPI, useFranchise } from '@/hooks';
 */

// Electron hooks
export {
  useElectronAPI,
  useIsElectron,
  useWindowControls,
  useAppInfo,
  usePlatform,
  useIpc,
  useMenuEvents,
} from './useElectron';

// Re-export auth hook for convenience
export { useAuth } from '@/lib/auth';

// Re-export franchise hook for convenience
export { useFranchise } from '@/lib/franchise';
