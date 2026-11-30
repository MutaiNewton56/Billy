/** Kenyan numbers → international format for WhatsApp links. */
export function waNumber(phone) {
  let d = String(phone || '').replace(/\D/g, '');
  if (d.startsWith('0')) d = '254' + d.slice(1);
  if (d.length === 9 && (d.startsWith('7') || d.startsWith('1'))) d = '254' + d;
  return d;
}

export const money = (n) => (n == null || n === '' ? '' : `KSh ${Number(n).toLocaleString('en-KE')}`);

/** Escape text before putting it into HTML. */
export const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
