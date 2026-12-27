// Shared shell for the new pages: theme, palette and field settings, the glass
// sheen on cards, and the frame-rate guard. The homepage adds its motion in next.js.
(function () {
  const root = document.documentElement;
  const P = window.__PALETTES || [];
  const year = document.getElementById('year'); if (year) year.textContent = new Date().getFullYear();

  // ---------- Theme and palette (same keys as the rest of the site) ----------
  const themeBtn = document.getElementById('themeBtn');
  const paint = () => themeBtn && themeBtn.setAttribute('aria-pressed', String(root.classList.contains('dark')));
  paint();
  themeBtn && themeBtn.addEventListener('click', () => {
    const dark = root.classList.toggle('dark');
    try { localStorage.setItem('theme', dark ? 'dark' : 'light'); } catch (e) {}
    paint();
  });
  // ---------- Settings: every palette, theme, and a way back to the original ----------
  const setBtn = document.getElementById('setBtn');
  const panel = document.getElementById('setPanel');
  const sw = document.getElementById('swatches');
  function setPalette(i) {
    window.__PAL = i; const p = P[i];
    root.style.setProperty('--primary', p.p); root.style.setProperty('--accent', p.a);
    try { localStorage.setItem('colorScheme', String(i)); } catch (e) {}
    sw.querySelectorAll('button').forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
  }
  P.forEach((p, i) => {
    const b = document.createElement('button'); b.type = 'button';
    b.style.setProperty('--p', p.p); b.style.setProperty('--a', p.a);
    b.setAttribute('aria-label', 'Palette ' + (i + 1)); b.setAttribute('aria-pressed', String(i === window.__PAL));
    b.addEventListener('click', () => setPalette(i)); sw.appendChild(b);
  });
  function setTheme(v) {
    try { v === 'auto' ? localStorage.removeItem('theme') : localStorage.setItem('theme', v); } catch (e) {}
    const dark = v === 'dark' || (v === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
    root.classList.toggle('dark', dark); paint();
    panel.querySelectorAll('[data-theme]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.theme === v)));
  }
  let saved = null; try { saved = localStorage.getItem('theme'); } catch (e) {}
  panel.querySelectorAll('[data-theme]').forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.theme === (saved || 'auto')));
    b.addEventListener('click', () => setTheme(b.dataset.theme));
  });
  const openPanel = (open) => {
    panel.hidden = !open; setBtn.setAttribute('aria-expanded', String(open));
    if (open) panel.querySelector('button').focus();
  };
  setBtn.addEventListener('click', () => openPanel(panel.hidden));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) { openPanel(false); setBtn.focus(); } });
  addEventListener('pointerdown', (e) => { if (!panel.hidden && !panel.contains(e.target) && !setBtn.contains(e.target)) openPanel(false); });
  themeBtn && themeBtn.addEventListener('click', () => {
    const v = root.classList.contains('dark') ? 'dark' : 'light';
    panel.querySelectorAll('[data-theme]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.theme === v)));
  });

  // ---------- Field: the world you land in inside the visor ----------
  const FIELDS = ['stars', 'room', 'constellation', 'aurora'];
  function setField(f, store) {
    if (!FIELDS.includes(f)) f = 'stars';
    FIELDS.forEach((k) => root.classList.toggle('f-' + k, k === f));
    if (store) try { localStorage.setItem('field', f); } catch (e) {}
    panel.querySelectorAll('[data-field]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.field === f)));
    if (window.ScrollTrigger) window.ScrollTrigger.refresh();
    drawLines();
  }
  panel.querySelectorAll('[data-field]').forEach((b) => b.addEventListener('click', () => setField(b.dataset.field, true)));

  // Constellation: a line through each track's projects, drawn when the track comes into view.
  function drawLines() {
    document.querySelectorAll('.rail .track .links').forEach((n) => n.remove());
    if (!root.classList.contains('f-constellation')) return;
    document.querySelectorAll('.rail .track').forEach((t) => {
      const cards = [...t.querySelectorAll('.proj')]; if (cards.length < 2) return;
      const tr = t.getBoundingClientRect();
      // A star above each card, joined through the open space over the cards.
      const pts = cards.map((c) => { const r = c.getBoundingClientRect(); return [r.left - tr.left + t.scrollLeft + r.width / 2, r.top - tr.top - 22]; });
      const NS = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'links'); svg.setAttribute('aria-hidden', 'true');
      svg.setAttribute('width', t.scrollWidth); svg.setAttribute('height', t.offsetHeight);
      const pl = document.createElementNS(NS, 'polyline'); pl.setAttribute('points', pts.map((p) => p.join(',')).join(' '));
      svg.appendChild(pl);
      pts.forEach(([x, y]) => { const c = document.createElementNS(NS, 'circle'); c.setAttribute('cx', x); c.setAttribute('cy', y); c.setAttribute('r', 4); svg.appendChild(c); });
      t.prepend(svg);
      const len = pl.getTotalLength(); pl.style.strokeDasharray = len; pl.style.strokeDashoffset = len;
    });
    if (!window.__lineIO) window.__lineIO = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('lit', e.isIntersecting)), { threshold: 0.15 });
    document.querySelectorAll('.rail .track').forEach((t) => window.__lineIO.observe(t));
  }
  let fq = null; try { fq = (location.search.match(/[?&]field=(\w+)/) || [])[1] || localStorage.getItem('field'); } catch (e) {}
  setField(fq || 'stars', !!(location.search.match(/[?&]field=/)));
  addEventListener('load', drawLines);
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(drawLines, 200); });

  // ---------- Glass sheen on project cards follows the pointer ----------
  document.querySelectorAll('.proj').forEach((c) => {
    c.addEventListener('pointermove', (e) => {
      const r = c.getBoundingClientRect();
      c.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
      c.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
    });
  });

  // ---------- Frame-rate guard: ambient loops stop under 24fps ----------
  (function sample() {
    let n = 0; const t0 = performance.now();
    (function f(now) { n++; if (now - t0 < 1500) return requestAnimationFrame(f); if (n / ((now - t0) / 1000) < 24) root.classList.add('calm'); })(t0);
  })();

})();
