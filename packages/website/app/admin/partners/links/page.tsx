import { PartnersFrame } from '@admin/components/partnersFrame/partnersFrame';
import { SignupSourcesScreen } from '@admin/screens/signupSourcesScreen/signupSourcesScreen';
import { countPartners } from '@admin/server/data/countPartners';
import { listSignupSources } from '@admin/server/data/listSignupSources';
import { requireAdmin } from '@admin/server/session/requireAdmin';
import { getDatabase } from '@game/server/db/database';

export default async function PartnerLinksPage() {
  await requireAdmin();
  const db = getDatabase();
  const [counts, rows] = await Promise.all([countPartners(db), listSignupSources(db)]);
  return (
    <PartnersFrame counts={counts}>
      <SignupSourcesScreen rows={rows} />
    </PartnersFrame>
  );
}
