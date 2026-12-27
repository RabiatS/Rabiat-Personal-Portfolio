// Next homepage (prototype): theme and palette controls, then the motion.
// 1. Load: the headset arrives, the name rises word by word.
// 2. Scroll the hero: the words lift away and the camera moves into the visor.
// 3. Inside the visor (dark): the four tracks travel sideways, pinned.
// 4. Leaving: the visor panel rounds off and lifts away, back to the light.
// 5. Numbers count up, experience draws its line, the footer line fills in.
// Reduced motion: no pinning, no scrubbing, no travel; content just fades in.
// Without GSAP (blocked or offline) every section is simply visible.
(function () {
  const root = document.documentElement;
  const P = window.__PALETTES || [];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.vrRig = { p: 0, lift: 0.2 };

  // The headset takes the space between the header and "Hey there!", never more,
  // so it cannot sit on the words at any screen size. (0.7 = body width / model width.)
  function placeRig() {
    const eyebrow = document.querySelector('.hero-copy .eyebrow');
    const pin = document.querySelector('.stage-pin');
    const bar = document.querySelector('.bar');
    if (!eyebrow || !pin) return;
    const top = (bar ? bar.getBoundingClientRect().bottom : 70) - pin.getBoundingClientRect().top;
    const bottom = eyebrow.getBoundingClientRect().top - pin.getBoundingClientRect().top;
    const room = Math.max(60, bottom - top - 52);
    const w = Math.min(room * 1.35, innerWidth * 0.6, 340);
    const cy = top + 12 + room / 2;
    window.vrRig.frac = w / innerWidth / 0.86;
    window.vrRig.lift = 0.5 - cy / pin.offsetHeight;
    const halo = document.querySelector('.stage-object');
    if (halo) { halo.style.setProperty('--halo-y', cy + 'px'); halo.style.setProperty('--halo-w', w * 1.7 + 'px'); }
  }
  placeRig();
  addEventListener('resize', () => { if (window.vrRig.p < 0.01) placeRig(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(placeRig);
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
    document.querySelectorAll('.track .links').forEach((n) => n.remove());
    if (!root.classList.contains('f-constellation')) return;
    document.querySelectorAll('.track').forEach((t) => {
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
    document.querySelectorAll('.track').forEach((t) => window.__lineIO.observe(t));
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

  function start() {
    const gsap = window.gsap, ST = window.ScrollTrigger;
    if (!gsap || !ST) return; // everything is visible by default
    gsap.registerPlugin(ST);
    const bar = document.querySelector('.bar');
    const spring = 'expo.out';

    // Header turns to dark glass while the dark visor section is under it.
    ST.create({ trigger: '.inside', start: 'top 60px', end: 'bottom 60px', onToggle: (s) => bar.classList.toggle('on-dark', s.isActive && !root.classList.contains('f-room')) });

    if (reduce) {
      gsap.utils.toArray('.hero-copy > *, .inside-head, .track, .glow, .xp, .panel, .tagline, .foot-row').forEach((el) => {
        gsap.from(el, { opacity: 0, duration: 0.4, scrollTrigger: { trigger: el, start: 'top 92%', once: true } });
      });
      return;
    }

    // 1. Arrival
    const intro = gsap.timeline({ defaults: { ease: spring } });
    intro.from('.stage-object', { opacity: 0, scale: 0.9, filter: 'blur(14px)', duration: 1.4 })
      .from('.eyebrow', { y: 16, opacity: 0, duration: 0.9 }, 0.25)
      .from('h1 .w > span', { yPercent: 110, duration: 1.1, stagger: 0.06 }, 0.3)
      .from('.lead', { y: 20, opacity: 0, filter: 'blur(6px)', duration: 1 }, 0.6)
      .from('.cta .btn', { y: 16, opacity: 0, duration: 0.9, stagger: 0.08 }, 0.72)
      .from('.cue', { opacity: 0, duration: 0.6 }, 1);

    const mm = gsap.matchMedia();

    // 2. Put it on
    mm.add('(min-height: 560px)', () => {
      root.classList.add('put-on');
      const tl = gsap.timeline({
        scrollTrigger: { trigger: '.stage', start: 'top top', end: '+=100%', scrub: 0.6, pin: '.stage-pin', anticipatePin: 1 },
      });
      tl.to('.hero-copy', { y: -80, opacity: 0, filter: 'blur(10px)', ease: 'power1.in', duration: 0.28 }, 0)
        .to('.cue', { opacity: 0, duration: 0.1 }, 0)
        .to(window.vrRig, { p: 1, ease: 'none', duration: 0.95 }, 0.05)
        .to('.visor-fill', { opacity: 1, ease: 'power1.in', duration: 0.2 }, 0.8);
      // The projects rise into the dark as the camera arrives.
      gsap.from('.inside-head, .rail-clip', { y: 60, opacity: 0, stagger: 0.08, ease: 'power2.out', scrollTrigger: { trigger: '.inside', start: 'top 100%', end: 'top 10%', scrub: 0.6 } });
      return () => root.classList.remove('put-on');
    });

    // 3. Inside the visor: sideways through the tracks (wide, tall screens only)
    mm.add('(min-width: 900px) and (min-height: 720px)', () => {
      root.classList.add('travel');
      const rail = document.querySelector('.rail');
      const dist = () => rail.scrollWidth - innerWidth;
      const RATE = 0.58; // scroll distance per pixel of sideways travel
      const travel = gsap.to(rail, {
        x: () => -dist(), ease: 'none',
        scrollTrigger: { trigger: '.inside', start: 'top top', end: () => '+=' + dist() * RATE, scrub: 0.7, pin: '.inside-pin', invalidateOnRefresh: true, anticipatePin: 1 },
      });
      gsap.to('.rail-bar span', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '.inside', start: 'top top', end: () => '+=' + dist() * RATE, scrub: true } });
      // Each photo drifts a little against the travel, for depth.
      gsap.utils.toArray('.proj-img img').forEach((img) => {
        gsap.fromTo(img, { xPercent: -6 }, { xPercent: 6, ease: 'none', scrollTrigger: { trigger: img.closest('.proj'), containerAnimation: travel, start: 'left right', end: 'right left', scrub: true } });
      });
      // Track numbers and titles rise as they slide in.
      gsap.utils.toArray('.track-head').forEach((h) => {
        gsap.from(h.children, { y: 40, opacity: 0, stagger: 0.06, ease: spring, duration: 1, scrollTrigger: { trigger: h, containerAnimation: travel, start: 'left 85%', toggleActions: 'play none none reverse' } });
      });
      // Keyboard: tabbing to an off-screen card scrolls the page to where that card is in view.
      const clip = document.querySelector('.rail-clip');
      const onFocus = (e) => {
        clip.scrollLeft = 0;
        const el = e.target.closest('.proj, .track-head'); if (!el) return;
        const x = el.getBoundingClientRect().left - rail.getBoundingClientRect().left - (innerWidth - el.offsetWidth) / 2;
        const st = travel.scrollTrigger; const prog = Math.min(1, Math.max(0, x / dist()));
        scrollTo(0, st.start + prog * (st.end - st.start));
      };
      rail.addEventListener('focusin', onFocus);
      return () => { root.classList.remove('travel'); rail.removeEventListener('focusin', onFocus); };
    });
    mm.add('(max-width: 899px), (max-height: 719px)', () => {
      gsap.utils.toArray('.track').forEach((t) => gsap.from(t, { y: 40, opacity: 0, duration: 1, ease: spring, scrollTrigger: { trigger: t, start: 'top 88%', once: true } }));
    });

    // 4. Take it off: the visor panel rounds and lifts away.
    // clip-path, not a transform: a transform here would knock the pinned rail loose.
    gsap.fromTo('.inside', { clipPath: 'inset(0% 0% 0% 0% round 0px)' }, {
      clipPath: 'inset(0% 3% 0% 3% round 0px 0px 56px 56px)', ease: 'none',
      scrollTrigger: { trigger: '.numbers', start: 'top bottom', end: 'top 30%', scrub: true },
    });

    // 5. Numbers
    gsap.utils.toArray('.glow').forEach((g, i) => {
      gsap.from(g, { y: 48, opacity: 0, duration: 1.1, ease: spring, delay: i * 0.06, scrollTrigger: { trigger: '.num-grid', start: 'top 85%', once: true } });
    });
    gsap.utils.toArray('.count').forEach((el) => {
      const to = parseFloat(el.dataset.to); const dp = +el.dataset.dp || 0; const o = { v: 0 };
      el.textContent = (0).toFixed(dp);
      gsap.to(o, { v: to, duration: 1.6, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true }, onUpdate: () => { el.textContent = o.v.toFixed(dp); } });
    });

    // Experience: the line draws as you read; each role rises in.
    gsap.to('.xp-line span', { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '.xp-list', start: 'top 70%', end: 'bottom 70%', scrub: true } });
    ST.batch('.xp, .panel, .block > h2, .xp-side h2', {
      start: 'top 90%', once: true,
      onEnter: (els) => gsap.from(els, { y: 32, opacity: 0, duration: 1, ease: spring, stagger: 0.06 }),
    });

    // Footer line fills in letter by letter as it scrolls up.
    gsap.fromTo('.tagline .c', { opacity: 0.12 }, { opacity: 1, ease: 'none', stagger: 0.04, scrollTrigger: { trigger: '.tagline', start: 'top 85%', end: 'bottom 55%', scrub: true } });

    addEventListener('load', () => ST.refresh());
  }

  if (window.gsap) start();
  else addEventListener('load', start);
})();
