import type { ContentBlockProps } from './types';

export function ContentBlock({ title, items, children }: ContentBlockProps) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="m-0 font-display text-2xl font-semibold uppercase text-site-text">{title}</h2>
      {items !== undefined && (
        <ul className="m-0 flex list-disc flex-col gap-2 pl-5 text-[17px] leading-relaxed text-site-body">
          {items.map((item, index) => (
            <li key={index}>{item}</li>
          ))}
        </ul>
      )}
      {children}
    </section>
  );
}
