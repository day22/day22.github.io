import React from 'react';
import TestRunner from './TestRunner';
import { hero, links } from '../data/content';

// Wrap the word "break" so it can glitch on hover.
const renderHeadline = (text) => {
  const idx = text.indexOf('break');
  if (idx === -1) return text;
  return (
    <>
      {text.slice(0, idx)}
      <span className="glitch" data-text="break">break</span>
      {text.slice(idx + 5)}
    </>
  );
};

const Hero = () => (
  <section id="top" className="hero container">
    <div className="hero-copy">
      <p className="eyebrow hero-enter" style={{ '--d': 0 }}>{hero.eyebrow}</p>
      <h1 className="hero-enter" style={{ '--d': 1 }}>{renderHeadline(hero.headline)}</h1>
      <p className="lead hero-enter" style={{ '--d': 2 }}>{hero.intro}</p>
      <div className="button-row hero-enter" style={{ '--d': 3 }}>
        <a href="#experience" className="btn btn-solid">
          See my experience <span className="btn-arrow" aria-hidden="true">→</span>
        </a>
        <a href={links.soundcloud} className="btn btn-outline" target="_blank" rel="noopener noreferrer">
          Hear my music
        </a>
      </div>
    </div>
    <div className="hero-enter" style={{ '--d': 2 }}>
      <TestRunner />
    </div>
  </section>
);

export default Hero;
