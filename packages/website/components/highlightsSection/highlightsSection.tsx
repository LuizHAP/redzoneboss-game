import { HighlightCard } from './components/highlightCard/highlightCard';
import { highlightColumns } from './highlightColumns';
import { HIGHLIGHTS_ANCHOR } from './highlightsAnchor';
import { readHomeHighlights } from './readHomeHighlights';

import { SectionHeading } from '@/components/sectionHeading/sectionHeading';
import { SiteSection } from '@/components/siteSection/siteSection';
import { getSiteCopy } from '@/lib/siteCopy/getSiteCopy';

export async function HighlightsSection() {
  const highlights = await readHomeHighlights();
  if (highlights.length === 0) return null;
  const t = getSiteCopy();

  return (
    <SiteSection
      id={HIGHLIGHTS_ANCHOR}
      className="bg-site-band"
      innerClassName="flex flex-col gap-8"
    >
      <SectionHeading eyebrow={t.newsEyebrow} title={t.newsTitle} />
      <ul className={`m-0 list-none p-0 ${highlightColumns(highlights.length)}`}>
        {highlights.map((highlight) => (
          <HighlightCard key={highlight.headline} highlight={highlight} />
        ))}
      </ul>
    </SiteSection>
  );
}
