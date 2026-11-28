import '../styles/base.css';
import '../styles/forms.css';
import { initPage } from '../lib/layout.js';
import { createCalendar, addDays, today, prettyDate, fromISO } from '../lib/calendar.js';
import { renderChoices, renderSelect, initStepper, validate, liveClearErrors, showSuccess, esc } from '../lib/form.js';
import { sendRequest, makeRef, whatsappLink, saveDraft, loadDraft, clearDraft } from '../lib/submit.js';
import { img } from '../data/works.js';
import { artStyles, artSizes, extraDaysPerSubject, framingExtraDays, occasions, deliveryMethods, budgets } from '../data/options.js';
import { site } from '../config.js';

initPage('commission');

const form = document.getElementById('commission-form');
const DRAFT = 'billy-commission-draft';

/* ---------- Render options ---------- */
renderChoices(document.getElementById('styles'), 'style', artStyles, {
  card: (s) => `<span class="thumb"><img src="${img(s.image)}" alt="" loading="lazy"/></span><span class="t">${esc(s.label)}</span><span class="s">${esc(s.sub)}</span>`,
});

const maxW = Math.max(...artSizes.map((s) => s.h));
renderChoices(document.getElementById('sizes'), 'size', artSizes, {
  card: (s) => {
    const k = 52 / maxW;
    return `<span class="size-vis"><i style="width:${(s.w * k).toFixed(1)}px;height:${(s.h * k).toFixed(1)}px"></i></span><span class="t">${s.label}</span><span class="s">${s.sub}</span>`;
  },
});
renderChoices(document.getElementById('delivery'), 'delivery', deliveryMethods);
renderChoices(document.getElementById('contact-pref'), 'contact_pref', [
  { value: 'WhatsApp', label: 'WhatsApp', checked: true },
  { value: 'Email', label: 'Email' },
  { value: 'Call', label: 'Call' },
]);
renderSelect(document.getElementById('occasion'), occasions, 'Choose one');
renderSelect(document.getElementById('budget'), budgets, 'Choose a range');

/* ---------- Widgets ---------- */
const stepper = initStepper(document.getElementById('subjects'), () => update());

const cal = createCalendar(document.getElementById('calendar'), {
  minDate: addDays(today(), 2),
  legend: '<span><i style="background:var(--brass)"></i>Rush: shorter than usual studio time</span>',
  onSelect: () => update(),
});

// Reference photos
const MAX_FILES = 6;
let files = [];
const fileInput = document.getElementById('files');
const drop = document.getElementById('dropzone');
const previews = document.getElementById('previews');

