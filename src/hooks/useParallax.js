import { useEffect } from 'react';
import { prefersReducedMotion } from './motion';

// Eases --px and --py (each -1 to 1) on the element toward the cursor. Touch
// screens have no cursor, so there the scroll position drives it instead.
// Listens and animates only while the element is on screen.
export default function useParallax(ref) {
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined' || prefersReducedMotion()) {
      return undefined;
    }
    const touch = window.matchMedia('(hover: none)').matches;
    const event = touch ? 'scroll' : 'pointermove';
    const target = { x: 0, y: 0 };
    const now = { x: 0, y: 0 };
    let frame = 0;
    let last = 0;

    const step = (time) => {
      const elapsed = last ? Math.min(0.1, (time - last) / 1000) : 1 / 60;
      last = time;
      const pull = 1 - Math.exp(-5.5 * elapsed);
      now.x += (target.x - now.x) * pull;
      now.y += (target.y - now.y) * pull;
      el.style.setProperty('--px', now.x.toFixed(4));
      el.style.setProperty('--py', now.y.toFixed(4));
      const settled = Math.abs(target.x - now.x) + Math.abs(target.y - now.y) < 0.002;
      frame = settled ? 0 : requestAnimationFrame(step);
      if (settled) last = 0;
    };

    const clamp = (v) => Math.max(-1, Math.min(1, v));
    const onMove = (e) => {
      const box = el.getBoundingClientRect();
      const middle = box.top + box.height / 2;
      if (touch) {
        target.x = clamp((middle / window.innerHeight) * 2 - 1);
      } else {
        target.x = clamp((e.clientX - box.left - box.width / 2) / (window.innerWidth / 2));
        target.y = clamp((e.clientY - middle) / (window.innerHeight / 2));
      }
      if (!frame) frame = requestAnimationFrame(step);
    };

    const observer = new IntersectionObserver(([entry]) => {
      el.classList.toggle('is-offscreen', !entry.isIntersecting);
      window.removeEventListener(event, onMove);
      if (entry.isIntersecting) window.addEventListener(event, onMove, { passive: true });
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
      window.removeEventListener(event, onMove);
      cancelAnimationFrame(frame);
    };
  }, [ref]);
}
