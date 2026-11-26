import { PartnersFrame } from '@admin/components/partnersFrame/partnersFrame';
import { WEEKLY_QUEUE_SIZE, weeklyQueue } from '@admin/lib/prospects/weeklyQueue';
import { QueueScreen } from '@admin/screens/queueScreen/queueScreen';
import { countPartners } from '@admin/server/data/countPartners';
import { listProspects } from '@admin/server/data/listProspects';
import { requireAdmin } from '@admin/server/session/requireAdmin';
import { getDatabase } from '@game/server/db/database';

export default async function PartnersQueuePage() {
  await requireAdmin();
  const db = getDatabase();
  const [counts, rows] = await Promise.all([countPartners(db), listProspects(db)]);
  const everyone = weeklyQueue(rows, Number.MAX_SAFE_INTEGER);
  return (
    <PartnersFrame counts={counts}>
      <QueueScreen
        rows={everyone.slice(0, WEEKLY_QUEUE_SIZE)}
        waiting={Math.max(0, everyone.length - WEEKLY_QUEUE_SIZE)}
      />
    </PartnersFrame>
  );
}
