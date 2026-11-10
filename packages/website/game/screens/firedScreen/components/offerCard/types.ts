import type { JobOffer } from '@endzone/shared/types/job';

export interface OfferCardProps {
  offer: JobOffer;
  disabled: boolean;
  onAccept: (offerId: string) => void;
}
