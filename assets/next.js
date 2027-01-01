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
    // Measure layout positions, not painted ones: the hero words start lower while they animate in.
    const top = (bar ? bar.getBoundingClientRect().bottom : 70) - pin.getBoundingClientRect().top;
    let bottom = 0; for (let n = eyebrow; n && n !== pin; n = n.offsetParent) bottom += n.offsetTop;
    if (!bottom) bottom = eyebrow.getBoundingClientRect().top - pin.getBoundingClientRect().top;
    // Phone held sideways: the headset gets the left half, top to bottom (see next.css)
    const side = matchMedia('(max-height: 460px) and (orientation: landscape)').matches;
    if (side) bottom = pin.offsetHeight - 12;
    rigRoom = { top, bottom, width: side ? innerWidth / 2 : innerWidth };
    const stageW = side ? innerWidth / 2 : innerWidth;
    const room = Math.max(60, bottom - top - 52);
    const w = Math.min(room * 1.35, stageW * (side ? 0.8 : 0.6), 340);
    const cy = top + 12 + room / 2;
    window.vrRig.frac = w / stageW / 0.86;
    window.vrRig.lift = 0.5 - cy / pin.offsetHeight;
    // Click target over the headset: puts it on and opens the VR portfolio.
    let hit = document.querySelector('.headset-hit');
    if (!hit) {
      hit = document.createElement('button'); hit.type = 'button'; hit.className = 'headset-hit';
      hit.setAttribute('aria-label', 'Put the headset on: open the VR portfolio'); hit.title = 'Put it on';
      hit.addEventListener('click', () => (window.vrPutOn ? window.vrPutOn() : (location.href = 'vr.html')));
      pin.appendChild(hit);
      const vis = () => { hit.classList.toggle('is-off', window.vrRig.p > 0.03); };
      addEventListener('scroll', vis, { passive: true }); vis();
    }
    hit.style.cssText = `left:${stageW / 2 - w / 2}px;top:${cy - w * 0.36}px;width:${w}px;height:${w * 0.72}px`;
    const halo = document.querySelector('.stage-object');
    if (halo) { halo.style.setProperty('--halo-y', cy + 'px'); halo.style.setProperty('--halo-w', w * 1.7 + 'px'); }
  }
  // Then check the real headset on screen and correct: shrink it if it is taller than the room,
  // and centre it in the room. Runs a few frames after the 3D scene draws, and after every resize.
  let rigRoom = null; let fitting = 0;
  function fitRig(tries = 8) {
    cancelAnimationFrame(fitting);
    const step = () => {
      const b = window.vrBox && window.vrBox(); const pin = document.querySelector('.stage-pin');
      if (!b || !b.width || !rigRoom || !pin || window.vrRig.p > 0.01) { if (tries-- > 0) fitting = requestAnimationFrame(() => setTimeout(step, 120)); return; }
      const pt = pin.getBoundingClientRect().top; const gap = 22;
      const want = { top: pt + rigRoom.top + gap, bottom: pt + rigRoom.bottom - gap };
      const room = Math.max(40, want.bottom - want.top);
      const s = Math.min(1, room / (b.height * 1.12), (rigRoom.width * 0.86) / b.width); // 12% spare for the bob and the head turning
      const off = (b.top + b.bottom) / 2 - (want.top + want.bottom) / 2;
      if (s < 0.985) window.vrRig.frac *= s;
      if (Math.abs(off) > 2) window.vrRig.lift += off / pin.offsetHeight;
      const hit = document.querySelector('.headset-hit');
      if (hit) hit.style.cssText = `left:${b.left}px;top:${b.top - pt}px;width:${b.width}px;height:${b.height}px`;
      if ((s < 0.985 || Math.abs(off) > 2) && tries-- > 0) fitting = requestAnimationFrame(() => requestAnimationFrame(step));
    };
    fitting = requestAnimationFrame(step);
  }
  const place = () => { placeRig(); fitRig(); };
  place();
  addEventListener('resize', () => { if (window.vrRig.p < 0.01) place(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
  addEventListener('load', () => setTimeout(place, 300));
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
      const RATE = 0.34; // scroll distance per pixel of sideways travel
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
    // Numbers pop in digit by digit (next-shell.js).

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
