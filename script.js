// Theme toggle, contact form (sent through Formspree) and the footer year.
(() => {
  const root = document.documentElement;
  const toggle = document.querySelector('.theme-toggle');
  const meta = document.querySelector('meta[name="theme-color"]');
  const apply = (theme) => {
    root.dataset.theme = theme;
    if (toggle) toggle.setAttribute('aria-label', theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
    if (meta) meta.content = theme === 'dark' ? '#14171c' : '#f7f6f2';
  };
  apply(root.dataset.theme === 'dark' ? 'dark' : 'light');
  if (toggle) toggle.addEventListener('click', () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    apply(next);
    try { localStorage.setItem('theme', next); } catch (e) {}
  });
})();

(() => {
  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  const FORMSPREE_ENDPOINT = 'https://formspree.io/f/xlgknoqj';
  const form = document.getElementById('contact-form');
  if (!form) return;
  const status = form.querySelector('.form-status');
  const button = form.querySelector('button[type="submit"]');

  const say = (text, kind) => {
    status.textContent = text;
    status.className = 'form-status' + (kind ? ' ' + kind : '');
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const name = form.elements.name.value.trim();
    const email = form.elements.email.value.trim();
    const message = form.elements.message.value.trim();
    if (!name || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      say('Please add your name, a valid email and a message.', 'err');
      return;
    }

    button.disabled = true;
    say('Sending…');
    try {
      const response = await fetch(FORMSPREE_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ name, email, message, subject: 'Portfolio message from ' + name }),
      });
      if (!response.ok) throw new Error(String(response.status));
      form.reset();
      say('Thanks, your message is on its way.', 'ok');
    } catch {
      say("That didn't send. Please email me at shahussain891@gmail.com instead.", 'err');
    } finally {
      button.disabled = false;
    }
  });
})();
