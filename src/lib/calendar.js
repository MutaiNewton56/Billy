// A small, dependency-free month calendar.
// createCalendar(el, { minDate, booked: ['2026-12-24'], tightBefore, onSelect })

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DOW = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

export const toISO = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const fromISO = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const today = () => {
  const t = new Date();
  return new Date(t.getFullYear(), t.getMonth(), t.getDate());
};
export const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const prettyDate = (s) =>
  fromISO(s).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });

export function createCalendar(el, opts = {}) {
  const state = {
    min: opts.minDate || today(),
    booked: new Set(opts.booked || []),
    tightBefore: opts.tightBefore || null, // dates before this get a "rush" marker
    selected: opts.value || null,
    view: null,
  };
  const start = opts.value ? fromISO(opts.value) : state.min;
  state.view = new Date(start.getFullYear(), start.getMonth(), 1);

  el.classList.add('calendar');
  el.setAttribute('role', 'group');

  function render() {
    const y = state.view.getFullYear();
    const m = state.view.getMonth();
    const first = new Date(y, m, 1);
    const offset = (first.getDay() + 6) % 7; // Monday first
    const days = new Date(y, m + 1, 0).getDate();
    const minMonth = new Date(state.min.getFullYear(), state.min.getMonth(), 1);
    const t = toISO(today());

    let cells = DOW.map((d) => `<div class="dow">${d}</div>`).join('');
    for (let i = 0; i < offset; i++) cells += '<span></span>';
    for (let d = 1; d <= days; d++) {
      const date = new Date(y, m, d);
      const iso = toISO(date);
      const past = date < state.min;
      const booked = state.booked.has(iso);
      const tight = !past && !booked && state.tightBefore && date < state.tightBefore;
      const cls = ['cal-day', iso === t && 'is-today', booked && 'is-booked', tight && 'is-tight', iso === state.selected && 'is-selected']
        .filter(Boolean)
        .join(' ');
      const label = `${date.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}${booked ? ', unavailable' : ''}`;
      cells += `<button type="button" class="${cls}" data-date="${iso}" ${past || booked ? 'disabled' : ''} aria-label="${label}" aria-pressed="${iso === state.selected}">${d}</button>`;
    }

    el.innerHTML = `
      <div class="cal-head">
        <button type="button" data-nav="-1" aria-label="Previous month" ${state.view <= minMonth ? 'disabled' : ''}>←</button>
        <strong>${MONTHS[m]} ${y}</strong>
        <button type="button" data-nav="1" aria-label="Next month">→</button>
      </div>
      <div class="cal-grid">${cells}</div>
      ${opts.legend ? `<div class="cal-legend">${opts.legend}</div>` : ''}`;
  }

  el.addEventListener('click', (e) => {
    const nav = e.target.closest('[data-nav]');
    if (nav) {
      state.view = new Date(state.view.getFullYear(), state.view.getMonth() + Number(nav.dataset.nav), 1);
      render();
      return;
    }
    const day = e.target.closest('.cal-day');
    if (day && !day.disabled) {
      state.selected = day.dataset.date;
      render();
      el.querySelector(`[data-date="${state.selected}"]`)?.focus();
      opts.onSelect?.(state.selected);
    }
  });

  render();

  return {
    get value() { return state.selected; },
    setTightBefore(d) {
      // Only redraw when it actually changes, so a click isn't swallowed mid-render.
      if ((d?.getTime() ?? null) === (state.tightBefore?.getTime() ?? null)) return;
      state.tightBefore = d;
      render();
    },
    setValue(v) {
      state.selected = v;
      if (v) state.view = new Date(fromISO(v).getFullYear(), fromISO(v).getMonth(), 1);
      render();
    },
  };
}
