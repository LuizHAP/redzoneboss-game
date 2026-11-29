import type { Database } from '@endzone/database/types';

import type { EmployedOfferFacts } from '../../../domains/job/employedOffer/types';
import { ConflictError } from '../../../errors/apiError';
import {
  readWaitingOfferForUpdate,
  setOfferAnswer,
} from '../../../repositories/job/employedOfferRows';

export type EmployedOfferAnswer = 'accept' | 'decline';

// Taking the offer moves nothing: completeEmployedOffer moves the career when the season completes.
export async function answerEmployedOffer(
  db: Database,
  careerId: string,
  offerId: string,
  answer: EmployedOfferAnswer
): Promise<EmployedOfferFacts & { answer: 'accepted' | 'declined' }> {
  return db.transaction(async (tx) => {
    const offer = await readWaitingOfferForUpdate(tx, careerId, offerId);
    if (offer === null) throw ConflictError('There is no open offer like that.');
    await setOfferAnswer(tx, offerId, answer === 'accept' ? 'taken' : 'declined');
    return {
      rankGap: offer.ownStrengthRank - offer.strengthRank,
      jobScore: offer.jobScore,
      answer: answer === 'accept' ? 'accepted' : 'declined',
    };
  });
}
