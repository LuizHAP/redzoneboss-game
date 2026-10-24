'use client';

import { LogOut } from 'lucide-react';
import { useState } from 'react';

import { createClient } from '@/lib/supabase/client';

export function SignOutButton() {
  const [leaving, setLeaving] = useState(false);

  async function signOut() {
    setLeaving(true);
    await createClient().auth.signOut();
    window.location.assign('/');
  }

  return (
    <button
      type="button"
      onClick={() => void signOut()}
      disabled={leaving}
      className="flex min-h-9 w-full items-center gap-2.5 rounded-lg px-2 text-left text-sm text-admin-soft hover:bg-admin-active hover:text-white disabled:opacity-60"
    >
      <LogOut aria-hidden className="size-4" />
      Sair
    </button>
  );
}
