// Landing glitch: the page boots in with a cyberpunk signal glitch, settles, glitches once more, then stays clean.
// Plays once per tab session; add ?glitch to the URL to replay it.
(function () {
  const root = document.documentElement;
  if (!root.classList.contains('gl-boot')) return;

  const css = `
  html.gl-run, html.gl-run body { overflow: hidden !important; }
  html.gl-run body { height: 100vh; }
  html.gl-run body.gl-rgb { filter: url(#gl-rgb); }
  .gl-layer { position: fixed; inset: 0; z-index: 2147483000; pointer-events: none; }
  .gl-black { background: #000; transition: opacity .12s steps(3); }
  .gl-scan { background: repeating-linear-gradient(0deg, rgba(0,0,0,.28) 0 1px, transparent 1px 3px); mix-blend-mode: multiply; }
  .gl-bar { position: absolute; left: 0; right: 0; backdrop-filter: invert(1) hue-rotate(160deg) saturate(3); -webkit-backdrop-filter: invert(1) hue-rotate(160deg) saturate(3); }
  .gl-bar.c { background: rgba(0,240,255,.16); mix-blend-mode: screen; backdrop-filter: none; -webkit-backdrop-filter: none; }
  .gl-hud { position: absolute; font: 600 11px/1.5 ui-monospace, 'JetBrains Mono', Menlo, monospace; letter-spacing: .14em; text-transform: uppercase; color: #00f0ff; text-shadow: 2px 0 #ff2a6d; }
  .gl-hud.tl { top: 18px; left: 20px; } .gl-hud.br { bottom: 18px; right: 20px; color: #ff2a6d; text-shadow: -2px 0 #00f0ff; }
  `;
  const style = document.createElement('style'); style.textContent = css; document.head.appendChild(style);

  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.style.position = 'absolute';
  svg.innerHTML = `<filter id="gl-rgb" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB">
    <feColorMatrix in="SourceGraphic" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r"/><feOffset in="r" dx="6" dy="0" result="r2"/>
    <feColorMatrix in="SourceGraphic" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g"/>
    <feColorMatrix in="SourceGraphic" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b"/><feOffset in="b" dx="-6" dy="0" result="b2"/>
    <feBlend mode="screen" in="r2" in2="g" result="rg"/><feBlend mode="screen" in="rg" in2="b2"/></filter>`;
  document.body.appendChild(svg);
  const offR = svg.querySelector('feOffset[in="r"]'); const offB = svg.querySelector('feOffset[in="b"]');

  const layer = (cls) => { const d = document.createElement('div'); d.className = `gl-layer ${cls}`; document.body.appendChild(d); return d; };
  const black = layer('gl-black'); const scan = layer('gl-scan'); const fx = layer('');
  const hudA = document.createElement('div'); hudA.className = 'gl-hud tl'; hudA.textContent = 'rabiat.os // boot';
  const hudB = document.createElement('div'); hudB.className = 'gl-hud br'; hudB.textContent = 'signal 73%';
  fx.append(hudA, hudB);
  root.classList.add('gl-run'); root.classList.remove('gl-boot');

  const body = document.body; const R = (a, b) => a + Math.random() * (b - a);
  let tick = 0; let done = false;
  function frame(power) {
    if (done) return;
    tick++;
    const dx = Math.round(R(2, 14) * power) * (Math.random() < 0.5 ? -1 : 1);
    offR.setAttribute('dx', dx); offB.setAttribute('dx', -dx); offR.setAttribute('dy', Math.round(R(-2, 2) * power));
    body.classList.add('gl-rgb');
    body.style.transform = Math.random() < 0.55 * power ? `translate(${R(-14, 14) * power}px, ${R(-4, 4) * power}px) skewX(${R(-3, 3) * power}deg)` : '';
    const cut = Math.random() < 0.35 * power;
    body.style.clipPath = cut ? `inset(${R(0, 40)}% 0 ${R(0, 40)}% 0)` : '';
    fx.querySelectorAll('.gl-bar').forEach((b) => b.remove());
    const n = Math.round(R(1, 6) * power);
    for (let i = 0; i < n; i++) {
      const b = document.createElement('div'); b.className = Math.random() < 0.5 ? 'gl-bar' : 'gl-bar c';
      b.style.top = `${R(0, 96)}%`; b.style.height = `${R(0.4, 7)}%`;
      b.style.transform = `translateX(${R(-6, 6)}%)`; fx.appendChild(b);
    }
    hudA.style.opacity = hudB.style.opacity = Math.random() < 0.8 ? 1 : 0;
    hudB.textContent = `signal ${Math.min(99, Math.round(40 + tick * 3.2))}%`;
  }
  function clean() {
    body.classList.remove('gl-rgb'); body.style.transform = ''; body.style.clipPath = '';
    fx.querySelectorAll('.gl-bar').forEach((b) => b.remove()); hudA.style.opacity = hudB.style.opacity = 0;
  }
  let timer = 0;
  function burst(ms, power) {
    return new Promise((res) => {
      const end = performance.now() + ms;
      (function step() { if (done || performance.now() > end) { clean(); res(); return; } frame(power); timer = setTimeout(step, R(40, 90)); })();
    });
  }
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  function finish() {
    if (done) return; done = true;
    clearTimeout(timer); clean();
    [black, scan, fx, svg, style].forEach((n) => n.remove());
    root.classList.remove('gl-run', 'gl-boot');
  }

  (async () => {
    hudA.style.opacity = 1;
    await wait(220);
    black.style.opacity = '0';
    await burst(650, 1);          // boot glitch
    await wait(520);              // clean signal
    hudA.textContent = 'rabiat.os // resync'; scan.style.opacity = '0.5';
    await burst(300, 0.7);        // glitch back
    await wait(90);
    await burst(110, 0.4);        // last flicker
    finish();
  })();
  setTimeout(finish, 4000);       // failsafe
})();
