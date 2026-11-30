// Shared state and small helpers for the studio dashboard.
import { esc } from '../../utils/format.js';
import { fromISO, today } from '../../utils/dates.js';
import { statusInfo } from '../../services/index.js';
import { findPackage } from '../../config/pricing.js';

export const view = document.getElementById('view');
export const drawer = document.getElementById('drawer');

export const state = {
  commission: [],
  booking: [],
  unread: new Map(),
  blocked: [],
  works: [],
  filter: { commission: 'active', booking: 'active' },
  q: '',
  month: null,
};

/** Hooks filled in by main.js so views can trigger navigation without import cycles. */
export const ctx = { route: () => {}, renderTabs: () => {}, refresh: () => {} };

export function closeDrawer() {
  document.body.classList.remove('drawer-open');
}

export const keyDate = (type, r) => (type === 'commission' ? r.needed_by : r.event_date);
export const isOpen = (r) => !['delivered', 'cancelled'].includes(r.status);
export const daysUntil = (iso) => Math.round((fromISO(iso) - today()) / 86400000);
export const title = (type, r) =>
  type === 'commission'
    ? `${r.style} · ${r.size}${r.subjects > 1 ? ` · ${r.subjects} subjects` : ''}`
    : `${r.package ? `${findPackage(r.package)?.name || ''} · ` : ''}${r.event_type}${r.event_name ? ` · ${r.event_name}` : ''}`;
export const first = (n) => String(n || '').split(' ')[0];
export const unreadOf = (type, id) => state.unread.get(`${type}:${id}`) || 0;
export const timeRange = (r) => {
  const [h, m] = r.start_time.split(':').map(Number);
  const end = new Date(2000, 0, 1, h, m + r.hours * 60);
  const f = (d) => d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  return `${f(new Date(2000, 0, 1, h, m))} – ${f(end)}`;
};

export function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => t.classList.remove('show'), 2400);
}

export function dueLabel(type, r) {
  if (!isOpen(r)) return '';
  const d = daysUntil(keyDate(type, r));
  if (d < 0) return `<span class="due late">${-d} day${d === -1 ? '' : 's'} overdue</span>`;
  if (d === 0) return `<span class="due soon">Today</span>`;
  if (d === 1) return `<span class="due soon">Tomorrow</span>`;
  return `<span class="due ${d <= 7 ? 'soon' : ''}">in ${d} days</span>`;
}

export function item(type, r) {
  const d = fromISO(keyDate(type, r));
  const u = unreadOf(type, r.id);
  return `
    <button class="item" data-open="${type}:${r.id}">
      <div class="when"><b>${d.getDate()}</b><span>${d.toLocaleDateString('en-GB', { month: 'short' })}</span></div>
      <div class="who"><strong>${esc(r.name)}</strong><span>${esc(title(type, r))} · ${esc(r.ref)}</span></div>
      <div class="side"><span class="pill pill--${r.status}">${esc(statusInfo(type, r.status).label)}</span>${dueLabel(type, r)}${u ? `<span class="unread">${u} new message${u > 1 ? 's' : ''}</span>` : ''}</div>
    </button>`;
}
