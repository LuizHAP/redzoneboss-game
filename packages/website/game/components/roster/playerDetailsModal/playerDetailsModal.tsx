import { AlertCircle, Loader2, TrendingUp } from 'lucide-react';
import * as React from 'react';

import { PlayerActions } from './components/playerActions/playerActions';
import { PlayerDetailsSections } from './components/playerDetailsSections/playerDetailsSections';
import { PlayerHeader } from './components/playerHeader/playerHeader';
import { PlayerInjurySection } from './components/playerInjurySection/playerInjurySection';
import { playerActionOptions } from './playerActionOptions';
import type { PlayerDetailsModalProps } from './types';
import { usePlayerDevelopment } from './usePlayerDevelopment';

import { DevelopmentProjection } from '@game/components/roster/developmentProjection/developmentProjection';
import { OVRBreakdown } from '@game/components/roster/ovrBreakdown/ovrBreakdown';
import { Alert, AlertDescription } from '@game/components/ui/alert/alert';
import { Dialog, DialogContent } from '@game/components/ui/dialog/dialog';
import { Tabs, TabsContent } from '@game/components/ui/tabs/tabs';
import {
  UnderlineTabsList,
  UnderlineTabsTrigger,
} from '@game/components/ui/underlineTabs/underlineTabs';
import type { Player } from '@game/lib/roster/types';

import { trackEvent } from '@/lib/analytics/trackEvent';

export function PlayerDetailsModal({
  player,
  injury,
  isOpen,
  onClose,
  onUpdateStatus,
  onRelease,
}: PlayerDetailsModalProps) {
  const [isUpdating, setIsUpdating] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [tab, setTab] = React.useState<'details' | 'ovr'>('details');
  const { development, isLoading } = usePlayerDevelopment(player?.id ?? null, isOpen);
  const hurtPlayerId = isOpen && injury ? injury.playerId : null;
  React.useEffect(() => {
    if (hurtPlayerId !== null) trackEvent('feature_used', { feature: 'roster.injured_player' });
  }, [hurtPlayerId]);

  if (!player) return null;

  const handleAction = async (newStatus: Player['status']) => {
    if (newStatus === 'free_agent') {
      onRelease(player);
      return;
    }
    setIsUpdating(true);
    setError(null);
    try {
      await onUpdateStatus(player.id, newStatus);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update player status');
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className="flex max-h-[90dvh] max-w-3xl flex-col gap-0 overflow-y-auto p-0"
        data-testid="player-details-modal"
      >
        <PlayerHeader player={player} injury={injury} />
        {error !== null && (
          <Alert variant="destructive" className="mx-5 mt-4 w-auto">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <Tabs value={tab} onValueChange={(value) => setTab(value as 'details' | 'ovr')}>
          <UnderlineTabsList className="px-3">
            <UnderlineTabsTrigger value="details">Player Details</UnderlineTabsTrigger>
            <UnderlineTabsTrigger value="ovr">
              <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
              OVR Analysis
            </UnderlineTabsTrigger>
          </UnderlineTabsList>
          <TabsContent value="details" className="mt-0 px-5 py-4">
            {injury && <PlayerInjurySection injury={injury} />}
            <PlayerDetailsSections player={player} />
          </TabsContent>
          <TabsContent value="ovr" className="mt-0 px-5 py-4">
            {isLoading ? (
              <div className="flex justify-center py-10">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : (
              development && (
                <div className="flex flex-col gap-4">
                  <OVRBreakdown breakdown={development.breakdown} />
                  <DevelopmentProjection
                    predictions={development.predictions}
                    potential={development.potential}
                    currentAge={player.age}
                  />
                </div>
              )
            )}
          </TabsContent>
        </Tabs>
        <PlayerActions
          actions={playerActionOptions(player.status, injury)}
          busy={isUpdating}
          onAction={(status) => void handleAction(status)}
        />
      </DialogContent>
    </Dialog>
  );
}
