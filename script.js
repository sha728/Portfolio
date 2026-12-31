// Theme toggle, contact form (sent through Formspree), footer year, the backdrop, the hero sculpture, then the three demos.
(() => {
  const root = document.documentElement;
  const toggle = document.querySelector('.theme-toggle');
  const meta = document.querySelector('meta[name="theme-color"]');
  const apply = (theme) => {
    root.dataset.theme = theme;
    if (toggle) toggle.setAttribute('aria-label', theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
    if (meta) meta.content = theme === 'dark' ? '#07080d' : '#f6f7fc';
    document.dispatchEvent(new Event('themechange'));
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

// Backdrop: a rolling field of dots under the whole page. Scrolling moves you across it.
(() => {
  const canvas = document.getElementById('waves');
  const ctx = canvas && canvas.getContext('2d');
  if (!ctx) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ROWS = 26;
  let w = 0, h = 0, cols = 0, colours = [], time = 0, last = 0, frame = 0;
  const readColours = () => {
    const css = getComputedStyle(document.documentElement);
    colours = [css.getPropertyValue('--blue').trim(), css.getPropertyValue('--amber').trim()];
  };
  const draw = () => {
    ctx.clearRect(0, 0, w, h);
    const travel = scrollY * 0.0016;
    for (let r = 0; r < ROWS; r += 1) {
      const near = r / (ROWS - 1), spread = 0.62 + near * 0.95;
      const base = h * (0.12 + 0.86 * near ** 1.7), size = 0.9 + near * 1.7;
      for (let c = 0; c < cols; c += 1) {
        const u = c / (cols - 1) - 0.5;
        const wave = Math.sin(u * 9 + time + r * 0.32 + travel) + Math.sin(u * 4.2 - time * 0.7 + r * 0.21 - travel * 1.6);
        const crest = (wave + 2) / 4;
        ctx.globalAlpha = (0.12 + 0.88 * crest * crest) * (0.25 + near * 0.75);
        ctx.fillStyle = colours[wave > 1.72 ? 1 : 0];
        ctx.fillRect(w / 2 + u * w * spread * 1.25, base - wave * h * 0.055 * (0.35 + near), size, size);
      }
    }
  };
  const loop = (now) => {
    // Half rate is plenty for a slow swell, and leaves room for the hero.
    if (now - last > 30) {
      time += Math.min(now - (last || now), 100) * 0.00042;
      last = now;
      draw();
    }
    frame = document.hidden ? 0 : requestAnimationFrame(loop);
  };
  const wake = () => { if (!still && !frame && !document.hidden) { last = 0; frame = requestAnimationFrame(loop); } };
  new ResizeObserver(() => {
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cols = Math.max(26, Math.min(72, Math.round(w / 20)));
    draw();
  }).observe(canvas);
  document.addEventListener('themechange', () => { readColours(); draw(); });
  document.addEventListener('visibilitychange', wake);
  readColours(); wake();
})();

// Hero: one cloud of points that takes the shape of each project.
(() => {
  const canvas = document.getElementById('stage');
  const ctx = canvas && canvas.getContext('2d');
  if (!ctx) return;
  const tabs = [...document.getElementById('stage-tabs').children];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const COUNT = innerWidth < 700 ? 900 : 1700;
  const TAU = Math.PI * 2;

  // Each shape maps a point index to [x, y, z, highlighted].
  const onSphere = (i, n, r) => {
    const y = 1 - (2 * (i + 0.5)) / n, ring = Math.sqrt(1 - y * y), a = i * 2.399963;
    return [Math.cos(a) * ring * r, y * r, Math.sin(a) * ring * r];
  };
  const ball = (i) => {
    const seam = Math.floor(COUNT * 0.2);
    if (i >= seam) return [...onSphere(i - seam, COUNT - seam, 1), 0];
    const row = (i % 4) - 1.5, a = (Math.floor(i / 4) / (seam / 4)) * TAU;
    const y = row * 0.055, r = Math.sqrt(1 - y * y) * 1.015;
    return [Math.cos(a) * r, y, Math.sin(a) * r, 1];
  };
  const database = (i) => {
    // Three stacked drums: bright top rim, plain bottom rim, a few rings of wall.
    const k = Math.floor(i / 3), n = COUNT / 3, top = ((i % 3) - 1) * 0.58 - 0.18, f = k / n;
    const at = (t, r, y, hot) => [Math.cos(t * TAU) * r, y, Math.sin(t * TAU) * r, hot];
    if (f < 0.3) return at(f / 0.3, 0.78, top, 1);
    if (f < 0.5) return at((f - 0.3) / 0.2, 0.78, top + 0.36, 0);
    if (f < 0.86) return at(((f - 0.5) / 0.36) * 4, 0.78, top + 0.075 * (1 + Math.floor(((f - 0.5) / 0.36) * 4)), 0);
    return at(k * 0.381966, Math.sqrt((f - 0.86) / 0.14) * 0.7, top, 0);
  };
  const CORNERS = [[-0.8, -0.42, 0.35], [0.82, -0.45, 0.15], [-0.62, 0.55, -0.4], [0.7, 0.5, -0.25]];
  const group = (i) => {
    const part = i % 10, k = Math.floor(i / 10), n = COUNT / 10;
    if (part < 2) return [...onSphere(k * 2 + part, n * 2, 0.32), 1];
    const c = CORNERS[(part - 2) % 4];
    if (part < 6) { const p = onSphere(k, n, 0.2); return [c[0] + p[0], c[1] + p[1], c[2] + p[2], 0]; }
    const t = 0.24 + 0.6 * (k / n);
    return [c[0] * t, c[1] * t, c[2] * t, 0];
  };
  const SHAPES = [ball, database, group].map((f) => Array.from({ length: COUNT }, (_, i) => f(i)));

  const points = SHAPES[0].map((p) => {
    const spread = still ? 1 : 2.6 + Math.random() * 2;
    return { x: p[0] * spread, y: p[1] * spread, z: p[2] * spread, hot: p[3], pull: 0.035 + Math.random() * 0.06 };
  });

  let shape = 0, turn = 0.4, tiltX = 0, tiltY = 0, w = 0, h = 0, colours, frame = 0, visible = true;
  const readColours = () => {
    const css = getComputedStyle(document.documentElement);
    colours = [css.getPropertyValue('--blue').trim(), css.getPropertyValue('--amber').trim()];
  };
  const size = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const draw = (step = 0) => {
    ctx.clearRect(0, 0, w, h);
    const target = SHAPES[shape], scale = Math.min(w * 0.33, h * 0.4);
    const a = turn + tiltX, b = 0.38 + tiltY;
    const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
    const lean = shape === 0 ? 0.42 : 0, cl = Math.cos(lean), sl = Math.sin(lean);
    for (let i = 0; i < COUNT; i += 1) {
      const p = points[i], t = target[i], pull = still ? 1 : 1 - (1 - p.pull) ** step;
      p.x += (t[0] - p.x) * pull; p.y += (t[1] - p.y) * pull; p.z += (t[2] - p.z) * pull;
      const x0 = p.x * ca + p.z * sa, z0 = p.z * ca - p.x * sa;
      const y1 = p.y * cb - z0 * sb, z1 = z0 * cb + p.y * sb;
      const x2 = x0 * cl - y1 * sl, y2 = y1 * cl + x0 * sl;
      const depth = 3.4 / (3.4 - z1), near = Math.max(0, Math.min(1, (z1 + 1.2) / 2.4));
      const dot = (t[3] ? 2.3 : 1.7) * depth * (0.6 + near * 0.6);
      ctx.globalAlpha = 0.14 + near * 0.8;
      ctx.fillStyle = colours[t[3]];
      ctx.fillRect(w / 2 + x2 * scale * depth - dot / 2, h / 2 + y2 * scale * depth - dot / 2, dot, dot);
    }
  };
  let last = 0;
  const loop = (now) => {
    const step = Math.min((now - (last || now)) / 16.7, 15); // in 60 fps frames, so slow devices keep pace
    last = now;
    turn += 0.0042 * step;
    draw(step);
    frame = visible && !document.hidden ? requestAnimationFrame(loop) : 0;
  };
  const wake = () => {
    if (still || frame || !visible || document.hidden) return;
    last = 0;
    frame = requestAnimationFrame(loop);
  };

  const choose = (i) => {
    shape = i;
    tabs.forEach((tab, k) => tab.setAttribute('aria-pressed', k === i));
    if (still) draw();
  };
  let cycle = still ? 0 : setInterval(() => { if (visible && !document.hidden) choose((shape + 1) % 3); }, 5200);
  tabs.forEach((tab, i) => tab.addEventListener('click', () => { clearInterval(cycle); choose(i); }));

  document.querySelector('.hero').addEventListener('pointermove', (e) => {
    tiltX = (e.clientX / innerWidth - 0.5) * 0.7;
    tiltY = (e.clientY / innerHeight - 0.5) * 0.4;
  });
  document.addEventListener('themechange', () => { readColours(); draw(); });
  document.addEventListener('visibilitychange', wake);
  new ResizeObserver(() => { size(); draw(); }).observe(canvas);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; wake(); }).observe(canvas);
  readColours(); size(); draw(); wake();
})();

// Panels: light follows the pointer, and each section rises in once.
(() => {
  document.querySelectorAll('.panel').forEach((panel) => panel.addEventListener('pointermove', (e) => {
    const box = panel.getBoundingClientRect();
    panel.style.setProperty('--mx', e.clientX - box.left + 'px');
    panel.style.setProperty('--my', e.clientY - box.top + 'px');
  }));
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  const seen = new IntersectionObserver((entries) => entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('arrive');
    entry.target.classList.remove('wait');
    seen.unobserve(entry.target);
  }), { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.work > .title, .panel, .about, .contact').forEach((el) => {
    if (el.getBoundingClientRect().top < innerHeight) return;
    el.classList.add('wait');
    seen.observe(el);
  });
})();

