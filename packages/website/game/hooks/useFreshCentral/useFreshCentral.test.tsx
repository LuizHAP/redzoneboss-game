import { renderHook } from '@testing-library/react';
import { StrictMode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useFreshCentral } from './useFreshCentral';

import { resetNavigation, router } from '@game/__tests__/mocks/nextNavigation';

vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));

const nextMacrotask = () => new Promise((resolve) => setTimeout(resolve, 0));

beforeEach(() => {
  resetNavigation();
});

describe('useFreshCentral', () => {
  it('takes a new read as fresh and refreshes nothing', () => {
    const { result } = renderHook(() => useFreshCentral(crypto.randomUUID()));

    expect(result.current.restored).toBe(false);
    expect(router.refresh).not.toHaveBeenCalled();
  });

  it('takes a read shown before as restored and refreshes once', async () => {
    const readId = crypto.randomUUID();
    renderHook(() => useFreshCentral(readId)).unmount();
    await nextMacrotask();

    const { result, rerender } = renderHook(() => useFreshCentral(readId));
    rerender();

    expect(result.current.restored).toBe(true);
    expect(router.refresh).toHaveBeenCalledOnce();
  });

  it('ends the restore when a newer read arrives', async () => {
    const shown = crypto.randomUUID();
    renderHook(() => useFreshCentral(shown)).unmount();
    await nextMacrotask();
    const { result, rerender } = renderHook(({ readId }) => useFreshCentral(readId), {
      initialProps: { readId: shown },
    });

    rerender({ readId: crypto.randomUUID() });

    expect(result.current.restored).toBe(false);
    expect(router.refresh).toHaveBeenCalledOnce();
  });

  it("does not take StrictMode's second run of a fresh read as a return", async () => {
    const { result } = renderHook(() => useFreshCentral(crypto.randomUUID()), {
      wrapper: StrictMode,
    });
    await nextMacrotask();

    expect(result.current.restored).toBe(false);
    expect(router.refresh).not.toHaveBeenCalled();
  });
});
