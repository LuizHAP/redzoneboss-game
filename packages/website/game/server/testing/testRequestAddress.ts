let address: string | null = null;

export function requestAddressForTest(next: string | null): void {
  address = next;
}

export const testNextHeadersModule = {
  headers: async () => new Headers(address === null ? undefined : { 'x-forwarded-for': address }),
};
