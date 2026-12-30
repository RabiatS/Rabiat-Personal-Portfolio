// Easter eggs. Each egg calls window.rkEgg(id) the first time it is found.
// Nothing pops up: the "©" in the footer gives a small glint, and clicking it
// opens the tally. Pages without this file (404, planner) write the same key directly.
(function () {
  const KEY = 'eggs:found';
  const EGGS = [
    { id: 'signal', name: 'Signal Lab', hint: 'Type the word for making things.' },
    { id: 'rainbow', name: 'Party mode', hint: 'Some buttons reward patience.' },
    { id: 'ai-me', name: 'AI me', hint: 'The footer has a double life.' },
    { id: 'quake', name: 'Earthquake', hint: 'Say my name, again and again.' },
    { id: 'konami', name: 'Konami code', hint: 'Up, up, down, down...' },
    { id: 'headset', name: 'Put it on', hint: 'Someone in the hero is watching you.' },
    { id: 'planner', name: 'Agent codes', hint: 'The planner knows a few passwords.' },
    { id: 'lost', name: 'Lost in space', hint: 'Go somewhere that does not exist.' },
    { id: 'dont-click', name: 'Do not click', hint: 'Do the one thing you are told not to.' },
    { id: 'night-shift', name: 'Night shift', hint: 'Leave the page alone for a while.' },
  ];
  const read = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
  const write = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} };

  const css = document.createElement('style');
  css.textContent = `
    .egg-c { all: unset; cursor: default; position: relative; border-radius: 4px; }
    .egg-c:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
    .egg-c.glint { animation: eggGlint 1.6s ease 2; }
    @keyframes eggGlint { 50% { text-shadow: 0 0 10px var(--accent, #ec4899), 0 0 2px #fff; } }
    .egg-card { position: absolute; left: 0; bottom: calc(100% + 12px); z-index: 70; width: min(300px, 86vw); padding: 16px 18px; border-radius: 20px; text-align: left;
      font: 500 14px/1.45 inherit; font-family: inherit; color: var(--ink, var(--lum-ink, #1c1b22));
      background: var(--glass-strong, var(--lum-glass-strong, rgba(255,255,255,.86))); border: 1px solid var(--edge, var(--lum-edge, rgba(255,255,255,.75)));
      -webkit-backdrop-filter: blur(24px) saturate(1.4); backdrop-filter: blur(24px) saturate(1.4); box-shadow: 0 24px 60px rgb(20 16 30 / .2); }
    .dark .egg-card { background: rgb(30 26 40 / .9); }
    .egg-card strong { display: flex; justify-content: space-between; font-weight: 600; font-size: 15px; }
    .egg-dots { display: flex; gap: 5px; margin: 8px 0 10px; }
    .egg-dots i { width: 9px; height: 12px; border-radius: 50% 50% 46% 46% / 60% 60% 40% 40%; background: color-mix(in oklab, currentColor 20%, transparent); }
    .egg-dots i.on { background: linear-gradient(160deg, #fff, var(--accent, #ec4899)); }
    .egg-card ul { margin: 0; padding: 0; list-style: none; display: grid; gap: 4px; font-size: 13px; }
    .egg-card li.off { opacity: .75; font-style: italic; }
    @media (prefers-reduced-motion: reduce) { .egg-c.glint { animation: none; } }
  `;
  document.head.appendChild(css);

  let btn = null; let card = null;
  function paint() {
    if (!card) return;
    const found = read(); const n = EGGS.filter((e) => found.includes(e.id)).length;
    card.innerHTML = `<strong><span>Easter eggs</span><span>${n} of ${EGGS.length}</span></strong>`
      + `<div class="egg-dots" aria-hidden="true">${EGGS.map((e) => `<i class="${found.includes(e.id) ? 'on' : ''}"></i>`).join('')}</div>`
      + `<ul>${EGGS.map((e) => found.includes(e.id) ? `<li>● ${e.name}</li>` : `<li class="off">○ ${e.hint}</li>`).join('')}</ul>`;
  }
  function mount() {
    // The "©" in the footer becomes the way in.
    const p = [...document.querySelectorAll('footer p')].find((x) => x.firstChild && x.firstChild.nodeType === 3 && x.firstChild.textContent.trim().startsWith('©'));
    if (!p || p.querySelector('.egg-c')) return;
    p.style.position = 'relative';
    p.firstChild.textContent = p.firstChild.textContent.replace('©', '');
    btn = document.createElement('button'); btn.type = 'button'; btn.className = 'egg-c'; btn.textContent = '©';
    btn.setAttribute('aria-label', 'Copyright'); btn.setAttribute('aria-expanded', 'false');
    card = document.createElement('div'); card.className = 'egg-card'; card.hidden = true; card.setAttribute('role', 'status');
    p.prepend(btn, card);
    const set = (o) => { card.hidden = !o; btn.setAttribute('aria-expanded', String(o)); if (o) paint(); };
    btn.addEventListener('click', (e) => { e.stopPropagation(); set(card.hidden); });
    document.addEventListener('click', (e) => { if (!card.hidden && !card.contains(e.target)) set(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !card.hidden) { set(false); btn.focus(); } });
  }

  window.rkEgg = function (id) {
    const egg = EGGS.find((e) => e.id === id); if (!egg) return;
    const found = read(); if (found.includes(id)) return;
    found.push(id); write(found); paint();
    if (btn) { btn.classList.remove('glint'); void btn.offsetWidth; btn.classList.add('glint'); }
  };
  document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('.contact-joke')) window.rkEgg('dont-click'); }, true);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();
