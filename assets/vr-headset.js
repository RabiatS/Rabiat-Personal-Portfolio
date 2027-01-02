// 3D VR headset in the home hero. It turns to follow the cursor (or phone tilt), blinks,
// squints when you hover a button, and "puts itself on" when clicked, then opens vr.html.
// Colours follow the site theme (--primary / --accent), so it changes with the palette button.
// Uses the same three.js build as the builder cube, so the browser loads it once.
// If WebGL is missing the CSS headset already in the markup stays visible.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const host = document.getElementById('vrEye');
const canvas = document.getElementById('vrHeadset');
if (host && canvas) init();

function init() {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  } catch { return; }
  host.classList.add('vr-eye--3d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1.8, 0.1, 50);
  const CAM_Z = 5.9;
  camera.position.set(0, 0.1, CAM_Z);

  // ---------- Theme ----------
  const parse = (str, fb) => { const c = new THREE.Color(); try { const s = (str || '').trim(); if (!s) return c.set(fb); c.setStyle(s); return c; } catch { return c.set(fb); } };
  const theme = { primary: new THREE.Color('#7c3aed'), accent: new THREE.Color('#ec4899'), dark: true, rainbow: false };
  function readTheme() {
    const cs = getComputedStyle(document.documentElement);
    theme.primary.copy(parse(cs.getPropertyValue('--primary'), '#7c3aed'));
    theme.accent.copy(parse(cs.getPropertyValue('--accent'), '#ec4899'));
    theme.dark = document.documentElement.classList.contains('dark') || matchMedia('(prefers-color-scheme: dark)').matches && !document.documentElement.classList.contains('light');
    theme.rainbow = document.documentElement.classList.contains('rainbow-mode') || host.classList.contains('rainbow-vr-temp');
  }
  readTheme();

  // ---------- Environment for reflections, repainted when the theme changes ----------
  const envC = document.createElement('canvas'); envC.width = 256; envC.height = 128;
  const pmrem = new THREE.PMREMGenerator(renderer);
  let envRT = null;
  function paintEnv(p, a) {
    const g = envC.getContext('2d');
    const grd = g.createLinearGradient(0, 0, 0, 128);
    grd.addColorStop(0, '#1d1236'); grd.addColorStop(0.55, '#2a1440'); grd.addColorStop(1, '#07040d');
    g.fillStyle = grd; g.fillRect(0, 0, 256, 128);
    const blob = (x, y, r, col) => { const rg = g.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, col); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(0, 0, 256, 128); };
    blob(60, 34, 48, 'rgba(255,255,255,.95)');
    blob(130, 20, 30, 'rgba(255,255,255,.7)');
    blob(190, 30, 60, `#${a.getHexString()}`);
    blob(30, 80, 60, `#${p.getHexString()}`);
    blob(225, 92, 40, `#${p.clone().lerp(a, 0.5).getHexString()}`);
    const tex = new THREE.CanvasTexture(envC);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    const rt = pmrem.fromEquirectangular(tex);
    tex.dispose();
    if (envRT) envRT.dispose();
    envRT = rt; scene.environment = rt.texture;
  }

  // ---------- Model ----------
  function rrect(w, h, r) {
    const s = new THREE.Shape(); const x = -w / 2; const y = -h / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r);
    s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
  }
  const wrap = (geo, k, dz = 0) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, p.getZ(i) + dz - x * x * k); } geo.computeVertexNormals(); return geo; };
  const head = new THREE.Group(); scene.add(head);

  const shellMat = new THREE.MeshPhysicalMaterial({ color: 0x241a38, roughness: 0.42, metalness: 0.1, clearcoat: 0.45, clearcoatRoughness: 0.45, sheen: 0.7, sheenRoughness: 0.5 });
  const shellGeo = new THREE.ExtrudeGeometry(rrect(3.0, 1.55, 0.62), { depth: 0.9, bevelEnabled: true, bevelThickness: 0.22, bevelSize: 0.2, bevelSegments: 8, curveSegments: 20 });
  shellGeo.translate(0, 0, -0.9);
  head.add(new THREE.Mesh(wrap(shellGeo, 0.12), shellMat));

  const visorGeo = new THREE.ExtrudeGeometry(rrect(2.78, 1.36, 0.55), { depth: 0.04, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 6, curveSegments: 20 });
  head.add(new THREE.Mesh(wrap(visorGeo, 0.12, 0.2), new THREE.MeshPhysicalMaterial({ color: 0x05030c, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.6, transparent: true, opacity: 0.88, depthWrite: false })));

  // Outward eye display behind the glass, redrawn each frame
  const eyeC = document.createElement('canvas'); eyeC.width = 512; eyeC.height = 256;
  const eg = eyeC.getContext('2d');
  const eyeTex = new THREE.CanvasTexture(eyeC); eyeTex.colorSpace = THREE.SRGBColorSpace;
  // The eye screen sits just in front of the visor glass (front face at z 0.29), so the shell never cuts it off
  const screen = new THREE.Mesh(wrap(new THREE.PlaneGeometry(2.5, 1.2, 32, 1), 0.12, 0.305), new THREE.MeshBasicMaterial({ map: eyeTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  screen.renderOrder = 2;
  head.add(screen);

  const strapMat = new THREE.MeshStandardMaterial({ color: 0x3a2a55, roughness: 0.85 });
  const strapCurve = new THREE.CatmullRomCurve3([[-1.62, 0, -0.6], [-1.9, 0.05, -1.6], [-1.2, 0.1, -2.6], [0, 0.12, -2.95], [1.2, 0.1, -2.6], [1.9, 0.05, -1.6], [1.62, 0, -0.6]].map((v) => new THREE.Vector3(...v)));
  const strap = new THREE.Mesh(new THREE.TubeGeometry(strapCurve, 64, 0.16, 10, false), strapMat);
  strap.scale.y = 1.6; head.add(strap);
  const cushion = new THREE.Mesh(new THREE.ExtrudeGeometry(rrect(2.7, 1.25, 0.5), { depth: 0.25, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 4 }), new THREE.MeshStandardMaterial({ color: 0x120c1c, roughness: 1 }));
  cushion.position.z = -1.35; head.add(cushion);
  const bar = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.42, 4, 10), new THREE.MeshBasicMaterial({ color: 0xec4899 }));
  bar.rotation.z = Math.PI / 2; bar.position.set(0, 0.72, 0.18); head.add(bar);

  const hemi = new THREE.HemisphereLight(0xb9a6ff, 0x1a0b25, 0.7); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(-3, 4, 5); scene.add(key);
  const rimA = new THREE.DirectionalLight(0xec4899, 2.5); rimA.position.set(4, 1, -3); scene.add(rimA);
  const rimP = new THREE.DirectionalLight(0x7c3aed, 2.0); rimP.position.set(-4, -1, -2); scene.add(rimP);

  // Apply the theme to materials and lights
  const tmp = new THREE.Color();
  let themeKey = '';
  function applyTheme(t) {
    let p = theme.primary.clone(); let a = theme.accent.clone();
    if (theme.rainbow) { p.setHSL((t * 0.12) % 1, 0.8, 0.55); a.setHSL((t * 0.12 + 0.35) % 1, 0.85, 0.6); }
    // Pure black or white (minimalist modes) would kill the glow, so fall back to the default pair
    if (p.getHSL({}).s < 0.05 && a.getHSL({}).s < 0.05) { p = new THREE.Color('#7c3aed'); a = new THREE.Color('#ec4899'); }
    rimA.color.copy(a); rimP.color.copy(p); bar.material.color.copy(a);
    shellMat.sheenColor.copy(p).lerp(a, 0.3);
    shellMat.color.copy(theme.dark ? tmp.set(0x241a38).lerp(p, 0.12) : tmp.set(0xe9e4f2).lerp(p, 0.1));
    strapMat.color.copy(theme.dark ? tmp.set(0x3a2a55).lerp(p, 0.15) : tmp.set(0xcfc6e0).lerp(p, 0.1));
    // Glow hue at fixed saturation, so pale or grey palettes still tint the eyes cleanly
    const hsl = p.getHSL({}); eyeColors.hue = hsl.s < 0.08 ? 270 : Math.round(hsl.h * 360);
    const k = `${p.getHexString()}${a.getHexString()}${theme.dark}`;
    if (k !== themeKey && !theme.rainbow) { themeKey = k; paintEnv(p, a); }
    if (!envRT) paintEnv(p, a);
  }
  const eyeColors = { hue: 270 };

  // ---------- Eyes ----------
  // White LED capsules with a theme-tinted halo: the white stays crisp on every palette
  const look = { x: 0, y: 0 }; let lid = 0; let happy = 0;
  const tint = (l, a) => `hsla(${eyeColors.hue}, 75%, ${l}%, ${a})`;
  function drawEyes() {
    eg.clearRect(0, 0, 512, 256);
    for (const cx of [168, 344]) {
      const px = cx + look.x * 30; const py = 128 + look.y * 22;
      const halo = eg.createRadialGradient(px, py, 0, px, py, 80);
      halo.addColorStop(0, tint(60, 0.35)); halo.addColorStop(1, 'rgba(0,0,0,0)');
      eg.fillStyle = halo; eg.beginPath(); eg.arc(px, py, 80, 0, Math.PI * 2); eg.fill();
      eg.shadowColor = tint(70, 0.9); eg.shadowBlur = 24;
      eg.fillStyle = eg.strokeStyle = '#f2f8ff'; eg.lineCap = 'round'; eg.lineJoin = 'round';
      const left = cx < 256;
      if (mood && drawMood(mood, px, py, left)) { eg.shadowBlur = 0; continue; }
      if (happy > 0.2) {
        // Happy: upturned ^ ^ arcs
        eg.strokeStyle = '#f2f8ff'; eg.lineWidth = 20; eg.lineCap = 'round';
        eg.beginPath(); eg.arc(px, py + 24, 42, Math.PI * 1.15, Math.PI * 1.85); eg.stroke();
      } else {
        const h = Math.max(10, 108 * (1 - lid) * (1 - happy * 0.5));
        eg.fillStyle = '#f2f8ff'; eg.beginPath(); eg.roundRect(px - 27, py - h / 2, 54, h, 27); eg.fill();
      }
      eg.shadowBlur = 0;
    }
    eyeTex.needsUpdate = true;
  }

  // ---------- Moods ----------
  // window.vrMood('sleepy' | 'surprised' | 'love' | 'dizzy' | 'wink' | 'curious', ms) shows a face for a while
  let mood = null; let moodUntil = 0; let moodTilt = 0;
  window.vrMood = (m, ms = 2400) => { mood = m || null; moodUntil = m ? performance.now() + ms : 0; };
  function drawMood(m, px, py, left) {
    const t = performance.now() / 1000;
    if (m === 'sleepy') { eg.beginPath(); eg.roundRect(px - 30, py + 14, 60, 18 + Math.sin(t * 1.6) * 4, 9); eg.fill(); return true; }
    if (m === 'surprised') { eg.beginPath(); eg.arc(px, py, 44, 0, Math.PI * 2); eg.fill(); return true; }
    if (m === 'love') {
      const s = 1 + Math.sin(t * 6) * 0.06; eg.save(); eg.translate(px, py + 6); eg.scale(s, s); eg.beginPath();
      eg.moveTo(0, 34); eg.bezierCurveTo(-64, -6, -34, -56, 0, -22); eg.bezierCurveTo(34, -56, 64, -6, 0, 34); eg.fill(); eg.restore(); return true;
    }
    if (m === 'dizzy') {
      eg.lineWidth = 11; eg.beginPath(); const spin = t * 5 * (left ? 1 : -1);
      for (let a = 0; a < Math.PI * 5; a += 0.2) { const r = 4 + a * 2.6; const x = px + Math.cos(a + spin) * r, y = py + Math.sin(a + spin) * r; a ? eg.lineTo(x, y) : eg.moveTo(x, y); }
      eg.stroke(); return true;
    }
    if (m === 'wink') {
      if (!left) { eg.lineWidth = 18; eg.beginPath(); eg.arc(px, py + 24, 40, Math.PI * 1.15, Math.PI * 1.85); eg.stroke(); }
      else { eg.beginPath(); eg.roundRect(px - 27, py - 54, 54, 108, 27); eg.fill(); }
      return true;
    }
    if (m === 'curious') { const big = Math.abs(cur.x) < 0.08 ? left : (left ? cur.x < 0 : cur.x >= 0); const h = big ? 112 : 68; eg.beginPath(); eg.roundRect(px - 27, py - h / 2, 54, h, 27); eg.fill(); return true; }
    return false;
  }

  // ---------- Input ----------
  const target = { x: 0.3, y: -0.15 }; const cur = { x: 0, y: 0 };
  const clamp = (v) => Math.max(-1, Math.min(1, v));
  addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    target.x = clamp((e.clientX - (r.left + r.width / 2)) / (innerWidth / 2));
    const cy = r.top + r.height * (canvas.hasAttribute('data-stage') ? 0.3 : 0.5);
    target.y = clamp((e.clientY - cy) / (innerHeight / 2));
  }, { passive: true });
  addEventListener('deviceorientation', (e) => {
    if (e.gamma == null || e.beta == null) return;
    target.x = clamp(e.gamma / 30); target.y = clamp((e.beta - 45) / 30);
  }, { passive: true });
  let happyT = 0;
  document.querySelectorAll('.hero .btn, .hero a.btn, .hero-cta a, .hero .badges .tag').forEach((el) => {
    el.addEventListener('pointerenter', () => { happyT = 1; });
    el.addEventListener('pointerleave', () => { happyT = 0; });
  });

  // Click: put it on (zoom into the visor), then go to the 3D portfolio
  let zoom = 0; let zoomZ0 = 0;
  function putOn() {
    window.rkEgg?.('headset');
    if (zoom || reduce) { location.href = 'vr.html'; return; }
    zoomZ0 = camera.position.z; zoom = 0.0001;
  }
  // The landing page's full-screen canvas ignores the pointer, so it calls this from a button over the headset.
  window.vrPutOn = putOn;
  // The headset's outline on screen (client px), so the earthquake egg can drop it as one solid piece
  window.vrBox = () => {
    const b = new THREE.Box3().setFromObject(head); if (b.isEmpty()) return null;
    const r = canvas.getBoundingClientRect(); const v = new THREE.Vector3();
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let i = 0; i < 8; i++) {
      v.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).project(camera);
      const x = r.left + (v.x + 1) / 2 * r.width, y = r.top + (1 - v.y) / 2 * r.height;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    return { left: x0, top: y0, right: x1, bottom: y1, width: x1 - x0, height: y1 - y0 };
  };
  host.addEventListener('click', (e) => { e.preventDefault(); e.stopImmediatePropagation(); putOn(); }, true);

  // ---------- Stage mode ----------
  // A full-viewport canvas marked data-stage (the new landing page) is driven by
  // window.vrRig.p, 0 to 1: at 0 the headset sits small above the hero words, at 1
  // the camera has moved right up to the visor, as if you just put it on.
  const stage = canvas.hasAttribute('data-stage');
  function placeStage() {
    const p = Math.min(1, Math.max(0, (window.vrRig && window.vrRig.p) || 0));
    const e = p;
    // The page can say how wide (share of the viewport) and where the headset should sit,
    // measured from the free space above the hero words; otherwise fall back by aspect.
    const rig = window.vrRig || {};
    const frac = rig.frac || (camera.aspect < 0.8 ? 0.6 : camera.aspect < 1.3 ? 0.4 : 0.27);
    const k = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const zFar = 3.4 / (frac * k * camera.aspect);
    camera.position.z = zFar + (0.55 - zFar) * e;
    const visibleH = k * zFar;
    head.position.y += visibleH * (window.vrRig && window.vrRig.lift != null ? window.vrRig.lift : 0.2) * (1 - e);
    head.rotation.x *= 1 - e; head.rotation.y *= 1 - e; head.rotation.z *= 1 - e;
    return e;
  }

  // ---------- Size and visibility ----------
  function resize() {
    const r = canvas.getBoundingClientRect();
    if (!r.width) return;
    renderer.setSize(r.width, r.height, false);
    camera.aspect = r.width / r.height; camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas); resize();
  let onScreen = true;
  new IntersectionObserver(([en]) => { onScreen = en.isIntersecting; }).observe(canvas);

  // ---------- Loop ----------
  let last = performance.now(); let nextBlink = 1.5; let blinkT = -1; let themeTick = 0;
  renderer.setAnimationLoop((now) => {
    if (!onScreen || document.hidden) { last = now; return; }
    const dt = Math.min(0.05, (now - last) / 1000); last = now; const t = now / 1000;
    themeTick -= dt; if (themeTick <= 0) { readTheme(); themeTick = 0.5; }
    applyTheme(t);
    // Smooth ease toward the pointer: no spring, so no bounce or overshoot
    const ease = 1 - Math.exp(-dt * 7);
    for (const k of ['x', 'y']) cur[k] += (target[k] - cur[k]) * ease;
    if (mood && now > moodUntil) mood = null;
    // Curious leans gently toward where it is looking (no lean when looking straight ahead), eased in and out
    const tiltTarget = mood === 'curious' ? -Math.tanh(cur.x * 3) * 0.14 : 0;
    moodTilt += (tiltTarget - moodTilt) * (1 - Math.exp(-dt * 4));
    head.rotation.set(cur.y * 0.45, cur.x * 0.6, -cur.x * 0.06 + moodTilt + (mood === 'sleepy' ? Math.sin(t * 1.6) * 0.05 : 0));
    head.position.y = reduce ? 0 : Math.sin(t * 1.1) * 0.025;
    if (stage) { const e = placeStage(); look.x = cur.x * (1 - e); look.y = cur.y * (1 - e); }
    else { look.x = cur.x; look.y = cur.y; }
    if (t > nextBlink && blinkT < 0) blinkT = 0;
    if (blinkT >= 0) { blinkT += dt; lid = blinkT < 0.07 ? blinkT / 0.07 : Math.max(0, 1 - (blinkT - 0.07) / 0.08); if (blinkT > 0.15) { blinkT = -1; lid = 0; nextBlink = t + 2 + Math.random() * 3; } }
    happy += (happyT * 0.45 - happy) * Math.min(1, dt * 12);
    if (zoom > 0) {
      zoom = Math.min(1, zoom + dt * 1.6);
      const e = zoom * zoom * (3 - 2 * zoom);
      if (stage) { camera.position.z = zoomZ0 + (0.55 - zoomZ0) * e; head.position.y *= 1 - e; }
      else camera.position.z = CAM_Z - e * 5.4;
      head.rotation.set(0, 0, 0);
      if (zoom >= 1) { zoom = 0; renderer.setAnimationLoop(null); location.href = 'vr.html'; }
    }
    drawEyes();
    renderer.render(scene, camera);
  });
  // Coming back with the back button restores the page from cache with the camera zoomed in
  addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });
}
