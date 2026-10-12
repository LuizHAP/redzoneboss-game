import { SectionHeading } from '@/components/sectionHeading/sectionHeading';
import { SiteSection } from '@/components/siteSection/siteSection';
import { getSiteCopy } from '@/lib/siteCopy/getSiteCopy';

export function FaqSection() {
  const t = getSiteCopy();

  return (
    <SiteSection id="faq" width="faq" innerClassName="flex flex-col gap-7">
      <SectionHeading title={t.faqTitle} />
      <div className="flex flex-col border-t border-site-divider">
        {t.faq.map((item, index) => (
          // A shared name lets the browser keep one answer open at a time.
          <details
            key={item.question}
            name="site-faq"
            open={index === 0}
            className="group border-b border-site-divider"
          >
            <summary className="flex min-h-[60px] cursor-pointer list-none items-center justify-between gap-4 py-4 text-left text-lg font-semibold text-site-text transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-site-amber [&::-webkit-details-marker]:hidden">
              <span>{item.question}</span>
              <span
                aria-hidden
                className="flex h-7 w-7 flex-none items-center justify-center rounded-md border border-site-outline font-display text-lg text-site-body group-open:text-site-amber"
              >
                <span className="group-open:hidden">+</span>
                <span className="hidden group-open:inline">–</span>
              </span>
            </summary>
            <p className="m-0 pb-5 pr-11 text-base text-site-body [text-wrap:pretty]">
              {item.answer}
              {item.email !== undefined && (
                <>
                  {' '}
                  <a
                    href={`mailto:${item.email}`}
                    className="text-site-amber underline underline-offset-2 hover:text-white"
                  >
                    {item.email}
                  </a>
                </>
              )}
            </p>
          </details>
        ))}
      </div>
    </SiteSection>
  );
}
