import type {
  AggressivenessLevel,
  GameLevelsView,
} from '@endzone/league/services/teamAggressiveness/types';
import { useEffect, useRef, useState } from 'react';

const NOTICE_MS = 5000;

export interface LevelChange {
  team: 'home' | 'away';
  level: AggressivenessLevel;
  fixed: boolean;
}

export interface LevelNotice {
  changes: LevelChange[];
  key: number;
}

/** `played` changes with each played snap, so a level changed any other way raises no notice. */
export function useLevelNotice(levels: GameLevelsView | null, played: unknown): LevelNotice | null {
  const [notice, setNotice] = useState<LevelNotice | null>(null);
  const previous = useRef<{ levels: GameLevelsView | null; played: unknown }>({
    levels,
    played,
  });
  const count = useRef(0);

  useEffect(() => {
    const before = previous.current;
    previous.current = { levels, played };
    if (levels === null || before.levels === null || before.played === played) return;
    const changes = (['home', 'away'] as const)
      .filter((team) => levels[team].level !== before.levels![team].level)
      .map((team) => ({ team, level: levels[team].level, fixed: levels[team].fixed }));
    if (changes.length === 0) return;
    setNotice({ changes, key: ++count.current });
  }, [levels, played]);

  useEffect(() => {
    if (notice === null) return;
    const timer = setTimeout(() => setNotice(null), NOTICE_MS);
    return () => clearTimeout(timer);
  }, [notice]);

  return notice;
}
