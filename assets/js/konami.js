/* =========================================================
   Easter egg: código Konami → "Modo reclutador"
   ↑ ↑ ↓ ↓ ← → ← → B A  ·  terminal: `konami`  ·  móvil: tocar la foto 7 veces
   Textos y atributos editables en data/cv.json → <lang>.konami
   ========================================================= */

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
let running = false;

/* ---------- 8-bit sound (WebAudio, no assets) ---------- */
let actx;
function tone(freq, start, dur, type = 'square', vol = 0.06) {
  const o = actx.createOscillator(), g = actx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, actx.currentTime + start);
  g.gain.setValueAtTime(vol, actx.currentTime + start);
  g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + start + dur);
  o.connect(g).connect(actx.destination);
  o.start(actx.currentTime + start); o.stop(actx.currentTime + start + dur + 0.02);
}
function sfx(kind) {
  try {
    actx ||= new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
    if (kind === 'coin') { tone(988, 0, 0.08); tone(1319, 0.08, 0.35); }
    if (kind === 'warp') {
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(80, actx.currentTime); o.frequency.exponentialRampToValueAtTime(1600, actx.currentTime + 1.3);
      g.gain.setValueAtTime(0.0001, actx.currentTime); g.gain.exponentialRampToValueAtTime(0.05, actx.currentTime + 0.6); g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + 1.4);
      o.connect(g).connect(actx.destination); o.start(); o.stop(actx.currentTime + 1.45);
    }
    if (kind === 'power') [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.09, 0.14, 'square', 0.05));
    if (kind === 'blip') tone(1760, 0, 0.04, 'square', 0.03);
  } catch {}
}

/* ---------- Warp starfield ---------- */
function starfield(canvas) {
  const ctx = canvas.getContext('2d');
  let w, h, speed = 0.4, raf;
  const stars = Array.from({ length: 700 }, () => ({ x: (Math.random() - 0.5) * 2, y: (Math.random() - 0.5) * 2, z: Math.random() }));
  const resize = () => { w = canvas.width = innerWidth * devicePixelRatio; h = canvas.height = innerHeight * devicePixelRatio; };
  resize(); addEventListener('resize', resize);
  const draw = () => {
    ctx.fillStyle = 'rgba(14,10,6,0.32)'; ctx.fillRect(0, 0, w, h);
    for (const s of stars) {
      const pz = s.z; s.z -= 0.006 * speed;
      if (s.z <= 0.01) { s.x = (Math.random() - 0.5) * 2; s.y = (Math.random() - 0.5) * 2; s.z = 1; continue; }
      const sx = (s.x / s.z) * w * 0.5 + w / 2, sy = (s.y / s.z) * h * 0.5 + h / 2;
      const px = (s.x / pz) * w * 0.5 + w / 2, py = (s.y / pz) * h * 0.5 + h / 2;
      const hue = 18 + (1 - s.z) * 28;
      ctx.strokeStyle = `hsla(${hue},95%,${55 + (1 - s.z) * 30}%,${1 - s.z})`;
      ctx.lineWidth = (1 - s.z) * 3 * devicePixelRatio;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(sx, sy); ctx.stroke();
    }
    raf = requestAnimationFrame(draw);
  };
  draw();
  return { setSpeed: (v) => { speed = v; }, stop: () => { cancelAnimationFrame(raf); removeEventListener('resize', resize); } };
}

/* ---------- Pixel confetti ---------- */
function pixelBurst(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = innerWidth; canvas.height = innerHeight;
  const colors = ['#ffb547', '#ff7a3d', '#9be37b', '#fff3dc', '#e5774f', '#d9a33a'];
  const parts = Array.from({ length: 220 }, () => {
    const a = Math.random() * Math.PI * 2, v = Math.random() * 14 + 4;
    return { x: innerWidth / 2, y: innerHeight / 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 4, s: (Math.random() * 3 + 2) | 0, c: colors[(Math.random() * colors.length) | 0] };
  });
  let f = 0;
  const loop = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const p of parts) { p.vy += 0.32; p.vx *= 0.985; p.x += p.vx; p.y += p.vy; ctx.fillStyle = p.c; ctx.fillRect(p.x | 0, p.y | 0, p.s * 2, p.s * 2); }
    if (++f < 170) requestAnimationFrame(loop); else ctx.clearRect(0, 0, canvas.width, canvas.height);
  };
  loop();
}

