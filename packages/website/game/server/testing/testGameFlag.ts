let open = true;

export function closeGameForTest(): void {
  open = false;
}

export function reopenGameForTest(): void {
  open = true;
}

export const testGameAvailabilityModule = {
  isGameOpen: async () => open,
  forgetGameAvailability: () => {},
};
