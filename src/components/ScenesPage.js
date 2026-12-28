import React, { Suspense, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { scenes } from '../scenes';
import './ScenesPage.css';

const ScenesPage = () => {
  const { hash } = useLocation();
  const scene = scenes.find(({ slug }) => slug === hash.slice(1)) || scenes[0];
  const { slug, title, place, View } = scene;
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

  return (
    <main className={`scenes-page scene-${slug}`}>
      <Suspense fallback={null}>
        <View key={slug} soundOn={soundOn} onLive={setLive} />
      </Suspense>
      <div className="scene-caption">
        <h1>{title}</h1>
        <p>{place}</p>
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
