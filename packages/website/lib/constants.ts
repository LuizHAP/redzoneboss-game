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

// Until the owner sets an address, the site mentions neither community. The WhatsApp variable kept
// its first name, from before the community became a group.
export const WHATSAPP_GROUP_URL = process.env.NEXT_PUBLIC_WHATSAPP_CHANNEL_URL;

export const COMMUNITY_LINKS = [
  { label: 'Grupo no WhatsApp', href: WHATSAPP_GROUP_URL },
  { label: 'Discord', href: process.env.NEXT_PUBLIC_DISCORD_URL },
].filter((link): link is { label: string; href: string } => isPresent(link.href));
