import { site } from '../config/site.js';

const waIcon = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35M12.05 21.5h-.01a9.4 9.4 0 0 1-4.8-1.32l-.34-.2-3.56.93.95-3.47-.22-.36a9.4 9.4 0 0 1-1.44-5.02c0-5.2 4.23-9.43 9.44-9.43 2.52 0 4.89.98 6.67 2.77a9.37 9.37 0 0 1 2.76 6.67c0 5.2-4.24 9.43-9.45 9.43m8.03-17.46A11.27 11.27 0 0 0 12.05.72C5.8.72.7 5.8.7 12.07c0 2 .52 3.95 1.52 5.67L.6 23.28l5.67-1.49a11.3 11.3 0 0 0 5.78 1.57h.01c6.25 0 11.35-5.09 11.35-11.35 0-3.03-1.18-5.88-3.33-8.02"/></svg>`;

const links = [
  { href: '/#work', label: 'Work', key: 'work' },
  { href: '/pricing.html', label: 'Pricing', key: 'pricing' },
  { href: '/commission.html', label: 'Commission', key: 'commission' },
  { href: '/booking.html', label: 'Book a shoot', key: 'booking' },
  { href: '/account.html', label: 'My account', key: 'account' },
];

export function renderHeader(active) {
  const header = document.createElement('header');
  header.className = 'site-header';
  header.innerHTML = `
    <div class="container">
      <a href="/" class="logo" aria-label="${site.brand} — home">
        <img src="/logo-480.png" alt="Billy Arts" width="480" height="166" />
      </a>
      <button class="menu-toggle" aria-label="Open menu" aria-expanded="false"><span></span><span></span></button>
      <nav class="nav" aria-label="Main">
        ${links.map((l) => `<a href="${l.href}" ${l.key === active ? 'aria-current="page"' : ''}>${l.label}</a>`).join('')}
        <a href="https://wa.me/${site.whatsapp}" class="btn btn--sm" target="_blank" rel="noopener">Say hello</a>
      </nav>
    </div>`;
  document.body.prepend(header);

  const toggle = header.querySelector('.menu-toggle');
  toggle.addEventListener('click', () => {
    const open = document.body.classList.toggle('menu-open');
    toggle.setAttribute('aria-expanded', String(open));
  });
  header.querySelectorAll('.nav a').forEach((a) =>
    a.addEventListener('click', () => {
      document.body.classList.remove('menu-open');
      toggle.setAttribute('aria-expanded', 'false');
    }),
  );

  const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 40);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
}

export function renderFooter() {
  const year = new Date().getFullYear();
  const footer = document.createElement('footer');
  footer.className = 'site-footer';
  footer.innerHTML = `
    <div class="container">
      <div class="footer-cta">
        <div class="reveal">
          <img src="/logo-480.png" alt="Billy Arts" class="footer-logo" width="480" height="166" />
          <h2 class="display">Let's make<br>something <em>lasting.</em></h2>
        </div>
        <div class="actions reveal" style="--d:.15s">
          <p class="muted" style="margin:0 0 .5rem;max-width:26rem">A portrait for someone you love, or a lens at your next event. Tell Billy what you have in mind.</p>
          <a href="/commission.html" class="btn btn--brass">Commission artwork <span class="arrow">→</span></a>
          <a href="/booking.html" class="btn">Book photography <span class="arrow">→</span></a>
        </div>
      </div>
      <div class="footer-grid">
        <div>
          <h4>Studio</h4>
          <p>${site.brand}</p>
          <p>${site.location}</p>
        </div>
        <div>
          <h4>Contact</h4>
          <a href="mailto:${site.email}">${site.email}</a>
          <a href="tel:+${site.whatsapp}">${site.phoneDisplay}</a>
        </div>
        <div>
          <h4>Services</h4>
          <a href="/commission.html">Pencil &amp; charcoal portraits</a>
          <a href="/commission.html">Wildlife artwork</a>
          <a href="/booking.html">Event photography</a>
          <a href="/booking.html">Portrait sessions</a>
          <a href="/pricing.html">Pricing</a>
        </div>
        <div>
          <h4>Follow</h4>
          <a href="${site.instagram}" target="_blank" rel="noopener">Instagram</a>
          <a href="https://wa.me/${site.whatsapp}" target="_blank" rel="noopener">WhatsApp</a>
        </div>
      </div>
      <div class="footer-base">
        <span>© ${year} ${site.brand}. All artwork and photographs © ${site.name}.</span>
        <span>Drawn by hand in Nairobi.</span>
      </div>
    </div>`;
  document.body.append(footer);

  const wa = document.createElement('a');
  wa.className = 'wa-float';
  wa.href = `https://wa.me/${site.whatsapp}`;
  wa.target = '_blank';
  wa.rel = 'noopener';
  wa.setAttribute('aria-label', 'Chat with Billy on WhatsApp');
  wa.innerHTML = waIcon;
  document.body.append(wa);
}

export function initReveal(root = document) {
  const els = root.querySelectorAll('.reveal, .reveal-img');
  if (!('IntersectionObserver' in window)) {
    els.forEach((el) => el.classList.add('is-in'));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('is-in');
          io.unobserve(e.target);
        }
      });
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
  );
  els.forEach((el) => io.observe(el));
}

export function initCursor() {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const c = document.createElement('div');
  c.className = 'cursor';
  c.innerHTML = '<span>View</span>';
  document.body.append(c);
  let x = 0, y = 0, cx = 0, cy = 0;
  window.addEventListener('mousemove', (e) => {
    x = e.clientX;
    y = e.clientY;
    c.style.opacity = '1';
    const view = e.target.closest('[data-cursor="view"]');
    c.classList.toggle('is-view', Boolean(view));
  });
  document.addEventListener('mouseleave', () => (c.style.opacity = '0'));
  const tick = () => {
    cx += (x - cx) * 0.2;
    cy += (y - cy) * 0.2;
    c.style.transform = `translate(${cx}px, ${cy}px)`;
    requestAnimationFrame(tick);
  };
  tick();
}

export function initPage(active) {
  document.documentElement.classList.remove('no-js');
  renderHeader(active);
  renderFooter();
  initReveal();
  initCursor();
  requestAnimationFrame(() => setTimeout(() => document.body.classList.add('is-loaded'), 60));
}
