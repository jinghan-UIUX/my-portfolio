const toggle = document.querySelector('.nav-toggle');
const nav = document.querySelector('.nav');

if (toggle && nav) {
  toggle.addEventListener('click', () => {
    const open = nav.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', open);
  });

  nav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      nav.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
    });
  });
}

// Custom cursor: breathing blue dot with drag follow
(function initCursor() {
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (!finePointer) return;

  const cursor = document.createElement('div');
  cursor.className = 'cursor';
  cursor.setAttribute('aria-hidden', 'true');
  cursor.innerHTML = '<div class="cursor__dot"></div>';
  document.body.appendChild(cursor);
  document.body.classList.add('has-custom-cursor');

  let targetX = window.innerWidth / 2;
  let targetY = window.innerHeight / 2;
  let currentX = targetX;
  let currentY = targetY;
  let visible = false;

  const EASE = 0.12;

  document.addEventListener('mousemove', (e) => {
    targetX = e.clientX;
    targetY = e.clientY;
    if (!visible) {
      currentX = targetX;
      currentY = targetY;
      visible = true;
      cursor.classList.add('is-visible');
    }
  });

  document.addEventListener('mouseout', (e) => {
    if (!e.relatedTarget) {
      visible = false;
      cursor.classList.remove('is-visible');
    }
  });

  function tick() {
    currentX += (targetX - currentX) * EASE;
    currentY += (targetY - currentY) * EASE;
    cursor.style.transform = `translate3d(${currentX}px, ${currentY}px, 0)`;
    requestAnimationFrame(tick);
  }

  tick();
})();

// Landing page particle background with mouse interaction
(function initParticleBackground() {
  const canvas = document.getElementById('particle-bg');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const DPR = Math.min(window.devicePixelRatio || 1, 2);
  const particles = [];
  const bokeh = [];
  const pointer = {
    x: window.innerWidth * 0.5,
    y: window.innerHeight * 0.5,
    tx: window.innerWidth * 0.5,
    ty: window.innerHeight * 0.5,
    active: false,
  };
  const config = {
    density: 0.001,
    depthMin: 0.25,
    depthMax: 1.75,
    drift: 0.05,
    pullRadius: 240,
    pullForce: 0.16,
  };

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.floor(w * DPR);
    canvas.height = Math.floor(h * DPR);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    resetParticles();
    resetBokeh();
  }

  function randomBandY() {
    return Math.random() * window.innerHeight;
  }

  function makeParticle() {
    const z = config.depthMin + Math.random() * (config.depthMax - config.depthMin);
    const isBright = Math.random() > 0.94;
    return {
      x: Math.random() * window.innerWidth,
      y: randomBandY(),
      z,
      base: 0.12 + Math.random() * 0.72,
      twinkle: Math.random() * Math.PI * 2,
      driftX: (Math.random() - 0.5) * config.drift * z,
      driftY: (Math.random() - 0.5) * config.drift * z * 0.35,
      alpha: isBright ? 0.78 : 0.2 + Math.random() * 0.38,
      glow: isBright ? 1.8 + Math.random() * 3.2 : 0,
    };
  }

  function resetParticles() {
    const count = Math.max(1800, Math.min(5400, Math.floor(window.innerWidth * window.innerHeight * config.density)));
    particles.length = 0;
    for (let i = 0; i < count; i += 1) particles.push(makeParticle());
  }

  function resetBokeh() {
    bokeh.length = 0;
    const count = Math.max(16, Math.floor(window.innerWidth / 80));
    for (let i = 0; i < count; i += 1) {
      bokeh.push({
        x: Math.random() * window.innerWidth,
        y: randomBandY(),
        r: 5 + Math.random() * 20,
        alpha: 0.08 + Math.random() * 0.18,
      });
    }
  }

  function drawGlow(x, y, r, alpha) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
    g.addColorStop(0.45, `rgba(255, 255, 255, ${alpha * 0.42})`);
    g.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  function draw() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    ctx.clearRect(0, 0, w, h);
    pointer.x += (pointer.tx - pointer.x) * 0.08;
    pointer.y += (pointer.ty - pointer.y) * 0.08;

    // atmospheric bands
    const gradTop = ctx.createLinearGradient(0, 0, 0, h);
    gradTop.addColorStop(0, 'rgba(3, 8, 22, 0.38)');
    gradTop.addColorStop(0.45, 'rgba(2, 7, 18, 0.02)');
    gradTop.addColorStop(1, 'rgba(2, 8, 20, 0.44)');
    ctx.fillStyle = gradTop;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      p.twinkle += 0.01 * p.z;

      const parallaxX = (pointer.x - w * 0.5) * 0.018 * p.z;
      const parallaxY = (pointer.y - h * 0.5) * 0.014 * p.z;

      p.x += p.driftX;
      p.y += p.driftY;

      if (p.x < -30) p.x = w + 30;
      if (p.x > w + 30) p.x = -30;
      if (p.y < -30) p.y = h + 30;
      if (p.y > h + 30) p.y = -30;

      const px = p.x + parallaxX;
      const py = p.y + parallaxY;

      if (pointer.active) {
        const dx = pointer.x - px;
        const dy = pointer.y - py;
        const dist = Math.hypot(dx, dy);
        if (dist < config.pullRadius && dist > 0.001) {
          const t = 1 - dist / config.pullRadius;
          p.x -= (dx / dist) * t * config.pullForce * (1.9 - p.z * 0.6);
          p.y -= (dy / dist) * t * config.pullForce * (1.9 - p.z * 0.6);
        }
      }

      const twinkle = 0.72 + Math.sin(p.twinkle) * 0.28;
      const radius = p.base * (1.9 - p.z * 0.35) * twinkle;
      const alpha = p.alpha * twinkle;

      ctx.beginPath();
      ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
      ctx.arc(px, py, Math.max(0.25, radius), 0, Math.PI * 2);
      ctx.fill();

      if (p.glow > 0) {
        drawGlow(px, py, p.glow * (2.3 - p.z), alpha * 0.72);
      }
    }

    for (let i = 0; i < bokeh.length; i += 1) {
      const b = bokeh[i];
      drawGlow(
        b.x + (pointer.x - w * 0.5) * 0.015,
        b.y + (pointer.y - h * 0.5) * 0.012,
        b.r,
        b.alpha
      );
    }

    requestAnimationFrame(draw);
  }

  window.addEventListener('mousemove', (e) => {
    pointer.tx = e.clientX;
    pointer.ty = e.clientY;
    pointer.active = true;
  });

  window.addEventListener('mouseout', (e) => {
    if (!e.relatedTarget) pointer.active = false;
  });

  window.addEventListener('resize', resize);
  resize();
  resetParticles();
  draw();
})();

// Projects page pointer highlight: brightest under cursor
(function initProjectsPointerGlow() {
  const body = document.body;
  if (!body.classList.contains('projects-page')) return;

  function updatePointerGlow(e) {
    body.style.setProperty('--projects-mx', `${e.clientX}px`);
    body.style.setProperty('--projects-my', `${e.clientY}px`);
  }

  window.addEventListener('mousemove', updatePointerGlow);
})();
