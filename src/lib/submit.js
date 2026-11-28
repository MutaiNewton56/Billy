import { site } from '../config.js';

const env = import.meta.env || {};

/** Short, human-friendly reference like BR-C-7K3Q. */
export function makeRef(kind) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < 4; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return `BR-${kind === 'commission' ? 'C' : 'P'}-${s}`;
}

export function whatsappLink(text) {
  return `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(text)}`;
}

/**
 * Sends a request to Billy.
 *  - VITE_FORM_ENDPOINT set  → POST multipart (works with Formspree etc., includes files)
 *  - VITE_WEB3FORMS_KEY set  → POST JSON to Web3Forms (emails Billy)
 *  - neither                 → nothing is sent; caller shows a WhatsApp hand-off
 * Returns { delivered: boolean }.
 */
export async function sendRequest({ subject, fields, files = [], replyTo, name }) {
  const endpoint = env.VITE_FORM_ENDPOINT;
  const key = env.VITE_WEB3FORMS_KEY;

  if (endpoint) {
    const fd = new FormData();
    fd.append('_subject', subject);
    if (replyTo) fd.append('_replyto', replyTo);
    Object.entries(fields).forEach(([k, v]) => fd.append(k, v));
    files.forEach((f, i) => fd.append(`reference_${i + 1}`, f, f.name));
    const res = await fetch(endpoint, { method: 'POST', body: fd, headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(`Form endpoint returned ${res.status}`);
    return { delivered: true };
  }

  if (key) {
    const res = await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ access_key: key, subject, from_name: name || 'Website', replyto: replyTo, ...fields }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || json.success === false) throw new Error(json.message || `Web3Forms returned ${res.status}`);
    return { delivered: true };
  }

  return { delivered: false };
}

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
