import React, { useState } from 'react';
import Section from './Section';
import MusicPlayer from './MusicPlayer';
import useInView from '../hooks/useInView';
import PnwIllustration from './illustrations/PnwIllustration';
import SoccerIllustration from './illustrations/SoccerIllustration';
import profilePic from '../public/imgs/profile2.jpg';
import { about, links } from '../data/content';
import { featuredTrack } from '../data/featuredTrack';

// Rows 1 and 2 are replayable SVGs. Row 3 is the music player, which
// gets no Replay button because remounting it would stop the music.
const rowArt = [
  { art: <PnwIllustration />, replayable: true },
  { art: <SoccerIllustration />, replayable: true },
  {
    art: (
      <MusicPlayer
        src={featuredTrack.src}
        title={featuredTrack.title}
        artwork={featuredTrack.artwork}
        waveform={featuredTrack.waveform}
        soundcloudUrl={links.featuredTrack}
      />
    ),
    className: 'about-row-art--player',
  },
];

// One illustrated row per paragraph. Rows alternate sides, and each plays its
// own animation when it scrolls into view, so only one is moving for attention
// at a time.
const AboutRow = ({ art, artClassName, replayable, tag, paragraph }) => {
  const [ref, inView] = useInView(0.35);
  const [run, setRun] = useState(0);

  return (
    <article ref={ref} className={`about-row ${inView ? 'play' : ''}`}>
      <div className={`about-row-art${artClassName ? ` ${artClassName}` : ''}`} key={run}>
        {art}
      </div>
      <div className="about-row-body">
        <div className="about-row-tag-row">
          <p className="about-row-tag">
            <span className="about-row-check">✓</span> {tag}
          </p>
          {replayable && (
            <button
              type="button"
              className="about-replay"
              aria-label={`Replay: ${tag}`}
              onClick={() => setRun((n) => n + 1)}
            >
              ↻ Replay
            </button>
          )}
        </div>
        <p>{paragraph}</p>
      </div>
    </article>
  );
};

const AboutSection = () => {
  const [rowParagraphs, rest] = [about.paragraphs.slice(0, 3), about.paragraphs.slice(3)];

  return (
    <Section id="about" label="About" title="Mountains, music, soccer, and good tests">
      <div className="about-rows" data-testid="about-rows">
        {rowParagraphs.map((paragraph, i) => (
          <AboutRow
            key={about.cardTags[i]}
            art={rowArt[i].art}
            artClassName={rowArt[i].className}
            replayable={rowArt[i].replayable}
            tag={about.cardTags[i]}
            paragraph={paragraph}
          />
        ))}
      </div>
      <div className="about-grid about-after-cards">
        <div className="about-text">
          {rest.map((p) => (
            <p key={p.slice(0, 24)}>{p}</p>
          ))}
          <a href={links.soundcloud} target="_blank" rel="noopener noreferrer" className="text-link">
            More of my music on SoundCloud
          </a>
        </div>
        <img src={profilePic} alt="Aidan smiling outside on a sunny day" className="about-photo" />
      </div>
    </Section>
  );
};

export default AboutSection;
