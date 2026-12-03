// Landing power-on: the page switches on like a display, flickers like a bulb catching with a few
// sparks off the headset, a scan line sweeps it, then one short flicker back before it settles.
// Plays once per tab session; add ?glitch to the URL to replay it.
(function () {
  const root = document.documentElement;
  if (!root.classList.contains('gl-boot')) return;

  const style = document.createElement('style');
  style.textContent = `
  html.gl-run, html.gl-run body { overflow: hidden !important; }
  html.gl-run body { height: 100vh; }
  .gl-fx { position: fixed; inset: 0; z-index: 2147483000; pointer-events: none; }
  .gl-scan { position: fixed; left: 0; right: 0; height: 90px; z-index: 2147482999; pointer-events: none; opacity: 0;
    background: linear-gradient(to bottom, transparent, rgba(255,255,255,.05) 45%, rgba(255,255,255,.55) 50%, rgba(255,255,255,.05) 55%, transparent);
    -webkit-backdrop-filter: brightness(1.5) saturate(1.6); backdrop-filter: brightness(1.5) saturate(1.6); }`;
  document.head.appendChild(style);

  const cv = document.createElement('canvas'); cv.className = 'gl-fx'; document.body.appendChild(cv);
  const scan = document.createElement('div'); scan.className = 'gl-scan'; document.body.appendChild(scan);
  const g = cv.getContext('2d');
  const dpr = Math.min(2, devicePixelRatio || 1);
  let W = 0, H = 0;
  function size() { W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); }
  size(); addEventListener('resize', size);

  const accent = (getComputedStyle(root).getPropertyValue('--accent') || '').trim() || '#9be7ff';
  root.classList.add('gl-run'); root.classList.remove('gl-boot');
  const body = document.body;
  body.style.clipPath = 'inset(50% 0 50% 0)';

  // Sparks: short bright streaks thrown out with gravity, like a filament catching
  const sparks = [];
  function burst(x, y, n, speed) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2; const v = speed * (0.35 + Math.random() * 0.9);
      sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.25, life: 0, max: 0.16 + Math.random() * 0.34, w: 0.8 + Math.random() * 1.1 });
    }
  }
  function headset() {
    const el = document.getElementById('vrEye'); const r = el && el.getBoundingClientRect();
    return r && r.width ? { x: r.left + r.width / 2, y: r.top + r.height * 0.48 } : { x: W / 2, y: H * 0.35 };
  }

  // Bulb flicker: brightness keyframes [time ms, brightness]
  const flick = [[0, 1.7], [70, 0.25], [120, 1.35], [210, 0.4], [250, 1.15], [330, 0.75], [380, 1]];
  const flickBack = [[0, 0.3], [50, 1.4], [110, 0.55], [150, 1.1], [220, 1]];
  const sample = (k, t) => { let v = k[k.length - 1][1]; for (let i = 0; i < k.length - 1; i++) if (t >= k[i][0] && t < k[i + 1][0]) { v = k[i][1]; break; } return v; };

  const T = { dot: 0, line: 160, open: 420, flick: 680, scan: 1080, back: 1900, end: 2250 };
  let t0 = 0, last = 0, done = false, fired = {};
  const once = (k, fn) => { if (!fired[k]) { fired[k] = 1; fn(); } };
  const ease = (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);

  function frame(now) {
    if (done) return;
    if (!t0) { t0 = now; last = now; }
    const t = now - t0; const dt = Math.min(0.05, (now - last) / 1000); last = now;
    g.clearRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
    const cx = W / 2, cy = H / 2;

    // 1. Black screen, a filament dot flickering awake
    if (t < T.open) { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); }
    g.globalCompositeOperation = 'lighter';
    if (t < T.line) {
      const on = Math.random() < 0.7 ? 1 : 0.2;
      glow(cx, cy, 3, 26 * on, `rgba(255,255,255,${0.9 * on})`);
    }
    // 2. The dot stretches into a line of light across the screen
    if (t >= T.line && t < T.open + 120) {
      once('ignite', () => burst(cx, cy, 18, 560));
      const p = ease((t - T.line) / (T.open - T.line));
      const w = W * p; const fade = t > T.open ? 1 - (t - T.open) / 120 : 1;
      const lg = g.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0);
      lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(0.5, `rgba(255,255,255,${fade})`); lg.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = lg; g.fillRect(cx - w / 2, cy - 1.5, w, 3);
      g.globalAlpha = 0.35 * fade; g.fillRect(cx - w / 2, cy - 10, w, 20); g.globalAlpha = 1;
    }
    // 3. The line opens into the page
    if (t >= T.open) {
      const p = ease((t - T.open) / 240);
      const inset = 50 * (1 - p);
      body.style.clipPath = p >= 1 ? '' : `inset(${inset}% 0 ${inset}% 0)`;
    }
    // 4. Bulb catches: brightness flicker with sparks off the headset
    let b = 1;
    if (t >= T.flick && t < T.scan) {
      const ft = t - T.flick; b = sample(flick, ft);
      once('s1', () => { const h = headset(); burst(h.x, h.y, 14, 420); });
      if (ft > 120) once('s2', () => { const h = headset(); burst(h.x, h.y, 8, 340); });
    }
    // 5. A clean scan line sweeps down
    if (t >= T.scan && t < T.scan + 520) {
      const p = (t - T.scan) / 520; scan.style.opacity = String(Math.sin(p * Math.PI) * 0.9 + 0.1);
      scan.style.top = `${-90 + (H + 180) * ease(p)}px`;
    } else scan.style.opacity = '0';
    // 6. One short flicker back, a last little spark
    if (t >= T.back && t < T.end) {
      b = sample(flickBack, t - T.back);
      once('s3', () => { const h = headset(); burst(h.x, h.y, 7, 300); });
    }
    body.style.filter = b === 1 ? '' : `brightness(${b})`;

    // Sparks
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i]; s.life += dt; if (s.life > s.max) { sparks.splice(i, 1); continue; }
      s.vy += 1400 * dt; s.vx *= 0.985;
      const x2 = s.x + s.vx * dt; const y2 = s.y + s.vy * dt;
      const a = 1 - s.life / s.max;
      g.strokeStyle = `rgba(255,255,255,${a})`; g.lineWidth = s.w; g.lineCap = 'round';
      g.beginPath(); g.moveTo(s.x - s.vx * 0.012, s.y - s.vy * 0.012); g.lineTo(x2, y2); g.stroke();
      g.globalAlpha = a * 0.5; g.strokeStyle = accent; g.lineWidth = s.w * 3; g.stroke(); g.globalAlpha = 1;
      s.x = x2; s.y = y2;
    }

    if (t > T.end && !sparks.length) { finish(); return; }
    requestAnimationFrame(frame);
  }
  function glow(x, y, r, R, col) {
    const rg = g.createRadialGradient(x, y, 0, x, y, R || 1); rg.addColorStop(0, col); rg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = rg; g.beginPath(); g.arc(x, y, R || 1, 0, Math.PI * 2); g.fill();
    g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  function finish() {
    if (done) return; done = true;
    body.style.clipPath = ''; body.style.filter = '';
    [cv, scan, style].forEach((n) => n.remove()); removeEventListener('resize', size);
    root.classList.remove('gl-run', 'gl-boot');
  }
  requestAnimationFrame(frame);
  setTimeout(finish, 4500); // failsafe
})();
