document.addEventListener('DOMContentLoaded', () => {
  initContactForm();
  ensureGlobalEffects();
  initScrollReveal();
  initHeader();
  initMobileNav();
  initBrandMark();
  initServiceMedia();
  document.body.classList.add('is-ready');
});

function ensureGlobalEffects() {
  let progress = document.getElementById('scrollProgress');
  if (!progress) {
    progress = document.createElement('div');
    progress.id = 'scrollProgress';
    progress.className = 'scroll-progress';
    progress.setAttribute('aria-hidden', 'true');
    document.body.appendChild(progress);
  }

  initScrollProgress(progress);
}

function initScrollReveal() {
  const reveals = document.querySelectorAll('.reveal, .reveal-stagger');
  if (!reveals.length) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduceMotion || !('IntersectionObserver' in window)) {
    reveals.forEach((element) => element.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting || entry.boundingClientRect.top < 0) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0,
    rootMargin: '0px 0px -4% 0px',
  });

  reveals.forEach((element) => {
    observer.observe(element);
    element.classList.add('is-observed');
  });
}

function initHeader() {
  const header = document.querySelector('.header');
  if (!header) return;

  let queued = false;
  const update = () => {
    header.classList.toggle('header--scrolled', window.scrollY > 20);
    queued = false;
  };

  window.addEventListener('scroll', () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  }, { passive: true });
  update();
}

function initMobileNav() {
  const menuButton = document.querySelector('.header__menu-btn');
  const navigation = document.querySelector('.mobile-nav');
  const closeButton = document.querySelector('.mobile-nav__close');
  if (!menuButton || !navigation) return;

  const focusableSelector = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';
  const links = navigation.querySelectorAll('a');

  if (!navigation.id) navigation.id = 'mobileNav';
  navigation.setAttribute('role', 'dialog');
  navigation.setAttribute('aria-modal', 'true');
  navigation.setAttribute('aria-label', 'メニュー');
  menuButton.setAttribute('aria-expanded', 'false');
  menuButton.setAttribute('aria-controls', navigation.id);

  const isOpen = () => navigation.classList.contains('is-open');

  const open = () => {
    navigation.classList.add('is-open');
    document.body.classList.add('nav-open');
    menuButton.setAttribute('aria-expanded', 'true');
    const first = navigation.querySelector(focusableSelector);
    window.setTimeout(() => {
      if (isOpen() && first) first.focus();
    }, 360);
  };

  const close = ({ restoreFocus = true } = {}) => {
    if (!isOpen()) return;
    navigation.classList.remove('is-open');
    document.body.classList.remove('nav-open');
    menuButton.setAttribute('aria-expanded', 'false');
    if (restoreFocus) menuButton.focus();
  };

  const trapFocus = (event) => {
    if (event.key !== 'Tab' || !isOpen()) return;
    const items = [...navigation.querySelectorAll(focusableSelector)].filter(
      (element) => element.offsetWidth || element.offsetHeight || element.getClientRects().length
    );
    if (!items.length) return;

    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  menuButton.addEventListener('click', open);
  if (closeButton) closeButton.addEventListener('click', () => close());
  links.forEach((link) => link.addEventListener('click', () => close({ restoreFocus: false })));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && isOpen()) {
      event.preventDefault();
      close();
      return;
    }
    trapFocus(event);
  });
  document.body.classList.add('nav-ready');
}

function initScrollProgress(progress) {
  let queued = false;
  const update = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const value = max > 0 ? (window.scrollY / max) * 100 : 0;
    progress.style.width = `${Math.min(100, Math.max(0, value))}%`;
    queued = false;
  };

  const queue = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  };

  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue, { passive: true });
  update();
}

function initBrandMark() {
  const spin = document.getElementById('brandMarkSpin');
  if (!spin) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduceMotion) return;

  let queued = false;
  const update = () => {
    spin.style.transform = `rotate(${window.scrollY * .03}deg)`;
    queued = false;
  };

  window.addEventListener('scroll', () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  }, { passive: true });
}

