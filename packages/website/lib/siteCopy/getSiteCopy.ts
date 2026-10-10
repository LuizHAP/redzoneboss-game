import { siteCopyEnUs } from './siteCopyEnUs';
import { siteCopyPtBr } from './siteCopyPtBr';
import type { SiteCopy } from './types';

import type { Language } from '@/lib/i18n';

export function getSiteCopy(lang: Language): SiteCopy {
  return lang === 'pt-BR' ? siteCopyPtBr : siteCopyEnUs;
}
