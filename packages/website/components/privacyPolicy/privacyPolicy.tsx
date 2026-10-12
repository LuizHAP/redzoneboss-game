import { PRIVACY_UPDATED_AT, privacySections } from './privacySections';

import { PageHeading } from '@/components/pageHeading/pageHeading';
import { SiteSection } from '@/components/siteSection/siteSection';

export function PrivacyPolicy() {
  return (
    <SiteSection width="narrow" innerClassName="flex flex-col gap-10">
      <PageHeading eyebrow="LGPD" title="Política de privacidade">
        <p className="m-0">Última atualização: {PRIVACY_UPDATED_AT}.</p>
      </PageHeading>
      {privacySections.map((section) => (
        <section key={section.title} className="flex flex-col gap-3">
          <h2 className="m-0 font-display text-2xl font-semibold uppercase text-site-text">
            {section.title}
          </h2>
          {section.paragraphs?.map((paragraph) => (
            <p key={paragraph} className="m-0 text-[17px] leading-relaxed text-site-body">
              {paragraph}
            </p>
          ))}
          {section.items !== undefined && (
            <ul className="m-0 flex list-disc flex-col gap-2 pl-5 text-[17px] leading-relaxed text-site-body">
              {section.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </SiteSection>
  );
}
