// Validacao + submit do form de contato (contact/index.astro).
// Roda em astro:page-load para sobreviver a navegacao SPA (ViewTransitions).

declare global {
  interface Window {
    __i18n?: Record<string, string>;
    __contactEmail?: string;
  }
}

const FORM_ID = 'contact-form';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FIELD_IDS = ['name', 'email', 'subject', 'message'] as const;

function validateEmail(email: string): boolean {
  return EMAIL_RE.test(email);
}

async function translationsFor(lang: string): Promise<Record<string, string>> {
  if (window.__i18n && Object.keys(window.__i18n).length > 0) {
    return window.__i18n;
  }
  try {
    const res = await fetch(`/locales/${lang}.json`);
    if (res.ok) return (await res.json()) as Record<string, string>;
  } catch {
    // fallthrough — chaves cruas serao exibidas
  }
  return {};
}

function setupContactForm() {
  const form = document.getElementById(FORM_ID) as HTMLFormElement | null;
  if (!form || form.dataset.bound === '1') return;
  form.dataset.bound = '1';
  const successMsg = document.getElementById('form-success');

  form.addEventListener('submit', async (e) => {
    let valid = true;
    for (const id of FIELD_IDS) {
      const err = document.getElementById(`${id}-error`);
      if (err) err.textContent = '';
    }

    const lang = document.documentElement.getAttribute('lang') || 'en';
    const t = await translationsFor(lang).then(
      (tr) => (key: string) => tr[key] || key
    );

    const name = (form.elements.namedItem('name') as HTMLInputElement).value.trim();
    const email = (form.elements.namedItem('email') as HTMLInputElement).value.trim();
    const subject = (form.elements.namedItem('subject') as HTMLInputElement).value.trim();
    const message = (form.elements.namedItem('message') as HTMLTextAreaElement).value.trim();

    if (!name) {
      document.getElementById('name-error')!.textContent = t('contact.form.error.name');
      valid = false;
    }
    if (!email) {
      document.getElementById('email-error')!.textContent = t('contact.form.error.email.required');
      valid = false;
    } else if (!validateEmail(email)) {
      document.getElementById('email-error')!.textContent = t('contact.form.error.email.invalid');
      valid = false;
    }
    if (!subject) {
      document.getElementById('subject-error')!.textContent = t('contact.form.error.subject');
      valid = false;
    }
    if (!message) {
      document.getElementById('message-error')!.textContent = t('contact.form.error.message');
      valid = false;
    }
    if (!valid) {
      e.preventDefault();
      return;
    }

    const contactEmail = window.__contactEmail;
    if (contactEmail && !contactEmail.startsWith('__')) {
      e.preventDefault();
      try {
        const res = await fetch(`https://formsubmit.co/ajax/${contactEmail}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            name,
            email,
            _subject: `[Portfolio] ${subject}`,
            message,
          }),
        });
        if (res.ok && successMsg) {
          successMsg.style.display = 'block';
          form.reset();
          return;
        }
        showError(successMsg, t('contact.form.error.generic'));
      } catch {
        showError(successMsg, t('contact.form.error.generic'));
      }
      return;
    }

    // Sem email configurado: fallback mailto
    e.preventDefault();
    const mailSubject = encodeURIComponent(`[Portfolio] ${subject}`);
    const mailBody = encodeURIComponent(
      `Nome: ${name}\nEmail: ${email}\n\n${message}`
    );
    window.location.href = `mailto:?subject=${mailSubject}&body=${mailBody}`;
  });
}

function showError(el: HTMLElement | null, msg: string) {
  if (!el) return;
  el.textContent = msg || 'Erro ao enviar. Tente pelo email.';
  el.style.color = 'crimson';
  el.style.display = 'block';
}

document.addEventListener('DOMContentLoaded', setupContactForm);
document.addEventListener('astro:page-load', setupContactForm);
