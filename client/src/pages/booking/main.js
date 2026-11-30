import '../../styles/base.css';
import '../../styles/forms.css';
import { initPage } from '../../components/layout.js';
import { createCalendar } from '../../components/calendar.js';
import { renderChoices, renderSelect, validate, liveClearErrors, showSuccess, esc } from '../../components/form-ui.js';
import { addDays, today, prettyDate, fromISO } from '../../utils/dates.js';
import { saveDraft, loadDraft, clearDraft } from '../../utils/drafts.js';
import { sendRequest, makeRef, whatsappLink } from '../../services/notify.js';
import { isConfigured, submitBooking, unavailableDates } from '../../services/index.js';
import { eventTypes, coverage, guestCounts, extras, heardFrom, bookedDates } from '../../config/form-options.js';
import { site } from '../../config/site.js';
import { weddingPackages, sessionPackages, findPackage, isWedding, photoExtras, photoDepositPct } from '../../config/pricing.js';
import { money } from '../../utils/format.js';

initPage('booking');

const form = document.getElementById('booking-form');
const DRAFT = 'billy-booking-draft';

/* ---------- Render options ---------- */
renderChoices(document.getElementById('event-types'), 'event_type', eventTypes, {
  card: (e) => `<span class="ico">${e.icon}</span><span class="t">${esc(e.label)}</span>`,
});
renderChoices(document.getElementById('coverage'), 'hours', coverage);

// Packages from Billy's price list (config/pricing.js)
const pkgCard = (p) => `<span class="t">${esc(p.name)}</span>${p.subtitle ? `<span class="s">${esc(p.subtitle.split('·').slice(0, 2).join('·'))}…</span>` : `<span class="s">${esc(p.items[0])}</span>`}<span class="pr">${money(p.price)}</span>`;
renderChoices(document.getElementById('pkg-wedding'), 'package', weddingPackages.map((p) => ({ ...p, value: p.id })), { card: pkgCard });
renderChoices(document.getElementById('pkg-session'), 'package', sessionPackages.map((p) => ({ ...p, value: p.id })), { card: pkgCard });

// Choosing a package fills in the event type and coverage for the client
form.addEventListener('change', (e) => {
  if (e.target.name !== 'package') return;
  const p = findPackage(e.target.value);
  if (!p) return;
  const ev = form.querySelector(`[name="event_type"][value="${CSS.escape(p.event)}"]`);
  if (ev) ev.checked = true;
  const hr = form.querySelector(`[name="hours"][value="${p.hours}"]`);
  if (hr) hr.checked = true;
  form.querySelector('[data-required="event_type"]')?.classList.remove('is-invalid');
  form.querySelector('[data-required="hours"]')?.classList.remove('is-invalid');
});
renderSelect(document.getElementById('guests'), guestCounts, 'Choose a range');
renderSelect(document.getElementById('heard'), heardFrom, 'Choose one');

document.getElementById('extras').innerHTML = extras
  .map(
    (x) => `<label class="toggle"><span><span class="t">${esc(x.value)}${x.price ? ` <span style="color:var(--brass)">+ ${money(x.price)}</span>` : ''}</span><br/><span class="s">${esc(x.sub)}</span></span><input type="checkbox" name="extras" value="${esc(x.value)}"/></label>`,
  )
  .join('');

const cal = createCalendar(document.getElementById('calendar'), {
  minDate: addDays(today(), 1),
  booked: bookedDates,
  legend: '<span><i style="background:var(--danger)"></i>Already booked</span>',
  onSelect: () => update(),
});

// Live availability from the database (booked shoots + days Billy blocked)
unavailableDates().then((days) => {
  if (!days.length) return;
  cal.setBooked([...bookedDates, ...days]);
  if (cal.value && days.includes(cal.value)) { cal.setValue(null); update(); }
});

/* ---------- Helpers ---------- */
const val = (name) => form.querySelector(`[name="${name}"]:checked`)?.value || form.elements[name]?.value || '';
const extrasChosen = () => [...form.querySelectorAll('[name="extras"]:checked')].map((x) => x.value);

function timeRange() {
  const start = form.elements.start_time.value;
  const hours = Number(val('hours'));
  if (!start || !hours) return '';
  const [h, m] = start.split(':').map(Number);
  const end = new Date(2000, 0, 1, h, m + hours * 60);
  const fmt = (d) => d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  return `${fmt(new Date(2000, 0, 1, h, m))} – ${fmt(end)}${end.getDate() > 1 ? ' (+1 day)' : ''}`;
}

