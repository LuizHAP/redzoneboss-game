import { vi } from 'vitest';

let open = true;

export function closeDemoForTest(): void {
  open = false;
}

export function reopenDemoForTest(): void {
  open = true;
}

export const testDemoAvailabilityModule = {
  isDemoOpen: async () => open,
  forgetDemoAvailability: vi.fn(),
};
