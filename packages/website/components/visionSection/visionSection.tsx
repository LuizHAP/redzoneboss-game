import type { VisionSectionProps } from './types';

import { SectionHeading } from '@/components/sectionHeading/sectionHeading';
import { SiteSection } from '@/components/siteSection/siteSection';
import { getSiteCopy } from '@/lib/siteCopy/getSiteCopy';

export function VisionSection({ lang }: VisionSectionProps) {
  const t = getSiteCopy(lang);

  return (
    <SiteSection
      className="bg-site-band"
      innerClassName="grid grid-cols-[repeat(auto-fit,minmax(min(100%,360px),1fr))] items-start gap-x-16 gap-y-10"
    >
      <SectionHeading eyebrow={t.viEyebrow} title={t.viTitle} />
      <div className="flex flex-col gap-[18px] text-lg text-site-lede [text-wrap:pretty]">
        <p className="m-0">{t.vi1}</p>
        <p className="m-0 border-t border-site-divider pt-[18px] font-display text-2xl font-medium uppercase leading-tight tracking-[0.02em] text-white">
          {t.vi2}
        </p>
      </div>
    </SiteSection>
  );
}
