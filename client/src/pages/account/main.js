import '../../styles/base.css';
import '../../styles/app.css';
import { initPage } from '../../components/layout.js';
import { esc } from '../../utils/format.js';
import { prettyDate } from '../../utils/dates.js';
import { site } from '../../config/site.js';
import { findPackage, isWedding } from '../../config/pricing.js';
import {
  isConfigured, getUser, isAdmin, signOut, listRequests, listAttachments, listMessages, sendMessage,
  STATUS, statusInfo, money,
} from '../../services/index.js';

initPage('account');

const list = document.getElementById('list');

(async () => {
  if (!isConfigured) {
    list.innerHTML = `<div class="notice">Accounts aren't switched on yet. Add the Supabase keys to <code>.env</code> (see README).</div>`;
    return;
  }
  const user = await getUser();
  if (!user) return location.replace('/login.html?next=/account.html');

  document.getElementById('signed-as').textContent = `Signed in as ${user.email}`;
  document.getElementById('signout').onclick = async () => {
    await signOut();
    location.href = '/';
  };
  const admin = await isAdmin();
  document.getElementById('admin-banner').hidden = !admin;

  const [c, b] = await Promise.all([listRequests('commission'), listRequests('booking')]);
  // Billy sees everything via the dashboard; here only show his own if any.
  const mine = (r) => r.email.toLowerCase() === user.email.toLowerCase();
  const items = [
    ...c.filter(mine).map((r) => ({ type: 'commission', r })),
    ...b.filter(mine).map((r) => ({ type: 'booking', r })),
  ].sort((x, y) => new Date(y.r.created_at) - new Date(x.r.created_at));

  const name = items[0]?.r.name?.split(' ')[0];
  if (name) document.getElementById('hello').innerHTML = `Hello, <em>${esc(name)}</em>`;

  if (!items.length) {
    list.innerHTML = `
      <div class="card empty">
        <h3>No requests yet</h3>
        <p>Requests you send with <b>${esc(user.email)}</b> appear here.</p>
        <div style="display:flex;gap:.6rem;justify-content:center;flex-wrap:wrap;margin-top:1.25rem">
          <a class="btn btn--brass" href="/commission.html">Commission artwork</a>
          <a class="btn" href="/booking.html">Book photography</a>
        </div>
      </div>`;
    return;
  }

  list.innerHTML = items.map(card).join('');
  list.querySelectorAll('.req').forEach((el) => {
    el.querySelector('.req-toggle').addEventListener('click', () => toggle(el));
  });
  // Open the first active one by default
  const first = list.querySelector('.req');
  if (first && items[0].r.status !== 'delivered') toggle(first);
})();

function card({ type, r }) {
  const steps = STATUS[type];
  const idx = steps.findIndex((s) => s.key === r.status);
  const info = statusInfo(type, r.status);
  const pkg = type === 'booking' && r.package ? findPackage(r.package) : null;
  const title = type === 'commission' ? `${r.style}, ${r.size}` : `${pkg ? `${pkg.name}${isWedding(pkg.id) ? ' wedding' : ' session'} · ` : ''}${r.event_type}${r.event_name ? ` — ${r.event_name}` : ''}`;
  const when = type === 'commission' ? `Needed by ${prettyDate(r.needed_by)}` : `${prettyDate(r.event_date)} · ${r.start_time.slice(0, 5)} · ${r.hours} hrs`;
  const balance = r.quote_amount && r.deposit_amount ? Number(r.quote_amount) - Number(r.deposit_amount) : null;
  const payLine =
    r.quote_amount && !r.deposit_paid && site.mpesa?.number
      ? `<div style="flex-basis:100%;font-size:.88rem;color:var(--bone-2)">Pay the deposit by M-Pesa ${esc(site.mpesa.type)} <b style="font-family:inherit;font-size:inherit;color:var(--brass)">${esc(site.mpesa.number)}</b>${site.mpesa.type === 'Paybill' ? `, account <b style="font-family:inherit;font-size:inherit">${esc(r.ref)}</b>` : ''}. Billy will confirm once received.</div>`
      : r.quote_amount && !r.deposit_paid
        ? `<div style="flex-basis:100%;font-size:.88rem;color:var(--bone-2)">Billy will share payment details with you.</div>`
        : '';

  return `
  <article class="card pad req" data-type="${type}" data-id="${r.id}">
    <div class="req-head">
      <div>
        <span class="tag-type">${type === 'commission' ? 'Artwork commission' : 'Photography booking'} · ${esc(r.ref)}</span>
        <h3>${esc(title)}</h3>
        <div class="meta">${esc(when)}</div>
      </div>
      <span class="pill pill--${r.status}">${esc(info.client)}</span>
    </div>
    ${r.status === 'cancelled' ? '' : `<ol class="tracker" style="padding:0">${steps.map((s, i) => `<li class="${i <= idx ? 'done' : ''} ${i === idx ? 'now' : ''}">${s.client}</li>`).join('')}</ol>`}
    ${info.hint ? `<p class="req-hint">${esc(info.hint)}.</p>` : ''}
    ${
      r.quote_amount
        ? `<div class="quote-box">
            <div><span class="k">Total</span><b>${money(r.quote_amount)}</b></div>
            ${r.deposit_amount ? `<div><span class="k">Deposit</span><b>${money(r.deposit_amount)}</b></div>` : ''}
            ${balance != null ? `<div><span class="k">Balance</span><b>${money(balance)}</b></div>` : ''}
            <div><span class="k">Payment</span><b style="font-size:1rem">${r.paid_in_full ? 'Paid in full ✓' : r.deposit_paid ? 'Deposit received ✓' : 'Deposit due'}</b></div>
            ${payLine}
          </div>`
        : r.estimate && r.status !== 'cancelled'
          ? `<div class="quote-box"><div><span class="k">Price list</span><b>${money(r.estimate)}</b></div><div style="flex:1;min-width:200px;font-size:.88rem;color:var(--bone-2)">Billy will confirm your final quote.</div></div>`
          : ''
    }
    ${type === 'booking' && r.gallery_url ? `<p style="margin:1rem 0 0"><a class="btn btn--brass btn--sm" href="${esc(r.gallery_url)}" target="_blank" rel="noopener">Open your photo gallery →</a></p>` : ''}
    <button class="req-toggle" type="button">Photos &amp; messages ▾</button>
    <div class="req-body" hidden></div>
  </article>`;
}

