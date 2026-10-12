import type { Metadata } from 'next';

import { PrivacyPolicy } from '@/components/privacyPolicy/privacyPolicy';
import { SiteFrame } from '@/components/siteFrame/siteFrame';

export const metadata: Metadata = {
  title: 'Política de privacidade · Redzone Boss',
  description:
    'Quais dados o Redzone Boss guarda, para que, por quanto tempo e como pedir a remoção.',
  alternates: { canonical: '/privacy' },
};

export default function PrivacyPage() {
  return (
    <SiteFrame>
      <PrivacyPolicy />
    </SiteFrame>
  );
}
