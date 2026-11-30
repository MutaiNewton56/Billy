/** Keep a local copy so a client never loses a long brief. */
export function saveDraft(key, data) {
  try { localStorage.setItem(key, JSON.stringify(data)); } catch {}
}
export function loadDraft(key) {
  try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch { return null; }
}
export function clearDraft(key) {
  try { localStorage.removeItem(key); } catch {}
}