// Last over: a pocket version of the What If XI ball model.
(() => {
  const $ = (id) => document.getElementById(id);
  if (!$('game')) return;

  // IPL 2024-26 death overs, batting side: wicket, dot, 1, 2, 3, 4, 6.
  // From whatifxi api/src/gully_api/sim/data/base_rates.json (wickets taken out of the dots).
  const COUNTS = [881, 2420, 4147, 823, 22, 1429, 1189];
  const RUNS = [0, 0, 1, 2, 3, 4, 6];
  const TARGET = 14, BALLS = 6;

  // Same chase-intent formula as _aggression() in the simulator's engine.py.
  const intent = (v, a) => {
    const w = a >= 1
      ? [v[0] * a ** 0.5, v[1] * a ** -0.5, v[2], v[3], v[4], v[5] * a, v[6] * a ** 1.3]
      : [v[0] * a, v[1], v[2] * a ** -0.5, v[3], v[4], v[5] * a ** 0.3, v[6] * a ** 0.5];
    const sum = w.reduce((x, y) => x + y, 0);
    return w.map((x) => x / sum);
  };
  const SHOTS = [0.4, 1, 2.2].map((a) => intent(COUNTS, a)); // nudge, drive, swing

  // Best possible chance of winning from here, worked out exactly.
  const memo = new Map();
  const best = (need, balls) => {
    if (need <= 0) return 1;
    if (!balls) return 0;
    const key = need * 10 + balls;
    if (!memo.has(key)) {
      memo.set(key, Math.max(...SHOTS.map((p) =>
        p.reduce((sum, q, i) => (i ? sum + q * best(need - RUNS[i], balls - 1) : 0), 0))));
    }
    return memo.get(key);
  };

  const LINES = [
    ['Skied it. Caught in the deep.', 'Bowled him. Middle stump.', 'Straight to long-on. Out.'],
    ['Beaten outside off. No run.', 'Straight to the fielder. No run.'],
    ['Worked into the gap for one.', 'Pushed to long-on for one.'],
    ['Into the deep, they come back for two.', 'Placed well. Two runs.'],
    ['Chased down just inside the rope. Three.'],
    ['Four. Cracking drive through the covers.', 'Four. Pulled away to the fence.'],
    ['Six. Launched over long-on.', 'Six. Slog-swept into the stands.'],
  ];
  const REACH = [0.8, 0.3, 0.6, 0.78, 0.92, 1, 1.14];
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const pct = (x) => (x > 0 && x < 0.01 ? '<1%' : x > 0.99 && x < 1 ? '>99%' : Math.round(x * 100) + '%');
  const slots = [...$('g-over').children];
  const buttons = [...$('g-shots').children];
  let need, balls, busy, record = { played: 0, won: 0 };
  try {
    const saved = JSON.parse(localStorage.getItem('last-over'));
    if (saved && saved.played >= saved.won) record = saved;
  } catch (e) {}

  buttons.forEach((b, i) => {
    b.querySelector('span').textContent = `${pct(SHOTS[i][0])} out, ${pct(SHOTS[i][5] + SHOTS[i][6])} boundary`;
  });

  const show = (over) => {
    $('g-need').textContent = Math.max(need, 0);
    $('g-need-label').textContent = need <= 0 ? 'needed' : `to win from ${balls} ball${balls === 1 ? '' : 's'}`;
    const chance = over ? (need <= 0 ? 1 : 0) : best(need, balls);
    $('g-chance').textContent = pct(chance);
    $('g-bar').style.width = chance * 100 + '%';
  };

  const lock = (on) => {
    busy = on;
    buttons.forEach((b) => b.setAttribute('aria-disabled', on));
  };

  const start = () => {
    need = TARGET; balls = BALLS;
    slots.forEach((li) => { li.className = ''; li.textContent = ''; });
    $('g-lines').replaceChildren();
    $('g-call').textContent = 'Last pair at the crease. One wicket ends it.';
    $('g-after').hidden = true;
    $('g-shots').hidden = false;
    lock(false);
    show(false);
  };

  const hit = async (outcome) => {
    const angle = Math.random() * Math.PI * 2;
    const x = 200 + Math.cos(angle) * 176 * REACH[outcome];
    const y = 110 + Math.sin(angle) * 92 * REACH[outcome];
    const ball = $('g-ball');
    if (!still.matches && ball.animate) {
      const up = outcome === 6 || outcome === 0 ? 2.4 : 1;
      await ball.animate([
        { transform: 'translate(0, 0) scale(1)' },
        { transform: `translate(${(x - 200) / 2}px, ${(y - 92) / 2}px) scale(${up})`, offset: 0.5 },
        { transform: `translate(${x - 200}px, ${y - 92}px) scale(1)` },
      ], { duration: 520, easing: 'cubic-bezier(.2, .7, .4, 1)' }).finished.catch(() => {});
    }
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    Object.entries({ x1: 200, y1: 92, x2: x, y2: y }).forEach(([k, v]) => line.setAttribute(k, v));
    if (outcome === 0) line.setAttribute('class', 'out');
    if (outcome >= 5) line.setAttribute('class', 'rope-hit');
    $('g-lines').append(line);
  };

  const finish = (text, out) => {
    const won = need <= 0;
    record.played += 1;
    record.won += won ? 1 : 0;
    try { localStorage.setItem('last-over', JSON.stringify(record)); } catch (e) {}
    const verdict = won
      ? (balls ? `You won with ${balls} ball${balls === 1 ? '' : 's'} to spare.` : 'You won off the last ball.')
      : (out ? 'All over.' : `${need} short.`);
    const tally = record.played === 1
      ? 'Even perfect play only wins this half the time.'
      : `You've won ${record.won} of ${record.played}. Perfect play wins half.`;
    $('g-call').textContent = `${text} ${verdict} ${tally}`;
    $('g-shots').hidden = true;
    $('g-after').hidden = false;
    $('g-again').focus({ preventScroll: true });
  };

  const play = async (shot) => {
    if (busy) return;
    lock(true);
    let r = Math.random(), outcome = 0;
    while (outcome < 6 && (r -= SHOTS[shot][outcome]) >= 0) outcome += 1;
    await hit(outcome);

    const slot = slots[BALLS - balls];
    slot.textContent = outcome === 0 ? 'W' : RUNS[outcome];
    slot.className = outcome === 0 ? 'out' : outcome >= 5 ? 'rope' : 'run';
    balls -= 1;
    need -= RUNS[outcome];
    const text = LINES[outcome][Math.floor(Math.random() * LINES[outcome].length)];
    const over = outcome === 0 || need <= 0 || balls === 0;
    show(over);
    if (over) return finish(text, outcome === 0);
    $('g-call').textContent = text;
    lock(false);
  };

  buttons.forEach((b, i) => b.addEventListener('click', () => play(i)));
  $('g-again').addEventListener('click', () => { start(); buttons[0].focus({ preventScroll: true }); });
  start();
})();

