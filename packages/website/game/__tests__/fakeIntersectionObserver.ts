export interface FakeObserver {
  element: Element | null;
  root: Element | Document | null;
  rootMargin: string;
  disconnected: boolean;
  callback: IntersectionObserverCallback;
}

export interface FakeIntersectionObserver {
  observers: FakeObserver[];
  report: (element: Element, isIntersecting: boolean) => void;
  restore: () => void;
}

export function installFakeIntersectionObserver(): FakeIntersectionObserver {
  const original = globalThis.IntersectionObserver;
  const observers: FakeObserver[] = [];

  class Fake {
    private readonly record: FakeObserver;

    constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
      this.record = {
        element: null,
        root: options?.root ?? null,
        rootMargin: options?.rootMargin ?? '0px',
        disconnected: false,
        callback,
      };
      observers.push(this.record);
    }

    observe(element: Element) {
      this.record.element = element;
    }

    unobserve() {}

    disconnect() {
      this.record.disconnected = true;
    }

    takeRecords() {
      return [];
    }
  }

  globalThis.IntersectionObserver = Fake as unknown as typeof IntersectionObserver;

  return {
    observers,
    report(element, isIntersecting) {
      const active = observers.filter((o) => o.element === element && !o.disconnected);
      for (const observer of active) {
        observer.callback(
          [{ target: element, isIntersecting } as IntersectionObserverEntry],
          {} as IntersectionObserver
        );
      }
    },
    restore() {
      globalThis.IntersectionObserver = original;
    },
  };
}
