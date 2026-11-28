'use client';

import { useEffect } from 'react';

import {
  forgetAccountOrigin,
  hasAccountOriginCookie,
  keepFirstAccountOrigin,
} from '@/lib/campaign/accountOriginCookie';
import { ACCOUNT_ORIGIN_ENABLED } from '@/lib/campaign/accountOriginSwitch';
import { readAccountOrigin } from '@/lib/campaign/readAccountOrigin';

interface GlobalPrivacyControl {
  globalPrivacyControl?: boolean;
}

export function AccountOriginCapture({ forget = false }: { forget?: boolean }) {
  useEffect(() => {
    if (!ACCOUNT_ORIGIN_ENABLED) return;
    if (forget || (navigator as GlobalPrivacyControl).globalPrivacyControl === true) {
      forgetAccountOrigin();
      return;
    }
    if (hasAccountOriginCookie()) return;
    const origin = readAccountOrigin(
      window.location.search,
      document.referrer,
      window.location.host
    );
    if (origin !== null) keepFirstAccountOrigin(origin);
  }, [forget]);

  return null;
}
