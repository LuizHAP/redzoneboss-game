import type { SimulationEvent, SimulationGameState } from '@endzone/shared/types/simulation';
import * as React from 'react';

import { useHighlightSequence } from '@game/hooks/useHighlightSequence/useHighlightSequence';
import { useLatestCaption } from '@game/hooks/useLatestCaption/useLatestCaption';
import { finalHighlightOf, SUMMARY_AFTER_FINAL_MS } from '@game/lib/gamePlay/finalHighlight';
import { captionOfLastPlay } from '@game/lib/gamePlay/logCaption';
import type { FieldHighlight, SimulationSpeed } from '@game/lib/gamePlay/types';

interface FieldReplayGame {
  fieldHighlights: FieldHighlight[];
  gameState: SimulationGameState | null;
  openedFinished: boolean;
  plays: SimulationEvent[];
}

/**
 * What the field replays and the caption under it. Once the game is over FINAL follows the last
 * play's replays, or comes at once when no play ended it on the field (Sim to End, a game opened
 * finished), and the final summary is ready 1.6 s after the word comes in.
 */
export function useFieldReplay(
  { fieldHighlights, gameState, openedFinished, plays }: FieldReplayGame,
  homeTeamId: string,
  speed?: SimulationSpeed
) {
  const isOver = gameState?.phase === 'game_over';
  const [lastRunning, setLastRunning] = React.useState(fieldHighlights);
  if (!isOver && lastRunning !== fieldHighlights) setLastRunning(fieldHighlights);

  const quarter = gameState?.clock.quarter ?? 4;
  const home = gameState?.score.home ?? 0;
  const away = gameState?.score.away ?? 0;
  const highlights = React.useMemo(() => {
    if (!isOver) return fieldHighlights;
    const final = finalHighlightOf(quarter, { home, away });
    return fieldHighlights === lastRunning ? [final] : [...fieldHighlights, final];
  }, [isOver, fieldHighlights, lastRunning, quarter, home, away]);

  const sequence = useHighlightSequence(highlights, speed);
  const replayed = useLatestCaption(sequence.highlight);
  // A kneel or a spike has no replay, so the caption reads it from the log
  const caption =
    fieldHighlights.length === 0 ? (captionOfLastPlay(plays, homeTeamId) ?? replayed) : replayed;
  const finalOnField = sequence.highlight?.kind === 'final';
  const [finalHeld, setFinalHeld] = React.useState(false);
  React.useEffect(() => {
    if (!finalOnField) return;
    const timer = setTimeout(() => setFinalHeld(true), SUMMARY_AFTER_FINAL_MS);
    return () => clearTimeout(timer);
  }, [finalOnField]);

  return { sequence, caption, summaryReady: isOver && (openedFinished || finalHeld) };
}
