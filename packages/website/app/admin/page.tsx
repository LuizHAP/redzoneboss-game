import { redirect } from 'next/navigation';

import { requireAdmin } from '@admin/server/session/requireAdmin';

export default async function AdminPage() {
  await requireAdmin();
  redirect('/admin/invites');
}
