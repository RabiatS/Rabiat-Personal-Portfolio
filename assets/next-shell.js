// Shared shell for the new pages: theme, palette and field settings, the glass
// sheen on cards, and the frame-rate guard. The homepage adds its motion in next.js.
(function () {
  const root = document.documentElement;
  const P = window.__PALETTES || [];
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- Text states swap (Transitions.dev): out up with blur, new text in from below ----------
  function swapText(el, text) {
    if (!el || el.textContent === text) return;
    if (reduceMotion || !el.textContent) { el.textContent = text; return; }
    el.classList.add('is-exit');
    setTimeout(() => {
      el.textContent = text; el.classList.remove('is-exit'); el.classList.add('is-enter-start');
      void el.offsetWidth; el.classList.remove('is-enter-start');
    }, 150);
  }
  window.__swapText = swapText;

  // ---------- Tabs sliding (Transitions.dev): one pill glides to the chosen option ----------
  function placePill(group, snap) {
    const on = group.querySelector('button[aria-pressed="true"]');
    let pill = group.querySelector(':scope > .t-tabs-pill');
    if (!pill) { pill = document.createElement('span'); pill.className = 't-tabs-pill'; pill.setAttribute('aria-hidden', 'true'); group.prepend(pill); group.classList.add('has-pill'); snap = true; }
    if (!on || !on.offsetWidth) { pill.style.opacity = '0'; return; }
    if (snap) pill.classList.add('snap');
    pill.style.opacity = '1';
    pill.style.transform = 'translate(' + on.offsetLeft + 'px,' + on.offsetTop + 'px)';
    pill.style.width = on.offsetWidth + 'px'; pill.style.height = on.offsetHeight + 'px';
    if (snap) { void pill.offsetWidth; pill.classList.remove('snap'); }
  }
  function placePills(scope, snap) { (scope || document).querySelectorAll('.seg, .pfilters').forEach((g) => placePill(g, snap)); }
  window.__placePills = placePills;
  new MutationObserver((ms) => ms.forEach((m) => { const g = m.target.parentElement; if (g && g.matches('.seg, .pfilters')) placePill(g); }))
    .observe(document.body, { subtree: true, attributes: true, attributeFilter: ['aria-pressed'] });
  addEventListener('resize', () => placePills(document, true));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => placePills(document, true));

  // ---------- Film grain layers ----------
  document.querySelectorAll('.inside-pin, .glow').forEach((el) => {
    const g = document.createElement('span'); g.className = 'grain'; g.setAttribute('aria-hidden', 'true'); el.prepend(g);
  });

  // ---------- Number pop-in (Transitions.dev): digits rise and settle when the card arrives ----------
  document.querySelectorAll('.count').forEach((el) => {
    const v = el.dataset.to; if (!v) return;
    const shown = (+v).toFixed(+el.dataset.dp || 0);
    el.textContent = '';
    const sr = document.createElement('span'); sr.className = 'sr'; sr.textContent = shown;
    const grp = document.createElement('span'); grp.className = 't-digit-group is-waiting'; grp.setAttribute('aria-hidden', 'true');
    [...shown].forEach((ch, i) => { const d = document.createElement('span'); d.className = 't-digit'; d.style.setProperty('--digit-i', i); d.textContent = ch; grp.appendChild(d); });
    el.append(sr, grp);
    if (reduceMotion || !('IntersectionObserver' in window)) { grp.classList.remove('is-waiting'); return; }
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      grp.classList.remove('is-waiting'); grp.classList.add('is-animating'); io.disconnect();
    }), { threshold: 0.6 });
    io.observe(el);
  });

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
  // Panel reveal (Transitions.dev): unhide, then animate in; animate out, then hide.
  let closeT = 0;
  const openPanel = (open) => {
    clearTimeout(closeT); setBtn.setAttribute('aria-expanded', String(open));
    if (open) {
      panel.hidden = false; void panel.offsetWidth; panel.dataset.open = 'true';
      placePills(panel); panel.querySelector('button').focus();
    } else {
      panel.dataset.open = 'false';
      closeT = setTimeout(() => { panel.hidden = true; }, 360);
    }
  };
  // One tap moves to the next colour, as on the original site.
  setBtn.addEventListener('click', () => setPalette(((window.__PAL || 0) + 1) % P.length));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && panel.dataset.open === 'true') { openPanel(false); setBtn.focus(); } });
  addEventListener('pointerdown', (e) => { if (panel.dataset.open === 'true' && !panel.contains(e.target) && !setBtn.contains(e.target)) openPanel(false); });
  themeBtn && themeBtn.addEventListener('click', () => {
    const v = root.classList.contains('dark') ? 'dark' : 'light';
    panel.querySelectorAll('[data-theme]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.theme === v)));
  });

  // ---------- Field: the world you land in inside the visor ----------
  const FIELDS = ['stars', 'room', 'constellation', 'aurora'];
  const HINTS = {
    stars: 'A dark sky with slow drifting stars.',
    room: 'A bright room with a floor grid, like passthrough.',
    constellation: 'Each track joined by a line, like stars.',
    aurora: 'Slow northern lights in your palette.',
  };
  function setField(f, store) {
    if (!FIELDS.includes(f)) f = 'stars';
    FIELDS.forEach((k) => root.classList.toggle('f-' + k, k === f));
    if (store) try { localStorage.setItem('field', f); } catch (e) {}
    panel.querySelectorAll('[data-field]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.field === f)));
    swapText(document.getElementById('fHint'), HINTS[f]);
    placePills(panel);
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
  // Chosen field: Aurora's sky with Constellation's stars and lines.
  root.classList.add('f-aurora', 'f-constellation');
  if (window.ScrollTrigger) window.ScrollTrigger.refresh();
  drawLines();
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

  placePills(document, true);

  // ---------- Chosen details ----------
  const fineP = matchMedia('(hover: hover) and (pointer: fine)').matches;
  // C3: split the hero words into letters that lean away from the pointer.
  const h1 = document.getElementById('hero-title');
  if (h1) {
    h1.querySelectorAll('.w > span').forEach((w) => { const t = w.textContent; w.textContent = ''; [...t].forEach((c) => { const s = document.createElement('span'); s.className = 'ch'; s.textContent = c; w.appendChild(s); }); });
    const chs = [...h1.querySelectorAll('.ch')];
    if (!reduceMotion && fineP) {
      h1.addEventListener('pointermove', (e) => chs.forEach((s) => { const r = s.getBoundingClientRect(); const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2); const d = Math.hypot(dx, dy); const k = Math.max(0, 1 - d / 120) * 14; s.style.setProperty('--lx', (-dx / (d || 1) * k).toFixed(1) + 'px'); s.style.setProperty('--ly', (-dy / (d || 1) * k).toFixed(1) + 'px'); }));
      h1.addEventListener('pointerleave', () => chs.forEach((s) => { s.style.setProperty('--lx', '0px'); s.style.setProperty('--ly', '0px'); }));
    }
  }
  // C4: shimmer on the words of the eyebrow (the emoji stays as it is).
  const eb = document.querySelector('.hero-copy .eyebrow');
  if (eb && eb.firstChild && eb.firstChild.nodeType === 3) {
    const m = eb.firstChild.textContent.match(/^([^\u{1F300}-\u{1FAFF}]+?)(\s*)([\u{1F300}-\u{1FAFF}].*)?$/u);
    if (m) { const sp = document.createElement('span'); sp.className = 't-shimmer'; sp.dataset.text = m[1]; sp.textContent = m[1]; eb.firstChild.textContent = (m[2] || '') + (m[3] || ''); eb.prepend(sp); }
  }
  // D3 for a button standing alone, D4 fill for buttons in a group.
  document.querySelectorAll('.btn').forEach((b) => {
    const alone = b.parentElement.querySelectorAll(':scope > .btn').length === 1;
    if (alone) {
      b.classList.add('fx-magbtn'); if (!b.querySelector(':scope > span')) { const s = document.createElement('span'); while (b.firstChild) s.appendChild(b.firstChild); b.appendChild(s); }
      if (reduceMotion || !fineP) return;
      const zone = b.parentElement;
      zone.addEventListener('pointermove', (e) => { const r = b.getBoundingClientRect(); const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2); const near = Math.hypot(dx, dy) < Math.max(r.width, r.height) * 0.5 + 90; b.style.setProperty('--bx', near ? (dx * 0.3).toFixed(1) + 'px' : '0px'); b.style.setProperty('--by', near ? (dy * 0.3).toFixed(1) + 'px' : '0px'); });
      zone.addEventListener('pointerleave', () => { b.style.setProperty('--bx', '0px'); b.style.setProperty('--by', '0px'); });
    } else {
      b.classList.add('fx-fill');
      ['pointerenter', 'pointerleave'].forEach((t) => b.addEventListener(t, (e) => { const r = b.getBoundingClientRect(); b.style.setProperty('--fx', (e.clientX - r.left) + 'px'); b.style.setProperty('--fy', (e.clientY - r.top) + 'px'); }));
    }
  });

  // Phones: the nav capsule folds into a menu button, the same as on the inner pages.
  (function () {
    const bar = document.querySelector('.bar'); const nav = bar && bar.querySelector('.nav'); const ctrl = bar && bar.querySelector('.ctrl');
    if (!nav || !ctrl) return;
    nav.id = nav.id || 'siteNav';
    const b = document.createElement('button'); b.type = 'button'; b.className = 'round menu-btn'; b.setAttribute('aria-label', 'Menu'); b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-controls', nav.id);
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14M5 16h14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
    ctrl.appendChild(b);
    const set = (o) => { bar.classList.toggle('nav-open', o); b.setAttribute('aria-expanded', String(o)); };
    b.addEventListener('click', () => set(!bar.classList.contains('nav-open')));
    nav.addEventListener('click', (e) => { if (e.target.closest('a')) set(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && bar.classList.contains('nav-open')) { set(false); b.focus(); } });
    document.addEventListener('click', (e) => { if (!bar.contains(e.target)) set(false); });
  })();

  // Party mode (as on the original site): hover the moon for 3 seconds, then click it.
  (function () {
    const tb = document.getElementById('themeBtn'); if (!tb) return;
    const KEYP = 'rainbowMode';
    const tip = document.createElement('span'); tip.className = 'party-tip'; tip.textContent = '🌈 Secret mode'; tip.setAttribute('aria-hidden', 'true');
    tb.style.position = 'relative'; tb.appendChild(tip);
    let ht = 0; let armed = false;
    const arm = (o) => { armed = o; tip.classList.toggle('in', o); };
    const party = (on) => {
      root.classList.toggle('party', on);
      try { localStorage.setItem(KEYP, String(on)); } catch (e) {}
    };
    try { if (localStorage.getItem(KEYP) === 'true' && matchMedia('(min-width: 768px)').matches) party(true); } catch (e) {}
    tb.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'mouse') return; ht = setTimeout(() => arm(true), 3000); });
    tb.addEventListener('pointerleave', () => { clearTimeout(ht); arm(false); });
    tb.addEventListener('click', (e) => {
      if (armed) {
        e.stopImmediatePropagation(); arm(false); party(true); window.rkEgg && window.rkEgg('rainbow');
        const t = document.createElement('div'); t.className = 'party-pop'; t.setAttribute('role', 'status'); t.textContent = '🎉 Party Mode Activated! 🌈';
        document.body.appendChild(t); setTimeout(() => t.remove(), 3200);
        return;
      }
      if (root.classList.contains('party')) { e.stopImmediatePropagation(); party(false); }
    }, true);
  })();
})();
