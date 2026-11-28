import '../styles/base.css';
import '../styles/home.css';
import { initPage, initReveal } from '../lib/layout.js';
import { works, img } from '../data/works.js';

initPage(null);

/* ---------- Marquee ---------- */
const words = ['Pencil realism', 'Portraits', 'Wildlife', 'Weddings', 'Events', 'Charcoal', 'Street', 'Commissions'];
const track = document.getElementById('marquee');
const row = words.map((w, i) => `<span class="${i % 3 === 1 ? 'solid' : ''}">${w}</span><b>✦</b>`).join('');
track.innerHTML = row + row;

/* ---------- Gallery ---------- */
const gallery = document.getElementById('gallery');
const filtersEl = document.getElementById('filters');
const labels = { art: 'Artwork', photo: 'Photograph' };

gallery.innerHTML = works
  .map(
    (w, i) => `
    <figure class="work reveal" data-cat="${w.category}" data-index="${i}" style="--d:${(i % 3) * 0.08}s">
      <div class="frame" data-cursor="view">
        <span class="tag">${labels[w.category]}</span>
        <img src="${img(w.image)}" alt="${w.title}: ${w.medium}" loading="lazy" />
      </div>
      <figcaption><h3>${w.title}</h3><p>${w.medium}</p></figcaption>
    </figure>`,
  )
  .join('');
initReveal(gallery);

const count = (c) => (c === 'all' ? works.length : works.filter((w) => w.category === c).length);
const filters = [
  { key: 'all', label: 'All' },
  { key: 'art', label: 'Drawings' },
  { key: 'photo', label: 'Photography' },
];
filtersEl.innerHTML = filters
  .map(
    (f, i) =>
      `<button class="filter ${i === 0 ? 'is-active' : ''}" role="tab" aria-selected="${i === 0}" data-filter="${f.key}">${f.label}<sup>${count(f.key)}</sup></button>`,
  )
  .join('');

let visible = works.map((_, i) => i);

filtersEl.addEventListener('click', (e) => {
  const btn = e.target.closest('.filter');
  if (!btn) return;
  const key = btn.dataset.filter;
  filtersEl.querySelectorAll('.filter').forEach((b) => {
    b.classList.toggle('is-active', b === btn);
    b.setAttribute('aria-selected', String(b === btn));
  });
  visible = [];
  gallery.querySelectorAll('.work').forEach((el) => {
    const show = key === 'all' || el.dataset.cat === key;
    el.classList.toggle('is-hidden', !show);
    if (show) {
      visible.push(Number(el.dataset.index));
      el.classList.remove('is-in');
      requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('is-in')));
    }
  });
});

/* ---------- Lightbox ---------- */
const lb = document.getElementById('lightbox');
const lbImg = document.getElementById('lb-img');
const lbTitle = document.getElementById('lb-title');
const lbMedium = document.getElementById('lb-medium');
const lbCount = document.getElementById('lb-count');
let pos = 0;
let lastFocus = null;

function show(p) {
  pos = (p + visible.length) % visible.length;
  const w = works[visible[pos]];
  lbImg.classList.remove('is-ready');
  lbImg.onload = () => lbImg.classList.add('is-ready');
  lbImg.src = img(w.image, 'lg');
  lbImg.alt = `${w.title}: ${w.medium}`;
  lbTitle.textContent = w.title;
  lbMedium.textContent = w.medium;
  lbCount.textContent = `${String(pos + 1).padStart(2, '0')} / ${String(visible.length).padStart(2, '0')}`;
}
function open(index) {
  lastFocus = document.activeElement;
  show(visible.indexOf(index));
  lb.classList.add('is-open');
  document.body.style.overflow = 'hidden';
  document.getElementById('lb-close').focus();
}
function close() {
  lb.classList.remove('is-open');
  document.body.style.overflow = '';
  lastFocus?.focus();
}

gallery.addEventListener('click', (e) => {
  const fig = e.target.closest('.work');
  if (fig) open(Number(fig.dataset.index));
});
document.getElementById('lb-close').addEventListener('click', close);
document.getElementById('lb-prev').addEventListener('click', () => show(pos - 1));
document.getElementById('lb-next').addEventListener('click', () => show(pos + 1));
lb.addEventListener('click', (e) => {
  if (e.target === lb || e.target.classList.contains('lb-stage')) close();
});
document.addEventListener('keydown', (e) => {
  if (!lb.classList.contains('is-open')) return;
  if (e.key === 'Escape') close();
  if (e.key === 'ArrowLeft') show(pos - 1);
  if (e.key === 'ArrowRight') show(pos + 1);
});

// Touch swipe in the lightbox
let sx = null;
lb.addEventListener('touchstart', (e) => (sx = e.touches[0].clientX), { passive: true });
lb.addEventListener('touchend', (e) => {
  if (sx === null) return;
  const dx = e.changedTouches[0].clientX - sx;
  if (Math.abs(dx) > 50) show(pos + (dx < 0 ? 1 : -1));
  sx = null;
});
