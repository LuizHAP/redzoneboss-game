import { NewsBlockItem } from './components/newsBlockItem/newsBlockItem';
import type { NewsBlockProps } from './types';

import { HqBlock } from '@game/components/hq/hqBlock/hqBlock';
import { newsAddress } from '@game/lib/news/newsAddress';

export function NewsBlock({ news }: NewsBlockProps) {
  return (
    <HqBlock
      title="League news"
      link={{ to: newsAddress({ from: 'central' }), label: 'All news', feature: 'central.news' }}
      bodyClassName="p-0"
    >
      {news.length === 0 ? (
        <p className="p-5 text-sm text-muted-foreground">
          No news yet. It starts after the first week is played.
        </p>
      ) : (
        <ul>
          {news.map((item) => (
            <NewsBlockItem key={item.id} item={item} />
          ))}
        </ul>
      )}
    </HqBlock>
  );
}
