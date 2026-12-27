// Projects page: search and track filter, cards rising into view, header tone.
(function () {
  const root = document.documentElement;
  const q = document.getElementById('q');
  const count = document.getElementById('pc');
  const empty = document.getElementById('pempty');
  const tracks = [...document.querySelectorAll('.ptrack')];
  const btns = [...document.querySelectorAll('.pfilters button')];
  let track = 'all';

  function apply() {
    const terms = q.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
    let shown = 0;
    tracks.forEach((t) => {
      const inTrack = track === 'all' ? true : t.dataset.track === track;
      let n = 0;
      t.querySelectorAll('.proj').forEach((c) => {
        const ok = inTrack && terms.every((w) => c.dataset.search.includes(w));
        c.classList.toggle('is-out', !ok); if (ok) { n++; c.classList.add('in'); }
      });
      t.classList.toggle('is-empty', n === 0);
      const pc = t.querySelector('.pcount'); if (pc) pc.textContent = n;
      if (t.dataset.track === 'early') { const d = t.querySelector('details'); if (terms.length && n) d.open = true; }
      if (t.dataset.track !== 'early') shown += n;
    });
    if (window.__swapText) window.__swapText(count, String(shown)); else count.textContent = shown;
    empty.hidden = tracks.some((t) => !t.classList.contains('is-empty'));
  }
  q.addEventListener('input', apply);
  btns.forEach((b) => b.addEventListener('click', () => {
    track = b.dataset.f;
    btns.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    if (track !== 'all') history.replaceState(null, '', '#' + track); else history.replaceState(null, '', location.pathname + location.search);
    apply();
    const panel = document.querySelector('.field-panel');
    if (panel.getBoundingClientRect().top < 0) scrollTo({ top: panel.offsetTop - 140, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }));
  const h = location.hash.slice(1);
  const pre = btns.find((b) => b.dataset.f === h); if (pre) pre.click();

  // Cards rise in, staggered within each row as they arrive.
  if ('IntersectionObserver' in window) {
    root.classList.add('rise');
    const io = new IntersectionObserver((es) => {
      let i = 0;
      es.filter((e) => e.isIntersecting).forEach((e) => { e.target.style.setProperty('--d', Math.min(i++, 5) * 60 + 'ms'); e.target.classList.add('in'); io.unobserve(e.target); });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
    document.querySelectorAll('.proj, .ptrack-head').forEach((el) => io.observe(el));
    // Keyboard focus never lands on an invisible card.
    document.addEventListener('focusin', (e) => { const c = e.target.closest('.proj, .ptrack-head'); if (c) c.classList.add('in'); });
  }

  // Header turns to dark glass over a dark field.
  const bar = document.querySelector('.bar'); const panel = document.querySelector('.field-panel');
  const pw = document.querySelector('.pbar-wrap');
  const tone = () => {
    const r = panel.getBoundingClientRect(); const darkField = !root.classList.contains('f-room');
    bar.classList.toggle('on-dark', r.top < 60 && r.bottom > 60 && darkField);
    pw.classList.toggle('on-dark', r.top < pw.getBoundingClientRect().bottom - 10 && darkField);
  };
  addEventListener('scroll', tone, { passive: true }); tone();
  new MutationObserver(tone).observe(root, { attributes: true, attributeFilter: ['class'] });
})();
