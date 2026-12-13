/* Extras only: every word on the page is readable without this file. */
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const watch = 'IntersectionObserver' in window;
  const still = location.hash === '#still';                       // used once to render the JavaScript-off background picture

  /* 1. Hero background: a slowly turning 3D field of drug (blue) and target (coral) particles,
        some bound in pairs. Plain 2D canvas, no WebGL; one frame only if motion is reduced. */
  const hero = document.querySelector('.hero');
  const canvas = hero && document.createElement('canvas');
  const ctx = canvas && canvas.getContext && canvas.getContext('2d');
  if (ctx) {
    canvas.setAttribute('aria-hidden', 'true');
    hero.prepend(canvas);
    const small = innerWidth < 720;
    let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const dots = [], bonds = [];
    const add = (x, y, z, kind) => dots.push({ x, y, z, kind }) - 1;
    for (let i = 0, n = small ? 46 : 92; i < n; i++) {
      const u = rnd() * 2 - 1, a = rnd() * 6.2832, r = Math.cbrt(rnd()), k = Math.sqrt(1 - u * u);
      const x = r * k * Math.cos(a) * 1.7, y = r * u * 1.0, z = r * k * Math.sin(a) * 1.2;
      const drug = add(x, y, z, 0);
      if (i % 3 === 0) bonds.push([drug, add(x + 0.07, y - 0.05, z + 0.04, 1)]);   // a drug bound to its target
      else if (i % 7 === 0) add(x + 0.5, y + 0.2, z - 0.3, 1);                    // a free target
    }
    let w = 0, h = 0, dpr = 1, last = 0, onscreen = true;
    const size = () => {
      dpr = Math.min(devicePixelRatio || 1, small ? 1.5 : 2);
      w = still ? 1280 : hero.clientWidth; h = still ? 720 : hero.clientHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    };
    const draw = (t) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
      const ang = (still ? 1.1 : reduced ? 0.9 : t / 21000), cy = Math.cos(ang), sy = Math.sin(ang), tilt = 0.38, ct = Math.cos(tilt), st = Math.sin(tilt);
      const scale = Math.min(w, h * 1.35) * (small ? 0.62 : 0.5), cx = w * (small ? 0.5 : 0.56), cyy = h * 0.5, cam = 3.4;
      const P = dots.map((d) => {                                   // turn about the vertical axis, tip slightly, project
        const x1 = d.x * cy + d.z * sy, z1 = -d.x * sy + d.z * cy, y2 = d.y * ct - z1 * st, z2 = d.y * st + z1 * ct, k = cam / (cam + z2);
        return { x: cx + x1 * scale * k, y: cyy + y2 * scale * k, k, z: z2, kind: d.kind };
      });
      ctx.lineWidth = 1;
      for (const [a, b] of bonds) {
        const A = P[a], B = P[b]; ctx.globalAlpha = Math.max(0.05, Math.min(0.5, 0.28 * A.k));
        ctx.strokeStyle = '#b8a5ff'; ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.stroke();
      }
      for (const p of P) {
        ctx.globalAlpha = Math.max(0.08, Math.min(0.85, 0.55 + (0.5 - p.z) * 0.55));
        ctx.fillStyle = p.kind ? '#ff8e7a' : '#7cc4ff';
        ctx.beginPath(); ctx.arc(p.x, p.y, (p.kind ? 3.6 : 2.6) * p.k * (small ? 0.85 : 1), 0, 6.2832); ctx.fill();
      }
      ctx.globalAlpha = 1;
    };
    const frame = (now) => {
      requestAnimationFrame(frame);
      if (!onscreen || document.hidden || now - last < 33) return;  // about 30 frames a second, and nothing when out of sight
      last = now; draw(now);
    };
    size(); draw(0); canvas.classList.add('on');
    if (still) { hero.querySelector('.wrap').hidden = true; return; }
    let resizing = 0;
    addEventListener('resize', () => { clearTimeout(resizing); resizing = setTimeout(() => { size(); draw(performance.now()); }, 120); });
    if (!reduced) {
      if (watch) new IntersectionObserver(([e]) => { onscreen = e.isIntersecting; }).observe(hero);
      requestAnimationFrame(frame);
    }
  }

  /* 2. Gentle fade and slide-in for what is below the first screen (skipped for reduced motion). */
  if (watch && !reduced) {
    const items = [];
    document.querySelectorAll('main section .wrap').forEach((wrap) => [...wrap.children].forEach((c) => {
      if (c.matches('.grid, .stats, .stills')) items.push(...c.children); else items.push(c);
    }));
    const later = items.filter((el) => el.getBoundingClientRect().top > innerHeight);
    const io = new IntersectionObserver((list) => list.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -50px 0px' });
    later.forEach((el, i) => { el.style.setProperty('--d', (i % 3) * 0.08 + 's'); el.classList.add('fade'); io.observe(el); });
  }

  /* 3. The interactive 3D models load only when that section is nearly on screen. */
  const section = document.getElementById('models');
  if (!section || !watch || !document.createElement('canvas').getContext('webgl2')) return;
  const near = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    near.disconnect();
    import('./viewer.js?v=1').then((m) => m.start(section)).catch((err) => console.warn('3D view unavailable:', err.message));
  }, { rootMargin: '500px' });
  near.observe(section);
})();