function initServiceMedia() {
  const rows = document.querySelectorAll('.home-service-row');
  const finePointer = window.matchMedia('(pointer: fine)').matches;
  if (!rows.length || !finePointer || window.innerWidth <= 900) return;

  let currentX = -300;
  let currentY = -300;
  let targetX = -300;
  let targetY = -300;
  let activeMedia = null;
  let frame = 0;

  // Follow the pointer only while a row is hovered; stay idle otherwise.
  const animate = () => {
    currentX += (targetX - currentX) * .12;
    currentY += (targetY - currentY) * .12;
    if (activeMedia) {
      activeMedia.style.left = `${currentX}px`;
      activeMedia.style.top = `${currentY}px`;
    }
    const settled = Math.abs(targetX - currentX) < .5 && Math.abs(targetY - currentY) < .5;
    frame = activeMedia && !settled ? requestAnimationFrame(animate) : 0;
  };
  const wake = () => {
    if (activeMedia && !frame) frame = requestAnimationFrame(animate);
  };

  const aim = (event) => {
    targetX = Math.min(window.innerWidth - 282, Math.max(12, event.clientX + 28));
    targetY = Math.min(window.innerHeight - 182, Math.max(12, event.clientY - 85));
  };

  document.addEventListener('mousemove', (event) => {
    aim(event);
    wake();
  }, { passive: true });

  rows.forEach((row) => {
    const media = row.querySelector('.home-service-row__media');
    if (!media) return;
    row.addEventListener('mouseenter', (event) => {
      if (activeMedia && activeMedia !== media) activeMedia.classList.remove('is-floating');
      aim(event);
      if (!activeMedia) {
        // Start at the pointer instead of gliding in from the last position.
        currentX = targetX;
        currentY = targetY;
        media.style.left = `${currentX}px`;
        media.style.top = `${currentY}px`;
      }
      activeMedia = media;
      media.classList.add('is-floating');
      wake();
    });
    row.addEventListener('mouseleave', () => {
      media.classList.remove('is-floating');
      if (activeMedia === media) activeMedia = null;
    });
  });
}

// The endpoint is an Apps Script Web App. Its ContentService responses are served with
// Access-Control-Allow-Origin: *, so a CORS fetch can read the JSON body and we can tell
// success from failure. Content-Type text/plain keeps it a simple request (Apps Script
// cannot answer a CORS preflight). If the response still cannot be read - offline, proxy,
// Google hiccup - we do not guess: we ask the endpoint whether the submission arrived
// (JSONP, which is not subject to CORS) before deciding what to tell the visitor.
const CONTACT_SUBMIT_TIMEOUT_MS = 20000;
const CONTACT_VERIFY_TIMEOUT_MS = 8000;
const CONTACT_RECEIPT_TTL_MS = 15 * 60 * 1000;
const CONTACT_MAIL_ADDRESS = 'contact@opus-net.net';

function validateContact(form) {
  for (const field of form.querySelectorAll('[data-limit]')) {
    // Keep the entire paste visible so the visitor can decide what to shorten.
    const limit = Number(field.dataset.limit);
    const blank = field.required && field.value && !field.value.trim();
    field.setCustomValidity(field.value.length > limit ? limit.toLocaleString('ja-JP') + '文字以内で入力してください。'
      : blank ? '入力内容をご確認ください。' : '');
  }
  return form.reportValidity();
}

function contactSnapshot(form) {
  const data = new FormData(form);
  return JSON.stringify(['inquiry_type', 'company_name', 'name', 'email', 'phone', 'message', 'privacy_agree']
    .map((key) => data.get(key)));
}

