import type {
  CoachChoice,
  GameLevelsView,
} from '@endzone/league/services/teamAggressiveness/types';
import { useCallback, useRef, useState } from 'react';

import { saveAggressivenessChoice } from '@game/lib/aggressiveness/saveAggressivenessChoice';

const REFUSED = 'Não foi possível mudar a agressividade. O nível anterior continua.';
const GAME_OVER = 'O jogo já terminou.';

interface Options {
  gameId: string | null;
  readSnap: () => number | null;
  onAnswer: (levels: GameLevelsView) => void;
  enabled: boolean;
}

export function useAggressivenessChoice({ gameId, readSnap, onAnswer, enabled }: Options) {
  const [pending, setPending] = useState<CoachChoice | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [startsNextPlay, setStartsNextPlay] = useState(false);
  const latest = useRef(0);

  const choose = useCallback(
    async (choice: CoachChoice) => {
      if (!enabled || gameId === null) return;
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
      setStartsNextPlay(saved.appliesFromNextPlay);
    },
    [enabled, gameId, readSnap, onAnswer]
  );

  return { choose, pending, error, startsNextPlay };
}
