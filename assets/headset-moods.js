/* Headset moods: the homepage headset reacts to what you do (sleepy, surprised, love, curious, wink, dizzy). */
(function () {
  if (!document.getElementById('vrHeadset')) return;
  const M = (m, ms) => window.vrMood && window.vrMood(m, ms);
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
})();
