// Blackbriar Detail Co. sample page. The quote form never sends anything: it uses method="dialog"
// outside a dialog, so even without this script a submit goes nowhere.
(() => {
  /* ── Phone menu ── */
  const toggle = document.querySelector('.menu-toggle');
  const nav = document.getElementById('site-nav');
  toggle.hidden = false;
  const setMenu = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('is-open', open);
  };
  toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', (event) => {
    if (event.target.closest('a')) setMenu(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      setMenu(false);
      toggle.focus();
    }
  });

  /* ── Quote form ── */
  const form = document.getElementById('quote-form');
  const confirm = document.getElementById('quote-confirm');
  const plan = form.querySelector('.plan-live');
  const services = form.querySelector('.services');
  const serviceInputs = [...form.querySelectorAll('input[name="service"]')];

  const coverText = document.getElementById('cover-text');
  const covers = {
    interior: 'Inside the car',
    exterior: 'Outside the car',
    full: 'Inside and out',
    ceramic: 'The paint, after it is corrected',
  };
  const showPlan = () => {
    const picked = serviceInputs.find((input) => input.checked);
    plan.dataset.cover = picked ? picked.dataset.cover : 'none';
    if (picked) coverText.textContent = covers[picked.dataset.cover];
  };
  form.addEventListener('change', (event) => {
    if (event.target.name === 'service') {
      showPlan();
      clearError('service');
    }
  });

  // "Book a consultation" and similar links preselect their package.
  document.querySelectorAll('a[data-service]').forEach((link) => {
    link.addEventListener('click', () => {
      const input = serviceInputs.find((i) => i.dataset.cover === link.dataset.service);
      if (input) {
        input.checked = true;
        showPlan();
        clearError('service');
      }
    });
  });

  // Drop-off days: the next five weekdays the shop is open.
  const chips = document.getElementById('day-chips');
  const dayLabel = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  const longDay = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  const d = new Date();
  let added = 0;
  while (added < 5) {
    d.setDate(d.getDate() + 1);
    const weekday = d.getDay();
    if (weekday === 0 || weekday === 6) continue;
    const label = document.createElement('label');
    label.className = 'day';
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = 'day';
    input.value = longDay.format(d);
    const text = document.createElement('span');
    text.textContent = dayLabel.format(d);
    label.append(input, text);
    chips.append(label);
    added += 1;
  }

  /* Validation */
  const fields = {
    name: {
      input: form.elements.name,
      check: (v) => (v.trim().length >= 2 ? '' : 'Enter your name so we know who to ask for.'),
    },
    mobile: {
      input: form.elements.mobile,
      check: (v) => {
        const digits = v.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
        if (!digits) return 'Enter a mobile number so we can send your quote.';
        return digits.length === 10 ? '' : 'Enter a 10-digit mobile number, like (606) 555-0123.';
      },
    },
    email: {
      input: form.elements.email,
      check: (v) => (!v.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? '' : 'Check the email address, or leave it blank.'),
    },
    vehicle: {
      input: form.elements.vehicle,
      check: (v) => (v.trim().length >= 3 ? '' : 'Enter the year, make and model, like 2019 Honda CR-V.'),
    },
  };

  const errorEl = (key) => document.getElementById(`q-${key}-error`);

  function setError(key, message) {
    const el = errorEl(key);
    el.textContent = message;
    el.hidden = !message;
    if (key === 'service') {
      services.dataset.invalid = message ? 'true' : 'false';
      serviceInputs.forEach((input) => input.setAttribute('aria-invalid', message ? 'true' : 'false'));
    } else {
      fields[key].input.setAttribute('aria-invalid', message ? 'true' : 'false');
    }
  }

  function clearError(key) {
    if (!errorEl(key).hidden) setError(key, '');
  }

  // Errors clear as soon as the field is fixed, and show on blur once the visitor has typed.
  Object.entries(fields).forEach(([key, field]) => {
    field.input.addEventListener('input', () => {
      if (field.input.getAttribute('aria-invalid') === 'true') setError(key, field.check(field.input.value));
    });
    field.input.addEventListener('blur', () => {
      if (field.input.value.trim()) setError(key, field.check(field.input.value));
    });
  });

  function validate() {
    let first = null;
    Object.entries(fields).forEach(([key, field]) => {
      const message = field.check(field.input.value);
      setError(key, message);
      if (message && !first) first = field.input;
    });
    const picked = serviceInputs.some((input) => input.checked);
    setError('service', picked ? '' : 'Choose a package. Pick the closest one if you are not sure.');
    if (!picked && !first) first = serviceInputs[0];
    return first;
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const first = validate();
    if (first) {
      first.focus();
      return;
    }
    const data = new FormData(form);
    const firstName = String(data.get('name')).trim().split(/\s+/)[0];
    const day = String(data.get('day') || 'First available');
    const when = day === 'First available' ? 'the first open day' : day;
    const texts = data.get('texts') ? ' by text' : '';
    document.getElementById('confirm-title').textContent = `Thanks, ${firstName}. Your request is written up.`;
    document.getElementById('confirm-summary').textContent =
      `${data.get('service')} for a ${String(data.get('vehicle')).trim()}, dropped off ${when}. ` +
      `If Blackbriar were a real shop, they would now get back to you${texts} with a price range and a drop-off time.`;
    form.hidden = true;
    confirm.hidden = false;
    document.getElementById('confirm-title').focus();
  });

  document.getElementById('confirm-back').addEventListener('click', () => {
    confirm.hidden = true;
    form.hidden = false;
    form.elements.name.focus();
  });
})();
