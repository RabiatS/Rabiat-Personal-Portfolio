/* Preview only: headset moods with their proposed triggers, plus buttons to try each one. */
(function () {
  const M = (m, ms) => window.vrMood && window.vrMood(m, ms);
  const MOODS = [
    ['sleepy', 'Sleepy', 'Nobody moves for 12 seconds. Wakes up surprised.'],
    ['surprised', 'Surprised', 'A fast scroll flick.'],
    ['love', 'Love', 'Pointing at Contact or an email link.'],
    ['curious', 'Curious', 'Resting the pointer on the headset.'],
    ['wink', 'Wink', 'Coming back to this tab.'],
    ['dizzy', 'Dizzy', 'While the earthquake is down.'],
  ];
  // Triggers
  let idle = 0, asleep = false;
  const wake = () => { idle = 0; if (asleep) { asleep = false; M('surprised', 800); } };
  ['pointermove', 'keydown', 'scroll', 'touchstart'].forEach((e) => addEventListener(e, wake, { passive: true }));
  setInterval(() => { if (++idle >= 12 && !document.hidden && scrollY < innerHeight * 0.5) { asleep = true; M('sleepy', 1500); } }, 1000);
  let lastY = scrollY, lastT = performance.now();
  addEventListener('scroll', () => { const t = performance.now(), v = Math.abs(scrollY - lastY) / Math.max(1, t - lastT) * 1000; lastY = scrollY; lastT = t; if (v > 3000 && scrollY < innerHeight) M('surprised', 900); }, { passive: true });
  document.querySelectorAll('a[href*="contact"], a[href^="mailto:"]').forEach((a) => { a.addEventListener('pointerenter', () => M('love', 60000)); a.addEventListener('pointerleave', () => M(null)); });
  let near = 0; addEventListener('pointermove', (e) => { const b = window.vrBox && window.vrBox(); const inB = b && e.clientX > b.left && e.clientX < b.right && e.clientY > b.top && e.clientY < b.bottom; if (inB) { if (!near) near = setTimeout(() => M('curious', 60000), 900); } else if (near) { clearTimeout(near); near = 0; M(null); } }, { passive: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) M('wink', 1300); });
  new MutationObserver(() => { if (document.querySelector('.qk-grab')) M('dizzy', 60000); else if (window.__dz) M(null); window.__dz = !!document.querySelector('.qk-grab'); }).observe(document.body, { childList: true });
  // Try-it strip
  const css = document.createElement('style');
  css.textContent = `.mood-strip{position:fixed;left:16px;bottom:16px;z-index:9000;max-width:min(560px,calc(100vw - 32px));padding:14px 16px;border-radius:20px;background:rgba(255,255,255,.62);border:1px solid rgba(255,255,255,.8);-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px);box-shadow:0 24px 60px rgba(42,36,51,.14);font:500 13px/1.4 Urbanist,system-ui,sans-serif;color:#1c1b22}
  html.dark .mood-strip{background:rgba(22,20,32,.7);border-color:rgba(255,255,255,.14);color:#f2f3f7}
  .mood-strip b{display:block;font-weight:600;margin-bottom:8px}.mood-strip .row{display:flex;flex-wrap:wrap;gap:6px}
  .mood-strip button{font:inherit;padding:7px 12px;border-radius:999px;border:1px solid currentColor;border-color:color-mix(in oklab,currentColor 25%,transparent);background:transparent;color:inherit;cursor:pointer;white-space:nowrap}
  .mood-strip button[aria-pressed=true]{background:color-mix(in oklab,currentColor 12%,transparent)}.mood-strip p{margin:8px 0 0;opacity:.75;min-height:1.4em}`;
  document.head.append(css);
  const el = document.createElement('aside'); el.className = 'mood-strip'; el.setAttribute('aria-label', 'Headset moods preview');
  el.innerHTML = '<b>Headset moods (preview)</b><div class="row"></div><p>Tap one to see it. Each also happens by itself, as described.</p>';
  const row = el.querySelector('.row'), note = el.querySelector('p');
  for (const [id, label, when] of MOODS) {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = label;
    b.addEventListener('click', () => { row.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); note.textContent = 'Happens when: ' + when; if (scrollY > 40) scrollTo({ top: 0, behavior: 'smooth' }); M(id, 3500); });
    row.append(b);
  }
  document.body.append(el);
})();
