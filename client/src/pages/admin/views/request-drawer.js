// The slide-over panel for one request: status, quote, photos, messages, notes.
import { esc } from '../../../utils/format.js';
import { toISO, fromISO, today, prettyDate } from '../../../utils/dates.js';
import * as api from '../../../services/index.js';
import { STATUS, statusInfo } from '../../../services/index.js';
import { state, view, drawer, ctx, closeDrawer, toast, keyDate, isOpen, daysUntil, title, first, unreadOf, timeRange, dueLabel, item } from '../context.js';
import { I } from '../icons.js';
import { waText, waLink } from '../whatsapp.js';
import { findPackage, isWedding, artTerms, photoDepositPct } from '../../../config/pricing.js';
import { money } from '../../../utils/format.js';

export async function openRequest(type, id) {
  const r = state[type].find((x) => x.id === id);
  if (!r) return;
  document.body.classList.add('drawer-open');
  drawer.innerHTML = `<div class="drawer-head"><div><span class="tag-type">${type === 'commission' ? 'Commission' : 'Booking'} · ${esc(r.ref)}</span><h2>${esc(r.name)}</h2></div><button class="close" aria-label="Close">✕</button></div><div class="drawer-body"><div class="spinner"></div></div>`;
  drawer.querySelector('.close').onclick = closeDrawer;

  const [files, msgs] = await Promise.all([api.listAttachments(type, id), api.listMessages(type, id)]);
  if (unreadOf(type, id)) {
    api.markRead(type, id, 'client').then(() => {
      state.unread.delete(`${type}:${id}`);
      ctx.renderTabs();
    });
  }
  renderDrawer(type, r, files, msgs);
}

