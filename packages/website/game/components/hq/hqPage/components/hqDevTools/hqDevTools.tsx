import { LogOut, Wrench } from 'lucide-react';
import { useRouter } from 'next/navigation';

import { resetSeason } from './resetSeason';

import { Button } from '@game/components/ui/button/button';
import { developmentToolsEnabled } from '@game/lib/developmentTools';
import { useFranchise } from '@game/lib/franchise';
import { gamePaths } from '@game/navigation/gamePaths';

export function HqDevTools() {
  const router = useRouter();
  const { clearFranchise } = useFranchise();

  const handleChangeFranchise = async () => {
    await clearFranchise();
    router.push(gamePaths.franchiseChange);
  };

  const changeTeam = (
    <Button
      variant="outline"
      size="sm"
      onClick={() => {
        void handleChangeFranchise();
      }}
      className="border-yellow-500/30 hover:border-yellow-500/50"
    >
      <LogOut className="mr-1 h-4 w-4" />
      Change Team
    </Button>
  );

  // Changing team is the player's own choice; the season tools change the league everyone shares.
  if (!developmentToolsEnabled()) {
    return <div className="mt-8 flex flex-wrap gap-2">{changeTeam}</div>;
  }

  return (
    <div className="mt-8 rounded-lg border border-yellow-500/30 bg-muted/30 p-4">
      <div className="mb-3 flex items-center gap-2">
        <Wrench className="h-5 w-5 text-yellow-500" />
        <h2 className="text-lg font-bold text-yellow-500">Development Tools</h2>
      </div>
      <p className="mb-4 text-sm text-muted-foreground">
        Tools for testing and development purposes
      </p>
      <div className="flex flex-wrap gap-2">
        {changeTeam}
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            void resetSeason();
          }}
          className="border-red-500/30 text-red-500 hover:border-red-500/50 hover:text-red-400"
        >
          Reset Season
        </Button>
      </div>
    </div>
  );
}
