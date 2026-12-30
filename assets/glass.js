// Glass slider: Clear to Frosted, saved as 'glassLevel' (0-100, default 50), the same key as before.
(function () {
  const root = document.documentElement;
  const KEY = 'glassLevel';
  const read = () => {
    let v = null; try { v = localStorage.getItem(KEY); } catch (e) {}
    const legacy = { clear: 0, default: 50, frosted: 100 };
    if (v in legacy) return legacy[v];
    const n = parseInt(v, 10); return Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : 50;
  };
  const describe = (v) => (v < 20 ? 'Clear' : v < 45 ? 'Light' : v < 70 ? 'Default' : v < 88 ? 'Frosted' : 'Heavy frost');
  // Inner pages also have the original liquid-glass lens; it follows the same slider.
  const apply = (v) => { root.style.setProperty('--g', (v / 100).toFixed(2)); if (window.applyGlassLevel) window.applyGlassLevel(v); };
  apply(read());
  function mount() {
    apply(read());
    const host = document.querySelector('.bar .ctrl, .header .header-controls');
    if (!host || host.querySelector('.glass-ctl')) return;
    const wrap = document.createElement('div'); wrap.className = 'glass-ctl';
    const v0 = read();
    wrap.innerHTML = '<button type="button" class="glass-btn" aria-label="Glass" aria-expanded="false" aria-controls="glassPop" title="Glass">'
      + '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 15.5 15.5 8M11 17 17 11" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" opacity=".55"/></svg></button>'
      + '<div class="glass-pop" id="glassPop" role="dialog" aria-label="Glass" hidden><label for="glassRange">Glass <output id="glassOut"></output></label>'
      + '<input id="glassRange" type="range" min="0" max="100" step="1"><div class="scale" aria-hidden="true"><span>Clear</span><span>Frosted</span></div></div>';
    const btn = wrap.querySelector('.glass-btn'); const pop = wrap.querySelector('.glass-pop');
    const range = wrap.querySelector('input'); const out = wrap.querySelector('output');
    const show = (v) => { out.textContent = describe(v); range.setAttribute('aria-valuetext', describe(v)); };
    range.value = v0; show(v0);
    range.addEventListener('input', () => { const v = +range.value; apply(v); show(v); try { localStorage.setItem(KEY, String(v)); } catch (e) {} });
    let t = 0;
    const open = (o) => {
      clearTimeout(t); btn.setAttribute('aria-expanded', String(o));
      if (o) { pop.hidden = false; void pop.offsetWidth; pop.dataset.open = 'true'; range.focus(); }
      else { pop.dataset.open = 'false'; t = setTimeout(() => { pop.hidden = true; }, 300); }
    };
    btn.addEventListener('click', () => open(pop.dataset.open !== 'true'));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && pop.dataset.open === 'true') { open(false); btn.focus(); } });
    document.addEventListener('pointerdown', (e) => { if (pop.dataset.open === 'true' && !wrap.contains(e.target)) open(false); });
    // Sit beside the colour button, before dark mode.
    const before = host.querySelector('#themeBtn, #themeToggle');
    host.insertBefore(wrap, before || null);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();
