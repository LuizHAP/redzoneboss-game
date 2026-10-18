'use client';

import type { HubSnapshot } from '@endzone/shared/types/hub';
import { useEffect } from 'react';

import { usePublishCareerHub } from './careerProvider';

export function CareerHub({ snapshot }: { snapshot: HubSnapshot | null }) {
  const publish = usePublishCareerHub();
  useEffect(() => {
    publish(snapshot);
  }, [publish, snapshot]);
  return null;
}