/* ---------- Live summary ---------- */
function update() {
  const type = val('event_type');
  const hours = val('hours');
  const ex = extrasChosen();

  document.getElementById('sum-title').textContent = cal.value
    ? fromISO(cal.value).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
    : 'Pick a date';

  const pkg = findPackage(val('package'));
  const rows = [
    ['Package', pkg ? `${pkg.name}${isWedding(pkg.id) ? ' wedding' : ''}` : 'Custom'],
    ['Event', type],
    ['Date', cal.value ? prettyDate(cal.value) : ''],
    ['Time', timeRange()],
    ['Coverage', hours ? `${hours} hours` : ''],
    ['Guests', form.elements.guests.value],
    ['Venue', [form.elements.venue.value, form.elements.town.value].filter(Boolean).join(', ')],
    ['Extras', ex.length ? ex.join(', ') : ''],
  ];

  // Running total from the price list
  const priceEl = document.getElementById('sum-price');
  const est = estimate();
  if (pkg) {
    const lines = [[pkg.name, pkg.price], ...ex.map((x) => [x, photoExtras.find((p) => p.value === x)?.price || 0])];
    priceEl.innerHTML = `<span class="k">Price from the price list</span><b>${money(est)}</b>${lines.length > 1 ? lines.map(([k, v]) => `<span class="line"><span>${esc(k)}</span><span>${money(v)}</span></span>`).join('') : ''}${isWedding(pkg.id) ? `<span class="dep">${photoDepositPct}% to book the date: ${money(Math.round((est * photoDepositPct) / 100))}</span>` : ''}`;
  } else if (ex.length) {
    priceEl.innerHTML = `<span class="k">Price</span><b style="font-size:1.25rem">Custom quote</b><small>Add-ons: ${money(est)}. Billy will quote the coverage.</small>`;
  } else priceEl.innerHTML = '';
  document.getElementById('sum-list').innerHTML = rows
    .map(([k, v]) => `<div><dt>${k}</dt><dd class="${v ? '' : 'empty'}">${v ? esc(v) : '—'}</dd></div>`)
    .join('');

  const note = document.getElementById('sum-note');
  note.classList.remove('is-warn');
  if (cal.value) {
    const daysAway = Math.round((fromISO(cal.value) - today()) / 86400000);
    if (daysAway <= 7) {
      note.classList.add('is-warn');
      note.textContent = `That's only ${daysAway} day${daysAway === 1 ? '' : 's'} away. For short notice, a quick WhatsApp to Billy after sending helps.`;
    } else note.textContent = 'This date looks open. Billy will confirm availability personally.';
  } else note.textContent = '';

  const required = [type, cal.value, form.elements.start_time.value, hours, form.elements.guests.value, form.elements.venue.value.trim(), form.elements.town.value.trim(), form.elements.name.value.trim(), form.elements.phone.value.trim(), form.elements.email.value.trim()];
  document.getElementById('sum-progress').style.width = `${(required.filter(Boolean).length / required.length) * 100}%`;

  saveDraft(DRAFT, collect());
}

/** Package + chosen add-ons, from config/pricing.js. */
function estimate() {
  const pkg = findPackage(val('package'));
  const add = extrasChosen().reduce((t, x) => t + (photoExtras.find((p) => p.value === x)?.price || 0), 0);
  return (pkg?.price || 0) + add;
}

function collect() {
  const pkg = findPackage(val('package'));
  return {
    package: pkg ? pkg.id : '',
    estimate: pkg ? estimate() : '',
    event_type: val('event_type'),
    event_name: form.elements.event_name.value,
    date: cal.value || '',
    start_time: form.elements.start_time.value,
    hours: val('hours'),
    guests: form.elements.guests.value,
    venue: form.elements.venue.value,
    town: form.elements.town.value,
    extras: extrasChosen(),
    notes: form.elements.notes.value,
    name: form.elements.name.value,
    organisation: form.elements.organisation.value,
    phone: form.elements.phone.value,
    email: form.elements.email.value,
    heard: form.elements.heard.value,
  };
}

function restore(d) {
  if (!d) return;
  ['package', 'event_type', 'hours'].forEach((n) => {
    const r = form.querySelector(`[name="${n}"][value="${CSS.escape(String(d[n] || ''))}"]`);
    if (r) r.checked = true;
  });
  ['event_name', 'start_time', 'guests', 'venue', 'town', 'notes', 'name', 'organisation', 'phone', 'email', 'heard'].forEach(
    (n) => d[n] && (form.elements[n].value = d[n]),
  );
  (d.extras || []).forEach((x) => {
    const c = form.querySelector(`[name="extras"][value="${CSS.escape(x)}"]`);
    if (c) c.checked = true;
  });
  if (d.date && fromISO(d.date) > today() && !bookedDates.includes(d.date)) cal.setValue(d.date);
}

