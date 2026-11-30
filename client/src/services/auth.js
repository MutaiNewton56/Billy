// Sign-in is passwordless: an emailed link or 6-digit code.
import { db, must } from './supabase.js';

export async function getUser() {
  if (!db) return null;
  const { data } = await db.auth.getSession();
  return data.session?.user || null;
}

export function onAuthChange(cb) {
  if (!db) return;
  db.auth.onAuthStateChange((_e, session) => cb(session?.user || null));
}

export async function sendLoginLink(email, redirectPath = '/account.html') {
  must(await db.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + redirectPath } }));
}

export async function verifyCode(email, token) {
  must(await db.auth.verifyOtp({ email, token, type: 'email' }));
}

export async function signOut() {
  await db.auth.signOut();
}

/** True when the signed-in email is in the `admins` table. */
export async function isAdmin() {
  if (!db) return false;
  const { data } = await db.rpc('is_admin');
  return Boolean(data);
}
