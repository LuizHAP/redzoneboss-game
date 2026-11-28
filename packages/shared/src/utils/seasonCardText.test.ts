import { describe, expect, it } from 'vitest';

import { seasonCardText } from './seasonCardText';
import type { SeasonCardFacts, SeasonCardFinish } from '../types/seasonCard';

const facts: SeasonCardFacts = {
  username: 'mestre_do_blitz',
  year: 2027,
  wins: 12,
  losses: 4,
  ties: 1,
  pointsFor: 410,
  pointsAgainst: 320,
  finish: 'champion',
  city: 'Orange County',
  rankingPosition: 12,
};

describe('season card text', () => {
  it.each<[SeasonCardFinish, string]>([
    ['champion', 'Campeão'],
    ['super_bowl', 'Vice-campeão'],
    ['conference', 'Eliminado na final da conferência'],
    ['divisional', 'Eliminado nas semifinais da conferência'],
    ['wild_card', 'Eliminado na primeira rodada dos playoffs'],
    ['missed', 'Fora dos playoffs'],
  ])('says %s as "%s"', (finish, result) => {
    expect(seasonCardText({ ...facts, finish }).result.text).toBe(result);
  });

  it('always shows the tie in the record', () => {
    expect(seasonCardText(facts).record.text).toBe('12-4-1');
    expect(seasonCardText({ ...facts, wins: 10, losses: 7, ties: 0 }).record.text).toBe('10-7-0');
  });

  it('writes the points and their labels', () => {
    const text = seasonCardText(facts);

    expect(text.pointsFor.text).toBe('410');
    expect(text.pointsForLabel.text).toBe('a favor');
    expect(text.pointsAgainst.text).toBe('320');
    expect(text.pointsAgainstLabel.text).toBe('contra');
    expect(text.recordLabel.text).toBe('Campanha');
    expect(text.pointsLabel.text).toBe('Pontos');
  });

  it('writes the ranking line only with a position', () => {
    expect(seasonCardText(facts).ranking?.text).toBe('12º no ranking de técnicos');
    expect(seasonCardText({ ...facts, rankingPosition: null }).ranking).toBeNull();
  });

  it('writes the season, the coach and the city as given', () => {
    const text = seasonCardText(facts);

    expect(text.season.text).toBe('Temporada 2027');
    expect(text.coach.text).toBe('Técnico mestre_do_blitz');
    expect(text.city.text).toBe('Orange County');
    expect(text.wordmark.map((line) => line.text)).toEqual(['REDZONE', 'BOSS']);
  });

  it("writes the page's headline and metadata", () => {
    const text = seasonCardText(facts);

    expect(text.headline).toBe('mestre_do_blitz fechou a temporada 2027: Campeão, 12-4-1');
    expect(text.metaTitle).toBe('mestre_do_blitz · Temporada 2027 · Redzone Boss');
    expect(text.metaDescription).toBe('Campeão, campanha 12-4-1. Um card de Redzone Boss.');
  });

  it('keeps the fixed footer and the site address word for word', () => {
    const text = seasonCardText(facts);

    expect(text.footer.text).toBe(
      'Redzone Boss, jogo independente, sem vínculo com a NFL ou seus times'
    );
    expect(text.site.text).toBe('redzoneboss.com');
  });

  it('draws in capitals exactly the lines the card shows in capitals', () => {
    const text = seasonCardText(facts);
    const upper = {
      wordmark0: text.wordmark[0].uppercase,
      wordmark1: text.wordmark[1].uppercase,
      season: text.season.uppercase,
      city: text.city.uppercase,
      coach: text.coach.uppercase,
      result: text.result.uppercase,
      recordLabel: text.recordLabel.uppercase,
      record: text.record.uppercase,
      pointsLabel: text.pointsLabel.uppercase,
      pointsFor: text.pointsFor.uppercase,
      pointsForLabel: text.pointsForLabel.uppercase,
      pointsAgainst: text.pointsAgainst.uppercase,
      pointsAgainstLabel: text.pointsAgainstLabel.uppercase,
      ranking: text.ranking?.uppercase,
      footer: text.footer.uppercase,
      site: text.site.uppercase,
    };

    expect(upper).toEqual({
      wordmark0: true,
      wordmark1: true,
      season: true,
      city: true,
      coach: false,
      result: true,
      recordLabel: true,
      record: false,
      pointsLabel: true,
      pointsFor: false,
      pointsForLabel: false,
      pointsAgainst: false,
      pointsAgainstLabel: false,
      ranking: false,
      footer: false,
      site: false,
    });
  });
});
