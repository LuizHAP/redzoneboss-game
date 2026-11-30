import { AdminSidebar } from '@admin/components/adminSidebar/adminSidebar';
import { countActiveInvites } from '@admin/server/data/countActiveInvites';
import { countPendingIdeas } from '@admin/server/data/countPendingIdeas';
import { requireAdmin } from '@admin/server/session/requireAdmin';
import { getDatabase } from '@game/server/db/database';

/** The sidebar beside the page, for an admin only. */
export async function AdminFrame({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const db = getDatabase();
  const [inviteCount, ideaCount] = await Promise.all([
    countActiveInvites(db),
    countPendingIdeas(db),
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-admin-page text-admin-ink md:flex-row">
      <AdminSidebar inviteCount={inviteCount} ideaCount={ideaCount} admin={admin} />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
