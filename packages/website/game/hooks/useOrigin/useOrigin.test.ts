import { renderHook } from '@testing-library/react';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { useOrigin } from './useOrigin';

describe('useOrigin', () => {
  it('reads the address the page is on in the browser', () => {
    const { result } = renderHook(() => useOrigin());

    expect(result.current).toBe(window.location.origin);
  });

  it('reads an empty origin when rendered on the server', () => {
    function Probe() {
      return createElement('span', null, `[${useOrigin()}]`);
    }

    expect(renderToString(createElement(Probe))).toContain('[]');
  });
});
