import type { SignupResponse } from './types';

import type { SignupFormData } from '@/lib/validations';

export async function postSignup(data: SignupFormData): Promise<SignupResponse> {
  const response = await fetch('/api/signup', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: data.name,
      email: data.email,
      website: data.website, // Honey pot
    }),
  });

  const result = (await response.json()) as { error?: string };
  return { ok: response.ok, status: response.status, error: result.error };
}
