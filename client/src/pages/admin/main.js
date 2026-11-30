// Studio dashboard entry: sign-in check, data loading, tabs and routing.
// Each screen lives in ./views/.
import '../../styles/base.css';
import '../../styles/app.css';
import { esc } from '../../utils/format.js';
import * as api from '../../services/index.js';
import { state, view, ctx, closeDrawer, toast, unreadOf } from './context.js';
import { I } from './icons.js';
import { overview } from './views/overview.js';
import { requestsView } from './views/requests.js';
import { openRequest } from './views/request-drawer.js';
import { calendarView } from './views/calendar.js';
import { galleryView } from './views/gallery.js';

document.documentElement.classList.remove('no-js');

const TABS = [
  { key: 'overview', label: 'Today', icon: I.home },
  { key: 'commissions', label: 'Commissions', icon: I.brush, type: 'commission' },
  { key: 'bookings', label: 'Bookings', icon: I.camera, type: 'booking' },
  { key: 'calendar', label: 'Calendar', icon: I.cal },
  { key: 'gallery', label: 'Gallery', icon: I.image },
];

async function boot() {
  if (!api.isConfigured) {
    view.innerHTML = `<div class="notice">The database isn't connected yet. Add your Supabase keys to <code>.env</code> (see README).</div>`;
    return;
  }
  const user = await api.getUser();
  if (!user) return location.replace('/login.html?next=/admin.html');
  for (const id of ['signout', 'signout-m'])
    document.getElementById(id).onclick = async () => {
      await api.signOut();
      location.href = '/';
    };
  if (!(await api.isAdmin())) {
    view.innerHTML = `<div class="card empty"><h3>Studio only</h3><p>${esc(user.email)} isn't a studio account.</p><a class="btn" href="/account.html">Go to my account</a></div>`;
    return;
  }
  await load();
  window.addEventListener('hashchange', route);
  route();
  // Refresh quietly every minute so new requests appear on their own
  setInterval(async () => {
    if (document.body.classList.contains('drawer-open')) return;
    const before = state.commission.length + state.booking.length;
    await load();
    if (state.commission.length + state.booking.length > before) toast('New request received');
    route();
  }, 60000);
}

async function load() {
  const [c, b, unread] = await Promise.all([api.listRequests('commission'), api.listRequests('booking'), api.unreadFromClients()]);
  state.commission = c;
  state.booking = b;
  state.unread = new Map();
  unread.forEach((m) => {
    const k = `${m.request_type}:${m.request_id}`;
    state.unread.set(k, (state.unread.get(k) || 0) + 1);
  });
  renderTabs();
}

function renderTabs() {
  const current = (location.hash.slice(1) || 'overview').split('/')[0];
  const badge = (t) => {
    if (!t.type) return 0;
    return state[t.type].filter((r) => r.status === 'new' || unreadOf(t.type, r.id)).length;
  };
  const html = TABS.map((t) => {
    const n = badge(t);
    return `<a class="tab ${current === t.key ? 'is-active' : ''}" href="#${t.key}">${t.icon}<span>${t.label}</span>${n ? `<span class="badge-dot">${n}</span>` : ''}</a>`;
  }).join('');
  document.getElementById('side-tabs').innerHTML = html;
  document.getElementById('bottom-tabs').innerHTML = html;
}

function route() {
  const [tab, arg] = (location.hash.slice(1) || 'overview').split('/');
  renderTabs();
  window.scrollTo(0, 0);
  if (tab === 'commissions') return requestsView('commission', arg);
  if (tab === 'bookings') return requestsView('booking', arg);
  if (tab === 'calendar') return calendarView();
  if (tab === 'gallery') return galleryView();
  return overview();
}

// Open a request from any list
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-open]');
  if (!b) return;
  const [type, id] = b.dataset.open.split(':');
  openRequest(type, id);
});

// Close the slide-over panel on backdrop tap or Escape
document.getElementById('drawer-bg').onclick = closeDrawer;
document.addEventListener('keydown', (e) => e.key === 'Escape' && closeDrawer());

function refreshList() {
  // Re-render the page behind the drawer without closing it
  const [tab] = (location.hash.slice(1) || 'overview').split('/');
  renderTabs();
  if (tab === 'commissions') requestsView('commission');
  else if (tab === 'bookings') requestsView('booking');
  else if (tab === 'calendar') calendarView();
  else if (tab !== 'gallery') overview();
}

ctx.route = route;
ctx.renderTabs = renderTabs;
ctx.refresh = refreshList;

boot();
