// Pricing page: everything is rendered from config/pricing.js,
// so updating a price there updates this page automatically.
import '../../styles/base.css';
import '../../styles/forms.css';
import '../../styles/pricing.css';
import { initPage } from '../../components/layout.js';
import { esc, money } from '../../utils/format.js';
import { artSizes } from '../../config/form-options.js';
import {
  artPrices, artTerms, weddingPackages, sessionPackages, photoExtras, photoNotes, weddingPaymentTerms,
} from '../../config/pricing.js';

/* ---------- Drawings table ---------- */
const people = [1, 2, 3];
const maxH = Math.max(...artSizes.map((s) => s.h));
const sizes = artSizes.filter((s) => artPrices[s.value]);

document.getElementById('art-terms').innerHTML = artTerms.notes.map((n) => `<li>${esc(n)}</li>`).join('');
document.getElementById('art-table').innerHTML = `
  <div class="pt-row pt-head">
    <span>Size</span>${people.map((n) => `<span>${n} ${n === 1 ? 'person' : 'people'}</span>`).join('')}
  </div>
  ${sizes
    .map((s) => {
      const k = 34 / maxH;
      return `
      <div class="pt-row">
        <span class="pt-size"><i style="width:${(s.w * k).toFixed(1)}px;height:${(s.h * k).toFixed(1)}px"></i><b>${s.value}</b><small>${s.sub}</small></span>
        ${people
          .map((n) => {
            const p = artPrices[s.value][n];
            return p
              ? `<a class="pt-price" href="/commission.html?size=${s.value}&subjects=${n}" aria-label="${s.value}, ${n} ${n === 1 ? 'person' : 'people'}: ${money(p)}"><em>${n} ${n === 1 ? 'person' : 'people'}</em>${money(p)}</a>`
              : `<span class="pt-none" aria-hidden="true">—</span>`;
          })
          .join('')}
      </div>`;
    })
    .join('')}
  <p class="pt-foot">More people or a different size? <a href="/commission.html">Ask for a custom quote</a>.</p>`;

/* ---------- Packages ---------- */
const pkgCard = (p, withImage) => `
  <article class="pkg reveal ${p.featured ? 'is-featured' : ''}">
    ${withImage ? `<div class="pkg-img"><img src="/images/${p.image}-sm.jpg" alt="" loading="lazy" /></div>` : ''}
    <div class="pkg-body">
      ${p.featured ? `<span class="pkg-flag">${withImage ? 'Most complete' : 'Ceremonies'}</span>` : ''}
      <h3>${esc(p.name)}</h3>
      ${p.subtitle ? `<p class="pkg-sub">${esc(p.subtitle)}</p>` : ''}
      <div class="pkg-price">${money(p.price)}</div>
      <ul>${p.items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>
      <a class="btn ${p.featured ? 'btn--brass' : ''}" href="/booking.html?package=${p.id}">Book ${esc(p.name)} <span class="arrow">→</span></a>
    </div>
  </article>`;

document.getElementById('wedding-packages').innerHTML = weddingPackages.map((p) => pkgCard(p, true)).join('');
document.getElementById('sessions-grid').innerHTML = sessionPackages.map((p) => pkgCard(p, false)).join('');

document.getElementById('addons').innerHTML = photoExtras
  .map((x) => `<div class="addon"><b>+ ${money(x.price)}</b><span>${esc(x.value)}</span><small>${esc(x.sub)}</small></div>`)
  .join('');

document.getElementById('terms-bar').innerHTML = weddingPaymentTerms
  .map((t) => `<div style="flex:${t.pct}"><b>${t.pct}%</b><span>${esc(t.when)}</span>${t.note ? `<small>${esc(t.note)}</small>` : ''}</div>`)
  .join('');

document.getElementById('photo-notes').innerHTML = photoNotes.map((n) => `<li>${esc(n)}</li>`).join('');

initPage('pricing');
