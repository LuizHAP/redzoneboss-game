import type { PlayoffSeedingRead } from '@game/server/data/season/types';

export type SeedingTeam = PlayoffSeedingRead['afc'][number];

export interface SeedingCardProps {
  conference: 'AFC' | 'NFC';
  seeding: SeedingTeam[];
  userTeamId?: string;
}
