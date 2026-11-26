import { Suspense } from 'react';

import { CommunitySection } from '@/components/communitySection/communitySection';
import { FaqSection } from '@/components/faqSection/faqSection';
import { FeaturesSection } from '@/components/featuresSection/featuresSection';
import { HighlightsSection } from '@/components/highlightsSection/highlightsSection';
import { PreviewSection } from '@/components/previewSection/previewSection';
import { SiteFrame } from '@/components/siteFrame/siteFrame';
import { TopSection } from '@/components/topSection/topSection';
import { VisionSection } from '@/components/visionSection/visionSection';

export function SitePage() {
  return (
    <SiteFrame>
      <TopSection />
      <PreviewSection />
      <VisionSection />
      <FeaturesSection />
      <Suspense>
        <HighlightsSection />
      </Suspense>
      <FaqSection />
      <CommunitySection />
    </SiteFrame>
  );
}
