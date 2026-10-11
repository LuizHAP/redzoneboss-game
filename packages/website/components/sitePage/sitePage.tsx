import { CommunitySection } from '@/components/communitySection/communitySection';
import { FaqSection } from '@/components/faqSection/faqSection';
import { FeaturesSection } from '@/components/featuresSection/featuresSection';
import { Footer } from '@/components/footer/footer';
import { PreviewSection } from '@/components/previewSection/previewSection';
import { SiteHeader } from '@/components/siteHeader/siteHeader';
import { TopSection } from '@/components/topSection/topSection';
import { VisionSection } from '@/components/visionSection/visionSection';

export function SitePage() {
  return (
    <>
      <SiteHeader />
      <main>
        <TopSection />
        <PreviewSection />
        <VisionSection />
        <FeaturesSection />
        <FaqSection />
        <CommunitySection />
      </main>
      <Footer />
    </>
  );
}
