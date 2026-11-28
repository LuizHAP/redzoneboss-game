export type SeasonCardFontWeight = 400 | 500 | 600 | 700;

export interface SeasonCardFont {
  name: 'Oswald' | 'Barlow';
  data: Buffer;
  weight: SeasonCardFontWeight;
  style: 'normal';
}
