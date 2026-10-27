'use client';

import type { DashboardScreenProps } from './types';

import { HqPage } from '@game/components/hq/hqPage/hqPage';

export function DashboardScreen({ bracket = null }: DashboardScreenProps) {
  return <HqPage bracket={bracket} />;
}
