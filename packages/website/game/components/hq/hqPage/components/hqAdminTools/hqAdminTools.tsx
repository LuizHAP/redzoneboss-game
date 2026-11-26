import { Wrench } from 'lucide-react';
import { useState } from 'react';

import { adminTools } from './adminTools';
import { AdminToolCard } from './components/adminToolCard/adminToolCard';
import { TypedConfirmDialog } from './components/typedConfirmDialog/typedConfirmDialog';
import { useAdminTool } from './hooks/useAdminTool';
import type { AdminToolId } from './types';

import { useAdminTools } from '@game/lib/developmentToolsProvider';

export function HqAdminTools() {
  const { isAdmin, username } = useAdminTools();
  const [openId, setOpenId] = useState<AdminToolId | null>(null);
  const openTool = adminTools.find((tool) => tool.id === openId) ?? adminTools[0]!;
  const { run, onDone } = useAdminTool(openTool.id, () => setOpenId(null));

  if (!isAdmin) {
    return null;
  }

  return (
    <section
      aria-labelledby="admin-tools"
      className="mt-8 rounded-lg border border-yellow-500/50 bg-yellow-500/5 p-5"
    >
      <div className="flex items-center gap-2.5">
        <Wrench className="h-5 w-5 text-yellow-600 dark:text-yellow-500" aria-hidden="true" />
        <h2
          id="admin-tools"
          className="text-lg font-bold uppercase tracking-wide text-yellow-600 dark:text-yellow-500"
        >
          Admin tools
        </h2>
        <span className="ml-auto text-xs text-muted-foreground">Only admins see this box</span>
      </div>
      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
        {adminTools.map((tool) => (
          <AdminToolCard key={tool.id} tool={tool} onOpen={() => setOpenId(tool.id)} />
        ))}
      </div>
      {openId !== null && (
        <TypedConfirmDialog
          key={openId}
          tool={openTool}
          username={username}
          open
          onOpenChange={(open) => setOpenId(open ? openId : null)}
          run={run}
          onDone={onDone}
        />
      )}
    </section>
  );
}
