// Site constants - Update these values to keep SEO and contact info synchronized
import { isPresent } from '@/lib/isPresent';
export const SITE_CONFIG = {
  name: 'Redzone Boss',
  email: 'redzonebossgame@gmail.com',
  instagram: 'https://www.instagram.com/redzoneboss.game/',
  url: (isPresent(process.env.NEXT_PUBLIC_SITE_URL)
    ? process.env.NEXT_PUBLIC_SITE_URL
    : 'https://redzoneboss.com'
  ).replace(/\/$/, ''),
} as const;
