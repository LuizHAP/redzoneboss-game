import { describe, expect, it } from 'vitest';

import { playerPhotoUrl } from './playerPhotoUrl';

describe('playerPhotoUrl', () => {
  it("asks the CDN for a face-centered square of the size's pixels", () => {
    expect(
      playerPhotoUrl('https://static.www.nfl.com/image/upload/f_auto,q_auto/league/abc123', 80)
    ).toBe(
      'https://static.www.nfl.com/image/upload/f_auto,q_auto,c_thumb,g_face,w_80,h_80/league/abc123'
    );
  });

  it('leaves a link it does not know as it is', () => {
    expect(playerPhotoUrl('https://example.com/faces/12.png', 80)).toBe(
      'https://example.com/faces/12.png'
    );
  });
});
