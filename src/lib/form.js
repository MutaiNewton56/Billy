// Shared helpers for the commission and booking forms.

export const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** Render a set of radio/checkbox cards into a container. */
export function renderChoices(el, name, items, { type = 'radio', card } = {}) {
  el.innerHTML = items
    .map((it, i) => {
      const value = typeof it === 'string' ? it : it.value;
      const inner = card ? card(it) : `<span class="t">${esc(typeof it === 'string' ? it : it.label)}</span>${it.sub ? `<span class="s">${esc(it.sub)}</span>` : ''}`;
      return `<label class="choice"><input type="${type}" name="${name}" value="${esc(value)}" ${it.checked ? 'checked' : ''}/><span class="card">${inner}</span></label>`;
    })
    .join('');
}

export function renderSelect(el, items, placeholder) {
  el.innerHTML = `<option value="">${esc(placeholder)}</option>` + items.map((v) => `<option>${esc(v)}</option>`).join('');
}

/** Stepper: <div class="stepper" data-min data-max> with − output + */
export function initStepper(el, onChange) {
  const out = el.querySelector('output');
  const input = el.querySelector('input');
  const min = Number(el.dataset.min || 1);
  const max = Number(el.dataset.max || 10);
  const set = (v) => {
    v = Math.max(min, Math.min(max, v));
    out.textContent = v;
    input.value = v;
    onChange?.(v);
  };
  el.querySelector('[data-step="-1"]').addEventListener('click', () => set(Number(input.value) - 1));
  el.querySelector('[data-step="1"]').addEventListener('click', () => set(Number(input.value) + 1));
  return { set };
}

/** Validates elements marked data-required inside groups (.group). Returns first invalid group or null. */
export function validate(form, extra = {}) {
  let first = null;
  form.querySelectorAll('[data-required]').forEach((group) => {
    const key = group.dataset.required;
    let ok;
    if (extra[key]) ok = extra[key]();
    else {
      const fields = group.querySelectorAll('input, textarea, select');
      const radios = [...fields].filter((f) => f.type === 'radio' || f.type === 'checkbox');
      if (radios.length) ok = radios.some((r) => r.checked);
      else ok = [...fields].every((f) => f.value.trim() && f.checkValidity());
    }
    group.classList.toggle('is-invalid', !ok);
    if (!ok && !first) first = group;
  });
  if (first) {
    first.scrollIntoView({ behavior: 'smooth', block: 'center' });
    first.querySelector('input:not([type=radio]):not([type=checkbox]), textarea, select')?.focus({ preventScroll: true });
  }
  return first;
}

/** Remove the invalid state as soon as the user fixes a field. */
export function liveClearErrors(form) {
  const clear = (e) => e.target.closest('.is-invalid')?.classList.remove('is-invalid');
  form.addEventListener('input', clear);
  form.addEventListener('change', clear);
}

/** Show the success overlay. */
export function showSuccess({ title, body, ref, actions }) {
  let el = document.querySelector('.success');
  if (!el) {
    el = document.createElement('div');
    el.className = 'success';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    document.body.append(el);
  }
  el.innerHTML = `
    <div class="success-card">
      <div class="seal">✓</div>
      <h2>${title}</h2>
      <p>${body}</p>
      <div class="ref">Ref · ${esc(ref)}</div>
      <div class="actions">${actions}</div>
    </div>`;
  requestAnimationFrame(() => el.classList.add('is-open'));
  el.querySelector('.btn')?.focus();
}
