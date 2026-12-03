// ============================================
// Night shift: an idle easter egg.
// Leave the page alone and a scan line sweeps down it, turning the real layout into its own
// blueprint. A small crew walks in and starts fixing things. Move, scroll, tap or type and
// they get caught: "someone's watching!", they bolt, and the scan snaps back up.
// Opt in per page with <script src="assets/night-shift.js" defer>. Not loaded on essays,
// case studies, study chapters or tools, where sitting still means reading.
// Add ?nightshift to the URL to start it after 3 seconds.
// ============================================
(function () {
  if (!window.matchMedia || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  // Embedded pages (the brick breaker plays on the homepage in an iframe) never see the player's input
  if (window.self !== window.top) return;

  const touch = matchMedia('(hover: none)').matches;
  const IDLE_MS = /[?&]nightshift\b/.test(location.search) ? 3000 : touch ? 60000 : 45000;
  const FEATHER = 36;
  const SHIFT_S = 240; // after four minutes the crew clocks out and the blueprint stops animating

  const INK = '#e6f2ff', INK_SOFT = 'rgba(230,242,255,0.55)', INK_FAINT = 'rgba(230,242,255,0.22)';
  const CYAN = '#7ee7ff', ALARM = '#ffcf5a', HAT = 'rgba(126,231,255,0.35)';
  const MONO = '"DM Mono", ui-monospace, Menlo, monospace';
  const HAND = '"Architects Daughter", "Comic Sans MS", cursive';
  const TAU = Math.PI * 2;

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  // The canvas sits above the page but never takes clicks. The band under the scan line
  // shows the real page inverted for a moment, so it reads as looking through the layer.
  const C = document.createElement('canvas');
  C.setAttribute('aria-hidden', 'true');
  C.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:9001;pointer-events:none;display:none';
  const band = document.createElement('div');
  band.setAttribute('aria-hidden', 'true');
  band.style.cssText = 'position:fixed;left:0;right:0;top:0;height:' + (FEATHER + 26) + 'px;z-index:9000;pointer-events:none;display:none;' +
    '-webkit-backdrop-filter:invert(1) hue-rotate(180deg) saturate(1.6);backdrop-filter:invert(1) hue-rotate(180deg) saturate(1.6);' +
    'background:rgba(126,231,255,0.10);-webkit-mask-image:linear-gradient(#000,transparent);mask-image:linear-gradient(#000,transparent)';
  document.body.append(band, C);
  const g = C.getContext('2d');
  const paper = document.createElement('canvas');

  let W = 0, H = 0, S = 1.4;
  let mode = 'awake', modeT = 0, lastActivity = performance.now(), hiddenAt = 0, closeFrom = 1;
  let cursor = { x: -999, y: -999 }, anchor = { x: -999, y: -999 };
  let targets = [], agents = [], debris = [], sparks = [], ghosts = [], commits = [], floats = [], eggs = [];
  let removed = new Set(), raf = 0, last = 0, rv = 0, shipped = 0, jitterUntil = 0, slot = null, fontsAsked = false;

  const page = (() => {
    const p = location.pathname.replace(/\/+$/, '');
    const f = (p.split('/').pop() || '').replace(/\.html$/, '');
    if (!f || f === 'index') return /\/lab$/.test(p) || /\/lab\/index/.test(location.pathname) ? 'LAB' : 'HOMEPAGE';
    return f.toUpperCase();
  })();

  function resize() {
    const d = Math.min(2, devicePixelRatio || 1);
    W = innerWidth; H = innerHeight; S = W < 700 ? 1.1 : 1.4;
    C.width = Math.round(W * d); C.height = Math.round(H * d);
    g.setTransform(d, 0, 0, d, 0, 0);
    paper.width = C.width; paper.height = C.height;
    const p = paper.getContext('2d');
    p.setTransform(d, 0, 0, d, 0, 0);
    const grd = p.createLinearGradient(0, 0, W, H); grd.addColorStop(0, '#13426f'); grd.addColorStop(1, '#0a284a');
    p.fillStyle = grd; p.fillRect(0, 0, W, H);
    p.lineWidth = 1;
    const line = (x1, y1, x2, y2, major) => { p.strokeStyle = major ? 'rgba(230,242,255,0.13)' : 'rgba(230,242,255,0.05)'; p.beginPath(); p.moveTo(x1, y1); p.lineTo(x2, y2); p.stroke(); };
    for (let x = 0; x < W; x += 20) line(x + 0.5, 0, x + 0.5, H, x % 100 === 0);
    for (let y = 0; y < H; y += 20) line(0, y + 0.5, W, y + 0.5, y % 100 === 0);
  }

  // ---------- read the real page into a drawing ----------
  const short = (s, n) => { s = (s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).trim() + '…' : s; };
  const cardName = (el) => { const c = el.closest('.card, .t-card, .semester-card, article'); const h = c && c.querySelector('h2, h3, h4, .semester-title'); return h ? short(h.textContent, 22) : ''; };
  const KINDS = [
    ['.brand', 'box'],
    ['header nav', 'nav'],
    ['main h1, main h2, .spotlight-title, .semester-title', 'heading'],
    ['main .btn, .filters .pill', 'btn'],
    ['main .lead', 'text'],
    ['.badges', 'tags'],
    ['.t-card, .semester-card, main .card', 'card'],
    ['main img, main video, .spotlight-media, .preview-media', 'media'],
  ];

  function textBox(el) {
    const r = document.createRange(); r.selectNodeContents(el);
    const b = r.getBoundingClientRect();
    return b.width ? b : el.getBoundingClientRect();
  }

  function measure() {
    const seen = new Set();
    const out = [];
    for (const [sel, kind] of KINDS) {
      let n = 0;
      for (const el of document.querySelectorAll(sel)) {
        if (seen.has(el) || n >= (kind === 'card' || kind === 'media' ? 6 : 4)) continue;
        const b = kind === 'heading' || kind === 'text' ? textBox(el) : el.getBoundingClientRect();
        if (b.width < 8 || b.height < 8 || b.top > H - 30 || b.bottom < 40 || b.left > W || b.right < 0) continue;
        if (b.width > W * 0.92 && b.height > H * 0.7) continue;
        const cs = getComputedStyle(el);
        if (cs.visibility === 'hidden' || +cs.opacity === 0) continue;
        const cls = (el.getAttribute('class') || '').split(/\s+/).filter(Boolean)[0];
        const t = { el, kind, label: el.tagName.toLowerCase() + (cls ? '.' + cls : ''), x: b.left, y: b.top, w: b.width, h: b.height,
          lh: parseFloat(cs.lineHeight) || 22 };
        if (kind === 'box') t.name = 'logo';
        else if (kind === 'nav') t.name = 'nav';
        else if (kind === 'heading' || kind === 'btn') t.name = short(el.textContent, 24);
        else if (kind === 'text') t.name = 'intro';
        else if (kind === 'card') t.name = (cardName(el) || 'card') + ' card';
        else if (kind === 'media') t.name = short(el.getAttribute('alt'), 22) || cardName(el) || 'image';
        if (kind === 'tags') {
          t.sub = [...el.children].map((c) => { const q = c.getBoundingClientRect(); return { x: q.left, y: q.top, w: q.width, h: q.height, text: short(c.textContent, 18) }; })
            .filter((s) => s.w > 4 && s.y < H);
          if (!t.sub.length) continue;
          t.name = 'badges';
        }
        if (!t.name) continue;
        seen.add(el); out.push(t); n++;
      }
    }
    targets = out.slice(0, 24);
    // An empty spot on the right where a crew member can drop in a new component
    slot = W > 980 ? { x: W - 214, y: Math.round(H * 0.32), w: 150, h: 92 } : null;
    if (slot && targets.some((t) => t.x < slot.x + slot.w && t.x + t.w > slot.x && t.y < slot.y + slot.h && t.y + t.h > slot.y)) slot = null;
  }

  // ---------- jobs: what an agent can do to each kind of element ----------
  // Notes mix ordinary design chores with things that are really on this site.
  const N = (note, commit) => ({ note, commit });
  const JOBS = {
    btn: [{ type: 'hammer', ...N('contrast 3.4 → 5.7', (n) => `fix: contrast on ${n}`) },
          { type: 'hammer', ...N('focus ring', (n) => `fix: focus ring on ${n}`) },
          { type: 'hammer', ...N('hover state, gently', (n) => `style: hover on ${n}`) }],
    heading: [{ type: 'level', ...N('align by eye', (n) => `style: align ${n}`) },
              { type: 'paint', ...N('text-wrap: balance', (n) => `style: balance ${n}`) },
              { type: 'level', ...N((n) => `kerning "${n.length > 16 ? n.slice(0, 15) + '…' : n}"`, (n) => `style: kerning on ${n}`) }],
    text: [{ type: 'paint', ...N('checking contrast', (n) => `fix: contrast in ${n}`) },
           { type: 'paint', ...N('cutting filler words', () => 'docs: tighten intro') }],
    card: [{ type: 'measure', ...N('padding 20 → 24', (n) => `style: padding on ${n}`) },
           { type: 'measure', ...N('radius = outer - padding', (n) => `style: radius on ${n}`) },
           { type: 'measure', ...N('same height as its neighbours', (n) => `style: equal height ${n}`) }],
    media: [{ type: 'hammer', ...N('swap logo for a real screenshot', (n) => `feat: real screenshot in ${n}`) },
            { type: 'hammer', ...N('compressing to WebP', (n) => `perf: compress ${n}`) }],
    nav: [{ type: 'measure', ...N('icons 18 px, all of them', () => 'style: consistent nav icons') },
          { type: 'measure', ...N('Lab stays under Lab', () => 'chore: keep nav at six tabs') }],
    tags: [{ type: 'sweep', ...N('deleting filler badges', () => 'chore: remove filler badges') }],
    box: [{ type: 'level', ...N('nudging 1 px left', () => 'style: nudge logo 1px') }],
  };

  // The laptop crew member works on whatever this page actually has
  const TECH = {
    all: [['dark mode: checking both', 'fix: dark mode contrast'], ['wiring up the egg tracker', 'feat: egg tracker'],
          ['still no build step', 'chore: keep it static'], ['plain mode, still readable?', 'fix: plain mode tokens']],
    HOMEPAGE: [['calibrating the VR eye', 'fix: VR eye tracking'], ['oiling the timeline', 'perf: timeline scroll'],
               ['spotlight: next slide', 'feat: spotlight rotation'], ['quake dampers: armed', 'chore: quake dampers']],
    PROJECTS: [['filters: XR, ML, HCI...', 'feat: project filters'], ['sorting projects by vibe', 'chore: sort projects']],
    COURSEWORK: [['stapling semester cards', 'style: semester cards'], ['counting credits', 'chore: recount credits']],
    COOL: [['tuning the music shelf', 'feat: music shelf'], ['restocking the toolbox', 'chore: restock tools']],
    LAB: [['teaching the G1 to walk', 'feat: G1 gait policy'], ['restocking laryngoscope blades', 'chore: restock CRNA lab'],
          ['training a tiny model', 'feat: ML study lab']],
    CONTACT: [['checking the mail slot', 'chore: check inbox'], ['warming up copy-email', 'fix: copy email feedback']],
  };

  function brandColors() {
    const cs = getComputedStyle(document.documentElement);
    const read = (v, d) => { const c = cs.getPropertyValue(v).trim(); return /^#[0-9a-f]{6}$/i.test(c) && c !== '#000000' && c !== '#ffffff' ? c : d; };
    return [read('--primary', '#7c3aed'), read('--accent', '#ec4899')];
  }

  const visible = (sel) => { const el = document.querySelector(sel); if (!el) return null; const b = el.getBoundingClientRect(); return b.width && b.bottom > 0 && b.top < H ? b : null; };

  // Everyone except the specialists picks the next element that needs work
  function assignJob(a) {
    if (a.role) return roleJob(a);
    const busy = new Set(agents.filter((o) => o !== a && o.job).map((o) => o.job.target));
    if (slot && !ghosts.length && !agents.some((o) => o.job && o.job.type === 'carry') && Math.random() < 0.3) {
      a.job = { type: 'carry', target: null, note: 'adding: loading state', commit: () => 'feat: add loading state', dur: 1.1, prog: 0,
        spot: { x: slot.x + slot.w / 2, y: slot.y + slot.h }, face: -1 };
      a.placed = false;
      return;
    }
    const free = targets.filter((t) => !busy.has(t) && t !== a.lastTarget && !(t.kind === 'tags' && t.sub.every((p) => removed.has(p))));
    const t = pick(free.length ? free : targets);
    const tpl = pick(JOBS[t.kind]);
    const job = { ...tpl, note: typeof tpl.note === 'function' ? tpl.note(t.name) : tpl.note, target: t, prog: 0, dur: rnd(3.2, 5.5) };
    if (tpl.type === 'measure') { job.spot = { x: t.x + 6, y: Math.min(H - 8, t.y + t.h + 10 + 18 * S) }; job.face = 1; }
    if (tpl.type === 'paint') { job.spot = { x: t.x + 6, y: t.y }; job.face = 1; }
    if (tpl.type === 'level') { job.spot = { x: t.x + t.w / 2, y: t.y }; job.face = 1; }
    if (tpl.type === 'hammer') { job.spot = { x: Math.min(W - 14 * S, t.x + t.w + 16 * S), y: t.y + t.h }; job.face = -1; }
    if (tpl.type === 'sweep') { job.spot = { x: t.x - 18 * S, y: t.y + t.h }; job.face = 1; job.dur = 3.4; }
    a.job = job; a.lastTarget = t;
  }

  // A perch on top of an element, so the specialists stand on the drawing
  function perch(a, kinds) {
    const taken = new Set(agents.filter((o) => o !== a && o.job && o.job.target).map((o) => o.job.target));
    const ok = targets.filter((t) => kinds.includes(t.kind) && !taken.has(t) && t.w > 70 && t.y > 70);
    const t = pick(ok.length ? ok : targets);
    return { t, x: clamp(t.x + rnd(0.25, 0.75) * t.w, 20, W - 20), y: t.y };
  }

  function roleJob(a) {
    const r = a.role;
    if (r === 'tech') {
      const pool = TECH.all.concat(TECH[page] || []);
      const [note, commit] = pick(pool.filter((p) => p[0] !== (a.job && a.job.note)));
      const p = perch(a, ['card', 'media', 'heading', 'text']);
      a.job = { type: 'laptop', target: p.t, note, commit: () => commit, dur: rnd(6, 9), prog: 0, spot: { x: p.x, y: p.y }, face: pick([-1, 1]) };
    } else if (r === 'music') {
      const b = visible('#nowPlaying');
      const p = b ? { t: null, x: clamp(b.left + b.width / 2, 20, W - 20), y: b.bottom + 40 * S } : perch(a, ['card', 'heading', 'media']);
      const notes = page === 'COOL' ? ['testing the music shelf', 'one more song', 'vibing'] : ['checking Now Playing', 'on break', 'one more song'];
      a.job = { type: 'music', target: p.t || null, note: pick(notes), commit: () => 'chore: update now playing', dur: rnd(8, 11), prog: 0, spot: { x: p.x, y: p.y }, face: -1 };
    } else if (r === 'color') {
      const ok = targets.filter((t) => (t.kind === 'heading' || t.kind === 'text') && t.w > 80);
      const t = pick(ok.length ? ok : targets);
      const [c1, c2] = brandColors();
      a.job = { type: 'color', target: t, note: 'testing fun colors', commit: () => 'feat: new fun color palette', dur: rnd(3.6, 5), prog: 0,
        spot: { x: t.x + 6, y: t.y + t.h + 6 }, face: 1, c1, c2 };
    } else if (r === 'egg') {
      const ok = targets.filter((t) => (t.kind === 'card' || t.kind === 'media') && t.y + t.h < H - 10);
      const t = pick(ok.length ? ok : targets);
      a.job = { type: 'egg', target: t, note: 'hiding another easter egg', commit: () => 'chore: nothing to see here', dur: rnd(3, 4), prog: 0,
        spot: { x: Math.min(W - 20, t.x + t.w - 18), y: t.y + t.h }, face: 1, c2: brandColors()[1] };
    }
  }

  function makeAgents(placed) {
    const roles = W < 700 ? ['tech', 'music', 'color', null] : W < 1000 ? ['tech', 'music', 'color', 'egg', null, null]
      : ['tech', 'music', 'color', 'egg', 'tech', null, null, null, null, null];
    agents = [];
    roles.forEach((role, i) => {
      const left = i % 2 === 0;
      const a = { role, x: left ? -30 : W + 30, y: rnd(H * 0.3, H * 0.85), face: left ? 1 : -1, ph: rnd(0, TAU), speed: 100,
        s: S * rnd(0.8, 1.02), delay: 0.9 + i * 0.3, mode: 'walk', wt: 0, hop: 0, say: null, job: null, hits: 0, beat: rnd(0, TAU) };
      agents.push(a);
      assignJob(a);
      // Enter from the nearer side and pace it so everyone gets to work in about four seconds
      a.x = a.job.spot.x < W / 2 ? -30 : W + 30; a.face = a.x < 0 ? 1 : -1;
      a.speed = clamp(Math.hypot(a.job.spot.x - a.x, a.job.spot.y - a.y) / 4, 70, 190);
      if (placed) { a.delay = 0; a.x = a.job.spot.x; a.y = a.job.spot.y; a.mode = 'work'; a.wt = rnd(0, a.job.dur * 0.6); a.face = a.job.face; }
    });
  }

  function finish(a) {
    const j = a.job;
    commits.unshift(j.commit(j.target ? j.target.name : '')); commits.length = Math.min(commits.length, 3);
    shipped++;
    if (j.type === 'carry') ghosts.push({ ...slot, label: '+ loading state' });
    if (j.type === 'egg') eggs.push({ kind: 'egg', x: j.target.x + j.target.w - 6, y: j.target.y + j.target.h - 3, s: a.s, c: j.c2 });
    if (j.type === 'color') eggs.push({ kind: 'stripe', x: j.target.x, y: j.target.y + j.target.h + 3, w: j.target.w, c1: j.c1, c2: j.c2 });
    assignJob(a); a.mode = 'walk'; a.wt = 0; a.speed = rnd(75, 105);
  }

  // ---------- when it is fair to start ----------
  // Sitting still is not always idle: watching a video, typing, a dialog or fullscreen.
  function busy() {
    if (document.fullscreenElement || document.documentElement.style.overflow === 'hidden') return true;
    const ae = document.activeElement;
    if (ae && (ae.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName))) return true;
    if (document.querySelector('dialog[open]')) return true;
    // Closed panels on this site stay in the DOM at opacity 0, so check what is actually showing
    const shown = (el) => {
      if (!el.getClientRects().length) return false;
      if (el.checkVisibility) return el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
      for (let n = el; n && n !== document.body; n = n.parentElement) { const cs = getComputedStyle(n); if (+cs.opacity === 0 || cs.visibility === 'hidden') return false; }
      return true;
    };
    for (const m of document.querySelectorAll('[aria-modal="true"]')) if (shown(m)) return true;
    for (const v of document.querySelectorAll('video')) if (!v.paused && !v.ended && !v.muted && v.getClientRects().length) return true;
    return false;
  }

  function loadFonts() {
    if (fontsAsked) return; fontsAsked = true;
    const l = document.createElement('link');
    l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Architects+Daughter&display=swap';
    document.head.appendChild(l);
  }

  // ---------- state changes ----------
  function show(on) { C.style.display = band.style.display = on ? 'block' : 'none'; }

  function startIdle(fromHidden) {
    if (mode !== 'awake') return;
    if (busy()) { lastActivity = performance.now(); return; }
    resize(); measure();
    if (!targets.length) { lastActivity = performance.now(); return; }
    debris = []; sparks = []; ghosts = []; floats = []; eggs = []; removed = new Set(); commits = []; shipped = 0;
    anchor = { ...cursor };
    if (fromHidden) { mode = 'working'; rv = 1; makeAgents(true); }
    else { mode = 'opening'; rv = 0; makeAgents(false); }
    modeT = performance.now();
    show(true);
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
  }

  function bust() {
    if (mode !== 'opening' && mode !== 'working') return;
    mode = 'busted'; modeT = performance.now(); jitterUntil = modeT + 450;
    const lines = ["someone's watching!", 'act natural', 'RUN', 'not the palette!', 'save the eggs'];
    let k = 0;
    agents.forEach((a) => {
      const seen = a.delay <= 0 && a.y < H * rv + 20;
      a.mode = 'alert'; a.wt = 0; a.say = null;
      // Headphones on: hears it last, then panics
      if (a.role === 'music') { a.wt = -0.45; if (seen) a.say = 'huh? oh no'; return; }
      if (a.role === 'color' && seen) { a.say = 'not the palette!'; return; }
      if (seen && k < 3) a.say = lines[k++];
    });
    if (window.rkEgg) window.rkEgg('night-shift');
  }

  // Nobody left to catch: just snap the scan back
  function closeNow() {
    mode = 'closing'; modeT = performance.now(); closeFrom = rv;
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
  }

  function activity(e) {
    if (e && e.type === 'pointermove') {
      cursor = { x: e.clientX, y: e.clientY };
      if (mode !== 'awake' && Math.hypot(cursor.x - anchor.x, cursor.y - anchor.y) < 6) return; // a twitch is not a person
    }
    lastActivity = performance.now();
    if (mode === 'opening' || mode === 'working') bust();
    else if (mode === 'clockout' || mode === 'parked') closeNow();
  }
  ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll'].forEach((t) => addEventListener(t, activity, { passive: true, capture: true }));
  addEventListener('resize', () => { activity(); if (mode !== 'awake') { resize(); measure(); } });

  // Left the tab open and came back later: catch them in the middle of the job.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { hiddenAt = performance.now(); return; }
    if (mode === 'awake' && hiddenAt && performance.now() - hiddenAt > IDLE_MS) {
      startIdle(true); lastActivity = performance.now(); anchor = { ...cursor };
    }
  });

  setInterval(() => {
    if (mode !== 'awake' || document.hidden) return;
    const idle = performance.now() - lastActivity;
    if (idle >= IDLE_MS * 0.6) loadFonts();
    if (idle >= IDLE_MS) startIdle(false);
  }, 500);

  // ---------- simulation ----------
  function spawnDebris(kind, x, y, dir, extra) {
    debris.push({ kind, x, y, vx: dir * rnd(60, 220), vy: -rnd(260, 480), rot: 0, vr: rnd(-10, 10), life: 1.3, ...extra });
  }

  function update(dt, now) {
    const tm = (now - modeT) / 1000;
    for (const a of agents) {
      if (a.delay > 0 && (mode === 'opening' || mode === 'working')) { a.delay -= dt; continue; }
      if (a.mode === 'walk') {
        const s = a.job.spot, dx = s.x - a.x, dy = s.y - a.y, d = Math.hypot(dx, dy), step = a.speed * dt;
        if (d <= step) { a.x = s.x; a.y = s.y; a.mode = 'work'; a.wt = 0; a.face = a.job.face; }
        else { a.x += (dx / d) * step; a.y += (dy / d) * step; a.face = dx >= 0 ? 1 : -1; a.ph += (step / a.s) * 0.2; }
      } else if (a.mode === 'work') {
        const j = a.job, t = j.target;
        a.wt += dt; j.prog = clamp(a.wt / j.dur, 0, 1);
        if (j.type === 'measure' || j.type === 'paint' || j.type === 'sweep' || j.type === 'color') {
          const sx = j.type === 'sweep' ? t.x - 18 * S : t.x + 6, ex = j.type === 'sweep' ? t.x + t.w + 4 : j.type === 'color' ? t.x + t.w - 12 * a.s : t.x + t.w - 6;
          a.x = sx + (ex - sx) * j.prog; a.face = 1; if (j.prog < 1) a.ph += dt * 8;
        }
        if (j.type === 'hammer') {
          const hits = Math.floor((a.wt * 14) / TAU);
          if (hits > a.hits) { a.hits = hits; for (let k = 0; k < 6; k++) sparks.push({ x: t.x + t.w + 2, y: t.y + t.h - 14 * S, vx: rnd(-160, 40), vy: rnd(-200, 40), life: rnd(0.25, 0.5) }); }
        }
        if (j.type === 'sweep') for (const p of t.sub) if (!removed.has(p) && a.x + 18 * S > p.x + p.w * 0.3) { removed.add(p); spawnDebris('pill', p.x + p.w / 2, p.y + p.h / 2, 1, { w: p.w, h: p.h, text: p.text }); }
        if (j.type === 'carry' && !a.placed && a.wt > 0.5) a.placed = true;
        if (j.type === 'laptop' && Math.random() < dt * 3) floats.push({ x: a.x + a.face * 10 * a.s, y: a.y - 18 * a.s, text: pick(['</>', '{ }', '01', ';', '=>', '++']), c: CYAN, vx: rnd(-8, 8), vy: -rnd(22, 36), life: 1.4 });
        if (j.type === 'music' && Math.random() < dt * 1.6) floats.push({ x: a.x + rnd(-6, 10) * a.s, y: a.y - 40 * a.s, text: pick(['♪', '♫']), c: CYAN, big: 1, vx: rnd(4, 18), vy: -rnd(20, 34), life: 1.8 });
        if (j.prog >= 1) { a.hits = 0; finish(a); }
      } else if (a.mode === 'alert') {
        a.wt += dt; if (a.wt < 0) continue; a.hop = -Math.sin(clamp(a.wt / 0.2, 0, 1) * Math.PI) * 7;
        if (a.wt > 0.45) {
          a.mode = 'flee'; a.wt = 0; a.hop = 0; a.ph = rnd(0, TAU);
          const dir = a.x < W / 2 ? -1 : 1; a.face = dir; a.vx = dir * rnd(380, 540);
          if (a.job && a.delay <= 0) spawnDebris(a.job.type === 'carry' && !a.placed ? 'crate' : a.job.type, a.x + dir * 8, a.y - 20 * a.s, -dir, { s: a.s, c1: a.job.c1, c2: a.job.c2 });
        }
      } else if (a.mode === 'leave') {
        const step = a.speed * dt; a.x += a.face * step; a.ph += (step / a.s) * 0.2;
      } else if (a.mode === 'flee') {
        a.wt += dt; a.x += a.vx * dt; a.ph += dt * 24; a.hop = -Math.abs(Math.sin(a.ph * 0.5)) * 9;
      }
    }
    for (const d of debris) { d.vy += 1300 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.rot += d.vr * dt; d.life -= dt; }
    debris = debris.filter((d) => d.life > 0 && d.y < H + 80);
    for (const f of floats) { f.x += f.vx * dt; f.y += f.vy * dt; f.life -= dt; }
    floats = floats.filter((f) => f.life > 0);
    for (const s of sparks) { s.vy += 600 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt; }
    sparks = sparks.filter((s) => s.life > 0);

    if (mode === 'working' && tm > SHIFT_S) {
      mode = 'clockout'; modeT = now;
      commits.unshift('chore: clock out'); commits.length = Math.min(commits.length, 3);
      agents.forEach((a) => { a.mode = 'leave'; a.face = a.x < W / 2 ? -1 : 1; a.speed = rnd(70, 95); a.say = null; });
    } else if (mode === 'clockout' && agents.every((a) => a.x < -60 || a.x > W + 60)) {
      mode = 'parked';
    }
    if (mode === 'opening') {
      const p = clamp(tm / 1.8, 0, 1); rv = easeInOut(p);
      if (p >= 1) mode = 'working';
    } else if (mode === 'busted' && tm > 0.95) {
      mode = 'closing'; modeT = now; closeFrom = rv;
    } else if (mode === 'closing') {
      const p = clamp(tm / 0.55, 0, 1); rv = closeFrom * (1 - p * p);
      if (p >= 1) wake();
    }
  }

  function wake() {
    mode = 'awake'; rv = 0; lastActivity = performance.now();
    cancelAnimationFrame(raf); raf = 0;
    g.clearRect(0, 0, W, H);
    show(false);
  }

  // ---------- drawing ----------
  function L(x1, y1, x2, y2) { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }

  function drawTarget(t, p, j) {
    if (p <= 0) return;
    const x = t.x + j * rnd(-1.5, 1.5), y = t.y + j * rnd(-1.5, 1.5), w = t.w, h = t.h;
    const per = 2 * (w + h);
    g.save();
    g.strokeStyle = INK; g.lineWidth = 1;
    g.setLineDash([per * p, per]); g.strokeRect(x, y, w, h); g.setLineDash([]);
    if (p > 0.6) {
      g.globalAlpha = (p - 0.6) / 0.4;
      g.strokeStyle = INK_SOFT;
      for (const [cx, cy] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) { L(cx - 5, cy, cx + 5, cy); L(cx, cy - 5, cx, cy + 5); }
      if (t.kind === 'media') { g.strokeStyle = INK_FAINT; L(x, y, x + w, y + h); L(x + w, y, x, y + h); }
      if (t.kind === 'text' || t.kind === 'heading') { g.strokeStyle = INK_FAINT; g.setLineDash([3, 4]); for (let by = y + t.lh * 0.8; by < y + h; by += t.lh) L(x, by, x + w, by); g.setLineDash([]); }
      if (t.kind === 'tags') for (const s of t.sub) if (!removed.has(s)) { g.strokeStyle = INK_SOFT; g.beginPath(); g.roundRect(s.x, s.y, s.w, s.h, s.h / 2); g.stroke(); }
      g.fillStyle = INK_SOFT; g.font = `10px ${MONO}`; g.textBaseline = 'bottom';
      g.fillText(`${t.label}  ${Math.round(w)} × ${Math.round(h)}`, x, y - 3);
    }
    g.restore();
  }

  function stripe(x, y, w, c1, c2) {
    if (w <= 0) return;
    const gr = g.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, c1); gr.addColorStop(1, c2);
    g.save(); g.fillStyle = gr; g.globalAlpha = 0.95; g.beginPath(); g.roundRect(x, y - 2.5, w, 5, 2.5); g.fill(); g.restore();
  }

  function egg(x, y, s, c, alpha) {
    g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha = alpha;
    const gr = g.createLinearGradient(-3, -9, 4, 1); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, c);
    g.fillStyle = gr; g.beginPath(); g.ellipse(0, -4.5, 3.6, 4.8, 0, 0, TAU); g.fill();
    g.restore();
  }

  function crate(x, y, w, h) {
    g.fillStyle = 'rgba(15,58,104,0.9)'; g.fillRect(x, y, w, h); g.strokeRect(x, y, w, h); L(x, y, x + w, y + h); L(x + w, y, x, y + h);
  }

  function drawJobFx(a) {
    const j = a.job; if (!j || a.mode !== 'work' || !j.target) return;
    const t = j.target; g.save(); g.lineWidth = 1;
    if (j.type === 'measure') {
      const y = t.y + t.h + 10, x2 = a.x + 11 * S;
      g.strokeStyle = CYAN; L(t.x, y, x2, y); L(t.x, y - 5, t.x, y + 5); L(x2, y - 4, x2, y + 4);
      if (j.prog > 0.5) { g.fillStyle = CYAN; g.font = `11px ${MONO}`; g.textAlign = 'center'; g.textBaseline = 'bottom'; g.fillText(`${Math.round(x2 - t.x)} px`, (t.x + x2) / 2, y - 3); }
    }
    if (j.type === 'paint') { g.strokeStyle = CYAN; g.lineWidth = 2.5; g.globalAlpha = 0.9; L(t.x, t.y, a.x + 14 * S, t.y); }
    if (j.type === 'color') stripe(t.x, t.y + t.h + 3, a.x + 12 * a.s - t.x, j.c1, j.c2);
    if (j.type === 'level') { g.strokeStyle = CYAN; g.setLineDash([2, 4]); L(t.x - 20, t.y - 1, t.x + t.w + 20, t.y - 1); }
    g.restore();
  }

  // Two-part legs and arms so the walk has knees and a counter-swing
  function leg(ph, side, amp, hipY) {
    const th = side * (Math.sin(ph) * amp + 0.13); // a little stance so standing legs do not merge
    const bend = Math.max(0, side * Math.cos(ph)) * amp * 1.6;
    const kx = Math.sin(th) * 7, ky = hipY + Math.cos(th) * 7;
    const sa = th - bend;
    L(0, hipY, kx, ky); L(kx, ky, kx + Math.sin(sa) * 7, ky + Math.cos(sa) * 7);
  }
  function arm(ph, side, amp) {
    const th = -side * Math.sin(ph) * amp;
    const ex = Math.sin(th) * 5.5, ey = -23 + Math.cos(th) * 5.5, fa = th + 0.5;
    L(0, -23, ex, ey); L(ex, ey, ex + Math.sin(fa) * 5, ey + Math.cos(fa) * 5);
  }

  function drawAgent(a, now) {
    if (a.delay > 0) return;
    const j = a.job, s = a.s;
    const working = (a.mode === 'work' || (a.mode === 'alert' && a.wt < 0)) && j;
    const sliding = working && ['measure', 'paint', 'sweep', 'color'].includes(j.type) && j.prog < 1;
    const moving = a.mode === 'walk' || a.mode === 'leave' || a.mode === 'flee' || sliding;
    const amp = a.mode === 'flee' ? 0.85 : moving ? 0.5 : 0;
    const sit = working && j.type === 'laptop';
    const crouch = working && j.type === 'egg';
    const groove = working && j.type === 'music' ? Math.sin(now / 273 + a.beat) : 0; // about 110 bpm
    const bob = moving ? -Math.abs(Math.cos(a.ph)) * 1.4 : sit ? 7 : crouch ? 4 : Math.abs(groove) * -1.2;

    g.save(); g.translate(a.x, a.y + a.hop); g.scale(a.face * s, s);
    g.strokeStyle = INK; g.lineWidth = 1.85 / s; g.lineCap = 'round'; g.lineJoin = 'round';

    // legs
    if (sit) { L(0, -6, 7, -5); L(7, -5, 9, 0); L(0, -6, 6, -3); L(6, -3, 11, 0); }
    else if (crouch) { L(0, -9, 5, -5); L(5, -5, 2, 0); L(0, -9, -4, -4); L(-4, -4, -6, 0); }
    else if (working && j.type === 'music') { leg(0, 1, 0, -13); const tap = Math.max(0, groove) * 3; L(0, -13, -2, -6); L(-2, -6, -4, -tap); }
    else { leg(a.ph, 1, amp, -13); leg(a.ph, -1, amp, -13); }

    g.translate(0, bob);
    L(0, -13, 0, -25);
    const headX = working && j.type === 'music' ? groove * 1.2 : 0;
    g.beginPath(); g.arc(headX, -31, 5, 0, TAU); g.stroke();
    if (a.role === 'music') {
      // headphones instead of a hard hat
      g.strokeStyle = CYAN; g.beginPath(); g.arc(headX, -31, 6.6, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
      g.fillStyle = CYAN; g.fillRect(headX - 7.6, -33, 3, 5); g.fillRect(headX + 4.6, -33, 3, 5); g.strokeStyle = INK;
    } else {
      g.beginPath(); g.arc(0, -32.5, 5.8, Math.PI, 0); g.closePath(); g.fillStyle = HAT; g.fill(); g.stroke(); L(-7.5, -32.5, 8.5, -32.5);
    }

    // arms and whatever they are holding
    if (a.mode === 'flee') { const w = Math.sin(a.ph * 1.3) * 4; L(0, -23, -7, -34 + w); L(0, -23, 7, -35 - w); }
    else if (a.mode === 'alert' && a.wt >= 0) { L(0, -23, -9, -29); L(0, -23, 9, -29); }
    else if (j && j.type === 'carry' && !(working && a.placed)) { L(0, -23, -6, -40); L(0, -23, 6, -40); crate(-11, -55, 22, 15); }
    else if (j && j.type === 'color' && !working) { arm(a.ph, -1, amp); roller(now, j, false); }
    else if (j && j.type === 'egg' && !working) { arm(a.ph, -1, amp); L(0, -23, 6, -19); L(6, -19, 9, -22); g.restore(); egg(a.x + a.face * 10 * s, a.y + a.hop + bob * s - 21 * s, s, j.c2, 1); return; }
    else if (working) {
      switch (j.type) {
        case 'hammer': {
          const ang = -1.2 + (Math.sin(a.wt * 14) * 0.5 + 0.5) * 1.7;
          const hx = Math.cos(ang) * 9, hy = -23 + Math.sin(ang) * 9, ex = hx + Math.cos(ang) * 9, ey = hy + Math.sin(ang) * 9;
          L(0, -23, hx, hy); L(hx, hy, ex, ey);
          g.save(); g.translate(ex, ey); g.rotate(ang); g.strokeRect(-2, -4.5, 4, 9); g.restore();
          L(0, -23, -5, -15); break;
        }
        case 'paint': L(0, -23, 6, -17); L(0, -23, 4, -15); L(6, -17, 14, -2); g.strokeRect(11, -3.5, 9, 4.5); break;
        case 'measure': L(0, -23, 9, -19); L(0, -23, 8, -17); g.beginPath(); g.arc(11, -18, 3.4, 0, TAU); g.stroke(); break;
        case 'level': {
          L(0, -23, -7, -21); L(0, -23, 7, -21); g.strokeRect(-15, -25, 30, 5);
          g.fillStyle = CYAN; g.beginPath(); g.arc(Math.sin(now / 300) * 5, -22.5, 1.6, 0, TAU); g.fill(); break;
        }
        case 'sweep': L(0, -23, 5, -17); L(0, -23, 3, -14); L(1, -21, 15, -1); g.beginPath(); g.moveTo(11, 0); g.lineTo(21, 0); g.lineTo(17, -6); g.closePath(); g.stroke(); break;
        case 'carry': L(0, -23, 8, -12); L(0, -23, 9, -13); break;
        case 'laptop': {
          const tap = Math.sin(now / 60 + a.beat) > 0 ? 1 : 0;
          L(0, -23, 7, -16 - tap); L(0, -23, 8, -15 + tap);
          L(6, -13, 20, -13);
          g.fillStyle = 'rgba(126,231,255,0.25)'; g.beginPath(); g.moveTo(20, -13); g.lineTo(17, -24); g.lineTo(9, -24); g.lineTo(11, -13); g.closePath(); g.fill(); g.stroke();
          break;
        }
        case 'music': L(0, -23, -4, -32); L(-4, -32, headX - 6, -33); L(0, -23, 5, -15 + groove * 2); break;
        case 'color': roller(now, j, true); break;
        case 'egg': L(0, -23, 7, -12); L(0, -23, 6, -14); g.restore(); egg(a.x + a.face * 9 * s, a.y + a.hop + bob * s - 1 * s, s, j.c2, 1 - j.prog * 0.5); return;
      }
    } else { arm(a.ph, 1, amp); arm(a.ph, -1, amp); }
    g.restore();
  }

  // Paint roller loaded with the site's live colour scheme
  function roller(now, j, down) {
    if (down) { L(0, -23, 7, -14); L(0, -23, 6, -12); L(7, -14, 12, -3); }
    else { L(0, -23, 6, -28); L(6, -28, 8, -40); }
    const x = down ? 12 : 8, y = down ? -3 : -40;
    const gr = g.createLinearGradient(x - 6, 0, x + 6, 0); gr.addColorStop(0, j.c1); gr.addColorStop(1, j.c2);
    g.fillStyle = gr; g.beginPath(); g.roundRect(x - 6, y - 2.5, 12, 5, 2.5); g.fill(); g.stroke();
  }

  function drawDebris(d) {
    g.save(); g.translate(d.x, d.y); g.rotate(d.rot); if (d.kind !== 'pill') g.scale(d.s || S, d.s || S); g.globalAlpha = clamp(d.life / 0.6, 0, 1);
    g.strokeStyle = INK; g.lineWidth = 1.4;
    if (d.kind === 'pill') { g.beginPath(); g.roundRect(-d.w / 2, -d.h / 2, d.w, d.h, d.h / 2); g.stroke(); g.fillStyle = INK; g.font = `10px ${MONO}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(d.text, 0, 0.5); }
    else if (d.kind === 'crate') crate(-11, -8, 22, 15);
    else if (d.kind === 'hammer') { L(-8, 0, 8, 0); g.strokeRect(6, -4.5, 4, 9); }
    else if (d.kind === 'paint') { L(-8, 6, 6, -6); g.strokeRect(4, -9, 9, 4.5); }
    else if (d.kind === 'measure') { g.beginPath(); g.arc(0, 0, 4, 0, TAU); g.stroke(); L(4, 0, 12, 0); }
    else if (d.kind === 'level') g.strokeRect(-15, -2.5, 30, 5);
    else if (d.kind === 'laptop') { L(-8, 3, 8, 3); g.fillStyle = 'rgba(126,231,255,0.25)'; g.beginPath(); g.moveTo(8, 3); g.lineTo(5, -8); g.lineTo(-4, -8); g.lineTo(-2, 3); g.closePath(); g.fill(); g.stroke(); }
    else if (d.kind === 'music') { g.strokeStyle = CYAN; g.beginPath(); g.arc(0, 0, 6.6, Math.PI * 1.05, Math.PI * 1.95); g.stroke(); g.fillStyle = CYAN; g.fillRect(-7.6, -2, 3, 5); g.fillRect(4.6, -2, 3, 5); }
    else if (d.kind === 'color') { L(-8, 6, 0, -2); const gr = g.createLinearGradient(-6, 0, 6, 0); gr.addColorStop(0, d.c1); gr.addColorStop(1, d.c2); g.fillStyle = gr; g.beginPath(); g.roundRect(-6, -5, 12, 5, 2.5); g.fill(); g.stroke(); }
    else if (d.kind === 'egg') { g.restore(); egg(d.x, d.y, d.s || S, d.c2, clamp(d.life / 0.6, 0, 1)); return; }
    else if (d.kind === 'sweep') { L(-10, -8, 6, 8); g.beginPath(); g.moveTo(2, 10); g.lineTo(12, 10); g.lineTo(8, 4); g.closePath(); g.stroke(); }
    g.restore();
  }

  function label(text, ax, ay, opts) {
    const o = Object.assign({ size: 14, alarm: false, alpha: 1 }, opts);
    g.save(); g.globalAlpha = o.alpha; g.font = `${o.size}px ${HAND}`;
    const tw = g.measureText(text).width;
    let lx = ax + 14; if (lx + tw + 12 > W - 8) lx = ax - 14 - tw - 12;
    const ly = ay - 18;
    g.strokeStyle = o.alarm ? ALARM : INK_SOFT; g.lineWidth = 1; L(ax, ay, lx + (lx > ax ? 0 : tw + 12), ly + 4);
    if (o.alarm) { g.fillStyle = ALARM; g.beginPath(); g.roundRect(lx, ly - o.size, tw + 12, o.size + 8, 6); g.fill(); g.fillStyle = '#1b1405'; }
    else g.fillStyle = INK;
    g.textBaseline = 'alphabetic'; g.fillText(text, lx + 6, ly + 1);
    g.restore();
  }

  function drawTitleBlock() {
    const shown = commits.slice(0, W < 700 ? 1 : 3);
    const w = Math.min(330, W - 32), rows = 3 + shown.length, h = 18 * rows + 14;
    const x = W - w - 16, y = H - h - 16;
    g.save(); g.fillStyle = 'rgba(10,40,74,0.85)'; g.fillRect(x, y, w, h);
    g.strokeStyle = INK; g.lineWidth = 1.2; g.strokeRect(x, y, w, h);
    g.lineWidth = 1; g.strokeStyle = INK_FAINT;
    for (let r = 1; r < rows; r++) L(x, y + 7 + r * 18, x + w, y + 7 + r * 18);
    g.fillStyle = INK; g.font = `500 11px ${MONO}`; g.textBaseline = 'middle';
    const row = (r, a, b) => { g.fillText(a, x + 10, y + 16 + r * 18); if (b) { g.textAlign = 'right'; g.fillText(b, x + w - 10, y + 16 + r * 18); g.textAlign = 'left'; } };
    row(0, 'RABIATSADIQ.COM', 'SHEET 1 / 1');
    row(1, `DWG: ${page}`, 'DRAWN BY: NIGHT SHIFT');
    row(2, 'SCALE 1 : 1 (CSS px)', `REV ${shipped}`);
    g.fillStyle = CYAN; g.font = `11px ${MONO}`;
    shown.forEach((c, i) => row(3 + i, c.length > 42 ? c.slice(0, 41) + '…' : c));
    g.restore();
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    update(dt, now);
    if (mode === 'awake') return;
    // Parked: draw this last frame and stop, so an open tab costs nothing
    raf = mode === 'parked' ? 0 : requestAnimationFrame(frame);

    // The scan line sits at the bottom edge of what has turned into blueprint
    const scan = rv * (H + FEATHER);
    g.clearRect(0, 0, W, H);
    g.drawImage(paper, 0, 0, W, H);
    const jit = now < jitterUntil ? 1 : 0;
    // Each outline draws itself in as the scan line passes over it
    for (const t of targets) drawTarget(t, mode === 'opening' ? clamp((scan - FEATHER - t.y) / (t.h + 140), 0, 1) : 1, jit);
    for (const gh of ghosts) {
      g.save(); g.strokeStyle = CYAN; g.setLineDash([6, 5]); g.lineWidth = 1.2; g.strokeRect(gh.x, gh.y, gh.w, gh.h); g.setLineDash([]);
      g.fillStyle = CYAN; g.font = `14px ${HAND}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(gh.label, gh.x + gh.w / 2, gh.y + gh.h / 2); g.restore();
    }
    for (const m of eggs) { if (m.kind === 'stripe') stripe(m.x, m.y, m.w, m.c1, m.c2); else egg(m.x, m.y, m.s, m.c, 0.55); }
    for (const a of agents) drawJobFx(a);
    g.save(); g.strokeStyle = ALARM; g.lineWidth = 1.4;
    for (const s of sparks) { g.globalAlpha = clamp(s.life * 3, 0, 1); L(s.x, s.y, s.x - s.vx * 0.02, s.y - s.vy * 0.02); }
    g.restore();
    for (const d of debris) drawDebris(d);
    for (const a of agents) drawAgent(a, now);
    g.save(); g.textAlign = 'center';
    for (const f of floats) { g.globalAlpha = clamp(f.life, 0, 1) * 0.9; g.fillStyle = f.c; g.font = f.big ? `16px ${MONO}` : `10px ${MONO}`; g.fillText(f.text, f.x, f.y); }
    g.restore();
    for (const a of agents) {
      if (a.delay > 0) continue;
      if (a.mode === 'work' && a.job) label(a.job.note, a.x, a.y - (a.job.type === 'laptop' ? 34 : 40) * a.s, { alpha: clamp(a.wt / 0.3, 0, 1) });
      if ((a.mode === 'alert' && a.wt >= 0) || (a.mode === 'flee' && a.wt < 0.5)) {
        g.save(); g.fillStyle = ALARM; g.font = `700 20px ${MONO}`; g.textAlign = 'center'; g.fillText('!', a.x, a.y + a.hop - 44 * a.s); g.restore();
        if (a.say) label(a.say, a.x, a.y + a.hop - 40 * a.s, { alarm: true, size: 15 });
      }
    }
    drawTitleBlock();

    // Keep only what the scan has passed, with a soft edge so the page dissolves into it
    if (rv < 1) {
      g.save(); g.globalCompositeOperation = 'destination-in';
      const m = g.createLinearGradient(0, scan - FEATHER, 0, scan);
      m.addColorStop(0, '#000'); m.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = m; g.fillRect(0, 0, W, H);
      g.restore();
      const ly = scan - FEATHER;
      g.save(); g.strokeStyle = CYAN; g.lineWidth = 2; g.shadowColor = CYAN; g.shadowBlur = 14; L(0, ly, W, ly); g.restore();
      band.style.transform = `translateY(${ly}px)`;
      band.style.opacity = ly > -10 && ly < H ? '1' : '0';
    } else band.style.opacity = '0';
  }
})();