export function renderDrawer(type, r, files, msgs) {
  const steps = [...STATUS[type], { key: 'cancelled', label: 'Cancelled' }];
  const refs = files.filter((f) => f.kind === 'reference');
  const prog = files.filter((f) => f.kind !== 'reference');
  const d = daysUntil(keyDate(type, r));
  // Suggested quote from the price list (config/pricing.js): one tap to send
  const pct = type === 'commission' ? artTerms.depositPct : isWedding(r.package) ? photoDepositPct : null;
  const prefill = { total: r.estimate != null ? Number(r.estimate) : '', dep: '', pct };
  if (prefill.total !== '' && pct) prefill.dep = Math.round((prefill.total * pct) / 100);

  const facts =
    type === 'commission'
      ? [
          ['Style', r.style], ['Size', r.size], ['Subjects', r.subjects], ['Price list', r.estimate ? money(r.estimate) : 'Custom (not on price list)'],
          ['Needed by', `${prettyDate(r.needed_by)} (${d < 0 ? `${-d} days ago` : `in ${d} days`})`],
          ['Delivery', r.delivery], ['Address', r.address], ['Framing', r.framing ? 'Yes, framed' : 'No'],
          ['Occasion', r.occasion], ['Budget', r.budget], ['Prefers', r.contact_pref],
          ['Phone', r.phone], ['Email', r.email], ['Received', new Date(r.created_at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })],
        ]
      : [
          ['Package', r.package ? `${findPackage(r.package)?.name || r.package}${isWedding(r.package) ? ' wedding' : ''}` : 'Custom'], ['Price list', r.estimate ? money(r.estimate) : null],
          ['Event', r.event_type], ['Name', r.event_name],
          ['Date', `${prettyDate(r.event_date)} (${d < 0 ? `${-d} days ago` : `in ${d} days`})`],
          ['Time', `${timeRange(r)} · ${r.hours} hrs`], ['Venue', `${r.venue}, ${r.town}`], ['Guests', r.guests],
          ['Extras', r.extras?.length ? r.extras.join(', ') : 'None'], ['Organisation', r.organisation],
          ['Heard via', r.heard], ['Phone', r.phone], ['Email', r.email],
          ['Received', new Date(r.created_at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })],
        ];

  const body = drawer.querySelector('.drawer-body');
  body.innerHTML = `
    <div class="quick">
      <a href="${waLink(r, waText(type, r))}" target="_blank" rel="noopener">${I.wa}WhatsApp</a>
      <a href="tel:${esc(r.phone)}">${I.phone}Call</a>
      <a href="mailto:${esc(r.email)}?subject=${encodeURIComponent(`Your billyarts request ${r.ref}`)}">${I.mail}Email</a>
    </div>

    <section class="sec">
      <h3>Status <span style="text-transform:none;letter-spacing:0;font-weight:500">· tap to update</span></h3>
      <div class="steps">${steps.map((s) => `<button data-status="${s.key}" class="${s.key === 'cancelled' ? 'cancel' : ''} ${r.status === s.key ? 'is-active' : ''}">${s.label}</button>`).join('')}</div>
      <div id="status-nudge" style="margin-top:.75rem"></div>
    </section>

    <section class="sec">
      <h3>Quote &amp; payment</h3>
      <div class="row">
        <div><label class="app-label" for="q-total">Total (KSh)</label><input class="app-input" id="q-total" type="number" min="0" step="100" inputmode="numeric" value="${r.quote_amount ?? prefill.total}" placeholder="e.g. 25000"/></div>
        <div><label class="app-label" for="q-dep">Deposit (KSh)</label><input class="app-input" id="q-dep" type="number" min="0" step="100" inputmode="numeric" value="${r.deposit_amount ?? prefill.dep}" placeholder="e.g. 12500"/></div>
      </div>
      ${prefill.total !== '' && r.quote_amount == null ? `<p class="muted" style="font-size:.82rem;margin:.6rem 0 0">Pre-filled from your price list${prefill.dep !== '' ? ` with a ${prefill.pct}% deposit` : ''}. Change it if needed.</p>` : ''}
      <div style="display:flex;gap:1.5rem;flex-wrap:wrap;margin-top:.9rem">
        <label class="check"><input type="checkbox" id="q-paid" ${r.deposit_paid ? 'checked' : ''}/> Deposit received</label>
        <label class="check"><input type="checkbox" id="q-full" ${r.paid_in_full ? 'checked' : ''}/> Paid in full</label>
      </div>
      <div style="display:flex;gap:.5rem;flex-wrap:wrap;margin-top:1rem">
        <button class="btn btn--sm btn--brass" id="send-quote">${I.wa.replace('<svg', '<svg width="16" height="16"')} Save &amp; send quote on WhatsApp</button>
      </div>
    </section>

    ${type === 'booking' ? `<section class="sec"><h3>Client gallery link</h3><input class="app-input" id="g-url" type="url" placeholder="https://… (Pixieset, Google Drive, etc.)" value="${esc(r.gallery_url || '')}"/><p class="muted" style="font-size:.82rem;margin:.5rem 0 0">The client sees this in their account.</p></section>` : ''}

    <section class="sec">
      <h3>${type === 'commission' ? 'The brief' : 'Notes from client'}</h3>
      <div class="brief">${esc((type === 'commission' ? r.description : r.notes) || 'No notes.')}</div>
    </section>

    <section class="sec"><h3>Details</h3><dl class="facts-list">${facts.filter(([, v]) => v !== null && v !== undefined && v !== '').map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl></section>

    ${refs.length ? `<section class="sec"><h3>Reference photos · ${refs.length}</h3><div class="thumbs">${refs.map((f) => `<a href="${f.url}" target="_blank" rel="noopener"><img src="${f.url}" alt="" loading="lazy"/></a>`).join('')}</div></section>` : ''}

    <section class="sec">
      <h3>${type === 'commission' ? 'Progress photos' : 'Photos'} for the client · ${prog.length}</h3>
      <div class="thumbs" id="prog">${prog.map((f) => `<figure><a href="${f.url}" target="_blank" rel="noopener"><img src="${f.url}" alt="" loading="lazy"/></a>${f.kind === 'final' ? '<span class="lbl">Final</span>' : ''}<button class="x" data-del="${f.id}" aria-label="Delete photo">✕</button></figure>`).join('')}</div>
      <div style="display:flex;gap:1rem;align-items:center;flex-wrap:wrap;margin-top:.9rem">
        <label class="btn btn--sm upload-btn"><input type="file" accept="image/*" multiple hidden id="up"/>+ Add photos</label>
        <label class="check"><input type="checkbox" id="up-final"/> Mark as final</label>
      </div>
      <p class="muted" style="font-size:.82rem;margin:.5rem 0 0">The client sees these in their account. Big phone photos are resized automatically.</p>
    </section>

    <section class="sec">
      <h3>Messages with ${esc(first(r.name))}</h3>
      <div class="thread" id="thread"></div>
      <form class="composer" id="composer"><textarea class="app-textarea" rows="1" placeholder="Reply… (client sees it in their account)" maxlength="4000"></textarea><button class="btn btn--brass" type="submit">Send</button></form>
    </section>

    <section class="sec">
      <h3>Private notes · only you see these</h3>
      <textarea class="app-textarea" id="notes" placeholder="Paper used, pricing notes, reminders…">${esc(r.admin_notes || '')}</textarea>
    </section>

    <section class="sec" style="border-top:1px solid var(--line);padding-top:1.25rem">
      <button class="btn btn--sm" id="del-req" style="border-color:rgba(224,129,107,.4);color:var(--danger)">Delete request</button>
    </section>`;

  drawer.querySelector('.drawer-foot')?.remove();
  drawer.insertAdjacentHTML('beforeend', `<div class="drawer-foot"><button class="btn btn--brass" id="save">Save changes</button></div>`);

  // --- status (saves instantly) ---
  const nudge = () => {
    const kind = { quoted: 'quote', deposit_paid: 'deposit', confirmed: 'deposit', ready: 'ready', delivered: 'delivered' }[r.status];
    body.querySelector('#status-nudge').innerHTML = kind && (kind !== 'quote' || r.quote_amount)
      ? `<a class="link-arrow" href="${waLink(r, waText(type, r, kind))}" target="_blank" rel="noopener">Let ${esc(first(r.name))} know on WhatsApp →</a>`
      : '';
  };
  nudge();
  body.querySelectorAll('[data-status]').forEach((b) =>
    (b.onclick = async () => {
      const status = b.dataset.status;
      if (status === r.status) return;
      const patch = { status };
      if (['deposit_paid', 'confirmed'].includes(status)) patch.deposit_paid = true;
      if (status === 'delivered' && type === 'commission') patch.paid_in_full = r.paid_in_full;
      try {
        await api.updateRequest(type, r.id, patch);
        Object.assign(r, patch);
        body.querySelectorAll('[data-status]').forEach((x) => x.classList.toggle('is-active', x === b));
        if (patch.deposit_paid) body.querySelector('#q-paid').checked = true;
        nudge();
        toast(`Marked as “${statusInfo(type, status).label}”`);
        ctx.refresh();
      } catch (e) {
        toast('Could not update. Check your connection.');
      }
    }),
  );

  // --- save fields ---
  // A pre-filled (suggested) quote is only saved when Billy sends it or edits it.
  let quoteTouched = r.quote_amount != null;
  ['#q-total', '#q-dep'].forEach((id) => body.querySelector(id).addEventListener('input', () => (quoteTouched = true)));
  const collect = (includeQuote = quoteTouched) => {
    const num = (id) => (body.querySelector(id).value === '' ? null : Number(body.querySelector(id).value));
    const p = {
      ...(includeQuote ? { quote_amount: num('#q-total'), deposit_amount: num('#q-dep') } : {}),
      deposit_paid: body.querySelector('#q-paid').checked,
      paid_in_full: body.querySelector('#q-full').checked,
      admin_notes: body.querySelector('#notes').value || null,
    };
    if (type === 'booking') p.gallery_url = body.querySelector('#g-url').value.trim() || null;
    return p;
  };
  const save = async (silent, includeQuote) => {
    const patch = collect(includeQuote);
    if (includeQuote) quoteTouched = true;
    if (patch.quote_amount && r.status === 'new') patch.status = 'quoted';
    await api.updateRequest(type, r.id, patch);
    Object.assign(r, patch);
    if (patch.status) body.querySelectorAll('[data-status]').forEach((x) => x.classList.toggle('is-active', x.dataset.status === r.status));
    nudge();
    ctx.refresh();
    if (!silent) toast('Saved');
  };
  drawer.querySelector('#save').onclick = () => save().catch(() => toast('Could not save. Check your connection.'));
  body.querySelector('#send-quote').onclick = async () => {
    if (!body.querySelector('#q-total').value) {
      body.querySelector('#q-total').focus();
      return toast('Add the total first');
    }
    const w = window.open('', '_blank'); // open now so the phone doesn't block it
    try {
      await save(true, true);
      toast('Quote saved');
      if (w) w.location = waLink(r, waText(type, r, 'quote'));
    } catch {
      w?.close();
      toast('Could not save the quote');
    }
  };

  // --- photos ---
  body.querySelector('#up').onchange = async (e) => {
    const fs = [...e.target.files];
    if (!fs.length) return;
    const kind = body.querySelector('#up-final').checked ? 'final' : 'progress';
    toast(`Uploading ${fs.length} photo${fs.length > 1 ? 's' : ''}…`);
    try {
      for (const f of fs) await api.uploadProgress(type, r.id, f, kind);
      toast('Photos added');
    } catch (err) {
      console.error(err);
      toast('Upload failed');
    }
    renderDrawer(type, r, await api.listAttachments(type, r.id), await api.listMessages(type, r.id));
  };
  body.querySelectorAll('[data-del]').forEach((b) =>
    (b.onclick = async () => {
      if (b.dataset.sure !== '1') {
        b.dataset.sure = '1';
        b.textContent = '?';
        b.style.background = 'var(--danger)';
        return setTimeout(() => { b.dataset.sure = ''; b.textContent = '✕'; b.style.background = ''; }, 2500);
      }
      const row = files.find((f) => f.id === b.dataset.del);
      await api.deleteAttachment(row);
      toast('Photo removed');
      renderDrawer(type, r, await api.listAttachments(type, r.id), msgs);
    }),
  );

  // --- messages ---
  const thread = body.querySelector('#thread');
  const draw = (ms) => {
    thread.innerHTML = ms.length
      ? ms.map((m) => `<div class="msg ${m.sender === 'billy' ? 'me' : 'them'}">${esc(m.body)}<time>${new Date(m.created_at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</time></div>`).join('')
      : `<div class="thread-empty">No messages yet.</div>`;
    thread.scrollTop = thread.scrollHeight;
  };
  draw(msgs);
  const comp = body.querySelector('#composer');
  comp.onsubmit = async (e) => {
    e.preventDefault();
    const ta = comp.querySelector('textarea');
    const text = ta.value.trim();
    if (!text) return;
    try {
      await api.sendMessage(type, r.id, text, 'billy');
      ta.value = '';
      msgs = await api.listMessages(type, r.id);
      draw(msgs);
    } catch {
      toast('Message not sent');
    }
  };
  comp.querySelector('textarea').onkeydown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      comp.requestSubmit();
    }
  };

  // --- delete ---
  const del = body.querySelector('#del-req');
  del.onclick = async () => {
    if (del.dataset.sure !== '1') {
      del.dataset.sure = '1';
      del.textContent = 'Tap again to delete for good';
      return;
    }
    await api.deleteRequest(type, r.id);
    state[type] = state[type].filter((x) => x.id !== r.id);
    closeDrawer();
    toast('Request deleted');
    ctx.route();
  };
}
