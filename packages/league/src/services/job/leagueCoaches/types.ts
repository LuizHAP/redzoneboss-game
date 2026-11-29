import type { EmployedOfferFacts } from '../../../domains/job/employedOffer/types';

export interface BlackMondayResult {
  /** AI teams fired by this close, never the career's own */
  firings: number;
  /** Of them, how many were fired for the owner's trust */
  ownerFirings: number;
  offer: EmployedOfferFacts | null;
}
