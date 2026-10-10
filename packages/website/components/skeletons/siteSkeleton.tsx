const BLOCK = 'animate-pulse rounded bg-site-surface';

export function SiteSkeleton() {
  return (
    <div aria-hidden>
      <div className="sticky top-0 z-10 border-b border-site-rule bg-site-header px-5">
        <div className="mx-auto flex h-[68px] max-w-[1200px] items-center justify-between gap-4">
          <div className={`${BLOCK} h-[34px] w-40`} />
          <div className={`${BLOCK} h-8 w-24`} />
        </div>
      </div>
      <div className="border-b border-site-rule px-5">
        <div className="mx-auto grid max-w-[1200px] grid-cols-[repeat(auto-fit,minmax(min(100%,400px),1fr))] items-center gap-12 pb-16 pt-14 min-[760px]:pb-28 min-[760px]:pt-24">
          <div className="flex flex-col gap-5">
            <div className={`${BLOCK} h-4 w-72 max-w-full`} />
            <div className={`${BLOCK} h-48 w-full max-w-[520px] min-[760px]:h-80`} />
            <div className={`${BLOCK} h-20 w-full max-w-[520px]`} />
            <div className="flex gap-3">
              <div className={`${BLOCK} h-[52px] w-48`} />
              <div className={`${BLOCK} h-[52px] w-36`} />
            </div>
          </div>
          <div className="h-[400px] rounded-lg border border-site-edge bg-site-surface" />
        </div>
      </div>
    </div>
  );
}
