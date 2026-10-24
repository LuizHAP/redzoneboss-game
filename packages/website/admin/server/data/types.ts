import type { WelcomeSend } from '@admin/server/email/types';

export interface StoredInvites {
  invited: string[];
  restored: string[];
  sends: WelcomeSend[];
}
