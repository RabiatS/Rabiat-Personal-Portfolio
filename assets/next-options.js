// Options lab behaviour. Every effect is pointer-only; keyboard and touch get the
// focus or tap equivalent in CSS, and reduced motion turns movement off.
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const rel = (el, e) => { const r = el.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height }; };

  // A1 + A3: pointer position for the sheen and the edge light.
  document.querySelectorAll('.fx-sheen .o-card, .fx-edge .o-card').forEach((c) => c.addEventListener('pointermove', (e) => {
    const p = rel(c, e); c.style.setProperty('--mx', p.x + 'px'); c.style.setProperty('--my', p.y + 'px');
  }));
  document.querySelectorAll('.fx-edge').forEach((g) => g.addEventListener('pointermove', (e) => {
    g.querySelectorAll('.o-card').forEach((c) => { const p = rel(c, e); c.style.setProperty('--mx', p.x + 'px'); c.style.setProperty('--my', p.y + 'px'); });
  }));

  if (!reduce) {
    // A2: tilt and glare (Transitions.dev wiring).
    document.querySelectorAll('.fx-tilt .o-card').forEach((c) => {
      const g = document.createElement('span'); g.className = 'glare'; g.setAttribute('aria-hidden', 'true'); c.appendChild(g);
      c.addEventListener('pointermove', (e) => {
        const p = rel(c, e); const nx = p.x / p.w - 0.5, ny = p.y / p.h - 0.5;
        c.style.setProperty('--tilt-rx', (-ny * 10).toFixed(2) + 'deg'); c.style.setProperty('--tilt-ry', (nx * 12).toFixed(2) + 'deg');
        c.style.setProperty('--tilt-gx', (p.x / p.w * 100).toFixed(1) + '%'); c.style.setProperty('--tilt-gy', (p.y / p.h * 100).toFixed(1) + '%');
        c.classList.add('is-tilting', 'is-hover');
      });
      c.addEventListener('pointerleave', () => { c.classList.remove('is-tilting', 'is-hover'); c.style.setProperty('--tilt-rx', '0deg'); c.style.setProperty('--tilt-ry', '0deg'); });
    });
    // A6: magnetic cards.
    document.querySelectorAll('.fx-magnet .o-card').forEach((c) => {
      c.addEventListener('pointermove', (e) => { const p = rel(c, e); c.classList.add('is-near'); c.style.setProperty('--dx', ((p.x / p.w - 0.5) * 14).toFixed(1) + 'px'); c.style.setProperty('--dy', ((p.y / p.h - 0.5) * 14).toFixed(1) + 'px'); });
      c.addEventListener('pointerleave', () => { c.classList.remove('is-near'); c.style.setProperty('--dx', '0px'); c.style.setProperty('--dy', '0px'); });
    });
  }

  // B1: image trail.
  document.querySelectorAll('.fx-trail').forEach((list) => {
    if (!fine || reduce) return;
    let last = { x: -999, y: -999 }; let n = 0;
    list.addEventListener('pointermove', (e) => {
      const a = e.target.closest('a'); if (!a) return;
      const p = rel(list, e); if (Math.hypot(p.x - last.x, p.y - last.y) < 70) return; last = p;
      const im = document.createElement('img'); im.className = 'trail-img'; im.src = a.dataset.img; im.alt = '';
      im.style.left = p.x + 'px'; im.style.top = p.y + 'px'; im.style.setProperty('--r', ((n++ % 2 ? 1 : -1) * (2 + Math.random() * 4)).toFixed(1) + 'deg');
      list.appendChild(im); im.addEventListener('animationend', () => im.remove());
    });
  });
  // B2: one floating preview.
  document.querySelectorAll('.fx-float').forEach((list) => {
    if (!fine) return;
    const im = document.createElement('img'); im.className = 'float-img'; im.alt = ''; list.appendChild(im);
    list.addEventListener('pointermove', (e) => {
      const a = e.target.closest('a'); const p = rel(list, e);
      im.style.left = p.x + 'px'; im.style.top = p.y + 'px';
      if (a) { if (im.getAttribute('src') !== a.dataset.img) im.src = a.dataset.img; im.classList.add('on'); }
    });
    list.addEventListener('pointerleave', () => im.classList.remove('on'));
  });

  // C1: words rise in when the headline comes into view, and on Replay.
  document.querySelectorAll('.fx-words').forEach((h) => {
    h.querySelectorAll('.w').forEach((w, i) => w.style.setProperty('--i', i));
    const show = () => { h.classList.remove('is-shown'); void h.offsetWidth; requestAnimationFrame(() => h.classList.add('is-shown')); };
    new IntersectionObserver((es, io) => es.forEach((x) => { if (x.isIntersecting) { show(); io.disconnect(); } }), { threshold: 0.3 }).observe(h);
    const b = h.parentElement.querySelector('[data-replay]'); if (b) b.addEventListener('click', show);
    if (reduce) h.classList.add('is-shown');
  });
  // C2 + C3: letters respond to pointer distance.
  const letters = (sel, fn, reset) => document.querySelectorAll(sel).forEach((h) => {
    const spans = [...h.querySelectorAll('span')];
    h.addEventListener('pointermove', (e) => spans.forEach((s) => { const r = s.getBoundingClientRect(); fn(s, e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2)); }));
    h.addEventListener('pointerleave', () => spans.forEach(reset));
  });
  letters('.fx-weight', (s, dx, dy) => { const d = Math.hypot(dx, dy); s.style.setProperty('--w', Math.round(200 + 500 * Math.max(0, 1 - d / 160))); }, (s) => s.style.setProperty('--w', 200));
  if (!reduce) letters('.fx-mag', (s, dx, dy) => { const d = Math.hypot(dx, dy); const k = Math.max(0, 1 - d / 120) * 14; s.style.setProperty('--lx', (-dx / (d || 1) * k).toFixed(1) + 'px'); s.style.setProperty('--ly', (-dy / (d || 1) * k).toFixed(1) + 'px'); }, (s) => { s.style.setProperty('--lx', '0px'); s.style.setProperty('--ly', '0px'); });

  // D3: magnetic button, pulled in within 90px.
  if (!reduce && fine) document.querySelectorAll('.fx-magbtn').forEach((b) => {
    const zone = b.closest('.opt-stage');
    zone.addEventListener('pointermove', (e) => {
      const r = b.getBoundingClientRect(); const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      const near = Math.hypot(dx, dy) < Math.max(r.width, r.height) * 0.5 + 90;
      b.style.setProperty('--bx', near ? (dx * 0.3).toFixed(1) + 'px' : '0px'); b.style.setProperty('--by', near ? (dy * 0.3).toFixed(1) + 'px' : '0px');
    });
    zone.addEventListener('pointerleave', () => { b.style.setProperty('--bx', '0px'); b.style.setProperty('--by', '0px'); });
  });
  // D4: fill starts where the pointer enters and leaves.
  document.querySelectorAll('.fx-fill').forEach((b) => ['pointerenter', 'pointerleave'].forEach((t) => b.addEventListener(t, (e) => {
    const p = rel(b, e); b.style.setProperty('--fx', p.x + 'px'); b.style.setProperty('--fy', p.y + 'px');
  })));
  document.addEventListener('touchstart', () => {}, { passive: true });
})();
