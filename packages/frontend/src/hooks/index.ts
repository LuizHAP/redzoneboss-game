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
