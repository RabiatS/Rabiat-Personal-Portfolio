// Luminous Glass: the optional look switched on in Settings (Style: Luminous).
// The class itself is set before first paint by each page's head script; this file
// handles switching live, loads the typeface, and runs the motion: scroll depth on
// the hero, reveals as sections come into view, and a frame-rate guard.
(function () {
  const root = document.documentElement;
  const KEY = 'siteStyle';
  const FONT = 'https://fonts.googleapis.com/css2?family=Urbanist:wght@200..700&display=swap';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');

  function loadFont() {
    if (document.querySelector('link[data-lum-font]')) return;
    const l = document.createElement('link');
    l.rel = 'stylesheet'; l.href = FONT; l.dataset.lumFont = '';
    document.head.appendChild(l);
  }

  const active = () => root.classList.contains('luminous') && !root.classList.contains('plain-mode');

  // ---------- Hero scroll depth ----------
  const hero = document.querySelector('.hero--fullscreen');
  let ticking = false;
  function heroDepth() {
    ticking = false;
    if (!hero || !active() || reduce.matches) { root.style.removeProperty('--lum-hs'); return; }
    const r = hero.getBoundingClientRect();
    const t = Math.min(1, Math.max(0, -r.top / (r.height * 0.7)));
    root.style.setProperty('--lum-hs', t.toFixed(3));
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(heroDepth); } }, { passive: true });

  // ---------- Reveals ----------
  const SEL = 'main > section:not(.hero) .section-head, .track-tabs, .track-blurb, main .card, .t-item, .spotlight, .footer';
  let io = null;
  function startReveals() {
    if (io || !('IntersectionObserver' in window)) return;
    const els = [...document.querySelectorAll(SEL)].filter((el) => !el.closest('.hero'));
    io = new IntersectionObserver((entries) => {
      let i = 0;
      entries.filter((e) => e.isIntersecting).forEach((e) => {
        e.target.style.setProperty('--lum-d', `${Math.min(i++, 6) * 60}ms`);
        e.target.classList.add('lum-v');
        io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    els.forEach((el) => { el.classList.add('lum-r'); io.observe(el); });
  }
  function stopReveals() {
    if (io) { io.disconnect(); io = null; }
    document.querySelectorAll('.lum-r').forEach((el) => { el.classList.remove('lum-r', 'lum-v'); el.style.removeProperty('--lum-d'); });
  }

  // ---------- Frame-rate guard: stop ambient loops under 24fps ----------
  function sampleFps(ms) {
    let frames = 0; const t0 = performance.now();
    (function tick(now) {
      frames++;
      if (now - t0 < ms) return requestAnimationFrame(tick);
      if (frames / ((now - t0) / 1000) < 24) root.classList.add('lum-calm');
    })(t0);
  }

  function apply(on) {
    root.classList.toggle('luminous', on);
    if (on && active()) { loadFont(); startReveals(); heroDepth(); sampleFps(1500); }
    else { stopReveals(); root.style.removeProperty('--lum-hs'); root.classList.remove('lum-calm', 'lum-mix'); }
  }

  // Called from the Settings popover.
  // 'mix' is Luminous plus the original site's colour (html.lum-mix).
  window.setSiteStyle = function (style) {
    const on = style === 'luminous' || style === 'mix';
    root.classList.toggle('lum-mix', style === 'mix');
    try { localStorage.setItem(KEY, on ? style : 'classic'); } catch (e) {}
    if (on && root.classList.contains('plain-mode') && window.setMinimalMode) { window.setMinimalMode(null); return; }
    apply(on);
  };
  window.getSiteStyle = () => (!root.classList.contains('luminous') ? 'classic' : root.classList.contains('lum-mix') ? 'mix' : 'luminous');

  if (active()) apply(true);
})();
