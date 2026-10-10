import Image from 'next/image';

import type { PreviewSectionProps } from './types';

import { SectionHeading } from '@/components/sectionHeading/sectionHeading';
import { SiteSection } from '@/components/siteSection/siteSection';
import { getSiteCopy } from '@/lib/siteCopy/getSiteCopy';

export function PreviewSection({ lang }: PreviewSectionProps) {
  const t = getSiteCopy(lang);

  return (
    <SiteSection id="preview" innerClassName="flex flex-col gap-7">
      <div className="flex max-w-[640px] flex-col gap-2.5">
        <SectionHeading eyebrow={t.pvEyebrow} title={t.pvTitle} />
        <p className="m-0 text-[17px] text-site-body [text-wrap:pretty]">{t.pvBody}</p>
      </div>
      <div className="relative aspect-[1440/1180] w-full overflow-hidden rounded-lg border border-site-edge bg-site-page shadow-[0_40px_100px_rgba(0,0,0,0.55)]">
        <Image
          src="/centralPreview.webp"
          alt={t.pvAlt}
          fill
          sizes="(min-width: 1240px) 1200px, 100vw"
          className="object-cover object-top"
        />
      </div>
      <p className="m-0 text-sm text-site-muted">{t.pvNote}</p>
    </SiteSection>
  );
}
