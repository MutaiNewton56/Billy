// The one place the Supabase client is created.
// If the keys aren't in client/.env, `isConfigured` is false and the
// site falls back to WhatsApp-only (no accounts, no dashboard).
import { createClient } from '@supabase/supabase-js';

const env = import.meta.env || {};
const SUPA_URL = env.VITE_SUPABASE_URL;
const SUPA_KEY = env.VITE_SUPABASE_ANON_KEY;

export const isConfigured = Boolean(SUPA_URL && SUPA_KEY);
export const db = isConfigured ? createClient(SUPA_URL, SUPA_KEY) : null;

/** Unwrap a Supabase response or throw its error. */
export function must(res) {
  if (res.error) throw res.error;
  return res.data;
}

export const uuid = () => crypto.randomUUID();

/** Request type → table name. Add new request types here. */
export const TABLE = { commission: 'commissions', booking: 'bookings' };