// QueryMind: verdicts recorded by running engine/src/qm_engine/safety/validator.py (sqlglot 30.21.0).
(() => {
  const box = document.getElementById('sql');
  if (!box) return;
  const statement = (type) => `Statement type '${type}' is not allowed; only read-only SELECT queries can run.`;
  const QUERIES = [
    ['DROP TABLE customers', statement('Drop')],
    ['WITH gone AS (\n  DELETE FROM orders RETURNING *\n)\nSELECT * FROM gone', statement('Delete')],
    ['SELECT pg_sleep(3600)', "Function 'pg_sleep' is not allowed."],
    ["SELECT pg_read_file('/etc/passwd')", "Function 'pg_read_file' is not allowed."],
    ['SELECT city, COUNT(*)\nFROM customers\nGROUP BY city', null],
  ];
  const buttons = [...box.querySelectorAll('[data-q]')];
  const verdict = document.getElementById('sql-verdict');
  buttons.forEach((button) => button.addEventListener('click', () => {
    const [sql, reason] = QUERIES[button.dataset.q];
    buttons.forEach((b) => b.setAttribute('aria-pressed', b === button));
    document.getElementById('sql-code').textContent = sql;
    verdict.className = 'verdict ' + (reason ? 'no' : 'yes');
    verdict.querySelector('b').textContent = reason ? 'Blocked' : 'Allowed';
    verdict.querySelector('span').textContent = reason || 'One read-only SELECT. It runs with a timeout and a row cap.';
  }));
})();

// PackVote: one example group scored by backend/app/scoring.py, before and after the fairness term.
(() => {
  const box = document.getElementById('trip');
  if (!box) return;
  const PICKS = {
    avg: { name: 'Vrindavan', note: 'One friend is only 33% happy.', scores: [45, 74, 33, 88] },
    fair: { name: 'Honnavar', note: 'Nobody gets a dream trip. Nobody drops below 59%.', scores: [59, 60, 61, 60] },
  };
  const buttons = [...box.querySelectorAll('[data-mode]')];
  const rows = [...document.getElementById('trip-bars').children];
  buttons.forEach((button) => button.addEventListener('click', () => {
    const pick = PICKS[button.dataset.mode];
    buttons.forEach((b) => b.setAttribute('aria-pressed', b === button));
    document.getElementById('trip-name').textContent = pick.name;
    document.getElementById('trip-note').textContent = pick.note;
    rows.forEach((row, i) => {
      row.classList.toggle('low', pick.scores[i] < 40);
      row.querySelector('em').style.width = pick.scores[i] + '%';
      row.querySelector('b').textContent = pick.scores[i] + '%';
    });
  }));
})();
