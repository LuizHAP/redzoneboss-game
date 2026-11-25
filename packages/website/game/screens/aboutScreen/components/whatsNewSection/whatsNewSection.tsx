import type { WhatsNewSectionProps } from './types';
import { formatReleaseDate } from '../../formatReleaseDate';

import { Card, CardContent, CardHeader, CardTitle } from '@game/components/ui/card/card';
import { WHATS_NEW_ANCHOR } from '@game/navigation/gamePaths';

export function WhatsNewSection({ releases }: WhatsNewSectionProps) {
  return (
    <Card id={WHATS_NEW_ANCHOR} className="glass scroll-mt-24">
      <CardHeader>
        <CardTitle className="text-primary">What&apos;s new</CardTitle>
      </CardHeader>
      <CardContent>
        <ol className="space-y-5">
          {releases.map(({ version, deployedAt, items }, index) => (
            <li key={version} aria-label={version}>
              <div className="flex items-baseline justify-between gap-3">
                <span className="flex items-center gap-2">
                  <span className="text-primary font-medium">{version}</span>
                  {index === 0 && (
                    <span className="rounded bg-red-600 px-1.5 py-px text-[11px] font-bold uppercase tracking-wider text-white">
                      Latest
                    </span>
                  )}
                </span>
                <time dateTime={deployedAt} className="text-xs text-muted-foreground">
                  {formatReleaseDate(deployedAt)}
                </time>
              </div>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">
                {items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}
