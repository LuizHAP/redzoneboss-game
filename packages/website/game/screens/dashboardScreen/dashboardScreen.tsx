'use client';

import type { DashboardScreenProps } from './types';

import { HqPage } from '@game/components/hq/hqPage/hqPage';

export function DashboardScreen({ bracket = null, agenda, readId }: DashboardScreenProps) {
  return <HqPage bracket={bracket} agenda={agenda} readId={readId} />;
}
