// "Today" screen: what needs attention.
import { esc } from '../../../utils/format.js';
import { toISO, fromISO, today, prettyDate } from '../../../utils/dates.js';
import * as api from '../../../services/index.js';
import { STATUS, statusInfo } from '../../../services/index.js';
import { state, view, drawer, ctx, closeDrawer, toast, keyDate, isOpen, daysUntil, title, first, unreadOf, timeRange, dueLabel, item } from '../context.js';

export function overview() {
  const all = [...state.commission.map((r) => ['commission', r]), ...state.booking.map((r) => ['booking', r])];
  const h = new Date().getHours();
  const greet = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';

  const needReply = all.filter(([t, r]) => r.status === 'new' || unreadOf(t, r.id)).sort((a, b) => new Date(a[1].created_at) - new Date(b[1].created_at));
  const awaiting = all.filter(([, r]) => r.status === 'quoted');
  const drawing = state.commission.filter((r) => ['deposit_paid', 'in_progress'].includes(r.status));
  const shoots = state.booking.filter((r) => ['confirmed', 'quoted'].includes(r.status) && daysUntil(r.event_date) >= 0 && daysUntil(r.event_date) <= 30);
  const soon = all
    .filter(([t, r]) => isOpen(r) && r.status !== 'new' && daysUntil(keyDate(t, r)) <= 14)
    .sort((a, b) => fromISO(keyDate(...a)) - fromISO(keyDate(...b)));

  view.innerHTML = `
    <div class="studio-top"><div><h1>${greet}, Billy</h1><p>${new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</p></div></div>
    <div class="stats">
      <button class="stat ${needReply.length ? 'hot' : ''}" data-go="#commissions"><div class="n">${needReply.length}</div><div class="l">Need your reply</div></button>
      <button class="stat" data-go="#commissions"><div class="n">${awaiting.length}</div><div class="l">Waiting on deposit</div></button>
      <button class="stat" data-go="#commissions"><div class="n">${drawing.length}</div><div class="l">Pieces in progress</div></button>
      <button class="stat" data-go="#calendar"><div class="n">${shoots.length}</div><div class="l">Shoots in next 30 days</div></button>
    </div>
    <div class="panels">
      <section class="panel"><h2>Needs your reply <span>${needReply.length}</span></h2>
        <div class="list">${needReply.length ? needReply.map(([t, r]) => item(t, r)).join('') : `<div class="card empty" style="padding:2rem 1rem"><h3>All caught up</h3><p>New requests and messages land here.</p></div>`}</div>
      </section>
      <section class="panel"><h2>Coming up · 14 days <span>${soon.length}</span></h2>
        <div class="list">${soon.length ? soon.map(([t, r]) => item(t, r)).join('') : `<div class="card empty" style="padding:2rem 1rem"><h3>Nothing due</h3><p>Deadlines and shoots for the next two weeks show here.</p></div>`}</div>
      </section>
    </div>`;
  view.querySelectorAll('[data-go]').forEach((b) => (b.onclick = () => (location.hash = b.dataset.go)));
}
