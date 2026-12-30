// Lab: one continuous grid instead of a row per month. Each card's colour tile shows
// what the card already says (its focus and its month), nothing added.
(function () {
  const models = document.getElementById('models');
  const secs = [...document.querySelectorAll('.lab-month')];
  if (!secs.length) return;
  const wall = document.createElement('div'); wall.className = 'lab-wall';
  secs[0].parentNode.insertBefore(wall, secs[0]);
  secs.filter((s) => !models || !models.contains(s)).forEach((s) => wall.appendChild(s));
  if (models) wall.appendChild(models);
  secs.forEach((sec) => {
    const label = (sec.querySelector('.lab-month-h') || {}).textContent || '';
    sec.querySelectorAll('.lab-card').forEach((c) => {
      if (c.querySelector('.lab-tile')) return;
      const meta = (c.querySelector('.lab-meta') || {}).textContent || '';
      const focus = meta.split('·').slice(1).join('·').trim() || c.dataset.kind || '';
      const t = document.createElement('div'); t.className = 'lab-tile'; t.setAttribute('aria-hidden', 'true');
      const s = document.createElement('small'); s.textContent = c.classList.contains('lab-watch') ? label.trim() + ' · Too big to run here' : label.trim();
      if (c.querySelector('.preview-media')) {
        c.querySelector('.preview-media').insertAdjacentElement('afterend', Object.assign(document.createElement('p'), { className: 'lab-when', textContent: label.trim() }));
        return;
      }
      const b = document.createElement('b'); b.textContent = focus; t.append(b, s); c.prepend(t);
    });
  });
})();
