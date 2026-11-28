import type { AgendaLinkItem, AgendaSource } from './types';

import { slotLabel } from '@game/lib/draft/slotLabel';
import { gamePaths } from '@game/navigation/gamePaths';

const DRAFT_LINK = {
  kind: 'link',
  type: 'draft',
  cta: 'Draft',
  to: gamePaths.draft,
  feature: 'central.draft',
} as const;

export function draftItem({ draft }: AgendaSource): AgendaLinkItem | null {
  if (draft === null || draft.state === 'complete') return null;
  if (draft.state === 'on_clock') {
    return {
      ...DRAFT_LINK,
      title: 'Draft: you are on the clock',
      reason:
        draft.currentSlot === null
          ? 'Week 1 waits for the draft'
          : `Pick ${slotLabel(draft.currentSlot)}`,
      tone: 'urgent',
    };
  }
  const started = (draft.currentOverall ?? 1) > 1;
  return {
    ...DRAFT_LINK,
    title: started ? 'Draft: in progress' : 'Draft: up next',
    reason:
      draft.nextCoachSlot === null
        ? 'Week 1 starts after the draft'
        : `Your next pick: ${slotLabel(draft.nextCoachSlot)}`,
    tone: 'normal',
  };
}

export function rosterCutItem({ draft }: AgendaSource): AgendaLinkItem | null {
  if (draft === null || draft.rosterOver === null) return null;
  return {
    kind: 'link',
    type: 'roster_cut',
    title: `Roster at ${draft.rosterOver.active}`,
    reason: `Cut down to ${draft.rosterOver.limit} before week 1`,
    tone: 'normal',
    cta: 'Roster',
    to: gamePaths.roster,
    feature: 'central.roster_cut',
  };
}
