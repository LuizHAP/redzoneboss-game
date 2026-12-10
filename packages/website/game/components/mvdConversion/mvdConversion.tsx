'use client';

import { useEffect } from 'react';

import { trackEvent } from '@/lib/analytics/trackEvent';
import { isGlobalPrivacyControlOn } from '@/lib/mvd/isGlobalPrivacyControlOn';
import {
  forgetKeptMvdId,
  hasKeptMvdId,
  rememberMvdConversionSent,
  wasMvdConversionSent,
} from '@/lib/mvd/keptMvdId';
import { loadMvdScript } from '@/lib/mvd/loadMvdScript';
import { MVD_CONVERSION_EVENT, mvdKey } from '@/lib/mvd/mvdConfig';
import { readMvdCidFromSearch } from '@/lib/mvd/readMvdCidFromSearch';

export function MvdConversion() {
  useEffect(() => {
    const key = mvdKey();
    if (key === null) return;
    if (isGlobalPrivacyControlOn()) {
      forgetKeptMvdId();
      return;
    }
    if (!hasKeptMvdId() && readMvdCidFromSearch(window.location.search) === null) return;
    // The address can carry the id again after the conversion, and the plain tag keeps it again.
    if (wasMvdConversionSent()) {
      forgetKeptMvdId();
      return;
    }
    loadMvdScript({
      key,
      event: MVD_CONVERSION_EVENT,
      onLoad: () => {
        forgetKeptMvdId();
        rememberMvdConversionSent();
        trackEvent('mvd_conversion_sent');
      },
    });
  }, []);

  return null;
}
