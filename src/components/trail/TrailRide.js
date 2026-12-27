import React, { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '../../hooks/motion';
import still from '../../public/imgs/cranked-trail.jpg';

// Kept here, not in course.js, so the main bundle doesn't pull in three.js.
const CHECKPOINTS = [
  { at: 0.17, label: 'tabletop' },
  { at: 0.29, label: 'berm' },
  { at: 0.66, label: 'ladder bridge' },
  { at: 0.94, label: 'big jump' },
  { at: 0.995, label: 'finish' },
];

const clamp01 = (v) => Math.min(1, Math.max(0, v));

// A 3D downhill trail. The bike rides it as the page scrolls past, and can be
// dragged or moved with the arrow keys. Shows a still picture until the 3D is
// ready, and for good when motion is reduced or WebGL is missing.
const TrailRide = () => {
  const frameRef = useRef(null);
  const canvasRef = useRef(null);
  const ride = useRef(null);
  const [ready, setReady] = useState(false);
  const [touched, setTouched] = useState(false);
  const [percent, setPercent] = useState(0);

  useEffect(() => {
    const frame = frameRef.current;
    if (prefersReducedMotion() || typeof IntersectionObserver === 'undefined') return undefined;

    let cancelled = false;
    let trail = null;
    let raf = 0;
    let visible = false;
    let now = 0;
    // Position is where the scroll puts the bike, plus any dragging.
    let offset = 0;

    const fromScroll = () => {
      const box = frame.getBoundingClientRect();
      const start = window.innerHeight * 0.72;
      const end = -box.height * 0.35;
      return clamp01((start - box.top) / (start - end));
    };
    const target = () => clamp01(fromScroll() + offset);

    let last = 0;
    const step = (time) => {
      const goal = target();
      // Same pace at any frame rate.
      const elapsed = last ? Math.min(0.1, (time - last) / 1000) : 1 / 60;
      last = time;
      now += (goal - now) * (1 - Math.exp(-6 * elapsed));
      if (Math.abs(goal - now) < 0.0004) now = goal;
      trail.render(now);
      setPercent(Math.round(now * 100));
      raf = now === goal ? 0 : requestAnimationFrame(step);
      if (!raf) last = 0;
    };
    const wake = () => {
      if (trail && visible && !raf) raf = requestAnimationFrame(step);
    };
    const moveBy = (amount) => {
      offset = clamp01(target() + amount) - fromScroll();
      wake();
    };
    const onScroll = () => {
      // Drop any drag beyond the ends, so scrolling responds right away.
      offset = target() - fromScroll();
      wake();
    };
    ride.current = { moveBy };

    const load = async () => {
      try {
        const { createTrailScene } = await import('./scene');
        if (cancelled) return;
        const built = createTrailScene(canvasRef.current);
        await built.prepare();
        if (cancelled) {
          built.dispose();
          return;
        }
        trail = built;
        trail.resize(frame.clientWidth, frame.clientHeight);
        now = target();
        trail.render(now);
        setPercent(Math.round(now * 100));
        setReady(true);
      } catch {
        // No WebGL, or the chunk failed to load: the still picture stays.
        ride.current = null;
      }
    };

    const nearby = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        nearby.disconnect();
        load();
      },
      { rootMargin: '400px' }
    );
    nearby.observe(frame);

    const onScreen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) wake();
      else offset = 0;
    });
    onScreen.observe(frame);

    const resizer = new ResizeObserver(() => {
      if (!trail) return;
      trail.resize(frame.clientWidth, frame.clientHeight);
      trail.render(now);
    });
    resizer.observe(frame);
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      cancelled = true;
      ride.current = null;
      cancelAnimationFrame(raf);
      nearby.disconnect();
      onScreen.disconnect();
      resizer.disconnect();
      window.removeEventListener('scroll', onScroll);
      if (trail) trail.dispose();
    };
  }, []);

  const drag = useRef(null);
  const onPointerDown = (e) => {
    if (e.button) return;
    drag.current = e.clientX;
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e) => {
    if (drag.current === null || !ride.current) return;
    ride.current.moveBy((e.clientX - drag.current) / (e.currentTarget.clientWidth * 1.4));
    drag.current = e.clientX;
    setTouched(true);
  };
  const endDrag = () => {
    drag.current = null;
  };
  const onKeyDown = (e) => {
    const by = {
      ArrowRight: 0.03, ArrowUp: 0.03, ArrowLeft: -0.03, ArrowDown: -0.03,
      PageUp: 0.15, PageDown: -0.15, Home: -1, End: 1,
    }[e.key];
    if (!by || !ride.current) return;
    e.preventDefault();
    ride.current.moveBy(by);
    setTouched(true);
  };

  const slider = ready && {
    role: 'slider',
    tabIndex: 0,
    'aria-label': 'Ride the trail',
    'aria-valuemin': 0,
    'aria-valuemax': 100,
    'aria-valuenow': percent,
    'aria-valuetext': `${percent}% of the way down`,
    onPointerDown,
    onPointerMove,
    onPointerUp: endDrag,
    onPointerCancel: endDrag,
    onKeyDown,
  };

  return (
    <div className="trail">
      <div ref={frameRef} className={`trail-frame${ready ? ' is-ready' : ''}`} {...slider}>
        <img
          src={still}
          alt={ready ? '' : 'A mountain biker on a low-poly downhill trail with jumps, berms, and a wooden bridge'}
          draggable="false"
        />
        <canvas ref={canvasRef} aria-hidden="true" />
        {ready && !touched && <span className="trail-hint">↔ drag or scroll to ride</span>}
      </div>
      {ready && (
        <ul className="trail-checks" aria-hidden="true">
          {CHECKPOINTS.map(({ at, label }) => (
            <li key={label} className={percent >= at * 100 ? 'is-passed' : ''}>
              {label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default TrailRide;
