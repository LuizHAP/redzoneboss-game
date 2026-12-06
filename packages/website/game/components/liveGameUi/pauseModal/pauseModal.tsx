import * as React from 'react';

import { AiDecidesSwitch } from './components/aiDecidesSwitch/aiDecidesSwitch';
import { PauseFooter } from './components/pauseFooter/pauseFooter';
import { PauseHeader } from './components/pauseHeader/pauseHeader';
import { PauseTabPanels } from './components/pauseTabPanels/pauseTabPanels';
import { PauseTabs } from './components/pauseTabs/pauseTabs';
import type { PauseModalProps, TabType } from './types';

import { trackEvent } from '@/lib/analytics/trackEvent';

export function PauseModal({
  isOpen,
  onClose,
  onResume,
  stadium,
  aggressivenessSlot,
  ...panels
}: PauseModalProps) {
  const { isAwaitingDecision, aiDecisionMaker, toggleAiDecisionMaker } = panels;
  const [activeTab, setActiveTab] = React.useState<TabType>('stats');

  React.useEffect(() => {
    if (isOpen) setActiveTab(isAwaitingDecision ? 'decisions' : 'stats');
  }, [isOpen, isAwaitingDecision]);

  const handleClose = React.useCallback(() => {
    onClose();
    if (!isAwaitingDecision) onResume();
  }, [onClose, onResume, isAwaitingDecision]);

  const selectTab = (tab: TabType) => {
    trackEvent('feature_used', { feature: 'live.pause_menu_tab' });
    setActiveTab(tab);
  };

  if (!isOpen) return null;

  return (
    <div
      role="presentation"
      data-testid="pause-overlay"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 min-[560px]:p-4"
      onClick={handleClose}
    >
      <div role="presentation" className="contents" onClick={(e) => e.stopPropagation()}>
        <section
          role="dialog"
          aria-labelledby="pause-title"
          className="flex max-h-[90vh] w-full max-w-[760px] flex-col overflow-hidden rounded-lg border border-broadcast-line bg-broadcast-surface text-broadcast-ink shadow-2xl"
        >
          <PauseHeader stadium={stadium ?? null} onClose={handleClose} />
          <div className="grid shrink-0 gap-3 p-3.5 min-[560px]:grid-cols-[1fr_1.5fr] min-[560px]:px-5 min-[560px]:py-4">
            <AiDecidesSwitch enabled={aiDecisionMaker} onToggle={toggleAiDecisionMaker} />
            {aggressivenessSlot !== undefined && (
              <div className="flex flex-col gap-2 rounded-lg border border-broadcast-line bg-broadcast-raised px-3.5 py-3">
                {aggressivenessSlot}
              </div>
            )}
          </div>
          <PauseTabs
            active={activeTab}
            isAwaitingDecision={isAwaitingDecision}
            onSelect={selectTab}
          />
          <PauseTabPanels {...panels} activeTab={activeTab} onClose={handleClose} />
          <PauseFooter isAwaitingDecision={isAwaitingDecision} />
        </section>
      </div>
    </div>
  );
}
