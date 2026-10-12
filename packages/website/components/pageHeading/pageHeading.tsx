import type { PageHeadingProps } from './types';

import { Eyebrow } from '@/components/eyebrow/eyebrow';

export function PageHeading({ eyebrow, title, children }: PageHeadingProps) {
  return (
    <div className="flex max-w-[720px] flex-col gap-4">
      <Eyebrow>{eyebrow}</Eyebrow>
      <h1 className="m-0 font-display text-5xl font-semibold uppercase leading-none text-site-text min-[760px]:text-[64px]">
        {title}
      </h1>
      {children !== undefined && (
        <div className="m-0 text-[17px] text-site-body [text-wrap:pretty]">{children}</div>
      )}
    </div>
  );
}