form.addEventListener('input', update);
form.addEventListener('change', update);
liveClearErrors(form);
document.getElementById('calendar').addEventListener('click', () => document.querySelector('[data-required="date"]').classList.remove('is-invalid'));
restore(loadDraft(DRAFT));

// Arriving from the Pricing page: /booking.html?package=wedding-gold
{
  const id = new URLSearchParams(location.search).get('package');
  const r = id && form.querySelector(`[name="package"][value="${CSS.escape(id)}"]`);
  if (r) {
    r.checked = true;
    r.dispatchEvent(new Event('change', { bubbles: true }));
  }
}
update();

/* ---------- Submit ---------- */
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (validate(form, { date: () => Boolean(cal.value) })) return;

  const d = collect();
  const ref = makeRef('photo');
  const btn = document.getElementById('submit');
  btn.disabled = true;
  btn.innerHTML = 'Sending…';

  const message = [
    `Hi Billy, I'd like to book you for an event. (Ref ${ref})`,
    '',
    `• Event: ${d.event_type}${d.event_name ? ` — ${d.event_name}` : ''}`,
    `• Date: ${prettyDate(d.date)}`,
    `• Time: ${timeRange()} (${d.hours} hrs)`,
    `• Venue: ${d.venue}, ${d.town}`,
    `• Guests: ${d.guests}`,
    d.package ? `• Package: ${findPackage(d.package).name} (${money(findPackage(d.package).price)})` : null,
    d.extras.length ? `• Extras: ${d.extras.join(', ')}` : null,
    d.estimate ? `• Price list total: ${money(d.estimate)}` : null,
    d.notes ? `\n${d.notes}` : null,
    '',
    `${d.name}${d.organisation ? ` (${d.organisation})` : ''} · ${d.phone} · ${d.email}`,
  ]
    .filter((l) => l !== null)
    .join('\n');

  let saved = false;
  if (isConfigured) {
    try {
      await submitBooking({ ...d, ref });
      saved = true;
    } catch (err) {
      console.error(err);
    }
  }
  let delivered = false;
  try {
    ({ delivered } = await sendRequest({
      subject: `Photography booking ${ref}: ${d.event_type} on ${prettyDate(d.date)}`,
      fields: { reference: ref, ...d, date: prettyDate(d.date), time: timeRange(), extras: d.extras.join(', ') || 'None' },
      replyTo: d.email,
      name: d.name,
    }));
  } catch (err) {
    console.error(err);
  }

  btn.disabled = false;
  btn.innerHTML = 'Request this date <span class="arrow">→</span>';
  const wa = whatsappLink(message);

  if (saved) {
    clearDraft(DRAFT);
    showSuccess({
      title: `Date <em>requested.</em>`,
      body: `Thank you, ${esc(d.name.split(' ')[0])}. Billy will confirm ${esc(prettyDate(d.date))} and send a quote within 24 hours.<br><br>Track your booking, see the quote and message Billy from <b>your account</b>: sign in with <b>${esc(d.email)}</b>.`,
      ref,
      actions: `<a class="btn btn--brass" href="/login.html?email=${encodeURIComponent(d.email)}">Track my booking <span class="arrow">→</span></a><a class="btn" href="${wa}" target="_blank" rel="noopener">Also message Billy on WhatsApp</a>`,
    });
  } else if (delivered) {
    clearDraft(DRAFT);
    showSuccess({
      title: `Date <em>requested.</em>`,
      body: `Thank you, ${esc(d.name.split(' ')[0])}. Billy will confirm availability for ${esc(prettyDate(d.date))} and send a quote within 24 hours.`,
      ref,
      actions: `<a class="btn btn--brass" href="/">See Billy's work</a><a class="btn" href="${wa}" target="_blank" rel="noopener">Message on WhatsApp</a>`,
    });
  } else {
    showSuccess({
      title: `One last <em>step.</em>`,
      body: `Your booking request is ready. Tap below to send it to Billy on WhatsApp, or email <a href="mailto:${site.email}?subject=${encodeURIComponent(`Booking ${ref}`)}&body=${encodeURIComponent(message)}" style="color:var(--brass-2)">${site.email}</a>.`,
      ref,
      actions: `<a class="btn btn--brass" href="${wa}" target="_blank" rel="noopener" id="wa-send">Send on WhatsApp <span class="arrow">→</span></a><a class="btn" href="/">Back to the gallery</a>`,
    });
    document.getElementById('wa-send')?.addEventListener('click', () => clearDraft(DRAFT));
  }
});
