import type { OpenInjury } from '@endzone/league/repositories/injury/types';
import { AlertCircle, Pause, Play, UserMinus, Users, type LucideIcon } from 'lucide-react';

import type { PlayerStatus } from '@game/lib/roster/types';

export interface PlayerActionOption {
  action: PlayerStatus;
  label: string;
  icon: LucideIcon;
  variant: 'default' | 'destructive' | 'outline';
  description: string;
  hint?: string;
}

const option = (
  action: PlayerStatus,
  label: string,
  icon: LucideIcon,
  variant: PlayerActionOption['variant'],
  description: string
): PlayerActionOption => ({ action, label, icon, variant, description });

const BENCH = option('inactive', 'Bench Player', Pause, 'outline', 'Move to inactive roster');
const TO_IR = option(
  'injured_reserve',
  'Place on IR',
  AlertCircle,
  'outline',
  'Move to injured reserve'
);
const TO_PS = option('practice_squad', 'Move to PS', Users, 'outline', 'Move to practice squad');
const CUT = option('free_agent', 'Cut Player', UserMinus, 'destructive', 'Release this player');
const ACTIVATE = option('active', 'Activate', Play, 'default', 'Move to active roster');

function irHint(injury: Pick<OpenInjury, 'weeksLeft' | 'seasonEnding'>): string {
  if (injury.seasonEnding) return 'Injured for the season: Place on IR is available.';
  const weeks = `${injury.weeksLeft} more ${injury.weeksLeft === 1 ? 'week' : 'weeks'}`;
  return `Injured for ${weeks}: Place on IR is available.`;
}

// Only a player with an open injury can be placed on injured reserve.
export function playerActionOptions(
  status: PlayerStatus,
  injury?: Pick<OpenInjury, 'weeksLeft' | 'seasonEnding'>
): PlayerActionOption[] {
  const options = statusOptions(status);
  if (injury === undefined) return options.filter((entry) => entry.action !== 'injured_reserve');
  return options.map((entry) =>
    entry.action === 'injured_reserve'
      ? { ...entry, description: irHint(injury), hint: irHint(injury) }
      : entry
  );
}

function statusOptions(status: PlayerStatus): PlayerActionOption[] {
  switch (status) {
    case 'active':
      return [BENCH, TO_IR, TO_PS, CUT];
    case 'inactive':
      return [ACTIVATE, TO_IR, TO_PS, CUT];
    case 'injured_reserve':
      return [
        ACTIVATE,
        option('inactive', 'Move to Inactive', Pause, 'outline', 'Move to inactive roster'),
        CUT,
      ];
    case 'practice_squad':
      return [
        option('active', 'Promote to Active', Play, 'default', 'Move to active roster'),
        option('inactive', 'Promote to Inactive', Pause, 'outline', 'Move to inactive roster'),
        option('free_agent', 'Release', UserMinus, 'destructive', 'Release from practice squad'),
      ];
    case 'suspended':
      return [
        option('active', 'Reinstate', Play, 'default', 'Reinstate to active roster'),
        option(
          'inactive',
          'Reinstate (Inactive)',
          Pause,
          'outline',
          'Reinstate to inactive roster'
        ),
      ];
    default:
      return [];
  }
}

const STATUS_DESCRIPTIONS: Partial<Record<PlayerStatus, string>> = {
  active: 'Player is on the active roster and available to play',
  inactive: 'Player is on the roster but inactive for games',
  injured_reserve: 'Player is injured and on the IR list',
  practice_squad: 'Player is on the practice squad',
  free_agent: 'Player is not signed to any team',
  suspended: 'Player is suspended from play',
};

export function statusDescription(status: PlayerStatus): string {
  return STATUS_DESCRIPTIONS[status] ?? '';
}

export function ratingTier(rating: number): string {
  if (rating >= 90) return 'Elite';
  if (rating >= 80) return 'Star';
  if (rating >= 70) return 'Starter';
  if (rating >= 60) return 'Backup';
  return 'Developmental';
}
