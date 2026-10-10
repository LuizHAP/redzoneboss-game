import type { LanguageSwitchProps } from './types';

import type { Language } from '@/lib/i18n';
import { setLanguage } from '@/lib/setLanguage';
import { getSiteCopy } from '@/lib/siteCopy/getSiteCopy';
import { cn } from '@/lib/utils';

const OPTIONS: readonly { value: Language; label: string }[] = [
  { value: 'pt-BR', label: 'PT' },
  { value: 'en-US', label: 'EN' },
];

export function LanguageSwitch({ lang }: LanguageSwitchProps) {
  return (
    <form action={setLanguage}>
      <div
        role="group"
        aria-label={getSiteCopy(lang).langSwitch}
        className="flex overflow-hidden rounded-md border border-site-edge"
      >
        {OPTIONS.map(({ value, label }) => (
          <button
            key={value}
            type="submit"
            name="lang"
            value={value}
            aria-pressed={lang === value}
            className={cn(
              'h-8 cursor-pointer px-2.5 font-display text-[13px] tracking-[0.08em] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-site-amber',
              lang === value
                ? 'bg-site-red text-white'
                : 'bg-transparent text-site-muted hover:text-white'
            )}
          >
            {label}
          </button>
        ))}
      </div>
    </form>
  );
}