async function toggle(el) {
  const body = el.querySelector('.req-body');
  const btn = el.querySelector('.req-toggle');
  if (!body.hidden) {
    body.hidden = true;
    btn.textContent = 'Photos & messages ▾';
    return;
  }
  body.hidden = false;
  btn.textContent = 'Hide ▴';
  if (body.dataset.loaded) return;
  body.innerHTML = '<div class="spinner" style="margin:1rem auto"></div>';
  const { type, id } = el.dataset;
  const [files, msgs] = await Promise.all([listAttachments(type, id), listMessages(type, id)]);
  body.dataset.loaded = '1';

  const progress = files.filter((f) => f.kind !== 'reference');
  const refs = files.filter((f) => f.kind === 'reference');
  const thumbs = (arr) =>
    `<div class="thumbs">${arr.map((f) => `<a href="${f.url}" target="_blank" rel="noopener"><img src="${f.url}" alt="" loading="lazy"/>${f.kind === 'final' ? '<span class="lbl">Final</span>' : ''}</a>`).join('')}</div>`;

  body.innerHTML = `
    ${progress.length ? `<section><h4>From Billy</h4>${thumbs(progress)}</section>` : type === 'commission' ? `<section><h4>From Billy</h4><p class="muted" style="margin:0;font-size:.92rem">Progress photos will appear here as your piece comes to life.</p></section>` : ''}
    ${refs.length ? `<section><h4>Your reference photos</h4>${thumbs(refs)}</section>` : ''}
    <section>
      <h4>Messages with Billy</h4>
      <div class="thread"></div>
      <form class="composer">
        <textarea class="app-textarea" rows="1" placeholder="Write a message…" required maxlength="4000"></textarea>
        <button class="btn btn--brass" type="submit">Send</button>
      </form>
    </section>`;

  const thread = body.querySelector('.thread');
  const draw = (ms) => {
    thread.innerHTML = ms.length
      ? ms.map((m) => `<div class="msg ${m.sender === 'client' ? 'me' : 'them'}">${esc(m.body)}<time>${m.sender === 'billy' ? 'Billy · ' : ''}${new Date(m.created_at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</time></div>`).join('')
      : `<div class="thread-empty">No messages yet. Ask Billy anything about your ${type === 'commission' ? 'piece' : 'shoot'}.</div>`;
    thread.scrollTop = thread.scrollHeight;
  };
  draw(msgs);

  const form = body.querySelector('.composer');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const ta = form.querySelector('textarea');
    const text = ta.value.trim();
    if (!text) return;
    form.querySelector('button').disabled = true;
    try {
      await sendMessage(type, id, text, 'client');
      ta.value = '';
      draw(await listMessages(type, id));
    } catch (err) {
      alert('Message not sent. Please try again.');
    } finally {
      form.querySelector('button').disabled = false;
    }
  });
  form.querySelector('textarea').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      form.requestSubmit();
    }
  });
}
