import { createClient, SupabaseClient } from '@supabase/supabase-js';
import {
  BuyerOrder,
  FarmerProfile,
  HarvestStockItem,
  SaleHistoryItem,
  SalesLedgerEntry,
} from '../types';

/**
 * Supabase client & farmer-owned cloud sync helper.
 * - Uses ONLY the public Publishable key (NEVER service_role).
 * - Uses Anonymous Auth (`signInAnonymously`) so every farmer gets a real `auth.uid()`
 *   under strict RLS (`(select auth.uid()) = user_id`) without extra email/password friction.
 * - Gracefully falls back to localStorage when env vars are missing or offline.
 */
const SUPABASE_URL = String(import.meta.env.VITE_SUPABASE_URL || '')
  .trim()
  .replace(/\/+$/, '');
const SUPABASE_KEY = String(
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY || ''
).trim();

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_KEY);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    })
  : null;

export type DbSyncState =
  | 'not_configured'
  | 'auth_disabled'
  | 'syncing'
  | 'synced'
  | 'error';

export interface DbSyncResult {
  ok: boolean;
  state: DbSyncState;
  error?: string;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Deterministic UUID generator for non-UUID local IDs (e.g. `stk-...`, `seed-sale-1`),
 * so upserts/updates/deletes always hit the exact same Postgres UUID row without duplicates.
 */
export function toDbUuid(localId: string): string {
  if (UUID_RE.test(localId)) return localId.toLowerCase();
  let h1 = 0xdeadbeef ^ localId.length;
  let h2 = 0x41c6ce57 ^ localId.length;
  let h3 = 0x9e3779b9;
  let h4 = 0x85ebca6b;
  for (let i = 0; i < localId.length; i++) {
    const ch = localId.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
    h3 = Math.imul(h3 ^ (ch + i), 2246822507);
    h4 = Math.imul(h4 ^ (ch * 31), 3266489909);
  }
  const hex = (n: number) => (n >>> 0).toString(16).padStart(8, '0');
  const raw = `${hex(h1)}${hex(h2)}${hex(h3)}${hex(h4)}`;
  // Set RFC 4122 version (4) and variant (8) bits
  return `${raw.slice(0, 8)}-${raw.slice(8, 12)}-4${raw.slice(13, 16)}-8${raw.slice(17, 20)}-${raw.slice(20, 32)}`;
}

function toIsoDate(raw?: string): string {
  if (raw && /^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  const parsed = raw ? new Date(raw) : new Date();
  if (Number.isNaN(parsed.getTime())) {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  }
  return `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, '0')}-${String(parsed.getDate()).padStart(2, '0')}`;
}

let inFlightSession: Promise<{ userId: string | null; state: DbSyncState; error?: string }> | null = null;

export async function ensureSupabaseSession(): Promise<{
  userId: string | null;
  state: DbSyncState;
  error?: string;
}> {
  if (!supabase) {
    return {
      userId: null,
      state: 'not_configured',
      error: 'Add VITE_SUPABASE_URL & VITE_SUPABASE_PUBLISHABLE_KEY in Vercel/env.',
    };
  }
  if (inFlightSession) return inFlightSession;

  inFlightSession = (async () => {
    try {
      const { data: sessData, error: sessErr } = await supabase.auth.getSession();
      if (sessErr) {
        return { userId: null, state: 'error' as const, error: sessErr.message };
      }
      if (sessData.session?.user?.id) {
        return { userId: sessData.session.user.id, state: 'synced' as const };
      }

      const { data: anonData, error: anonErr } = await supabase.auth.signInAnonymously();
      if (anonErr) {
        const msg = anonErr.message || 'Anonymous sign-in failed';
        const isDisabled = /anonymous.*disabled|sign-?in.*disabled|provider.*disabled/i.test(msg);
        return {
          userId: null,
          state: isDisabled ? ('auth_disabled' as const) : ('error' as const),
          error: isDisabled
            ? 'Enable Anonymous Sign-Ins in Supabase → Authentication → Providers.'
            : msg,
        };
      }
      return {
        userId: anonData.user?.id ?? null,
        state: anonData.user?.id ? ('synced' as const) : ('error' as const),
      };
    } catch (err) {
      return {
        userId: null,
        state: 'error' as const,
        error: err instanceof Error ? err.message : 'Network error connecting to Supabase',
      };
    } finally {
      inFlightSession = null;
    }
  })();

  return inFlightSession;
}

export async function syncFarmerToDb(profile: FarmerProfile): Promise<DbSyncResult> {
  const sess = await ensureSupabaseSession();
  if (!supabase || !sess.userId) return { ok: false, state: sess.state, error: sess.error };

  const { error } = await supabase.from('farmers').upsert(
    {
      user_id: sess.userId,
      name: profile.name.trim() || 'Farmer',
      phone: profile.phone.trim(),
      district_id: profile.districtId,
      village: profile.village || '',
      main_crop_id: profile.mainCrop || null,
      farm_acres: Math.max(0, Number(profile.farmAcres) || 2),
      voice_created: Boolean(profile.voiceCreated),
    },
    { onConflict: 'user_id' }
  );

  if (error) return { ok: false, state: 'error', error: error.message };
  return { ok: true, state: 'synced' };
}

export async function syncStockUpsert(item: HarvestStockItem): Promise<DbSyncResult> {
  const sess = await ensureSupabaseSession();
  if (!supabase || !sess.userId) return { ok: false, state: sess.state, error: sess.error };

  const { error } = await supabase.from('harvest_stock').upsert(
    {
      id: toDbUuid(item.id),
      user_id: sess.userId,
      crop_id: item.cropId,
      qty_kg: Math.max(1, Math.round(item.qtyKg)),
      crates: Math.max(1, Math.round(item.crates)),
      farmer_price_kg: Math.max(1, Number(item.farmerPriceKg)),
      status: item.status,
      added_date: toIsoDate(item.addedAt),
      stored_date: item.storedAt ? toIsoDate(item.storedAt) : null,
    },
    { onConflict: 'id' }
  );

  if (error) return { ok: false, state: 'error', error: error.message };
  return { ok: true, state: 'synced' };
}

export async function syncStockDelete(localId: string): Promise<DbSyncResult> {
  const sess = await ensureSupabaseSession();
  if (!supabase || !sess.userId) return { ok: false, state: sess.state, error: sess.error };

  const { error } = await supabase
    .from('harvest_stock')
    .delete()
    .eq('id', toDbUuid(localId))
    .eq('user_id', sess.userId);

  if (error) return { ok: false, state: 'error', error: error.message };
  return { ok: true, state: 'synced' };
}

export async function syncOrderUpsert(order: BuyerOrder): Promise<DbSyncResult> {
  const sess = await ensureSupabaseSession();
  if (!supabase || !sess.userId) return { ok: false, state: sess.state, error: sess.error };

  const { error } = await supabase.from('buyer_orders').upsert(
    {
      id: toDbUuid(order.id),
      user_id: sess.userId,
      stock_id: order.stockId ? toDbUuid(order.stockId) : null,
      crop_id: order.cropId,
      buyer_name: order.buyerName,
      buyer_phone: order.buyerPhone || '',
      is_demo_buyer: true,
      qty_kg: Math.max(1, Math.round(order.qtyKg)),
      crates: Math.max(1, Math.round(order.crates)),
      buyer_rate_kg: Math.max(1, Number(order.buyerRateKg)),
      market_rate_kg: Math.max(1, Number(order.marketRateKg)),
      gst_pct: Math.min(28, Math.max(0, Number(order.gstPct) || 0)),
      gst_amount: Math.max(0, Number(order.gstAmount) || 0),
      transport_cost: Math.max(0, Number(order.transportCost) || 0),
      spoilage_loss_amount: Math.max(0, Number(order.spoilageLossAmount) || 0),
      gross_amount: Math.max(0, Number(order.grossAmount) || 0),
      market_equivalent: Math.max(0, Number(order.marketEquivalent) || 0),
      extra_gain_vs_market: Number(order.extraGainVsMarket) || 0,
      net_profit: Math.max(0, Number(order.netProfit) || 0),
      status: order.status,
      order_date: toIsoDate(order.createdAt),
      confirmed_date: order.confirmedAt ? toIsoDate(order.confirmedAt) : null,
    },
    { onConflict: 'id' }
  );

  if (error) return { ok: false, state: 'error', error: error.message };
  return { ok: true, state: 'synced' };
}

export async function syncOrderDelete(localId: string): Promise<DbSyncResult> {
  const sess = await ensureSupabaseSession();
  if (!supabase || !sess.userId) return { ok: false, state: sess.state, error: sess.error };

  const { error } = await supabase
    .from('buyer_orders')
    .delete()
    .eq('id', toDbUuid(localId))
    .eq('user_id', sess.userId);

  if (error) return { ok: false, state: 'error', error: error.message };
  return { ok: true, state: 'synced' };
}

export async function syncLedgerUpsert(
  entry: SalesLedgerEntry,
  orderLocalId?: string
): Promise<DbSyncResult> {
  const sess = await ensureSupabaseSession();
  if (!supabase || !sess.userId) return { ok: false, state: sess.state, error: sess.error };

  const { error } = await supabase.from('sales_ledger').upsert(
    {
      id: toDbUuid(entry.id),
      user_id: sess.userId,
      order_id: orderLocalId ? toDbUuid(orderLocalId) : null,
      crop_id: entry.cropId,
      sale_date: toIsoDate(entry.date),
      buyer_name: entry.buyerName,
      qty_kg: Math.max(1, Math.round(entry.qtyKg)),
      crates: Math.max(1, Math.round(entry.crates)),
      buyer_rate_kg: Math.max(1, Number(entry.buyerRateKg)),
      market_rate_kg: Math.max(1, Number(entry.marketRateKg)),
      gst_amount: Math.max(0, Number(entry.gstAmount) || 0),
      transport_cost: Math.max(0, Number(entry.transportCost) || 0),
      net_profit: Math.max(0, Number(entry.netProfit) || 0),
      extra_gain: Number(entry.extraGain) || 0,
      status: 'order_placed',
    },
    { onConflict: 'id' }
  );

  if (error) return { ok: false, state: 'error', error: error.message };
  return { ok: true, state: 'synced' };
}

export async function syncForecastUpsert(
  item: SaleHistoryItem,
  districtId: string
): Promise<DbSyncResult> {
  const sess = await ensureSupabaseSession();
  if (!supabase || !sess.userId) return { ok: false, state: sess.state, error: sess.error };

  const { error } = await supabase.from('forecast_history').upsert(
    {
      id: toDbUuid(item.id),
      user_id: sess.userId,
      crop_id: item.cropId,
      district_id: districtId,
      plan_date: toIsoDate(item.date),
      crates: Math.max(1, Math.round(item.crates)),
      qty_kg: Math.max(1, Math.round(item.kg)),
      recommended_option: item.recommendedOption,
      expected_profit: Number(item.expectedProfit) || 0,
      saved_amount: Number(item.savedAmount) || 0,
      actual_price_kg: item.actualPriceKg ? Number(item.actualPriceKg) : null,
    },
    { onConflict: 'id' }
  );

  if (error) return { ok: false, state: 'error', error: error.message };
  return { ok: true, state: 'synced' };
}

export async function syncAllLocalDataToDb(params: {
  farmer: FarmerProfile;
  stock: HarvestStockItem[];
  orders: BuyerOrder[];
  ledger: SalesLedgerEntry[];
  history: SaleHistoryItem[];
}): Promise<DbSyncResult> {
  const fRes = await syncFarmerToDb(params.farmer);
  if (!fRes.ok) return fRes;

  for (const s of params.stock) {
    const r = await syncStockUpsert(s);
    if (!r.ok) return r;
  }
  for (const o of params.orders) {
    const r = await syncOrderUpsert(o);
    if (!r.ok) return r;
  }
  for (const l of params.ledger) {
    const matchedOrderId = l.id.startsWith('sale-') ? l.id.slice(5) : undefined;
    const existsInOrders = matchedOrderId
      ? params.orders.some((o) => o.id === matchedOrderId)
      : false;
    const r = await syncLedgerUpsert(l, existsInOrders ? matchedOrderId : undefined);
    if (!r.ok) return r;
  }
  for (const h of params.history) {
    const r = await syncForecastUpsert(h, params.farmer.districtId);
    if (!r.ok) return r;
  }
  return { ok: true, state: 'synced' };
}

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
