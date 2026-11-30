// Days clients can't book: Billy's blocked days + confirmed shoots.
import { db, must } from './supabase.js';

/** Public: list of 'YYYY-MM-DD' strings (no client details). */
export async function unavailableDates() {
  if (!db) return [];
  const { data, error } = await db.rpc('unavailable_dates');
  if (error) return [];
  return (data || []).map((r) => (typeof r === 'string' ? r : r.unavailable_dates));
}

/* Billy only */
export async function listBlocked() {
  return must(await db.from('blocked_dates').select('*').order('day', { ascending: true }));
}
export async function blockDay(day, note = null) {
  must(await db.from('blocked_dates').upsert({ day, note }));
}
export async function unblockDay(day) {
  must(await db.from('blocked_dates').delete().eq('day', day));
}
