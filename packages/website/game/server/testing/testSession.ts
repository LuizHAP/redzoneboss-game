let claims: { sub: string } | null = null;

export function signInForTest(authUserId: string): void {
  claims = { sub: authUserId };
}

export function signOutForTest(): void {
  claims = null;
}

export const testSupabaseServerModule = {
  createClient: async () => ({
    auth: {
      getClaims: async () =>
        claims === null ? { data: null, error: null } : { data: { claims }, error: null },
    },
  }),
};
