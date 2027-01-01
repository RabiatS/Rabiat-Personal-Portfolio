// Case studies and essays: contents rail, reading progress, a "next" card and
// quiet reveals. Styles live in assets/case-study.css.
(function () {
  const main = document.querySelector('main'); const hero = main && main.querySelector('.cs-hero');
  if (!main || !hero) return;
  const ORDER = [["heal-app.html", "Your health, on a body", "Heal"], ["watch-swipe-surface.html", "Hands in Your Pockets", "Essay"], ["lantern.html", "If AI Goes Dark", "Essay"], ["ember.html", "Ember: a week, then gone", "Case study"], ["visionpro-wrist-haptics.html", "Feeling the Interface", "Case study"], ["ai-deployment-gap.html", "Nobody Knows What The Last One Did", "Essay"], ["case-study-amazon-music.html", "From Curiosity to Belonging", "Amazon Music"], ["case-study-pain-xr.html", "Multimodal XR Cues for Pain Perception", "CMU"], ["case-study-spotify.html", "Spotify vs AI Research Study", "HCI Research"], ["ethics-of-meta.html", "The Ethics of Meta: Everyday AI Auditing", "CMU MHCI"], ["case-study-ps.html", "Gameplay Video Score Extraction Pipeline", "PlayStation (SIE)"], ["ai-music-identifier.html", "What the Detector Actually Learned", "Field note"], ["case-study.html", "Magic Mitts", "Case study"], ["case-study-assuage.html", "Assuage: ML Distress Prediction", "Apple NACME AIML Intensive"], ["heal.html", "Seeing Yourself", "Essay"], ["the-point-was-to-learn.html", "The Point Was to Learn", "Essay"], ["sillage.html", "Sillage", "Essay"], ["antarctica.html", "Why not build data centers in Antarctica?", "Thought"]];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Contents rail from the section headings
  const heads = [...main.querySelectorAll('.essay h2, .cs-section h2')].filter((h) => !h.closest('.cs-next, .essay-foot'));
  if (heads.length >= 3) {
    const slug = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'section';
    const used = new Set();
    heads.forEach((h) => { if (!h.id) { let id = slug(h.textContent); while (used.has(id) || document.getElementById(id)) id += '-2'; h.id = id; } used.add(h.id); });
    const nav = document.createElement('nav'); nav.className = 'cs-toc'; nav.setAttribute('aria-label', 'On this page');
    nav.innerHTML = '<div class="cs-toc-in"><p class="cs-toc-t">On this page</p><ol>' + heads.map((h) => `<li><a href="#${h.id}"></a></li>`).join('') + '</ol></div>';
    nav.querySelectorAll('a').forEach((a, i) => { a.textContent = heads[i].textContent.trim(); });
    hero.after(nav);
    const links = [...nav.querySelectorAll('a')];
    const mark = () => {
      let cur = 0; const y = innerHeight * 0.3;
      heads.forEach((h, i) => { if (h.getBoundingClientRect().top < y) cur = i; });
      links.forEach((a, i) => a.setAttribute('aria-current', i === cur ? 'true' : 'false'));
    };
    addEventListener('scroll', mark, { passive: true }); mark();
  }

  // Reading progress
  const bar = document.createElement('div'); bar.className = 'cs-progress'; bar.setAttribute('aria-hidden', 'true'); bar.innerHTML = '<span></span>';
  document.body.appendChild(bar); const fill = bar.firstChild;
  const prog = () => { const r = main.getBoundingClientRect(); const p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight))); fill.style.transform = `scaleX(${p})`; };
  addEventListener('scroll', prog, { passive: true }); addEventListener('resize', prog); prog();

  // Next card
  const file = location.pathname.split('/').pop() || '';
  const i = ORDER.findIndex((o) => o[0] === file);
  if (i >= 0) {
    const [f, title, kind] = ORDER[(i + 1) % ORDER.length];
    const a = document.createElement('a'); a.className = 'cs-nextcard'; a.href = f;
    a.innerHTML = '<small></small><strong></strong><span>Read next →</span>';
    a.querySelector('small').textContent = 'Next · ' + kind; a.querySelector('strong').textContent = title;
    main.appendChild(a);
  }

  // Quiet reveals as things scroll in
  if (!still && 'IntersectionObserver' in window) {
    const els = main.querySelectorAll(':is(.essay, .cs-section) > :is(h2, figure, .pull, .sidenote, .table-wrap, table, .phones, .swatches, pre), .cs-nextcard');
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    els.forEach((el) => { if (el.getBoundingClientRect().top > innerHeight) { el.classList.add('cs-rise'); io.observe(el); } });
    document.documentElement.classList.add('cs-motion');
  }
})();
