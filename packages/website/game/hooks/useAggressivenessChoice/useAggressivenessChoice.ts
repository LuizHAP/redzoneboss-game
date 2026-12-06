import type {
  CoachChoice,
  GameLevelsView,
} from '@endzone/league/services/teamAggressiveness/types';
import { useCallback, useEffect, useRef, useState } from 'react';

import { saveAggressivenessChoice } from '@game/lib/aggressiveness/saveAggressivenessChoice';

import { trackEvent } from '@/lib/analytics/trackEvent';

const REFUSED = 'Não foi possível mudar a agressividade. O nível anterior continua.';
const GAME_OVER = 'O jogo já terminou.';

interface Options {
  gameId: string | null;
  readSnap: () => number | null;
  onAnswer: (levels: GameLevelsView) => void;
  enabled: boolean;
  userSide: 'home' | 'away' | null;
  current: GameLevelsView | null;
  situation: { quarter: number; scoreDiff: number } | null;
}

export function useAggressivenessChoice({
  gameId,
  readSnap,
  onAnswer,
  enabled,
  userSide,
  current,
  situation,
}: Options) {
  const [pending, setPending] = useState<CoachChoice | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [startsNextPlay, setStartsNextPlay] = useState(false);
  const latest = useRef(0);
  const situationNow = useRef(situation);
  useEffect(() => {
    situationNow.current = situation;
  });

  const choose = useCallback(
    async (choice: CoachChoice) => {
      if (!enabled || gameId === null) return;
      const own = userSide === null ? undefined : current?.[userSide];
      const from: CoachChoice = own?.fixed === true ? own.level : 'auto';
      const request = ++latest.current;
      setPending(choice);
      setError(null);
      setStartsNextPlay(false);
      const saved = await saveAggressivenessChoice(gameId, choice, readSnap());
      if (request !== latest.current) return;
      setPending(null);
      if (saved.kind === 'refused') {
        setError(saved.gameOver ? GAME_OVER : REFUSED);
        return;
      }
      onAnswer(saved.aggressiveness);
      const after = userSide === null ? undefined : saved.aggressiveness[userSide];
      if (after !== undefined && situationNow.current !== null) {
        trackEvent('live_aggressiveness_changed', {
          from,
          to: choice,
          mode: choice === 'auto' ? 'automatic' : 'manual',
          level: after.level,
          quarter: situationNow.current.quarter,
          score_diff: situationNow.current.scoreDiff,
        });
      }
      setStartsNextPlay(saved.appliesFromNextPlay);
    },
    [enabled, gameId, readSnap, onAnswer, userSide, current]
  );

  return { choose, pending, error, startsNextPlay };
}
