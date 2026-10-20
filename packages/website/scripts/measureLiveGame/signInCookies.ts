import { createServerClient } from '@supabase/ssr';

// Signs in the way the site's login does, so the cookies are the ones the site reads.
export async function signInCookies(email: string, password: string): Promise<string> {
  const jar = new Map<string, string>();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => [...jar].map(([name, value]) => ({ name, value })),
        setAll: (cookies) => cookies.forEach(({ name, value }) => jar.set(name, value)),
      },
    }
  );
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error !== null) throw new Error(`Sign-in failed: ${error.message}`);
  return [...jar].map(([name, value]) => `${name}=${value}`).join('; ');
}
