/* =========================================================
   Efectos de fondo interactivos (estilo papel y tinta)
   - Papel punteado: en reposo es una trama quieta, sin animación
   - Lupa de tinta: los puntos cercanos al mouse crecen, se tiñen y se
     apartan; al mover rápido queda una estela mostaza que lo alcanza
   - Onda al hacer clic que recorre los puntos una sola vez
   - Luz de lámpara cálida + cursor-anillo
   Solo se redibuja cuando algo cambia (mouse, scroll, clic).
   Ajustes rápidos en CONFIG.
   ========================================================= */

const CONFIG = {
  spacing: 26,   // distancia entre puntos (px)
  dot: 1,        // radio del punto en reposo (px)
  alpha: 0.2,    // opacidad del punto en reposo
  radius: 190,   // radio de la lupa alrededor del mouse (px)
  grow: 2.6,     // cuánto crece un punto bajo el mouse (px de radio)
  push: 10,      // cuánto se apartan los puntos del mouse (px)
  tail: 0.07,    // qué tan rápido alcanza la estela al mouse (0–1)
};

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

function readColors() {
  const cs = getComputedStyle(document.documentElement);
  const hex = (v) => {
    const h = cs.getPropertyValue(v).trim().replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  return { ink: hex('--ink'), accent: hex('--accent'), accent2: hex('--accent-2'), accent3: hex('--accent-3'), dark: document.documentElement.dataset.theme === 'dark' };
}

export function inkField() {
  const canvas = document.createElement('canvas');
  canvas.id = 'inkField';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.prepend(canvas);
  const ctx = canvas.getContext('2d');

  let W, H, dpr, cols, rows, colors = readColors(), dirty = true;
  // head: sigue al mouse de cerca · tail: lo alcanza con retraso (estela) · on: presencia 0–1
  const m = { tx: 0, ty: 0, hx: 0, hy: 0, qx: 0, qy: 0, inside: false, on: 0 };
  const ripples = [];

  const resize = () => {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cols = Math.ceil(W / CONFIG.spacing) + 1;
    rows = Math.ceil(H / CONFIG.spacing) + 2;
    dirty = true;
    if (reduced) draw();
  };
  addEventListener('resize', resize);
  new MutationObserver(() => { colors = readColors(); dirty = true; if (reduced) draw(); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  if (finePointer && !reduced) {
    addEventListener('pointermove', (e) => {
      m.tx = e.clientX; m.ty = e.clientY;
      if (!m.inside) { m.inside = true; if (m.on < 0.02) { m.hx = m.qx = m.tx; m.hy = m.qy = m.ty; } }
      dirty = true;
    }, { passive: true });
    document.addEventListener('pointerleave', () => { m.inside = false; dirty = true; });
    addEventListener('pointerdown', (e) => {
      if (e.target.closest('.palette, .terminal, .kg')) return;
      ripples.push({ x: e.clientX, y: e.clientY, r: 0, life: 1 });
      if (ripples.length > 4) ripples.shift();
      dirty = true;
    }, { passive: true });
  }
  if (!reduced) addEventListener('scroll', () => { dirty = true; }, { passive: true });

  const mix = (a, b, t) => `${Math.round(a[0] + (b[0] - a[0]) * t)},${Math.round(a[1] + (b[1] - a[1]) * t)},${Math.round(a[2] + (b[2] - a[2]) * t)}`;

  function draw() {
    ctx.clearRect(0, 0, W, H);
    const S = CONFIG.spacing, R = CONFIG.radius, R2 = R * 0.75;
    // los puntos viajan con la página (sin parallax): se sienten impresos en el papel
    const sy = reduced ? 0 : scrollY % S;
    const ink = colors.ink.join(','), base = colors.dark ? CONFIG.alpha * 1.25 : CONFIG.alpha;
    const live = m.on > 0.01, hasRipples = ripples.length > 0;

    ctx.fillStyle = `rgba(${ink},${base})`;
    ctx.beginPath();
    const hot = [];
    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < rows; j++) {
        const x = i * S, y = j * S - sy;
        let w = 0, w2 = 0, k = 0, ox = 0, oy = 0;
        if (live) {
          const dx = x - m.hx, dy = y - m.hy, d = Math.hypot(dx, dy);
          if (d < R) {
            w = (1 - d / R) ** 2 * m.on;
            const p = w * CONFIG.push / (d || 1);
            ox = dx * p; oy = dy * p;
          }
          const d2 = Math.hypot(x - m.qx, y - m.qy);
          if (d2 < R2) w2 = (1 - d2 / R2) ** 2 * m.on;
        }
        if (hasRipples) {
          for (const rp of ripples) {
            const rx = x - rp.x, ry = y - rp.y, rd = Math.hypot(rx, ry), band = Math.abs(rd - rp.r);
            if (band < 44) {
              const v = (1 - band / 44) * rp.life;
              if (v > k) k = v;
              ox += (rx / (rd || 1)) * v * 7; oy += (ry / (rd || 1)) * v * 7;
            }
          }
        }
        if (w < 0.01 && w2 < 0.01 && k < 0.01) { ctx.rect(x - CONFIG.dot, y - CONFIG.dot, CONFIG.dot * 2, CONFIG.dot * 2); continue; }
        hot.push(x + ox, y + oy, w, w2, k);
      }
    }
    ctx.fill();

    // puntos "calientes": bajo la lupa, en la estela o en una onda
    for (let n = 0; n < hot.length; n += 5) {
      const x = hot[n], y = hot[n + 1], w = hot[n + 2], w2 = hot[n + 3], k = hot[n + 4];
      const heat = Math.max(w, w2 * 0.7, k);
      const col = k > w && k > w2 ? mix(colors.ink, colors.accent2, Math.min(1, k * 1.5))
        : w >= w2 * 0.7 ? mix(colors.ink, colors.accent, Math.min(1, w * 1.8))
          : mix(colors.ink, colors.accent3, Math.min(1, w2 * 1.6));
      ctx.fillStyle = `rgba(${col},${Math.min(1, base + heat * 0.75)})`;
      ctx.beginPath(); ctx.arc(x, y, CONFIG.dot + heat * CONFIG.grow, 0, Math.PI * 2); ctx.fill();
    }
  }

  // avanza la simulación; devuelve true mientras algo siga en movimiento
  function step() {
    let moving = false;
    const target = m.inside ? 1 : 0;
    if (Math.abs(target - m.on) > 0.005) { m.on += (target - m.on) * 0.1; moving = true; } else m.on = target;
    if (m.on > 0) {
      m.hx += (m.tx - m.hx) * 0.2; m.hy += (m.ty - m.hy) * 0.2;
      m.qx += (m.hx - m.qx) * CONFIG.tail; m.qy += (m.hy - m.qy) * CONFIG.tail;
      if (Math.abs(m.tx - m.hx) + Math.abs(m.ty - m.hy) + Math.abs(m.hx - m.qx) + Math.abs(m.hy - m.qy) > 0.4) moving = true;
    }
    for (let n = ripples.length - 1; n >= 0; n--) {
      const rp = ripples[n];
      rp.r += 9; rp.life -= 0.018;
      if (rp.life <= 0) ripples.splice(n, 1); else moving = true;
    }
    return moving;
  }

  resize();
  if (reduced) return;
  const loop = () => {
    if (dirty && !document.hidden) {
      dirty = step();
      draw();
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

/* ---------- Lamp light + ring cursor ---------- */
export function cursorFx() {
  if (!finePointer || reduced) return;
  const lamp = document.createElement('div'); lamp.id = 'lamp';
  const ring = document.createElement('div'); ring.id = 'ringCursor';
  const dot = document.createElement('div'); dot.id = 'dotCursor';
  [lamp, ring, dot].forEach((el) => { el.setAttribute('aria-hidden', 'true'); document.body.appendChild(el); });

  let x = innerWidth / 2, y = innerHeight / 2, rx = x, ry = y, lx = x, ly = y, shown = false;
  addEventListener('pointermove', (e) => {
    x = e.clientX; y = e.clientY;
    if (!shown) { shown = true; rx = lx = x; ry = ly = y; document.body.classList.add('cursor-on'); }
    const hot = e.target.closest?.('a, button, .chip, .job-card, [role="button"], input, .avatar-wrap');
    document.body.classList.toggle('cursor-hot', !!hot);
  }, { passive: true });
  document.addEventListener('pointerleave', () => { shown = false; document.body.classList.remove('cursor-on'); });
  addEventListener('pointerdown', () => document.body.classList.add('cursor-down'));
  addEventListener('pointerup', () => document.body.classList.remove('cursor-down'));

  const loop = () => {
    rx += (x - rx) * 0.2; ry += (y - ry) * 0.2;
    lx += (x - lx) * 0.08; ly += (y - ly) * 0.08;
    ring.style.transform = `translate(${rx}px, ${ry}px)`;
    dot.style.transform = `translate(${x}px, ${y}px)`;
    lamp.style.transform = `translate(${lx}px, ${ly}px)`;
    requestAnimationFrame(loop);
  };
  loop();
}
