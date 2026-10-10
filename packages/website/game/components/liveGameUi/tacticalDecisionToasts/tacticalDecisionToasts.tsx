/**
 * Tactical Decision Toasts
 *
 * Fixed-position prompts shown while a tactical decision is outstanding and the
 * pause modal is closed: a "press ESC" nudge when the user decides, or an
 * "AI is choosing" indicator when the AI decision maker is on.
 */

import type { TacticalPrompt } from '@game/lib/gamePlay/types';

export interface TacticalDecisionToastsProps {
  isAwaitingDecision: boolean;
  tacticalPrompt: TacticalPrompt | null;
  showPauseModal: boolean;
  aiDecisionMaker: boolean;
}

export function TacticalDecisionToasts({
  isAwaitingDecision,
  tacticalPrompt,
  showPauseModal,
  aiDecisionMaker,
}: TacticalDecisionToastsProps) {
  // Tactical decisions now appear in Pause Modal (ESC key)
  if (!isAwaitingDecision || !tacticalPrompt || showPauseModal) return null;

  if (aiDecisionMaker) {
    return (
      <div className="fixed bottom-20 left-1/2 transform -translate-x-1/2 z-40">
        <div className="bg-blue-500/90 text-white px-6 py-3 rounded-lg shadow-xl border-2 border-blue-400">
          <p className="text-sm font-medium flex items-center gap-2">
            <span className="animate-pulse">🤖</span>
            AI Decision Maker is choosing...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed bottom-20 left-1/2 transform -translate-x-1/2 z-40 animate-bounce">
      <div className="bg-primary/90 text-primary-foreground px-6 py-3 rounded-lg shadow-xl border-2 border-primary">
        <p className="text-sm font-medium">
          🚨 Tactical Decision Required - Press{' '}
          <kbd className="px-2 py-1 bg-white/20 rounded mx-1">ESC</kbd> to decide
        </p>
      </div>
    </div>
  );
}
