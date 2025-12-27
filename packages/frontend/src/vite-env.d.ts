/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** API base URL for backend communication */
  readonly VITE_API_URL: string;
  /** Supabase project URL */
  readonly VITE_SUPABASE_URL?: string;
  /** Supabase anonymous public key */
  readonly VITE_SUPABASE_ANON_KEY?: string;
  /** Feature flags (VITE_FEATURE_*) */
  readonly [key: `VITE_FEATURE_${string}`]: string | undefined;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
