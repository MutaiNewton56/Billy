// Commissions and Bookings lists with filters and search.
import { esc } from '../../../utils/format.js';
import { toISO, fromISO, today, prettyDate } from '../../../utils/dates.js';
import * as api from '../../../services/index.js';
import { STATUS, statusInfo } from '../../../services/index.js';
import { state, view, drawer, ctx, closeDrawer, toast, keyDate, isOpen, daysUntil, title, first, unreadOf, timeRange, dueLabel, item } from '../context.js';
import { openRequest } from './request-drawer.js';

export function requestsView(type, openId) {
  const rows = state[type];
  const f = state.filter[type];
  const chips = [
    { key: 'active', label: 'Active', test: isOpen },
    ...STATUS[type].map((s) => ({ key: s.key, label: s.label, test: (r) => r.status === s.key })),
    { key: 'cancelled', label: 'Cancelled', test: (r) => r.status === 'cancelled' },
    { key: 'all', label: 'All', test: () => true },
  ];
  const chip = chips.find((c) => c.key === f) || chips[0];
  const q = state.q.toLowerCase();
  const shown = rows
    .filter(chip.test)
    .filter((r) => !q || [r.name, r.ref, r.email, r.phone, title(type, r)].join(' ').toLowerCase().includes(q))
    .sort((a, b) => (f === 'delivered' || f === 'all' ? fromISO(keyDate(type, b)) - fromISO(keyDate(type, a)) : fromISO(keyDate(type, a)) - fromISO(keyDate(type, b))));

  view.innerHTML = `
    <div class="studio-top"><div><h1>${type === 'commission' ? 'Commissions' : 'Bookings'}</h1><p>${type === 'commission' ? 'Artwork requests, sorted by the date the client needs them.' : 'Photography bookings, sorted by event date.'}</p></div></div>
    <div class="toolbar">
      <input class="app-input" id="search" type="search" placeholder="Search name, ref, phone…" value="${esc(state.q)}" />
    </div>
    <div class="chips" style="margin-bottom:1.1rem">${chips.map((c) => `<button class="chip ${c.key === chip.key ? 'is-active' : ''}" data-f="${c.key}">${c.label}<b>${rows.filter(c.test).length}</b></button>`).join('')}</div>
    <div class="list">${shown.length ? shown.map((r) => item(type, r)).join('') : `<div class="card empty"><h3>Nothing here</h3><p>${rows.length ? 'Try another filter.' : `New ${type === 'commission' ? 'commission requests' : 'bookings'} from the website appear here.`}</p></div>`}</div>`;

  view.querySelectorAll('[data-f]').forEach((b) => (b.onclick = () => { state.filter[type] = b.dataset.f; requestsView(type); }));
  const s = view.querySelector('#search');
  s.oninput = () => {
    state.q = s.value;
    const pos = s.selectionStart;
    requestsView(type);
    const s2 = view.querySelector('#search');
    s2.focus();
    s2.setSelectionRange(pos, pos);
  };
  if (openId) openRequest(type, openId);
}
