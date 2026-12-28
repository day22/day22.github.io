import React, { useEffect, useRef, useState } from 'react';

// A few birds flapping over the next scene's colors while it gets ready.
// Painting a scene can hold up the page for a second or more, so everything
// here moves with CSS transforms and opacity, which keep going regardless.

const LEAST = 1100; // milliseconds, so a quick load doesn't just flicker
const LEAVE = 750; // matches scene-loader-out in ScenesPage.css

// A loose V. Each bird: across, down (in bird widths), size, wingbeat offset.
const FLOCK = [
  [0, 0, 1.15, 0],
  [-0.95, 0.62, 1, -0.31],
  [0.9, 0.55, 0.96, -0.17],
  [-1.85, 1.3, 0.88, -0.52],
  [1.8, 1.22, 0.9, -0.42],
  [-2.65, 2.05, 0.78, -0.09],
  [2.75, 1.85, 0.76, -0.6],
];

const SceneLoader = ({ busy, slug, title }) => {
  const [stage, setStage] = useState(busy ? 'in' : null);
  const since = useRef(0);

  useEffect(() => {
    if (busy) {
      since.current = performance.now();
      setStage('in');
      return undefined;
    }
    const wait = Math.max(120, LEAST - (performance.now() - since.current));
    const leaving = setTimeout(() => setStage((now) => now && 'out'), wait);
    const gone = setTimeout(() => setStage(null), wait + LEAVE);
    return () => {
      clearTimeout(leaving);
      clearTimeout(gone);
    };
  }, [busy]);

  return (
    <>
      <p className="visually-hidden" role="status">
        {busy ? `Loading ${title}` : ''}
      </p>
      {stage && (
        <div className={`scene-loader scene-${slug} is-${stage}`} aria-hidden="true">
          <div className="loader-flock">
            {FLOCK.map(([x, y, size, delay]) => (
              <div
                key={x}
                className="loader-bird"
                style={{ transform: `translate(${x * 58}px, ${y * 30}px) scale(${size})`, '--beat': `${delay}s` }}
              >
                <i className="loader-wing is-left" />
                <i className="loader-wing is-right" />
                <i className="loader-body" />
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
};

export default SceneLoader;
