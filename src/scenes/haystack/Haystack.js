import React, { useCallback, useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '../../hooks/motion';
import wide from '../../public/imgs/haystack-wide.jpg';
import tall from '../../public/imgs/haystack-tall.jpg';
import { createScene } from './scene';
import { createSound } from './sound';

// Sunset at Haystack Rock with a flock of birds that moves like liquid. Shows a
// still picture when motion is reduced or WebGL 2 is missing.
const Haystack = () => {
  const boxRef = useRef(null);
  const canvasRef = useRef(null);
  const soundRef = useRef(null);
  const [mode, setMode] = useState(() => (prefersReducedMotion() ? 'still' : 'loading'));
  const [soundOn, setSoundOn] = useState(false);
  const live = mode !== 'still';

  useEffect(() => {
    if (!live) return undefined;
    let scene;
    try {
      scene = createScene(canvasRef.current, { onLost: () => setMode('still') });
    } catch (error) {
      setMode('still');
      return undefined;
    }
    scene.onFrame((state) => soundRef.current && soundRef.current.update(state));
    scene.start();
    setMode('live');

    const box = boxRef.current;
    const onMove = (e) => {
      const r = box.getBoundingClientRect();
      scene.point((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
    };
    const onLeave = () => scene.point(null);
    // A finger leaves the screen when it lifts; a mouse is still there.
    const onUp = (e) => e.pointerType !== 'mouse' && onLeave();
    const onVisible = () => {
      if (document.hidden) scene.stop();
      else scene.start();
    };
    box.addEventListener('pointermove', onMove);
    box.addEventListener('pointerdown', onMove);
    box.addEventListener('pointerleave', onLeave);
    box.addEventListener('pointercancel', onLeave);
    box.addEventListener('pointerup', onUp);
    window.addEventListener('resize', scene.resize);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      box.removeEventListener('pointermove', onMove);
      box.removeEventListener('pointerdown', onMove);
      box.removeEventListener('pointerleave', onLeave);
      box.removeEventListener('pointercancel', onLeave);
      box.removeEventListener('pointerup', onUp);
      window.removeEventListener('resize', scene.resize);
      document.removeEventListener('visibilitychange', onVisible);
      scene.dispose();
    };
  }, [live]);

  useEffect(() => {
    const onVisible = () => soundRef.current && soundRef.current.setHidden(document.hidden);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      if (soundRef.current) soundRef.current.dispose();
      soundRef.current = null;
    };
  }, []);

  const toggleSound = useCallback(() => {
    if (!soundRef.current) soundRef.current = createSound();
    if (!soundRef.current) return;
    soundRef.current.setOn(!soundOn);
    setSoundOn(!soundOn);
  }, [soundOn]);

  return (
    <div
      ref={boxRef}
      className={`scene-view is-${mode}`}
      role="group"
      aria-label="A large flock of birds folding and turning over Haystack Rock at sunset"
    >
      {live ? (
        <canvas ref={canvasRef} aria-hidden="true" />
      ) : (
        <picture>
          <source media="(max-aspect-ratio: 1/1)" srcSet={tall} />
          <img src={wide} alt="Haystack Rock at sunset, with a large flock of birds over the ocean" />
        </picture>
      )}
      {mode === 'live' && (
        <button type="button" className="scene-sound" onClick={toggleSound} aria-pressed={soundOn}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
            {soundOn ? <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" /> : <path d="M15.5 9.5l5 5m0-5l-5 5" />}
          </svg>
          {soundOn ? 'Sound on' : 'Sound off'}
        </button>
      )}
    </div>
  );
};

export default Haystack;
