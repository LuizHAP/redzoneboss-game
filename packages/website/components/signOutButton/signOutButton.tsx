'use client';

import { useState } from 'react';

import type { SignOutButtonProps } from './types';

import { createClient } from '@/lib/supabase/client';

export function SignOutButton({ className, children }: SignOutButtonProps) {
  const [leaving, setLeaving] = useState(false);

  async function signOut() {
    setLeaving(true);
    await createClient().auth.signOut();
    window.location.assign('/');
  }

  return (
    <button type="button" onClick={() => void signOut()} disabled={leaving} className={className}>
      {children}
    </button>
  );
}
