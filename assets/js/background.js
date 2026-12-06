/* =========================================================
   Efectos de fondo interactivos (estilo papel y tinta)
   - Campo de trazos de tinta que fluye y se arremolina con el mouse
   - Ondas de tinta al hacer clic
   - Luz de lámpara cálida + cursor-anillo
   Ajustes rápidos en CONFIG.
   ========================================================= */

const CONFIG = {
  spacing: 30,        // distancia entre trazos (px)
  length: 9,          // largo base del trazo (px)
  radius: 230,        // radio de influencia del mouse (px)
  flowSpeed: 0.00022, // velocidad del flujo de fondo
  inkAlpha: 0.16,     // opacidad base de los trazos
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
  return { ink: hex('--ink'), accent: hex('--accent'), accent2: hex('--accent-2'), dark: document.documentElement.dataset.theme === 'dark' };
}

export function inkField() {
  const canvas = document.createElement('canvas');
  canvas.id = 'inkField';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.prepend(canvas);
  const ctx = canvas.getContext('2d');

  let W, H, dpr, cols, rows, colors = readColors();
  const mouse = { x: -9999, y: -9999, tx: -9999, ty: -9999, speed: 0 };
  const ripples = [];

  const resize = () => {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cols = Math.ceil(W / CONFIG.spacing) + 1;
    rows = Math.ceil(H / CONFIG.spacing) + 1;
    if (reduced) draw(0);
  };
  addEventListener('resize', resize);
  new MutationObserver(() => { colors = readColors(); if (reduced) draw(0); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  addEventListener('pointermove', (e) => {
    const dx = e.clientX - mouse.tx, dy = e.clientY - mouse.ty;
    mouse.speed = Math.min(1, mouse.speed + Math.hypot(dx, dy) / 400);
    mouse.tx = e.clientX; mouse.ty = e.clientY;
    if (mouse.x < -999) { mouse.x = mouse.tx; mouse.y = mouse.ty; }
  }, { passive: true });
  document.addEventListener('pointerleave', () => { mouse.tx = mouse.ty = -9999; });
  addEventListener('pointerdown', (e) => {
    if (e.target.closest('.palette, .terminal, .kg')) return;
    ripples.push({ x: e.clientX, y: e.clientY, r: 0, life: 1 });
    if (ripples.length > 6) ripples.shift();
  }, { passive: true });

  const mix = (a, b, t) => `${Math.round(a[0] + (b[0] - a[0]) * t)},${Math.round(a[1] + (b[1] - a[1]) * t)},${Math.round(a[2] + (b[2] - a[2]) * t)}`;

  function draw(t) {
    ctx.clearRect(0, 0, W, H);
    // ease mouse
    if (mouse.tx > -999) { mouse.x += (mouse.tx - mouse.x) * 0.12; mouse.y += (mouse.ty - mouse.y) * 0.12; }
    else { mouse.x = mouse.y = -9999; }
    mouse.speed *= 0.94;

    const S = CONFIG.spacing, R = CONFIG.radius, sy = (scrollY * 0.35) % S, scrollPhase = scrollY * 0.0015;
    const baseA = colors.dark ? CONFIG.inkAlpha * 1.4 : CONFIG.inkAlpha;
    ctx.lineCap = 'round';

    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < rows; j++) {
        const x = i * S + ((j % 2) * S) / 2, y = j * S - sy;
        // slow organic flow
        let ang = Math.sin(x * 0.0042 + t * CONFIG.flowSpeed + scrollPhase) * 1.6 + Math.cos(y * 0.0051 - t * CONFIG.flowSpeed * 0.8) * 1.6;
        let len = CONFIG.length, w = 0, push = 0, ox = 0, oy = 0;

        // mouse swirl
        const dx = x - mouse.x, dy = y - mouse.y, d = Math.hypot(dx, dy);
        if (d < R) {
          w = (1 - d / R) ** 2;
          const tangent = Math.atan2(dy, dx) + Math.PI / 2 + w * 0.8;
          ang = ang + (tangent - ang) * Math.min(1, w * 1.6);
          len += w * (10 + mouse.speed * 14);
          push = w * (8 + mouse.speed * 18);
          ox = (dx / (d || 1)) * push; oy = (dy / (d || 1)) * push;
        }
        // click ripples
        let rw = 0;
        for (const rp of ripples) {
          const rd = Math.hypot(x - rp.x, y - rp.y), band = Math.abs(rd - rp.r);
          if (band < 46) {
            const k = (1 - band / 46) * rp.life;
            rw = Math.max(rw, k);
            const ra = Math.atan2(y - rp.y, x - rp.x);
            ang = ang + (ra - ang) * k;
            ox += Math.cos(ra) * k * 10; oy += Math.sin(ra) * k * 10;
            len += k * 8;
          }
        }

        const heat = Math.max(w, rw);
        const col = rw > w ? mix(colors.ink, colors.accent2, rw) : mix(colors.ink, colors.accent, Math.min(1, w * 1.4));
        const alpha = baseA + heat * 0.6;
        const cx = x + ox, cy = y + oy, hx = Math.cos(ang) * len / 2, hy = Math.sin(ang) * len / 2;
        ctx.strokeStyle = `rgba(${col},${alpha})`;
        ctx.lineWidth = 1.1 + heat * 1.3;
        ctx.beginPath(); ctx.moveTo(cx - hx, cy - hy); ctx.lineTo(cx + hx, cy + hy); ctx.stroke();
      }
    }

    // ripple outlines
    for (let k = ripples.length - 1; k >= 0; k--) {
      const rp = ripples[k];
      ctx.strokeStyle = `rgba(${colors.accent.join(',')},${rp.life * 0.35})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2); ctx.stroke();
      rp.r += 7; rp.life -= 0.012;
      if (rp.life <= 0) ripples.splice(k, 1);
    }
  }

  resize();
  if (reduced) return;
  const loop = (t) => {
    if (!document.hidden) draw(t);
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
