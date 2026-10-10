import type { Language } from '@/lib/i18n';
import { getSiteCopy } from '@/lib/siteCopy/getSiteCopy';

export function SignupSuccess({ lang }: { lang: Language }) {
  const t = getSiteCopy(lang);

  return (
    <div role="status" className="flex flex-col items-center gap-2.5 py-5 text-center">
      <div className="font-display text-[13px] tracking-[0.16em] text-site-amber">
        {t.okEyebrow}
      </div>
      <h2 className="m-0 font-display text-[32px] font-semibold uppercase text-site-text">
        {t.okTitle}
      </h2>
      <p className="m-0 max-w-[320px] text-[15px] text-site-body">{t.okBody}</p>
    </div>
  );
}
