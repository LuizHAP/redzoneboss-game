import { parseIdeaFilter } from '@admin/lib/ideas/ideaFilters';
import { IdeasScreen } from '@admin/screens/ideasScreen/ideasScreen';
import { listIdeas } from '@admin/server/data/listIdeas';
import { requireAdmin } from '@admin/server/session/requireAdmin';
import { getDatabase } from '@game/server/db/database';

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function IdeasPage({ searchParams }: { searchParams: SearchParams }) {
  await requireAdmin();
  const filter = parseIdeaFilter((await searchParams).filter);
  const { ideas, counts } = await listIdeas(getDatabase(), filter);
  return <IdeasScreen filter={filter} ideas={ideas} counts={counts} />;
}
