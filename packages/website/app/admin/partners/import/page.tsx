import { ProspectImportScreen } from '@admin/screens/prospectImportScreen/prospectImportScreen';
import { readKnownProspects } from '@admin/server/data/readKnownProspects';
import { requireAdmin } from '@admin/server/session/requireAdmin';
import { getDatabase } from '@game/server/db/database';

export default async function PartnersImportPage() {
  await requireAdmin();
  const { handles, refs } = await readKnownProspects(getDatabase());
  return <ProspectImportScreen known={{ handles: [...handles], refs: [...refs] }} />;
}
