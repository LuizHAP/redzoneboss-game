import type { Metadata } from 'next';

import { MediaKit } from '@/components/mediaKit/mediaKit';
import { PageHeading } from '@/components/pageHeading/pageHeading';
import { PartnerForm } from '@/components/partnerForm/partnerForm';
import { PartnerProgram } from '@/components/partnerProgram/partnerProgram';
import { SectionHeading } from '@/components/sectionHeading/sectionHeading';
import { SiteFrame } from '@/components/siteFrame/siteFrame';
import { SiteSection } from '@/components/siteSection/siteSection';

export const metadata: Metadata = {
  title: 'Programa de parceiros · Redzone Boss',
  description:
    'Para fan pages, podcasts e criadores de futebol americano: acesso antecipado, vagas no teste fechado para a sua audiência e um kit de mídia pronto.',
  alternates: { canonical: '/partners' },
};

export default function PartnersPage() {
  return (
    <SiteFrame>
      <SiteSection width="narrow" innerClassName="flex flex-col gap-12">
        <PageHeading eyebrow="PROGRAMA DE PARCEIROS" title="Leve o jogo para a sua audiência">
          <p className="m-0">
            Para quem fala de futebol americano e quer mostrar um manager feito no Brasil. Sem custo
            para você.
          </p>
        </PageHeading>
        <PartnerProgram />
        <MediaKit />
      </SiteSection>
      <SiteSection id="candidatura" width="narrow" innerClassName="flex flex-col gap-7">
        <SectionHeading eyebrow="CANDIDATURA" title="Quero ser parceiro" />
        <PartnerForm />
      </SiteSection>
    </SiteFrame>
  );
}
