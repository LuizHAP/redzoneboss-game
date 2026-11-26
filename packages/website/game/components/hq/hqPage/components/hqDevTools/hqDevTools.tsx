import { LogOut, Wrench } from 'lucide-react';
import { useRouter } from 'next/navigation';

import { resetSeason } from './resetSeason';

import { Button } from '@game/components/ui/button/button';
import { useDevelopmentToolsEnabled } from '@game/lib/developmentToolsProvider';
import { useFranchise } from '@game/lib/franchise';
import { gamePaths } from '@game/navigation/gamePaths';

export function HqDevTools() {
  const router = useRouter();
  const { clearFranchise } = useFranchise();
  const developmentTools = useDevelopmentToolsEnabled();

  const handleChangeFranchise = async () => {
    await clearFranchise();
    router.push(gamePaths.franchiseChange);
  };

  if (!developmentTools) {
    return null;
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
