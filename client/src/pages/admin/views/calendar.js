// Month view of shoots, deadlines and blocked days.
import { esc } from '../../../utils/format.js';
import { toISO, fromISO, today, prettyDate } from '../../../utils/dates.js';
import * as api from '../../../services/index.js';
import { STATUS, statusInfo } from '../../../services/index.js';
import { state, view, drawer, ctx, closeDrawer, toast, keyDate, isOpen, daysUntil, title, first, unreadOf, timeRange, dueLabel, item } from '../context.js';

export async function calendarView() {
  if (!state.month) state.month = new Date(today().getFullYear(), today().getMonth(), 1);
  try {
    state.blocked = await api.listBlocked();
  } catch {
    state.blocked = [];
  }
  const m = state.month;
  const y = m.getFullYear();
  const mo = m.getMonth();
  const offset = (new Date(y, mo, 1).getDay() + 6) % 7;
  const days = new Date(y, mo + 1, 0).getDate();
  const t = toISO(today());
  const blocked = new Map(state.blocked.map((b) => [b.day, b]));

  const eventsOn = (iso) => [
    ...state.booking.filter((r) => r.event_date === iso && r.status !== 'cancelled').map((r) => ({ cls: 'shoot', text: `${r.start_time.slice(0, 5)} ${r.event_type} · ${first(r.name)}`, open: `booking:${r.id}` })),
    ...state.commission.filter((r) => r.needed_by === iso && isOpen(r)).map((r) => ({ cls: 'due', text: `Due: ${first(r.name)} · ${r.size}`, open: `commission:${r.id}` })),
  ];

  let cells = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => `<div class="dow">${d}</div>`).join('');
  for (let i = 0; i < offset; i++) cells += '<span></span>';
  for (let d = 1; d <= days; d++) {
    const iso = toISO(new Date(y, mo, d));
    const ev = eventsOn(iso);
    const bl = blocked.get(iso);
    cells += `<button class="mday ${iso < t ? 'past' : ''} ${iso === t ? 'today' : ''} ${bl ? 'blocked' : ''}" data-day="${iso}">
      <span class="d">${d}</span>
      ${bl ? `<span class="ev block">${esc(bl.note || 'Unavailable')}</span>` : ''}
      ${ev.map((e) => `<span class="ev ${e.cls}">${esc(e.text)}</span>`).join('')}
    </button>`;
  }

  view.innerHTML = `
    <div class="studio-top"><div><h1>Calendar</h1><p>Shoots, commission deadlines and days off. Tap a day to block it.</p></div></div>
    <div class="cal-tools">
      <button class="lb" data-m="-1" aria-label="Previous month">←</button>
      <strong>${m.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</strong>
      <button class="lb" data-m="1" aria-label="Next month">→</button>
      <button class="btn btn--sm" data-m="0">Today</button>
    </div>
    <div class="month">${cells}</div>
    <div class="legend"><span><i style="background:var(--brass)"></i>Photo shoot</span><span><i style="background:rgba(200,150,255,.5)"></i>Commission due</span><span><i style="background:rgba(224,129,107,.6)"></i>Blocked (clients can't book)</span></div>`;

  view.querySelectorAll('[data-m]').forEach((b) =>
    (b.onclick = () => {
      const n = Number(b.dataset.m);
      state.month = n === 0 ? new Date(today().getFullYear(), today().getMonth(), 1) : new Date(y, mo + n, 1);
      calendarView();
    }),
  );
  view.querySelectorAll('[data-day]').forEach((b) => (b.onclick = () => daySheet(b.dataset.day, eventsOn(b.dataset.day), blocked.get(b.dataset.day))));
}

export function daySheet(iso, events, bl) {
  document.body.classList.add('drawer-open');
  drawer.innerHTML = `
    <div class="drawer-head"><div><span class="tag-type">Day</span><h2>${esc(prettyDate(iso))}</h2></div><button class="close" aria-label="Close">✕</button></div>
    <div class="drawer-body">
      <section class="sec"><h3>On this day</h3>
        <div class="list">${events.length ? events.map((e) => { const [t, id] = e.open.split(':'); return item(t, state[t].find((r) => r.id === id)); }).join('') : '<p class="muted" style="margin:0">Nothing scheduled.</p>'}</div>
      </section>
      <section class="sec"><h3>Availability</h3>
        ${bl
          ? `<p style="margin:0 0 1rem">Blocked${bl.note ? `: <b>${esc(bl.note)}</b>` : ''}. Clients can't book this day.</p><button class="btn btn--brass" id="unblock">Make available again</button>`
          : `<p class="muted" style="margin:0 0 .9rem">Block this day so clients can't choose it on the booking page.</p>
             <input class="app-input" id="block-note" placeholder="Reason (only you see it), e.g. Family wedding" />
             <button class="btn btn--brass" id="block" style="margin-top:.75rem">Block this day</button>`}
      </section>
    </div>`;
  drawer.querySelector('.close').onclick = closeDrawer;
  drawer.querySelector('#unblock')?.addEventListener('click', async () => {
    await api.unblockDay(iso);
    closeDrawer();
    toast('Day is available again');
    calendarView();
  });
  drawer.querySelector('#block')?.addEventListener('click', async () => {
    await api.blockDay(iso, drawer.querySelector('#block-note').value.trim() || null);
    closeDrawer();
    toast('Day blocked');
    calendarView();
  });
}