/* ---------- Typewriter ---------- */
async function typeInto(el, text, cps = 900) {
  if (reduced) { el.textContent = text; return; }
  const step = Math.max(1, Math.round(cps / 60));
  for (let i = 0; i <= text.length; i += step) { el.textContent = text.slice(0, i); await wait(16); }
  el.textContent = text;
}

/* ---------- Main ---------- */
export async function launchKonami({ DATA, D, lang, years, toast }) {
  if (running) return;
  running = true;
  const K = D.konami, M = DATA.meta;
  const fill = (s) => s.replace('{years}', years).replace('{location}', M.location).replace('{email}', M.email)
    .replace('{linkedin}', M.linkedin.replace('https://www.', '')).replace('{website}', M.website.replace('https://', ''));
  const pitch = fill(K.pitch);
  const questVal = (q) => (q.auto === 'years' ? `${years}+` : q.auto === 'repos' ? D.projects.length : q.value);
  const now = new Date(), start = new Date(M.careerStart);
  const xpPct = Math.round((((now - start) / (365.25 * 864e5)) % 1) * 100);

  // load pixel font lazily
  if (!document.getElementById('pixelFont')) {
    const l = document.createElement('link');
    l.id = 'pixelFont'; l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap';
    document.head.appendChild(l);
  }

  // 1) glitch
  sfx('coin');
  document.body.classList.add('kg-glitch');
  await wait(reduced ? 0 : 650);
  document.body.classList.remove('kg-glitch');

  // 2) overlay + warp
  const ov = document.createElement('div');
  ov.className = 'kg';
  ov.setAttribute('role', 'dialog');
  ov.setAttribute('aria-modal', 'true');
  ov.setAttribute('aria-label', K.achievementName);
  ov.innerHTML = `
    <canvas class="kg-stars"></canvas>
    <div class="kg-scan"></div>
    <div class="kg-intro"><p class="kg-pixel kg-blink">${esc(K.accepted)}</p><p class="kg-pixel kg-small">${esc(K.warp)}</p></div>
    <canvas class="kg-confetti"></canvas>`;
  document.body.appendChild(ov);
  document.body.style.overflow = 'hidden';
  const sf = starfield(ov.querySelector('.kg-stars'));
  requestAnimationFrame(() => ov.classList.add('on'));
  sfx('warp');
  if (!reduced) {
    for (let v = 0.4; v < 9; v *= 1.18) { sf.setSpeed(v); await wait(45); }
    await wait(250);
    ov.classList.add('flash');
    await wait(180);
    sf.setSpeed(0.25);
  }
  ov.querySelector('.kg-intro').remove();

  // 3) achievement + player card
  sfx('power');
  pixelBurst(ov.querySelector('.kg-confetti'));
  localStorage.setItem('kg-unlocked', '1');
  const card = document.createElement('div');
  card.className = 'kg-wrap';
  card.innerHTML = `
    <div class="kg-achv"><span class="kg-trophy">🏆</span><div><small class="kg-pixel">${esc(K.achievement)}</small><b>${esc(K.achievementName)}</b><span>${esc(K.achievementDesc)}</span></div></div>
    <article class="kg-card">
      <button class="kg-x" aria-label="${esc(K.close)}">✕</button>
      <header class="kg-head">
        <div class="kg-avatar"><canvas width="48" height="48"></canvas><span class="kg-lvl kg-pixel">${esc(K.level)} ${years}</span></div>
        <div class="kg-id">
          <h2 class="kg-pixel">${esc(M.shortName.toUpperCase())}</h2>
          <p>${esc(K.playerClass)}</p>
          <div class="kg-xp"><div class="kg-xp-bar"><i style="--w:${xpPct}%"></i></div><small>${xpPct}% · ${esc(K.xp)}</small></div>
        </div>
      </header>
      <div class="kg-grid">
        <section>
          <h3 class="kg-pixel">${esc(K.statsTitle)}</h3>
          ${K.stats.map((s, i) => `<div class="kg-stat"><span>${esc(s.name)}</span><b>${s.value}</b><div class="kg-seg" style="--d:${0.15 + i * 0.12}s">${Array.from({ length: 20 }, (_, k) => `<i class="${k < Math.round(s.value / 5) ? 'on' : ''}" style="--k:${k}"></i>`).join('')}</div></div>`).join('')}
        </section>
        <section>
          <h3 class="kg-pixel">${esc(K.questsTitle)}</h3>
          <div class="kg-quests">${K.quests.map((q) => `<div><b class="kg-pixel">${esc(questVal(q))}</b><span>${esc(q.label)}</span></div>`).join('')}</div>
          <h3 class="kg-pixel">${esc(K.abilitiesTitle)}</h3>
          <ul class="kg-abil">${K.abilities.map((a) => `<li>${esc(a)}</li>`).join('')}</ul>
        </section>
      </div>
      <section class="kg-pitch">
        <h3 class="kg-pixel">${esc(K.pitchTitle)}</h3>
        <p class="kg-pitch-text"></p>
      </section>
      <div class="kg-actions">
        <button class="kg-btn primary" data-act="copy">📋 ${esc(K.copyPitch)}</button>
        <a class="kg-btn" data-act="invite" target="_blank" rel="noopener" href="https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(M.email)}&su=${encodeURIComponent(K.inviteSubject)}&body=${encodeURIComponent(K.inviteBody)}">✉️ ${esc(K.invite)}</a>
        <a class="kg-btn" href="cv/Luis_Cruz_CV_${lang.toUpperCase()}.pdf" download>📄 ${esc(K.download)}</a>
        <a class="kg-btn" href="${M.linkedin}" target="_blank" rel="noopener">in LinkedIn</a>
      </div>
      <p class="kg-hint kg-pixel">${esc(K.hint)}</p>
    </article>`;
  ov.appendChild(card);

  // pixelated avatar
  const img = new Image();
  img.src = M.photo;
  img.onload = () => {
    const c = card.querySelector('.kg-avatar canvas'), x = c.getContext('2d');
    const s = Math.min(img.width, img.height);
    x.imageSmoothingEnabled = false;
    x.drawImage(img, (img.width - s) / 2, 0, s, s, 0, 0, 48, 48);
  };

  requestAnimationFrame(() => card.classList.add('on'));
  setTimeout(() => card.querySelector('.kg-achv').classList.add('out'), 3800);
  typeInto(card.querySelector('.kg-pitch-text'), pitch);
  card.querySelectorAll('.kg-btn, .kg-x').forEach((b) => b.addEventListener('pointerenter', () => sfx('blip')));

  card.querySelector('[data-act="copy"]').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(pitch); toast(K.pitchCopied); sfx('coin'); } catch { toast(pitch.slice(0, 60) + '…'); }
  });

  // close
  const close = () => {
    ov.classList.remove('on'); ov.classList.add('off');
    removeEventListener('keydown', onKey, true);
    setTimeout(() => { sf.stop(); ov.remove(); document.body.style.overflow = ''; running = false; }, 500);
  };
  const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
  addEventListener('keydown', onKey, true);
  card.querySelector('.kg-x').addEventListener('click', close);
  ov.addEventListener('click', (e) => { if (e.target === ov || e.target.classList.contains('kg-wrap')) close(); });
  card.querySelector('.kg-x').focus({ preventScroll: true });
}
