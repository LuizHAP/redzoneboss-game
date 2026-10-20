import { describe, expect, it } from 'vitest';

import { readActionAnswer } from './readActionAnswer';

describe('readActionAnswer', () => {
  it('reads an answer the root row points to', () => {
    const body =
      '0:{"a":"$@1","f":"","b":"development"}\n' +
      '1:{"ok":true,"data":{"nextSnap":4,"gameState":{"isCompleted":false}}}\n';

    expect(readActionAnswer(body)).toEqual({
      ok: true,
      data: { nextSnap: 4, gameState: { isCompleted: false } },
    });
  });

  it('reads an answer written inline in the root row', () => {
    const body = '0:{"a":{"ok":false,"error":"stale_snap","currentSnap":7},"f":"","b":"x"}\n';

    expect(readActionAnswer(body)).toMatchObject({ ok: false, error: 'stale_snap' });
  });

  it('refuses a body that is not an action answer', () => {
    expect(() => readActionAnswer('<html>Not Found</html>')).toThrow("Not an action's answer");
  });
});
