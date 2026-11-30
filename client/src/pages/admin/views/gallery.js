// Manage the portfolio shown on the home page.
import { esc } from '../../../utils/format.js';
import { toISO, fromISO, today, prettyDate } from '../../../utils/dates.js';
import * as api from '../../../services/index.js';
import { STATUS, statusInfo } from '../../../services/index.js';
import { state, view, drawer, ctx, closeDrawer, toast, keyDate, isOpen, daysUntil, title, first, unreadOf, timeRange, dueLabel, item } from '../context.js';

export async function galleryView() {
  view.innerHTML = '<div class="spinner"></div>';
  state.works = await api.allWorks();
  const w = state.works;
  view.innerHTML = `
    <div class="studio-top"><div><h1>Gallery</h1><p>What visitors see on the home page. Add new pieces straight from your phone.</p></div></div>
    <form class="card pad add-work" id="add-work">
      <label class="pick" id="pick"><input type="file" accept="image/*" hidden id="w-file"/><span>Tap to choose<br/>a photo</span></label>
      <div class="stack">
        <div><label class="app-label" for="w-title">Title</label><input class="app-input" id="w-title" required placeholder="e.g. Grace, in Charcoal"/></div>
        <div class="row">
          <div><label class="app-label" for="w-cat">Type</label><select class="app-select" id="w-cat"><option value="art">Drawing / artwork</option><option value="photo">Photograph</option></select></div>
          <div><label class="app-label" for="w-med">Medium</label><input class="app-input" id="w-med" placeholder="e.g. Graphite on paper"/></div>
        </div>
        <button class="btn btn--brass" type="submit" id="w-save">Add to gallery</button>
      </div>
    </form>
    <div class="works-grid">${w
      .map(
        (x, i) => `
      <div class="wcard ${x.published ? '' : 'hidden-work'}" data-id="${x.id}">
        <div class="img"><img src="${esc(x.thumb_url)}" alt="" loading="lazy"/></div>
        <div class="body">
          <input class="app-input" data-f="title" value="${esc(x.title)}" aria-label="Title"/>
          <input class="app-input" data-f="medium" value="${esc(x.medium || '')}" placeholder="Medium" aria-label="Medium"/>
          <select class="app-select" data-f="category" style="padding:.55rem .7rem;font-size:.88rem"><option value="art" ${x.category === 'art' ? 'selected' : ''}>Drawing</option><option value="photo" ${x.category === 'photo' ? 'selected' : ''}>Photograph</option></select>
          <div class="acts">
            <button data-a="up" ${i === 0 ? 'disabled' : ''} aria-label="Move earlier">↑</button>
            <button data-a="down" ${i === w.length - 1 ? 'disabled' : ''} aria-label="Move later">↓</button>
            <button data-a="pub">${x.published ? 'Hide' : 'Show'}</button>
            <button data-a="del" class="del">Delete</button>
          </div>
        </div>
      </div>`,
      )
      .join('')}</div>`;

  // add
  const file = view.querySelector('#w-file');
  file.onchange = () => {
    const f = file.files[0];
    if (f) view.querySelector('#pick span').outerHTML = `<img src="${URL.createObjectURL(f)}" alt=""/>`;
  };
  view.querySelector('#add-work').onsubmit = async (e) => {
    e.preventDefault();
    const f = file.files[0];
    const t = view.querySelector('#w-title').value.trim();
    if (!f) return toast('Choose a photo first');
    if (!t) return toast('Give it a title');
    const btn = view.querySelector('#w-save');
    btn.disabled = true;
    btn.textContent = 'Uploading…';
    try {
      await api.addWork({ file: f, title: t, category: view.querySelector('#w-cat').value, medium: view.querySelector('#w-med').value.trim() });
      toast('Added to your gallery');
      galleryView();
    } catch (err) {
      console.error(err);
      toast('Upload failed');
      btn.disabled = false;
      btn.textContent = 'Add to gallery';
    }
  };

  // edit inline
  view.querySelectorAll('.wcard').forEach((card) => {
    const id = card.dataset.id;
    const x = w.find((k) => k.id === id);
    card.querySelectorAll('[data-f]').forEach((inp) =>
      (inp.onchange = async () => {
        await api.updateWork(id, { [inp.dataset.f]: inp.value.trim() || (inp.dataset.f === 'medium' ? null : x[inp.dataset.f]) });
        toast('Saved');
      }),
    );
    card.querySelectorAll('[data-a]').forEach((b) =>
      (b.onclick = async () => {
        const a = b.dataset.a;
        const i = w.indexOf(x);
        if (a === 'pub') {
          await api.updateWork(id, { published: !x.published });
          toast(x.published ? 'Hidden from website' : 'Showing on website');
        } else if (a === 'up' || a === 'down') {
          const other = w[a === 'up' ? i - 1 : i + 1];
          // give every piece a clean position, then swap the two
          const order = w.map((k) => k.id);
          [order[i], order[w.indexOf(other)]] = [order[w.indexOf(other)], order[i]];
          await Promise.all(order.map((oid, n) => (w.find((k) => k.id === oid).sort !== n + 1 ? api.updateWork(oid, { sort: n + 1 }) : null)));
        } else if (a === 'del') {
          if (b.dataset.sure !== '1') {
            b.dataset.sure = '1';
            b.textContent = 'Sure?';
            return setTimeout(() => { b.dataset.sure = ''; b.textContent = 'Delete'; }, 2500);
          }
          await api.deleteWork(x);
          toast('Deleted');
        }
        galleryView();
      }),
    );
  });
}
