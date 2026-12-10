'use client';

import { useEffect } from 'react';

import { isGlobalPrivacyControlOn } from '@/lib/mvd/isGlobalPrivacyControlOn';
import { forgetKeptMvdId } from '@/lib/mvd/keptMvdId';
import { loadMvdScript } from '@/lib/mvd/loadMvdScript';
import { mvdKey } from '@/lib/mvd/mvdConfig';
import { readMvdCidFromSearch } from '@/lib/mvd/readMvdCidFromSearch';

export function MvdIdCapture() {
  useEffect(() => {
    const key = mvdKey();
    if (key === null) return;
    if (isGlobalPrivacyControlOn()) {
      forgetKeptMvdId();
      return;
    }
    if (readMvdCidFromSearch(window.location.search) === null) return;
    loadMvdScript({ key });
  }, []);

  return null;
}
