import React, { Suspense, useEffect, useState } from 'react';
import { scenes } from '../scenes';
import './ScenesPage.css';

const ScenesPage = () => {
  const [index, setIndex] = useState(0);
  const { slug, title, place, View } = scenes[index];

  useEffect(() => {
    const before = document.title;
    document.title = `${title} · Aidan Day`;
    return () => {
      document.title = before;
    };
  }, [title]);

  return (
    <main className="scenes-page">
      <Suspense fallback={null}>
        <View key={slug} />
      </Suspense>
      <div className="scene-caption">
        <h1>{title}</h1>
        <p>{place}</p>
      </div>
      {scenes.length > 1 && (
        <nav className="scene-switcher" aria-label="Scenes">
          {scenes.map((scene, i) => (
            <button
              key={scene.slug}
              type="button"
              aria-current={i === index ? 'true' : undefined}
              onClick={() => setIndex(i)}
            >
              {scene.title}
            </button>
          ))}
        </nav>
      )}
    </main>
  );
};

export default ScenesPage;
