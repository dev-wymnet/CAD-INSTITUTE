// Supabase settings come only from the environment (.env.local locally, the
// host's environment variables in production). Nothing secret lives in code.

export const supabaseUrl = () => process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";

export const supabaseKey = () =>
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export const isSupabaseConfigured = () => Boolean(supabaseUrl() && supabaseKey());
