/**
 * Optional Supabase REST helper (zero extra dependency, zero crash when env vars missing).
 * Uses ONLY the public Publishable key (NEVER service_role).
 * Once VITE_SUPABASE_URL & VITE_SUPABASE_PUBLISHABLE_KEY are set in Vercel,
 * catalog & farmer sync can use these endpoints directly.
 */
const SUPABASE_URL = String(import.meta.env.VITE_SUPABASE_URL || '')
  .trim()
  .replace(/\/+$/, '');
const SUPABASE_KEY = String(
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY || ''
).trim();

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_KEY);

export async function fetchSupabaseCatalogCount(
  table: 'districts' | 'crops' | 'mandis'
): Promise<number | null> {
  if (!isSupabaseConfigured) return null;
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?select=id`, {
      method: 'HEAD',
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        Prefer: 'count=exact',
      },
    });
    if (!res.ok) return null;
    const contentRange = res.headers.get('content-range') || '';
    const total = contentRange.split('/')[1];
    const parsed = Number(total);
    return Number.isFinite(parsed) ? parsed : null;
  } catch {
    return null;
  }
}
