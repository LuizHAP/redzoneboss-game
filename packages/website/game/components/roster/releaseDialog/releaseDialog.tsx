import { AlertCircle } from 'lucide-react';
import { useState } from 'react';

import type { ReleaseDialogProps } from './types';

import { CapImpactTable } from '@game/components/market/capImpactTable/capImpactTable';
import { Alert, AlertDescription } from '@game/components/ui/alert/alert';
import { Button } from '@game/components/ui/button/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@game/components/ui/dialog/dialog';
import { formatMoney } from '@game/lib/market/formatMoney';
import type { Player } from '@game/lib/roster/types';
import { releasePlayer } from '@game/server/actions/releasePlayer';

function contractText(player: Player): string {
  const years = `${player.contractYears} more ${player.contractYears === 1 ? 'year' : 'years'}`;
  return `${player.position} · age ${player.age} · OVR ${player.overallRating} · ${formatMoney(player.salary)} for ${years}`;
}

function ReleaseForm({
  player,
  payroll,
  rosterCount,
  onClose,
}: ReleaseDialogProps & { player: Player }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const space = payroll === null ? null : payroll.salaryCap - payroll.payroll;

  const release = async () => {
    setBusy(true);
    setError(null);
    const result = await releasePlayer({ playerId: player.id });
    setBusy(false);
    if (result.ok) {
      onClose();
    } else {
      setError(result.message ?? 'Something went wrong. Try again.');
    }
  };

  return (
    <>
      <div className="px-5 pb-3 pt-5">
        <DialogTitle className="font-display text-[22px] font-bold uppercase tracking-wide">
          Release {player.firstName} {player.lastName}?
        </DialogTitle>
        <DialogDescription className="mt-1.5 text-sm">{contractText(player)}</DialogDescription>
      </div>
      {error !== null && (
        <Alert variant="destructive" className="mx-5 mb-3 w-auto">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {payroll !== null && space !== null && (
        <div className="mx-5 overflow-hidden rounded-lg border">
          <CapImpactTable
            rows={[
              {
                label: 'Cap space',
                before: formatMoney(space),
                after: formatMoney(space + player.salary),
                tone: 'good',
              },
              {
                label: 'Payroll',
                before: formatMoney(payroll.payroll),
                after: formatMoney(payroll.payroll - player.salary),
              },
              ...(rosterCount === null
                ? []
                : [
                    {
                      label: 'Roster',
                      before: `${rosterCount} players`,
                      after: `${rosterCount - 1} players`,
                    },
                  ]),
            ]}
          />
        </div>
      )}
      <ul className="mx-5 mt-3.5 flex list-disc flex-col gap-1.5 pl-[18px] text-sm">
        <li>His full salary comes off your payroll right away.</li>
        <li>He goes to the free agency pool, where the other 31 teams can sign him.</li>
        <li>You can make him an offer later, but he may refuse.</li>
      </ul>
      <div className="flex flex-wrap justify-end gap-2 p-5">
        <Button variant="outline" className="min-h-11" onClick={onClose} disabled={busy}>
          Cancel
        </Button>
        <Button className="min-h-11 font-bold" onClick={() => void release()} disabled={busy}>
          Release player
        </Button>
      </div>
    </>
  );
}

export function ReleaseDialog({ player, payroll, rosterCount, onClose }: ReleaseDialogProps) {
  return (
    <Dialog open={player !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-[480px] gap-0 p-0" data-testid="release-dialog">
        {player !== null && (
          <ReleaseForm
            key={player.id}
            player={player}
            payroll={payroll}
            rosterCount={rosterCount}
            onClose={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
