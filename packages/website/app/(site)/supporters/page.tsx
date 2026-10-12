import type { Metadata } from 'next';

import { PageHeading } from '@/components/pageHeading/pageHeading';
import { SiteFrame } from '@/components/siteFrame/siteFrame';
import { SiteSection } from '@/components/siteSection/siteSection';
import { SupporterList } from '@/components/supporterList/supporterList';

export const metadata: Metadata = {
  title: 'Apoiadores · Redzone Boss',
  description: 'Quem ajuda o Redzone Boss a chegar a mais gente.',
  alternates: { canonical: '/supporters' },
};

export default function SupportersPage() {
  return (
    <SiteFrame>
      <SiteSection width="narrow" innerClassName="flex flex-col gap-10">
        <PageHeading eyebrow="APOIADORES" title="Quem leva o jogo adiante">
          <p className="m-0">
            Perfis, podcasts e criadores que trouxeram gente para o Redzone Boss. Obrigado!
          </p>
        </PageHeading>
        <SupporterList />
      </SiteSection>
    </SiteFrame>
  );
}
