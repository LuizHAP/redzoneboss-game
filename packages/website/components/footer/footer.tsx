import { CommunityLinks } from '@/components/communityLinks/communityLinks';
import { Wordmark } from '@/components/wordmark/wordmark';
import { SITE_CONFIG } from '@/lib/constants';
import { getSiteCopy } from '@/lib/siteCopy/getSiteCopy';

const LINKS = [
  { href: '/partners', label: 'Parceiros' },
  { href: '/supporters', label: 'Apoiadores' },
  { href: '/privacy', label: 'Privacidade' },
  { href: `mailto:${SITE_CONFIG.email}`, label: 'Contato' },
];

export function Footer() {
  return (
    <footer className="border-t border-site-rule bg-site-footer px-5">
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 py-7">
        <Wordmark size="footer" />
        <nav className="flex flex-wrap items-center gap-5 text-[13px] text-site-muted">
          {LINKS.map((link) => (
            <a key={link.href} href={link.href} className="hover:text-site-text">
              {link.label}
            </a>
          ))}
          <CommunityLinks />
        </nav>
        <div className="text-[13px] text-site-muted">{getSiteCopy().foot}</div>
      </div>
    </footer>
  );
}
