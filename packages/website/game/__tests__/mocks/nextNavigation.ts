import { vi } from 'vitest';

type Params = Record<string, string | string[]>;

const DEFAULT_PATHNAME = '/play';

const state: { pathname: string; searchParams: URLSearchParams; params: Params } = {
  pathname: DEFAULT_PATHNAME,
  searchParams: new URLSearchParams(),
  params: {},
};

// One object for every render, as Next does: screens list the router in effect dependencies.
export const router = {
  push: vi.fn<(href: string) => void>(),
  replace: vi.fn<(href: string) => void>(),
  back: vi.fn<() => void>(),
  forward: vi.fn<() => void>(),
  refresh: vi.fn<() => void>(),
  prefetch: vi.fn<(href: string) => void>(),
};

export function useRouter(): typeof router {
  return router;
}

export function usePathname(): string {
  return state.pathname;
}

export function useSearchParams(): URLSearchParams {
  return state.searchParams;
}

export function useParams(): Params {
  return state.params;
}

export function setPathname(pathname: string): void {
  state.pathname = pathname;
}

export function setSearchParams(query: string): void {
  state.searchParams = new URLSearchParams(query);
}

export function setParams(params: Params): void {
  state.params = params;
}

export function resetNavigation(): void {
  state.pathname = DEFAULT_PATHNAME;
  state.searchParams = new URLSearchParams();
  state.params = {};
  for (const method of Object.values(router)) method.mockReset();
}

export {
  UnrecognizedActionError,
  unstable_isUnrecognizedActionError,
} from 'next/dist/client/components/unrecognized-action-error';
