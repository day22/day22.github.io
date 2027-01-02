import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { prefersReducedMotion } from '../hooks/motion';
import { scenes } from '../scenes';
import SceneLoader from './SceneLoader';
import './ScenesPage.css';

const COVER = 420; // milliseconds for the loader to fade in over the old scene

const ScenesPage = () => {
  const { hash } = useLocation();
  const scene = scenes.find(({ slug }) => slug === hash.slice(1)) || scenes[0];
  const { slug, title, place, hint, credit } = scene;
  const [calm] = useState(prefersReducedMotion);
  // The scene on the page. It trails the chosen one until the loader covers it.
  const [shown, setShown] = useState(calm ? scene : null);
  const [ready, setReady] = useState(false);
  const [live, setLive] = useState(false);
  // Kept here so the sound carries on from one scene to the next.
  const [soundOn, setSoundOn] = useState(false);

  useEffect(() => {
    const before = document.title;
    document.title = `${title} · Aidan Day`;
    return () => {
      document.title = before;
    };
  }, [title]);

  useEffect(() => {
    if (shown === scene) return undefined;
    const swap = () => {
      setReady(false);
      setShown(scene);
    };
    if (calm) {
      swap();
      return undefined;
    }
    // The first scene has nothing to cover, but the loader still needs to be
    // on screen before the painting starts.
    const timer = setTimeout(swap, shown ? COVER : 80);
    return () => clearTimeout(timer);
  }, [scene, shown, calm]);

  const onReady = useCallback((isLive) => {
    setLive(isLive);
    setReady(true);
  }, []);
  const arrived = shown === scene;

  return (
    <main className={`scenes-page scene-${slug}`}>
      <Suspense fallback={null}>
        {shown && <shown.View key={shown.slug} soundOn={soundOn && arrived} onReady={onReady} />}
      </Suspense>
      {!calm && <SceneLoader busy={!arrived || !ready} slug={slug} title={title} />}
      <div className="scene-caption">
        <h1>{title}</h1>
        <p>{place}</p>
        {hint && live && arrived && <p className="scene-hint">{hint}</p>}
        {credit && (
          <p className="scene-credit">
            <a href={credit.link} target="_blank" rel="noreferrer">
              {credit.text}
            </a>
          </p>
        )}
      </div>
      <nav className="scene-switcher" aria-label="Choose a scene">
        {scenes.map((item) => (
          <Link key={item.slug} to={`/scenes#${item.slug}`} replace aria-current={item === scene ? 'true' : undefined}>
            {item.label}
          </Link>
        ))}
      </nav>
      {live && (
        <button type="button" className="scene-sound" onClick={() => setSoundOn(!soundOn)} aria-pressed={soundOn}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
            {soundOn ? <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" /> : <path d="M15.5 9.5l5 5m0-5l-5 5" />}
          </svg>
          {soundOn ? 'Sound on' : 'Sound off'}
        </button>
      )}
    </main>
  );
};

export default ScenesPage;
