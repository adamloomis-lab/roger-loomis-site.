// Site behaviour. Everything here is an extra: pages read and work without it.
const root = document.documentElement;
const motion = root.classList.contains('motion');
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* private window */ } },
  visit(k, v) { try { if (v) sessionStorage.setItem(k, v); return sessionStorage.getItem(k); } catch { return null; } },
};

/* ---------- gold pours, halves come together ---------- */
if (motion) {
  $$("[data-seam='load']").forEach((s) => requestAnimationFrame(() => requestAnimationFrame(() => s.classList.add('is-poured'))));
  const seen = new IntersectionObserver((es) => {
    for (const e of es) {
      if (!e.isIntersecting) continue;
      e.target.classList.add(e.target.matches('[data-seam]') ? 'is-poured' : 'is-mended');
      seen.unobserve(e.target);
    }
  }, { rootMargin: '0px 0px -14% 0px', threshold: 0.12 });
  $$("[data-seam='view'], [data-mend], [data-mono]").forEach((n) => seen.observe(n));
}

/* ---------- light travels along the gold: slowly by itself, or under the pointer ---------- */
if (motion) {
  const live = new Set();
  let running = false;
  const glints = $$('.seam').map((svg) => {
    const g = $('[data-glint]', svg);
    const [, , w, h] = svg.getAttribute('viewBox').split(' ').map(Number);
    return { svg, g, w, h, x: -w, y: h / 2, tx: null, ty: null, t0: Math.random() * 4000 };
  }).filter((s) => s.g);
  const tick = (t) => {
    if (!live.size || document.hidden) { running = false; return; }
    for (const s of live) {
      let gx, gy;
      if (s.tx != null) { gx = s.tx; gy = s.ty; }
      else {
        const p = (((t + s.t0) % 7600) / 7600) * 1.7 - 0.35;
        const vertical = s.h > s.w * 1.6;
        gx = vertical ? s.w / 2 : p * s.w;
        gy = vertical ? p * s.h : s.h * (0.5 + 0.16 * Math.sin(p * 5));
        if (p < -0.3) { s.x = gx; s.y = gy; }
      }
      s.x += (gx - s.x) * 0.09;
      s.y += (gy - s.y) * 0.09;
      s.g.setAttribute('cx', s.x.toFixed(1));
      s.g.setAttribute('cy', s.y.toFixed(1));
    }
    requestAnimationFrame(tick);
  };
  const wake = () => { if (!running && live.size) { running = true; requestAnimationFrame(tick); } };
  const io = new IntersectionObserver((es) => {
    for (const e of es) {
      const s = glints.find((q) => q.svg === e.target);
      e.isIntersecting ? live.add(s) : live.delete(s);
    }
    wake();
  });
  glints.forEach((s) => io.observe(s.svg));
  document.addEventListener('visibilitychange', wake);
  if (matchMedia('(hover: hover)').matches) {
    addEventListener('pointermove', (e) => {
      for (const s of live) {
        const r = s.svg.getBoundingClientRect();
        const near = e.clientX > r.left - 40 && e.clientX < r.right + 40 && e.clientY > r.top - 60 && e.clientY < r.bottom + 60;
        s.tx = near ? ((e.clientX - r.left) / r.width) * s.w : null;
        s.ty = near ? ((e.clientY - r.top) / r.height) * s.h : null;
      }
    }, { passive: true });
  }
}

/* ---------- one scroll reader for the header and every line that fills as you read ---------- */
{
  const top = $('[data-top]');
  const veins = $$('[data-read]').map((el) => ({ el, of: $(el.dataset.read) }));
  let last = scrollY, queued = false;
  const read = () => {
    queued = false;
    const y = scrollY;
    if (Math.abs(y - last) > 6) { const down = y > last && y > 240; top.classList.toggle('is-away', down); document.body.classList.toggle('is-reading', down); last = y; }
    document.body.classList.toggle('at-top', y < innerHeight * 0.55);
    for (const v of veins) {
      const r = v.of.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (innerHeight * 0.62 - r.top) / r.height));
      v.el.style.setProperty('--read', p.toFixed(4));
    }
  };
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(read); } }, { passive: true });
  read();
}

