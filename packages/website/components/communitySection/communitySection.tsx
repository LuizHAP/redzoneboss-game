import type { CommunitySectionProps } from './types';

import { Eyebrow } from '@/components/eyebrow/eyebrow';
import { siteButtonVariants } from '@/components/siteButton/siteButtonVariants';
import { SiteSection } from '@/components/siteSection/siteSection';
import { WrapperLink } from '@/components/wrapperLink/wrapperLink';
import { SITE_CONFIG, WHATSAPP_GROUP_URL } from '@/lib/constants';
import { isPresent } from '@/lib/isPresent';
import { getSiteCopy } from '@/lib/siteCopy/getSiteCopy';
import { cn } from '@/lib/utils';

const COMMUNITY_BACKGROUND = {
  backgroundImage:
    'radial-gradient(ellipse 60% 80% at 50% 0%, rgba(220, 38, 38, 0.22), transparent 70%)',
};

export function CommunitySection({ whatsappUrl = WHATSAPP_GROUP_URL }: CommunitySectionProps) {
  const t = getSiteCopy();

  return (
    <SiteSection
      width="narrow"
      bordered={false}
      style={COMMUNITY_BACKGROUND}
      innerClassName="flex flex-col items-center gap-4 text-center"
    >
      <Eyebrow>{t.joEyebrow}</Eyebrow>
      <h2 className="m-0 font-display text-4xl font-semibold uppercase leading-none text-site-text min-[760px]:text-[52px]">
        {t.joTitle}
      </h2>
      <p className="m-0 text-lg text-site-lede [text-wrap:pretty]">{t.joBody}</p>
      <div className="mt-2 flex flex-wrap justify-center gap-3">
        {isPresent(whatsappUrl) && (
          <WrapperLink
            href={whatsappUrl}
            className={cn(
              siteButtonVariants({ tone: 'red' }),
              'h-[52px] px-[22px] font-display text-base tracking-[0.1em]'
            )}
          >
            {t.joWhatsapp}
          </WrapperLink>
        )}
        <WrapperLink
          href={`mailto:${SITE_CONFIG.email}`}
          className={cn(
            siteButtonVariants({ tone: isPresent(whatsappUrl) ? 'outline' : 'red' }),
            'h-[52px] px-6 text-base font-semibold'
          )}
        >
          {SITE_CONFIG.email}
        </WrapperLink>
        <WrapperLink
          href={SITE_CONFIG.instagram}
          className={cn(
            siteButtonVariants({ tone: 'outline' }),
            'h-[52px] px-[22px] font-display text-base tracking-[0.1em]'
          )}
        >
          {t.joInstagram}
        </WrapperLink>
      </div>
    </SiteSection>
  );
}
