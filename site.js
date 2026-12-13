/* Extras only: every word on the page is readable without this file. */
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const watch = 'IntersectionObserver' in window;

  if (watch && !reduced) {                                        // gentle fade-in for sections below the fold
    const later = [...document.querySelectorAll('main > section')].filter((s) => s.getBoundingClientRect().top > innerHeight);
    const io = new IntersectionObserver((list) => list.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -40px 0px' });
    later.forEach((s) => { s.classList.add('fade'); io.observe(s); });
  }

  const section = document.getElementById('closer');              // load the 3D code only when it is nearly on screen
  if (!section || !watch || !document.createElement('canvas').getContext('webgl2')) return;
  const near = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    near.disconnect();
    import('./viewer.js?v=1').then((m) => m.start(section)).catch((err) => console.warn('3D view unavailable:', err.message));
  }, { rootMargin: '600px' });
  near.observe(section);
})();