function addFiles(list) {
  [...list].filter((f) => f.type.startsWith('image/')).forEach((f) => files.length < MAX_FILES && files.push(f));
  renderPreviews();
}
function renderPreviews() {
  previews.innerHTML = '';
  files.forEach((f, i) => {
    const fig = document.createElement('figure');
    const im = document.createElement('img');
    im.src = URL.createObjectURL(f);
    im.alt = f.name;
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = '✕';
    b.setAttribute('aria-label', `Remove ${f.name}`);
    b.onclick = () => { files.splice(i, 1); renderPreviews(); };
    fig.append(im, b);
    previews.append(fig);
  });
  update();
}
fileInput.addEventListener('change', () => { addFiles(fileInput.files); fileInput.value = ''; });
['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('is-over'); }));
['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove('is-over'); }));
drop.addEventListener('drop', (e) => addFiles(e.dataTransfer.files));

const desc = document.getElementById('description');
const descCount = document.getElementById('desc-count');

/* ---------- Live summary ---------- */
const val = (name) => form.querySelector(`[name="${name}"]:checked`)?.value || form.elements[name]?.value || '';

function studioDays() {
  const size = artSizes.find((s) => s.value === val('size'));
  if (!size) return null;
  const subjects = Number(form.elements.subjects.value);
  const framed = form.elements.framing.checked;
  const delivery = deliveryMethods.find((d) => d.value === val('delivery'));
  return size.days + (subjects - 1) * extraDaysPerSubject + (framed ? framingExtraDays : 0) + (delivery?.days || 0);
}

function update() {
  const style = val('style');
  const size = val('size');
  const subjects = Number(form.elements.subjects.value);
  const delivery = deliveryMethods.find((d) => d.value === val('delivery'));
  const framed = form.elements.framing.checked;

  // Address only when shipping
  const addr = document.getElementById('address-group');
  addr.hidden = !delivery?.needsAddress;

  descCount.textContent = `${desc.value.length} / 2000`;

  const days = studioDays();
  const earliest = days ? addDays(today(), days) : null;
  cal.setTightBefore(earliest);
  document.getElementById('lead-hint').textContent = earliest
    ? `For this piece Billy usually needs about ${days} days, so the earliest comfortable date is ${earliest.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}.`
    : 'Choose a size to see how long the piece usually takes.';

  document.getElementById('sum-title').textContent = style ? `${style}${size ? `, ${size}` : ''}` : 'A new piece';

  const rows = [
    ['Style', style],
    ['Size', size],
    ['Subjects', subjects > 1 ? `${subjects} subjects` : '1 subject'],
    ['References', files.length ? `${files.length} photo${files.length > 1 ? 's' : ''}` : ''],
    ['Needed by', cal.value ? prettyDate(cal.value) : ''],
    ['Delivery', delivery?.value],
    ['Framing', framed ? 'Framed' : 'Unframed'],
  ];
  document.getElementById('sum-list').innerHTML = rows
    .map(([k, v]) => `<div><dt>${k}</dt><dd class="${v ? '' : 'empty'}">${v ? esc(v) : '—'}</dd></div>`)
    .join('');

  const note = document.getElementById('sum-note');
  note.classList.remove('is-warn');
  if (cal.value && earliest && fromISO(cal.value) < earliest) {
    note.classList.add('is-warn');
    note.textContent = `That's a rush timeline (usually ~${days} days). Billy will confirm whether he can make it.`;
  } else if (days) {
    note.textContent = `Typical turnaround for this piece: about ${days} days, including ${delivery ? 'delivery' : 'finishing'}.`;
  } else note.textContent = '';

  const required = [style, size, desc.value.trim().length >= 20, cal.value, delivery, form.elements.name.value.trim(), form.elements.phone.value.trim(), form.elements.email.value.trim()];
  document.getElementById('sum-progress').style.width = `${(required.filter(Boolean).length / required.length) * 100}%`;

  saveDraft(DRAFT, collect());
}

form.addEventListener('input', update);
form.addEventListener('change', update);
liveClearErrors(form);
document.getElementById('calendar').addEventListener('click', () => document.querySelector('[data-required="deadline"]').classList.remove('is-invalid'));

/* ---------- Collect / restore ---------- */
function collect() {
  return {
    style: val('style'),
    size: val('size'),
    subjects: form.elements.subjects.value,
    description: desc.value,
    occasion: form.elements.occasion.value,
    needed_by: cal.value || '',
    delivery: val('delivery'),
    address: form.elements.address.value,
    framing: form.elements.framing.checked ? 'Yes' : 'No',
    budget: form.elements.budget.value,
    name: form.elements.name.value,
    phone: form.elements.phone.value,
    email: form.elements.email.value,
    contact_pref: val('contact_pref'),
  };
}

function restore(d) {
  if (!d) return;
  ['style', 'size', 'delivery', 'contact_pref'].forEach((n) => {
    const r = form.querySelector(`[name="${n}"][value="${CSS.escape(d[n] || '')}"]`);
    if (r) r.checked = true;
  });
  ['description', 'occasion', 'address', 'budget', 'name', 'phone', 'email'].forEach((n) => d[n] && (form.elements[n].value = d[n]));
  form.elements.framing.checked = d.framing === 'Yes';
  if (d.subjects) stepper.set(Number(d.subjects));
  if (d.needed_by && fromISO(d.needed_by) >= addDays(today(), 2)) cal.setValue(d.needed_by);
}
restore(loadDraft(DRAFT));
update();

/* ---------- Submit ---------- */
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const bad = validate(form, {
    deadline: () => Boolean(cal.value),
    description: () => desc.value.trim().length >= 20,
    address: () => document.getElementById('address-group').hidden || form.elements.address.value.trim().length > 4,
  });
  if (bad) return;

  const d = collect();
  const ref = makeRef('commission');
  const btn = document.getElementById('submit');
  btn.disabled = true;
  btn.innerHTML = 'Sending…';

  const lines = [
    `Hi Billy, I'd like to commission an artwork. (Ref ${ref})`,
    '',
    `• Style: ${d.style}`,
    `• Size: ${d.size}, ${d.subjects} subject(s)`,
    `• Needed by: ${prettyDate(d.needed_by)}`,
    `• Delivery: ${d.delivery}${d.address ? ` — ${d.address}` : ''}`,
    `• Framing: ${d.framing}`,
    d.occasion ? `• Occasion: ${d.occasion}` : null,
    d.budget ? `• Budget: ${d.budget}` : null,
    '',
    d.description,
    '',
    `${d.name} · ${d.phone} · ${d.email}`,
    files.length ? `\nI'll send ${files.length} reference photo(s) here.` : null,
  ].filter((l) => l !== null);
  const message = lines.join('\n');

  let delivered = false;
  try {
    ({ delivered } = await sendRequest({
      subject: `New commission ${ref}: ${d.style}, ${d.size}`,
      fields: { reference: ref, ...d, needed_by: prettyDate(d.needed_by) },
      files,
      replyTo: d.email,
      name: d.name,
    }));
  } catch (err) {
    console.error(err);
  }

  btn.disabled = false;
  btn.innerHTML = 'Send request <span class="arrow">→</span>';

  const wa = whatsappLink(message);
  if (delivered) {
    clearDraft(DRAFT);
    showSuccess({
      title: `Your request is <em>with Billy.</em>`,
      body: `Thank you, ${esc(d.name.split(' ')[0])}. Billy will reply within 24 hours by ${esc(d.contact_pref || 'WhatsApp')} with a quote and timeline.${files.length ? ' If your photos are large, you can also send them on WhatsApp.' : ''}`,
      ref,
      actions: `${files.length ? `<a class="btn btn--brass" href="${wa}" target="_blank" rel="noopener">Send photos on WhatsApp</a>` : ''}<a class="btn" href="/">Back to the gallery</a>`,
    });
  } else {
    showSuccess({
      title: `One last <em>step.</em>`,
      body: `Your brief is ready. Tap below to send it to Billy on WhatsApp${files.length ? ', then attach your reference photos in the chat' : ''}. Prefer email? Write to <a href="mailto:${site.email}?subject=${encodeURIComponent(`Commission ${ref}`)}&body=${encodeURIComponent(message)}" style="color:var(--brass-2)">${site.email}</a>.`,
      ref,
      actions: `<a class="btn btn--brass" href="${wa}" target="_blank" rel="noopener" id="wa-send">Send on WhatsApp <span class="arrow">→</span></a><a class="btn" href="/">Back to the gallery</a>`,
    });
    document.getElementById('wa-send')?.addEventListener('click', () => clearDraft(DRAFT));
  }
});
