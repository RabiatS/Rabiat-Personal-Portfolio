// Study Lab hub: reveal the subjects, show progress, and (look C) float the image by the pointer.
(() => {
  const root = document.documentElement;
  const look = (/[?&]look=([abc])/.exec(location.search) || [])[1] || 'a';
  root.dataset.look = look;
  const read = (k) => { try { return JSON.parse(localStorage.getItem(k) || '{}'); } catch { return {}; } };
  const set = (id, text) => { const el = document.getElementById(`prog-${id}`); if (el && text) el.textContent = text; };
  const start = () => {
    const tested = Object.keys(read('myo:stats')).length;
    if (tested) set('muscles', `${tested} of 63 muscles tried`);
    const elements = Object.keys(read('elements:stats')).filter((k) => /^z\d+$/.test(k)).length;
    if (elements) set('elements', `${elements} elements tried`);
    for (const id of ['ml', 'audio', 'circuits', 'vr', 'design', 'physics', 'bio', 'anatomy', 'light', 'crna']) {
      const d = read(`${id}:done`);
      const n = Array.isArray(d) ? d.length : 0;
      if (n) set(id, `${n} chapter${n === 1 ? '' : 's'} done`);
    }
    const grid = document.querySelector('.st-grid');
    if (!grid) return;
    requestAnimationFrame(() => grid.classList.add('st-ready'));
    if (look !== 'c' || !matchMedia('(hover: hover)').matches) return;
    const float = document.createElement('div');
    float.className = 'st-float'; float.setAttribute('aria-hidden', 'true');
    const img = document.createElement('img'); img.alt = ''; float.appendChild(img);
    document.body.appendChild(float);
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let x = 0, y = 0, tx = 0, ty = 0, raf = 0;
    const loop = () => { x += (tx - x) * (reduce ? 1 : 0.18); y += (ty - y) * (reduce ? 1 : 0.18); float.style.transform = `translate3d(${x}px, ${y}px, 0)`; raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.5 ? requestAnimationFrame(loop) : 0; };
    const place = (e) => { tx = Math.min(innerWidth - 340, e.clientX + 24); ty = Math.min(innerHeight - 220, Math.max(16, e.clientY - 100)); if (!raf) raf = requestAnimationFrame(loop); };
    grid.querySelectorAll('.st-card').forEach((card) => {
      const src = card.querySelector('img');
      card.addEventListener('pointerenter', (e) => { img.src = src.currentSrc || src.src; if (!float.classList.contains('on')) { x = tx = Math.min(innerWidth - 340, e.clientX + 24); y = ty = Math.min(innerHeight - 220, Math.max(16, e.clientY - 100)); } float.classList.add('on'); place(e); });
      card.addEventListener('pointermove', place);
      card.addEventListener('pointerleave', () => float.classList.remove('on'));
    });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
