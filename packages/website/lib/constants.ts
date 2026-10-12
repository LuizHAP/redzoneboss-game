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

// The owner creates the WhatsApp Channel and the Discord server; until their addresses are set,
// the site mentions neither.
export const COMMUNITY_LINKS = [
  { label: 'Canal no WhatsApp', href: process.env.NEXT_PUBLIC_WHATSAPP_CHANNEL_URL },
  { label: 'Discord', href: process.env.NEXT_PUBLIC_DISCORD_URL },
].filter((link): link is { label: string; href: string } => isPresent(link.href));
