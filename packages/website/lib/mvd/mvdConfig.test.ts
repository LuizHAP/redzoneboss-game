import { afterEach, describe, expect, it, vi } from 'vitest';

import { MVD_CID_PARAM, MVD_CONVERSION_EVENT, MVD_SCRIPT_SRC, mvdKey } from './mvdConfig';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('the mamãe virei dev settings', () => {
  it('has no key when the variable is unset', () => {
    vi.stubEnv('NEXT_PUBLIC_OLIMPO_CONVERSION_TOKEN', undefined);

    expect(mvdKey()).toBeNull();
  });

  it('has no key when the variable is empty', () => {
    vi.stubEnv('NEXT_PUBLIC_OLIMPO_CONVERSION_TOKEN', '');

    expect(mvdKey()).toBeNull();
  });

  it('answers the key when the variable holds one', () => {
    vi.stubEnv('NEXT_PUBLIC_OLIMPO_CONVERSION_TOKEN', 'pk_test_local_000000000000');

    expect(mvdKey()).toBe('pk_test_local_000000000000');
  });

  it('names the script, the address parameter and the conversion event', () => {
    expect(MVD_SCRIPT_SRC).toBe('https://mamaevireidev.com.br/conv.js');
    expect(MVD_CID_PARAM).toBe('mvd_cid');
    expect(MVD_CONVERSION_EVENT).toBe('cadastro');
  });
});
