/* Design-review prototype only. No production source, backend, database or Git state is touched. */
(() => {
  const body = document.body;
  const rail = document.getElementById('site-rail');
  const progress = document.getElementById('rail-progress-bar');
  const sections = [...document.querySelectorAll('main > .slide')];
  const navLinks = [...document.querySelectorAll('[data-nav]')];
  const realityButtons = [...document.querySelectorAll('[data-goto]')];
  const dockButtons = [...document.querySelectorAll('[data-dock]')];
  const indexSheet = document.getElementById('index-sheet');
  const indexOpeners = [...document.querySelectorAll('[data-open-index]')];
  const indexClosers = [...document.querySelectorAll('[data-close-index]')];
  const dossier = document.getElementById('register-dossier');
  const registerOpeners = [...document.querySelectorAll('[data-open-register]')];
  const registerClosers = [...document.querySelectorAll('[data-close-register]')];
  const form = document.getElementById('interest-form');
  const success = dossier.querySelector('.dossier-success');
  const successCopy = document.getElementById('success-copy');

  const cloneFocus = { index: null, dossier: null };

  /* ---------------------------------------------------------------- */
  /* Spatial navigation state                                          */
  /* ---------------------------------------------------------------- */

  function setReality(value) {
    body.dataset.reality = value === 'crossing' ? 'below' : value;
    const on = value === 'crossing' ? 'below' : value;
    realityButtons.forEach((b) => b.classList.toggle('is-on', b.dataset.goto === `${on}-arrival`));
    dockButtons.forEach((b) => {
      if (b.dataset.dock === 'above' || b.dataset.dock === 'below') {
        b.classList.toggle('is-on', b.dataset.dock === on);
      }
    });
  }

  function setActive(id) {
    navLinks.forEach((a) => a.classList.toggle('is-active', a.dataset.nav === id));
    const section = document.getElementById(id);
    if (section?.dataset.reality) setReality(section.dataset.reality);
  }

  const observer = new IntersectionObserver((entries) => {
    const visible = entries
      .filter((e) => e.isIntersecting)
      .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
    if (!visible) return;
    const id = visible.target.id;
    if (id === 'footer') rail.classList.add('is-solid');
    else rail.classList.remove('is-solid');
    if (navLinks.some((a) => a.dataset.nav === id)) setActive(id);
    else if (id === 'gateway' || id === 'passage') setActive('passage');
    else if (id === 'register') setActive('below-arrival');
    else if (id === 'footer') setActive('field-notes');
  }, { threshold: [0.35, 0.5, 0.65], rootMargin: '-8% 0px -12% 0px' });

  sections.forEach((s) => observer.observe(s));

  function updateProgress() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const p = max > 0 ? Math.min(1, window.scrollY / max) : 0;
    progress.style.width = `${(p * 100).toFixed(2)}%`;
  }
  window.addEventListener('scroll', updateProgress, { passive: true });
  window.addEventListener('resize', updateProgress);
  updateProgress();

  /* ---------------------------------------------------------------- */
  /* Index drawer                                                      */
  /* ---------------------------------------------------------------- */

  function openIndex(event) {
    cloneFocus.index = event?.currentTarget || null;
    indexSheet.classList.add('is-open');
    indexSheet.setAttribute('aria-hidden', 'false');
    indexOpeners.forEach((b) => b.setAttribute('aria-expanded', 'true'));
    body.classList.add('index-open');
    requestAnimationFrame(() => indexSheet.querySelector('a')?.focus());
  }

  function closeIndex(restore = true) {
    if (!indexSheet.classList.contains('is-open')) return;
    indexSheet.classList.remove('is-open');
    indexSheet.setAttribute('aria-hidden', 'true');
    indexOpeners.forEach((b) => b.setAttribute('aria-expanded', 'false'));
    body.classList.remove('index-open');
    if (restore && cloneFocus.index) cloneFocus.index.focus();
  }

  indexOpeners.forEach((b) => b.addEventListener('click', openIndex));
  indexClosers.forEach((b) => b.addEventListener('click', () => closeIndex(true)));
  indexSheet.querySelectorAll('[data-index-link]').forEach((link) => {
    link.addEventListener('click', () => {
      closeIndex(false);
      if (link.hasAttribute('data-open-register')) setTimeout(() => openDossier(null, 'below'), 420);
    });
  });

  /* ---------------------------------------------------------------- */
  /* Registration dossier                                              */
  /* ---------------------------------------------------------------- */

  function openDossier(event, reality) {
    cloneFocus.dossier = event?.currentTarget || null;
    dossier.classList.add('is-open');
    dossier.setAttribute('aria-hidden', 'false');
    body.classList.add('dossier-open');
    form.hidden = false;
    success.hidden = true;
    if (reality) {
      const input = form.querySelector(`input[name="reality"][value="${reality}"]`);
      if (input) input.checked = true;
    }
    requestAnimationFrame(() => dossier.querySelector('input[name="fullName"]')?.focus());
  }

  function closeDossier(restore = true) {
    if (!dossier.classList.contains('is-open')) return;
    dossier.classList.remove('is-open');
    dossier.setAttribute('aria-hidden', 'true');
    body.classList.remove('dossier-open');
    if (restore && cloneFocus.dossier) cloneFocus.dossier.focus();
  }

  registerOpeners.forEach((b) => b.addEventListener('click', (e) => {
    openDossier(e, body.dataset.reality === 'below' ? 'below' : 'above');
  }));
  registerClosers.forEach((b) => b.addEventListener('click', () => closeDossier(true)));

  /* ---------------------------------------------------------------- */
  /* Local-only validation and success state                           */
  /* ---------------------------------------------------------------- */

  const rules = {
    fullName: (v) => v.trim().length >= 2 || 'Enter your full name.',
    email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) || 'Enter a valid email address.',
    phone: (v) => /^(?:\+?91[\s-]?)?[6-9]\d{9}$/.test(v.replace(/[\s()-]/g, '')) || 'Enter a valid 10-digit mobile number.',
    institution: (v) => v.trim().length >= 2 || 'Enter your college or institution.',
    consent: (_, el) => el.checked || 'Consent is required to join the interest list.',
  };

  function clearError(name) {
    const target = form.querySelector(`[data-err="${name}"]`);
    if (target) target.textContent = '';
  }

  function showError(name, message) {
    const target = form.querySelector(`[data-err="${name}"]`);
    if (target) target.textContent = message;
  }

  Object.keys(rules).forEach((name) => {
    const el = form.elements[name];
    el?.addEventListener('input', () => clearError(name));
    el?.addEventListener('change', () => clearError(name));
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const values = {
      fullName: form.elements.fullName.value,
      email: form.elements.email.value,
      phone: form.elements.phone.value,
      institution: form.elements.institution.value,
    };
    let firstInvalid = null;
    Object.entries(rules).forEach(([name, validate]) => {
      const el = form.elements[name];
      const result = validate(values[name] ?? '', el);
      if (result === true) clearError(name);
      else { showError(name, result); firstInvalid = firstInvalid || el; }
    });
    if (firstInvalid) { firstInvalid.focus(); return; }

    const reality = form.querySelector('input[name="reality"]:checked')?.value || 'above';
    const name = values.fullName.trim().split(/\s+/)[0];
    successCopy.textContent = `${name}, your interest is recorded under ${reality === 'above' ? 'Above' : 'Below'}. In production this value is sent to POST /api/interest with your consent. This review prototype sends nothing.`;
    form.hidden = true;
    success.hidden = false;
    success.querySelector('button')?.focus();
  });

  /* ---------------------------------------------------------------- */
  /* Keyboard                                                          */
  /* ---------------------------------------------------------------- */

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (dossier.classList.contains('is-open')) closeDossier(true);
    else if (indexSheet.classList.contains('is-open')) closeIndex(true);
  });

  /* Keep focus inside the open dialogs (small prototype-focused trap). */
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Tab') return;
    const panel = dossier.classList.contains('is-open')
      ? dossier.querySelector('.dossier-panel')
      : indexSheet.classList.contains('is-open')
        ? indexSheet
        : null;
    if (!panel) return;
    const items = [...panel.querySelectorAll('a,button,input,select,[tabindex]:not([tabindex="-1"])')]
      .filter((el) => !el.disabled && el.offsetParent !== null);
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  });

  setActive('above-arrival');
})();
