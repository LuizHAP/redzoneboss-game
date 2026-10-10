import type { SitePageProps } from './types';

import { CommunitySection } from '@/components/communitySection/communitySection';
import { FaqSection } from '@/components/faqSection/faqSection';
import { FeaturesSection } from '@/components/featuresSection/featuresSection';
import { Footer } from '@/components/footer/footer';
import { PreviewSection } from '@/components/previewSection/previewSection';
import { SiteHeader } from '@/components/siteHeader/siteHeader';
import { TopSection } from '@/components/topSection/topSection';
import { VisionSection } from '@/components/visionSection/visionSection';

export function SitePage({ lang, game }: SitePageProps) {
  return (
    <div lang={lang}>
      <SiteHeader lang={lang} game={game} />
      <main>
        <TopSection lang={lang} game={game} />
        <PreviewSection lang={lang} />
        <VisionSection lang={lang} />
        <FeaturesSection lang={lang} />
        <FaqSection lang={lang} />
        <CommunitySection lang={lang} />
      </main>
      <Footer lang={lang} />
    </div>
  );
}