/* ---------- the chat button gives way to forms ---------- */
{
  const near = new Set();
  const io = new IntersectionObserver((es) => {
    es.forEach((e) => (e.isIntersecting ? near.add(e.target) : near.delete(e.target)));
    document.body.classList.toggle('at-form', near.size > 0);
  });
  $$('.form, .askform').forEach((f) => io.observe(f));
}

/* ---------- menu ---------- */
{
  const menu = $('[data-menu]');
  const open = $('[data-menu-open]');
  open.addEventListener('click', () => { menu.showModal(); open.setAttribute('aria-expanded', 'true'); });
  $('[data-menu-close]').addEventListener('click', () => menu.close());
  menu.addEventListener('close', () => open.setAttribute('aria-expanded', 'false'));
  menu.addEventListener('click', (e) => { if (e.target.closest('a, [data-ask-roger]')) menu.close(); });
}

/* ---------- covers turn toward the pointer ---------- */
if (motion && matchMedia('(hover: hover)').matches) {
  $$('[data-tilt]').forEach((c) => {
    const b = $('.cover__book', c);
    c.addEventListener('pointermove', (e) => {
      const r = c.getBoundingClientRect();
      b.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - 0.5) * 22}deg`);
      b.style.setProperty('--rx', `${(0.5 - (e.clientY - r.top) / r.height) * 12}deg`);
    });
    c.addEventListener('pointerleave', () => { b.style.removeProperty('--ry'); b.style.removeProperty('--rx'); });
  });
}

/* ---------- the bowl loads only when it is close ---------- */
{
  const bowl = $('[data-bowl]');
  // A phone on its side is too short for the scroll story, so it keeps the picture.
  if (bowl && (motion && innerHeight >= 480 || location.hash === '#bowl-poster')) {
    const near = new IntersectionObserver((es) => {
      if (!es.some((e) => e.isIntersecting)) return;
      near.disconnect();
      // Let the opening finish first: the gold pour should never stutter for something further down.
      const idle = window.requestIdleCallback || ((f) => setTimeout(f, 200));
      setTimeout(() => idle(() => import('./bowl.js').then((m) => m.start(bowl)).catch(() => { /* the still picture stays */ }), { timeout: 1500 }), Math.max(0, 1700 - performance.now()));
    }, { rootMargin: '200% 0px' });
    near.observe(bowl);
  }
}

/* ---------- ask Roger, from the page ---------- */
$$('[data-askform]').forEach((f) => f.addEventListener('submit', (e) => {
  e.preventDefault();
  const i = f.elements.q;
  const q = i.value.trim();
  if (!q) return i.focus();
  i.value = '';
  window.askRoger?.(q);
}));

/* ---------- forms: only say it worked when it did ---------- */
$$('form[data-send]').forEach((form) => {
  const msg = $('.form__msg', form);
  const btn = $('[type=submit]', form);
  const label = $('span', btn);
  const words = label.textContent;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    btn.disabled = true;
    label.textContent = 'Sending';
    msg.textContent = '';
    msg.classList.remove('is-bad');
    try {
      const data = new FormData(form);
      if (form.dataset.send === 'netlify') {
        const r = await fetch('/', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(data).toString() });
        if (!r.ok) throw new Error(String(r.status));
      } else {
        const r = await fetch(form.dataset.send, { method: 'POST', headers: { accept: 'application/json' }, body: data });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || String(j.success) !== 'true') throw new Error(String(r.status));
      }
      form.reset();
      msg.textContent = form.dataset.done;
    } catch {
      msg.textContent = 'That did not go through. Please try again, or email contact@adamloomis.online.';
      msg.classList.add('is-bad');
    }
    btn.disabled = false;
    label.textContent = words;
    msg.focus();
  });
});

/* ---------- contact subject from the link that brought you ---------- */
{
  const about = new URLSearchParams(location.search).get('about');
  const pick = $('#subject');
  const map = { speaking: 'Speaking Engagement', book: 'Book Question', group: 'Group Study Pricing (Running Your Race)' };
  if (pick && map[about]) pick.value = map[about];
}

/* ---------- find a post ---------- */
{
  const list = $('[data-posts]');
  if (list) {
    const items = $$('li', list).map((li) => ({ li, cat: li.dataset.cat, text: li.dataset.text }));
    const q = $('#find');
    const cats = $$('[data-cat-pick]');
    const count = $('[data-count]');
    const none = $('[data-none]');
    const more = $('[data-more]');
    const FIRST = 12;
    let cat = '';
    let all = store.visit('roger-all-posts') === '1';
    const run = () => {
      const words = q.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
      let n = 0;
      for (const i of items) {
        const ok = (!cat || i.cat === cat) && words.every((w) => i.text.includes(w));
        if (ok) n++;
        i.li.hidden = !ok || (!all && !cat && !words.length && n > FIRST);
      }
      more.hidden = all || !!cat || words.length > 0;
      count.textContent = `${n} ${n === 1 ? 'post' : 'posts'}`;
      none.hidden = n > 0;
      const u = new URL(location.href);
      cat ? u.searchParams.set('topic', cat) : u.searchParams.delete('topic');
      history.replaceState(null, '', u);
    };
    const pick = (c) => { cat = c; cats.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.catPick === c))); run(); };
    cats.forEach((b) => b.addEventListener('click', () => pick(b.dataset.catPick)));
    q.addEventListener('input', run);
    q.form.addEventListener('submit', (e) => e.preventDefault());
    const want = new URLSearchParams(location.search).get('topic');
    if (want && cats.some((b) => b.dataset.catPick === want)) pick(want);
    else run();
    $('button', more).addEventListener('click', () => {
      all = true;
      store.visit('roger-all-posts', '1');
      run();
      $('a', items[FIRST].li).focus({ preventScroll: true });
    });
    $('[data-none] button')?.addEventListener('click', () => { q.value = ''; pick(''); q.focus(); });
  }
}

/* ---------- reading tools ---------- */
$('[data-larger]')?.addEventListener('click', (e) => {
  const on = root.classList.toggle('large-text');
  store.set('roger-text', on ? 'large' : 'normal');
  e.currentTarget.setAttribute('aria-pressed', String(on));
});
$('[data-larger]')?.setAttribute('aria-pressed', String(root.classList.contains('large-text')));
$('[data-print]')?.addEventListener('click', () => print());
$('[data-copy]')?.addEventListener('click', async (e) => {
  const b = e.currentTarget;
  try { await navigator.clipboard.writeText(location.href.split(/[?#]/)[0]); b.textContent = 'Link copied'; }
  catch { b.textContent = 'Copy it from the address bar'; }
  setTimeout(() => { b.textContent = 'Copy the link'; }, 2600);
});

/* ---------- cookie notice, and analytics that respect the answer ---------- */
{
  const KEY = 'roger-cookie-consent';
  const count = () => {
    if (location.hostname !== 'rogerloomis.us') return;
    const s = document.createElement('script');
    s.defer = true;
    s.src = 'https://umami-production-8669.up.railway.app/script.js';
    s.dataset.websiteId = 'e046fa81-42d3-4e64-a7c0-d8a660a20fe0';
    document.head.append(s);
  };
  const answer = store.get(KEY);
  if (answer !== 'declined') count();
  if (!answer) {
    const bar = document.createElement('section');
    bar.className = 'cookie';
    bar.setAttribute('aria-label', 'Cookie notice');
    bar.innerHTML = '<p>We count visits to see which posts help people. <a href="/privacy">Privacy policy</a></p><div class="row"><button class="btn" type="button" data-a="accepted"><span>Accept</span></button><button class="btn btn--line" type="button" data-a="declined"><span>Decline</span></button></div>';
    bar.addEventListener('click', (e) => {
      const b = e.target.closest('[data-a]');
      if (!b) return;
      store.set(KEY, b.dataset.a);
      if (b.dataset.a === 'declined') store.set('umami.disabled', '1');
      bar.remove();
    });
    // Wait until the visitor has moved past the first screen, so it never covers the welcome.
    const show = () => { if (scrollY < innerHeight * 0.5) return; removeEventListener('scroll', show); $('.skip').after(bar); };
    addEventListener('scroll', show, { passive: true });
    show();
  }
}