function initContactForm() {
  const form = document.querySelector('.contact-form');
  if (!form) return;
  const submit = form.querySelector('.form-submit');
  const status = form.querySelector('.form-status');
  const endpoint = form.dataset.contactEndpoint;
  // Keep unresolved attempts in this page only. Never persist form contents.
  const pending = new Map();
  const updateButton = () => {
    submit.textContent = pending.has(contactSnapshot(form)) ? '送信結果を確認' : '入力内容を送信';
  };

  form.addEventListener('input', (event) => {
    if (event.target.matches('[data-limit]')) event.target.setCustomValidity('');
    if (!submit.disabled) {
      updateButton();
      if (status.classList.contains('form-status--success')) status.textContent = '';
    }
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (submit.disabled || !validateContact(form)) return;
    clearContactFallback(status);
    const payload = Object.fromEntries(new FormData(form));
    if (payload.website) {
      form.elements.website.value = '';
      setContactStatus(status, 'error', '自動入力された項目を消しました。入力内容をご確認のうえ、もう一度送信してください。');
      return;
    }
    const snapshot = contactSnapshot(form);
    const previous = pending.get(snapshot);
    if (!endpoint || (!previous && !payload['cf-turnstile-response'])) {
      setContactStatus(status, 'error', 'スパム防止の確認が完了していません。少し待ってからもう一度お試しいただくか、メールでお問い合わせください。');
      showContactFallback(status, form);
      return;
    }

    submit.disabled = true;
    submit.textContent = previous ? '確認中' : '送信中';
    setContactStatus(status, 'sending', previous ? '送信結果を確認しています。' : '送信中です。しばらくお待ちください。');
    try {
      const attempt = previous || { id: createContactSubmissionId(), startedAt: Date.now() };
      let result;
      if (!previous) {
        payload.submission_id = attempt.id;
        try {
          result = await postContact(endpoint, payload);
        } catch {
          // The POST may already have reached the mail service.
        }
      }
      // A legacy "accepted", an arbitrary ok:true or a duplicate alone is not a receipt.
      let confirmed = result?.ok === true && result.message === 'sent';
      const rejected = result?.ok === false || result?.message === 'accepted';
      let deliveryStatus = confirmed ? 'received' : null;
      if (!confirmed && !rejected) {
        pending.set(snapshot, attempt);
        deliveryStatus = await verifyContactDelivery(endpoint, attempt.id);
        confirmed = deliveryStatus === 'received';
      }

      if (confirmed) {
        pending.delete(snapshot);
        const unchanged = contactSnapshot(form) === snapshot;
        if (unchanged) form.reset();
        setContactStatus(status, 'success', unchanged
          ? 'お問い合わせを送信しました。担当者よりご連絡いたします。'
          : '送信時の内容を受け付けました。送信後に変更した内容は送られていません。');
        if (typeof window.gtag === 'function') window.gtag('event', 'generate_lead', { form_name: 'contact' });
      } else if (!rejected) {
        // Expired or evicted receipts never authorize an automatic retry.
        const expired = Date.now() - attempt.startedAt >= CONTACT_RECEIPT_TTL_MS;
        const canManualResend = !expired && deliveryStatus === 'unknown';
        setContactStatus(status, 'error', expired
          ? '送信から15分以上たったため、受付を確認できません。お手数ですが、入力内容をコピーしてメールでお送りください。重複して届いた場合は担当者が整理します。'
          : canManualResend
            ? '送信結果を確認できませんでした。内容を変えずに「送信結果を確認」で再確認するか、届いていない場合は「もう一度送信する」またはメールでお問い合わせください。'
            : '送信結果を確認できませんでした。内容を変えずに「送信結果を確認」を押すと、再送せずに確認できます。時間をおいても確認できない場合は、メールでお問い合わせください。');
        showContactFallback(status, form, canManualResend ? {
          onResend: () => {
            pending.delete(snapshot);
            updateButton();
            form.requestSubmit();
          },
        } : undefined);
      } else if (result.message === 'invalid_payload') {
        setContactStatus(status, 'error', '入力内容をご確認のうえ、もう一度お試しください。');
        const field = form.elements.namedItem(result.fields?.[0]);
        if (field && typeof field.focus === 'function') field.focus();
      } else {
        const reason = String(result.message).startsWith('turnstile_')
          ? 'スパム防止の確認ができませんでした。' : '送信できませんでした。';
        const ref = /^[a-f0-9]{8}$/.test(result.error_id) ? '（エラー番号 ' + result.error_id + '）' : '';
        setContactStatus(status, 'error', reason + 'もう一度お試しいただくか、メールでお問い合わせください。' + ref);
        showContactFallback(status, form);
      }
    } finally {
      resetContactTurnstile(form);
      submit.disabled = false;
      updateButton();
    }
  });

  // No native POST if the form script fails to initialize.
  status.textContent = '';
  submit.disabled = false;
}

