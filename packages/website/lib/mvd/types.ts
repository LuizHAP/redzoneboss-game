import type { MVD_CONVERSION_EVENT } from './mvdConfig';

export interface MvdScriptOptions {
  key: string;
  event?: typeof MVD_CONVERSION_EVENT;
  onLoad?: () => void;
}
