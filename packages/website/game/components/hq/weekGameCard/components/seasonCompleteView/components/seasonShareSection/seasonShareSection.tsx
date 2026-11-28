import { CreateCardAction } from './components/createCardAction/createCardAction';
import { SharedCard } from './components/sharedCard/sharedCard';
import type { SeasonShareSectionProps } from './types';

export function SeasonShareSection({ card }: SeasonShareSectionProps) {
  return (
    <section aria-labelledby="season-share-heading" className="space-y-3.5 border-t pt-4">
      <h4
        id="season-share-heading"
        className="font-display text-base font-bold uppercase tracking-wider"
      >
        Share your season
      </h4>
      {card === null ? <CreateCardAction /> : <SharedCard card={card} />}
    </section>
  );
}
