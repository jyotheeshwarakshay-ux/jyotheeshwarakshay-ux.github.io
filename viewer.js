/* The interactive "closer look". Until this runs, the page shows the static pictures. */
import { VIEWS, makeStage } from './scenes.js?v=1';

export function start(root) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const live = root.querySelector('.viewer'), still = root.querySelector('.stills');
  const canvas = live.querySelector('canvas'), tabs = live.querySelector('[role="tablist"]');
  const view = makeStage(canvas, reduced);                       // throws if WebGL will not start

  let at = -1, born = 0, yaw = -0.35, pitch = 0.3, down = null, visible = false;
  const choose = (i) => {
    at = (i + VIEWS.length) % VIEWS.length; view.show(at); born = performance.now(); yaw = -0.35; pitch = VIEWS[at][2];
    [...tabs.children].forEach((b, n) => { b.setAttribute('aria-selected', n === at); b.tabIndex = n === at ? 0 : -1; });
  };
  VIEWS.forEach(([name], i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.setAttribute('role', 'tab'); b.textContent = name;
    b.addEventListener('click', () => choose(i)); tabs.append(b);
  });
  tabs.addEventListener('keydown', (e) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!step) return;
    e.preventDefault(); choose(at + step); tabs.children[at].focus();
  });
  canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    if (!down) return;
    yaw += (e.clientX - down.x) * 0.008; pitch = Math.max(-0.2, Math.min(0.9, pitch + (e.clientY - down.y) * 0.004));
    down = { x: e.clientX, y: e.clientY };
  });
  ['pointerup', 'pointercancel'].forEach((n) => canvas.addEventListener(n, () => { down = null; }));
  canvas.addEventListener('webglcontextlost', () => { live.hidden = true; still.hidden = false; view.renderer.setAnimationLoop(null); });

  still.hidden = true; live.hidden = false;
  choose(0); view.size(); new ResizeObserver(() => view.size()).observe(canvas);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(canvas);
  view.renderer.setAnimationLoop((now) => {
    if (!visible) return;
    if (reduced) return view.draw(3, pitch, yaw);                // no movement unless the visitor drags
    const age = Math.max(0, (now - born) / 1000), grow = 1 - Math.pow(1 - Math.min(1, age / 0.9), 3);
    view.draw(age, pitch, yaw + Math.sin(now / 4200) * 0.2 - (1 - grow) * 1.4, 0.6 + 0.4 * grow);
  });
}
