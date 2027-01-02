import React, { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '../../hooks/motion';

// Shows one scene, and plays its sound while soundOn is true. Falls back to a
// still picture when motion is reduced or WebGL 2 is missing.
const SceneView = ({ createScene, createSound, label, still, soundOn, onReady }) => {
  const boxRef = useRef(null);
  const canvasRef = useRef(null);
  const soundRef = useRef(null);
  const [mode, setMode] = useState(() => (prefersReducedMotion() ? 'still' : 'loading'));
  const live = mode !== 'still';

  useEffect(() => {
    if (!live) return undefined;
    let scene;
    try {
      scene = createScene(canvasRef.current, {
        onLost: () => setMode('still'),
        onReady: () => setMode('live'),
      });
    } catch (error) {
      setMode('still');
      return undefined;
    }
    scene.onFrame((state) => soundRef.current && soundRef.current.update(state));
    if (!document.hidden) scene.start();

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
  }, [live, createScene]);

  // Tells the page there is something to see, and whether it can have sound.
  useEffect(() => {
    if (mode !== 'loading') onReady(mode === 'live');
  }, [mode, onReady]);

  useEffect(() => {
    if (mode !== 'live') return;
    if (soundOn && !soundRef.current) soundRef.current = createSound();
    if (soundRef.current) soundRef.current.setOn(soundOn);
  }, [soundOn, mode, createSound]);

  useEffect(() => {
    const onVisible = () => soundRef.current && soundRef.current.setHidden(document.hidden);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      if (soundRef.current) soundRef.current.dispose();
      soundRef.current = null;
    };
  }, []);

  return (
    <div ref={boxRef} className={`scene-view is-${mode}`} role="group" aria-label={label}>
      {live ? (
        <canvas ref={canvasRef} aria-hidden="true" />
      ) : (
        <picture>
          <source media="(max-aspect-ratio: 1/1)" srcSet={still.tall} />
          <img src={still.wide} alt={still.alt} />
        </picture>
      )}
    </div>
  );
};

export default SceneView;
