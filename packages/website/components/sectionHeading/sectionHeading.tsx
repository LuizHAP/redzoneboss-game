import type { SectionHeadingProps } from './types';

import { Eyebrow } from '@/components/eyebrow/eyebrow';

export function SectionHeading({ eyebrow, title }: SectionHeadingProps) {
  return (
    <div className="flex flex-col gap-2.5">
      {eyebrow !== undefined && <Eyebrow>{eyebrow}</Eyebrow>}
      <h2 className="m-0 font-display text-4xl font-semibold uppercase leading-none text-site-text min-[760px]:text-[52px]">
        {title}
      </h2>
    </div>
  );
}