function resetContactTurnstile(form) {
  if (!window.turnstile || typeof window.turnstile.reset !== 'function') return;
  if (!form.querySelector('.cf-turnstile')) return;
  try {
    // This page has one implicit widget. Omitting the id resets every rendered widget.
    window.turnstile.reset();
  } catch (error) {
    // The widget may not have finished rendering yet. A page reload remains available.
  }
}

async function postContact(endpoint, payload) {
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = controller
    ? setTimeout(() => controller.abort(), CONTACT_SUBMIT_TIMEOUT_MS)
    : null;

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      mode: 'cors',
      redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
      signal: controller ? controller.signal : undefined,
    });

    if (!response.ok) throw new Error(`contact endpoint returned ${response.status}`);

    const text = await response.text();
    const data = JSON.parse(text);
    if (!data || typeof data.ok !== 'boolean') throw new Error('unexpected contact response');
    return data;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function verifyContactDelivery(endpoint, submissionId) {
  if (!submissionId) return Promise.resolve(null);

  return new Promise((resolve) => {
    const callbackName = `opusContactCheck_${Date.now()}_${Math.floor(Math.random() * 1e6)}`;
    const script = document.createElement('script');
    let settled = false;

    const finish = (value) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      delete window[callbackName];
      script.remove();
      resolve(value);
    };

    const timer = setTimeout(() => finish(null), CONTACT_VERIFY_TIMEOUT_MS);

    window[callbackName] = (data) => {
      if (data?.ok === true && data.message === 'received') return finish('received');
      if (data?.message === 'unknown') return finish('unknown');
      return finish('error');
    };
    script.onerror = () => finish('error');
    script.src = `${endpoint}?check=${encodeURIComponent(submissionId)}&callback=${callbackName}`;
    document.head.appendChild(script);
  });
}

function createContactSubmissionId() {
  if (window.crypto && typeof window.crypto.randomUUID === 'function') {
    return window.crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function showContactFallback(status, form, options) {
  clearContactFallback(status);
  const actions = document.createElement('div');
  actions.className = 'contact-fallback';
  actions.dataset.contactFallback = 'true';
  if (typeof options?.onResend === 'function') {
    const resend = document.createElement('button');
    resend.type = 'button';
    resend.className = 'btn btn--outline';
    resend.dataset.contactResend = 'true';
    resend.textContent = 'もう一度送信する';
    resend.addEventListener('click', () => options.onResend());
    actions.append(resend);
  }
  const mail = document.createElement('a');
  mail.className = 'btn btn--outline contact-fallback-btn';
  mail.href = 'mailto:' + CONTACT_MAIL_ADDRESS;
  mail.textContent = 'メールソフトを開く';
  mail.addEventListener('click', (event) => {
    if (!validateContact(form)) event.preventDefault();
  });
  actions.append(mail);

  if (navigator.clipboard?.writeText) {
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'btn btn--outline';
    copy.textContent = '入力内容をコピー';
    copy.addEventListener('click', async () => {
      if (!validateContact(form)) return;
      const data = new FormData(form);
      const text = [
        'お問い合わせ内容: ' + data.get('inquiry_type'),
        '法人名・団体名: ' + data.get('company_name'),
        'お名前: ' + data.get('name'),
        'メールアドレス: ' + data.get('email'),
        '電話番号: ' + data.get('phone'),
        '',
        data.get('message'),
      ].join('\n');
      try {
        await navigator.clipboard.writeText(text);
        setContactStatus(status, 'sending', '入力内容をコピーしました。メール本文に貼り付けてください。');
      } catch {
        setContactStatus(status, 'error', 'コピーできませんでした。入力内容を選択してコピーしてください。');
      }
    });
    actions.append(copy);
  }
  status.after(actions);
}

function clearContactFallback(status) {
  status.parentElement.querySelector('[data-contact-fallback]')?.remove();
}

function setContactStatus(status, type, message) {
  if (!status) return;

  status.textContent = message;
  status.className = `form-status form-status--${type}`;
}
