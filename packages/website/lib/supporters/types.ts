import type { PARTNER_PLATFORMS } from '@/lib/validations';

export interface Supporter {
  name: string;
  platform: (typeof PARTNER_PLATFORMS)[number];
  profileUrl: string;
}
