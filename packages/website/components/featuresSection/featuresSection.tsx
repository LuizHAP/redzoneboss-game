import type { FeaturesSectionProps } from './types';

import { SectionHeading } from '@/components/sectionHeading/sectionHeading';
import { SiteSection } from '@/components/siteSection/siteSection';
import { getSiteCopy } from '@/lib/siteCopy/getSiteCopy';

export function FeaturesSection({ lang }: FeaturesSectionProps) {
  const t = getSiteCopy(lang);

  return (
    <SiteSection id="features" innerClassName="flex flex-col gap-8">
      <SectionHeading eyebrow={t.ftEyebrow} title={t.ftTitle} />
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,260px),1fr))] gap-px overflow-hidden rounded-lg border border-site-divider bg-site-divider">
        {t.features.map((feature, index) => (
          <div key={feature.title} className="flex flex-col gap-3 bg-site-surface px-6 py-7">
            <div className="font-display text-[40px] font-semibold tabular-nums leading-none text-site-red">
              {String(index + 1).padStart(2, '0')}
            </div>
            <h3 className="m-0 font-display text-[22px] font-semibold uppercase leading-[1.1] tracking-[0.03em]">
              {feature.title}
            </h3>
            <p className="m-0 text-[15px] text-site-body [text-wrap:pretty]">{feature.body}</p>
          </div>
        ))}
      </div>
    </SiteSection>
  );
}
